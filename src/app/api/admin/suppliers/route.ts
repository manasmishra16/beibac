import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";
import { fromPaise, toPaise } from "@/lib/finance/money";

const supplierSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(180),
  supplierType: z
    .enum([
      "FABRIC_SUPPLIER",
      "TAILOR",
      "EMBROIDERY_ARTISAN",
      "PACKAGING_SUPPLIER",
      "MANUFACTURING_PARTNER",
      "LOGISTICS_PROVIDER",
    ])
    .default("FABRIC_SUPPLIER"),
  craftSpecialty: z.string().trim().max(160).optional().default(""),
  city: z.string().trim().max(100).optional().default(""),
  contactName: z.string().trim().max(120).optional().default(""),
  contactEmail: z.string().trim().max(180).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  paymentTerms: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(2000).optional().default(""),
});

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "finance:access")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const { data, error } = await supabase
      .from("suppliers")
      .select("*, supplier_purchases(*)")
      .is("deleted_at", null)
      .order("updated_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ ok: true, suppliers: data ?? [] });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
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

    // Record supplier quotation / purchase / payment
    if (body?.action === "record_purchase" && typeof body.supplierId === "string") {
      const amount = fromPaise(toPaise(Number(body.amount || 0)));
      const recordType = String(body.recordType || "PURCHASE");
      const { error } = await supabase.from("supplier_purchases").insert({
        supplier_id: body.supplierId,
        record_type: recordType,
        description: String(body.description || "Purchase order"),
        amount,
        status: recordType === "PAYMENT" ? "PAID" : "PENDING",
        record_date: String(body.recordDate || new Date().toISOString().slice(0, 10)),
        reference_number: body.referenceNumber ? String(body.referenceNumber) : null,
        notes: body.notes ? String(body.notes) : null,
        created_by: session.userId,
      });
      if (error) throw error;

      // Recalculate supplier outstanding balance exactly
      const { data: rows } = await supabase
        .from("supplier_purchases")
        .select("record_type, amount, status")
        .eq("supplier_id", body.supplierId);
      const purchasesPaise = (rows ?? [])
        .filter((r) => r.record_type === "PURCHASE" && r.status !== "CANCELLED")
        .reduce((a, r) => a + toPaise(r.amount), 0);
      const paymentsPaise = (rows ?? [])
        .filter((r) => r.record_type === "PAYMENT")
        .reduce((a, r) => a + toPaise(r.amount), 0);
      const balance = fromPaise(Math.max(0, purchasesPaise - paymentsPaise));

      await supabase
        .from("suppliers")
        .update({ outstanding_balance: balance })
        .eq("id", body.supplierId);

      return NextResponse.json({ ok: true, outstandingBalance: balance }, { status: 201 });
    }

    const parsed = supplierSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Invalid supplier." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const payload = {
      name: d.name,
      supplier_type: d.supplierType,
      craft_specialty: d.craftSpecialty || null,
      city: d.city || null,
      contact_name: d.contactName || null,
      contact_email: d.contactEmail || null,
      phone: d.phone || null,
      payment_terms: d.paymentTerms || null,
      notes: d.notes || null,
    };

    const { data: inserted, error } = await supabase
      .from("suppliers")
      .insert({ ...payload, created_by: session.userId })
      .select("id")
      .single();
    if (error) throw error;

    return NextResponse.json({ ok: true, id: inserted.id }, { status: 201 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
