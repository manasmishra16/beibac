import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";
import { fromPaise, toPaise } from "@/lib/finance/money";

const materialSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(160),
  sku: z.string().trim().max(80).optional().default(""),
  category: z.enum([
    "FABRIC", "THREAD", "ZIPPER", "BUTTON", "ELASTIC",
    "EMBROIDERY", "HANDMADE_ACCESSORY", "PACKAGING",
  ]).default("FABRIC"),
  unit: z.enum(["METRES", "CENTIMETRES", "KILOGRAMS", "PIECES"]).default("METRES"),
  supplierId: z.string().uuid().nullable().optional(),
  unitCost: z.number().nonnegative().default(0),
  quantityOnHand: z.number().nonnegative().default(0),
  reorderThreshold: z.number().nonnegative().default(5),
  storageLocation: z.string().trim().max(120).optional().default("New Delhi Studio"),
  notes: z.string().trim().max(1000).optional().default(""),
});

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "finance:access")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const [matRes, supRes, purchRes] = await Promise.all([
      supabase.from("raw_materials").select("*, suppliers(id, name)").is("deleted_at", null).order("name"),
      supabase.from("suppliers").select("id, name, supplier_type").is("deleted_at", null).order("name"),
      supabase
        .from("raw_material_purchases")
        .select("*, raw_materials(name, unit), suppliers(name)")
        .order("purchase_date", { ascending: false })
        .limit(80),
    ]);
    if (matRes.error) throw matRes.error;
    return NextResponse.json({
      ok: true,
      materials: matRes.data ?? [],
      suppliers: supRes.data ?? [],
      purchases: purchRes.data ?? [],
    });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "finance:access")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    // Record raw material purchase + single synced Finance expense (prevents double-counting)
    if (body?.action === "record_purchase" && typeof body.materialId === "string") {
      const qty = Number(body.quantity || 0);
      const unitCost = Number(body.unitCost || 0);
      if (qty <= 0 || unitCost < 0) {
        return NextResponse.json({ ok: false, message: "Quantity must be positive." }, { status: 400 });
      }
      const totalCost = fromPaise(Math.round(qty * toPaise(unitCost)));
      const purchaseDate = String(body.purchaseDate || new Date().toISOString().slice(0, 10));

      const { data: mat } = await supabase
        .from("raw_materials")
        .select("id, name, unit, quantity_on_hand, supplier_id")
        .eq("id", body.materialId)
        .single();
      if (!mat) return NextResponse.json({ ok: false, message: "Material not found." }, { status: 404 });

      const supplierId = (body.supplierId as string) || mat.supplier_id || null;
      let expenseId: string | null = null;

      if (body.recordInFinance !== false && totalCost > 0) {
        const txRef = `MAT-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
        const { data: exp, error: expErr } = await supabase
          .from("expenses")
          .insert({
            transaction_ref: txRef,
            title: `Raw Material: ${mat.name} (${qty} ${mat.unit})`,
            category: "Raw Materials",
            amount: totalCost,
            incurred_on: purchaseDate,
            payment_method: String(body.paymentMethod || "UPI"),
            payment_status: "PAID",
            supplier_id: supplierId,
            notes: body.notes ? String(body.notes) : "Synced from Raw Material Purchase",
            created_by: session.userId,
          })
          .select("id")
          .single();
        if (expErr) throw expErr;
        expenseId = exp.id;
      }

      const { data: purch, error: pErr } = await supabase
        .from("raw_material_purchases")
        .insert({
          material_id: mat.id,
          supplier_id: supplierId,
          quantity: qty,
          unit_cost: unitCost,
          total_cost: totalCost,
          purchase_date: purchaseDate,
          expense_id: expenseId,
          notes: body.notes ? String(body.notes) : null,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (pErr) throw pErr;

      const nextQty = Number((Number(mat.quantity_on_hand) + qty).toFixed(3));
      await supabase
        .from("raw_materials")
        .update({
          quantity_on_hand: nextQty,
          unit_cost: unitCost,
          last_purchase_date: purchaseDate,
          supplier_id: supplierId,
        })
        .eq("id", mat.id);

      return NextResponse.json({ ok: true, id: purch.id, expenseId, quantityOnHand: nextQty }, { status: 201 });
    }

    const parsed = materialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message || "Invalid material" }, { status: 400 });
    }
    const d = parsed.data;
    const { data: created, error } = await supabase
      .from("raw_materials")
      .insert({
        name: d.name,
        sku: d.sku ? d.sku.toUpperCase() : null,
        category: d.category,
        unit: d.unit,
        supplier_id: d.supplierId || null,
        unit_cost: d.unitCost,
        quantity_on_hand: d.quantityOnHand,
        reorder_threshold: d.reorderThreshold,
        storage_location: d.storageLocation,
        notes: d.notes || null,
        created_by: session.userId,
      })
      .select("id")
      .single();
    if (error) throw error;
    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
