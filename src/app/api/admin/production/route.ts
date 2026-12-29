import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";
import { fromPaise, toPaise } from "@/lib/finance/money";

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "finance:access")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const [batchRes, prodRes, varRes, matRes, qcRes] = await Promise.all([
      supabase
        .from("production_batches")
        .select("*, products(id, title), product_variants(id, sku, variant_name), production_material_allocations(*, raw_materials(name, unit))")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
      supabase.from("products").select("id, title").is("deleted_at", null).order("title"),
      supabase.from("product_variants").select("id, product_id, sku, variant_name"),
      supabase.from("raw_materials").select("id, name, unit, unit_cost, quantity_on_hand").is("deleted_at", null).order("name"),
      supabase.from("qc_inspections").select("id, batch_id, status, units_passed, units_failed, final_approved"),
    ]);
    if (batchRes.error) throw batchRes.error;

    return NextResponse.json({
      ok: true,
      batches: batchRes.data ?? [],
      products: prodRes.data ?? [],
      variants: varRes.data ?? [],
      materials: matRes.data ?? [],
      qcInspections: qcRes.data ?? [],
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

    // Allocate raw material to a production batch (deducts quantity_on_hand)
    if (body?.action === "allocate_material" && typeof body.batchId === "string" && typeof body.materialId === "string") {
      const qty = Number(body.plannedQty || 0);
      if (qty <= 0) return NextResponse.json({ ok: false, message: "Quantity must be positive." }, { status: 400 });

      const { data: mat } = await supabase
        .from("raw_materials")
        .select("id, unit_cost, quantity_on_hand")
        .eq("id", body.materialId)
        .single();
      if (!mat) return NextResponse.json({ ok: false, message: "Material not found." }, { status: 404 });
      if (Number(mat.quantity_on_hand) < qty) {
        return NextResponse.json(
          { ok: false, message: `Insufficient material stock (${mat.quantity_on_hand} available).` },
          { status: 409 }
        );
      }

      const { error } = await supabase.from("production_material_allocations").insert({
        batch_id: body.batchId,
        material_id: mat.id,
        planned_qty: qty,
        actual_qty: Number(body.actualQty ?? qty),
        unit_cost: mat.unit_cost,
      });
      if (error) throw error;

      const nextHand = Number((Number(mat.quantity_on_hand) - qty).toFixed(3));
      await supabase.from("raw_materials").update({ quantity_on_hand: nextHand }).eq("id", mat.id);

      // Update batch material_cost
      const { data: allocs } = await supabase
        .from("production_material_allocations")
        .select("actual_qty, unit_cost")
        .eq("batch_id", body.batchId);
      const matCost = fromPaise(
        (allocs ?? []).reduce((acc, a) => acc + Math.round(Number(a.actual_qty) * toPaise(a.unit_cost)), 0)
      );
      await supabase.from("production_batches").update({ material_cost: matCost }).eq("id", body.batchId);

      return NextResponse.json({ ok: true, materialCost: matCost, remainingMaterial: nextHand }, { status: 201 });
    }

    // Create new production batch
    const batchCode = `BCH-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    const { data, error } = await supabase
      .from("production_batches")
      .insert({
        batch_code: batchCode,
        product_id: body?.productId,
        variant_id: body?.variantId || null,
        stage: String(body?.stage || "DESIGN"),
        assigned_artisan: body?.assignedArtisan ? String(body.assignedArtisan) : null,
        planned_quantity: Number(body?.plannedQuantity || 1),
        labour_cost: Number(body?.labourCost || 0),
        deadline: body?.deadline ? String(body.deadline) : null,
        notes: body?.notes ? String(body.notes) : null,
        created_by: session.userId,
      })
      .select("id, batch_code")
      .single();
    if (error) throw error;

    return NextResponse.json({ ok: true, id: data.id, batchCode: data.batch_code }, { status: 201 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "finance:access")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      action?: "move_stage" | "complete_batch";
      stage?: string;
      completedQuantity?: number;
      defectQuantity?: number;
    } | null;
    if (!body?.id || !body?.action) {
      return NextResponse.json({ ok: false, message: "Missing id or action" }, { status: 400 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    if (body.action === "complete_batch") {
      const { data, error } = await supabase.rpc("complete_production_batch", {
        p_batch_id: body.id,
        p_completed_qty: Number(body.completedQuantity || 0),
        p_defect_qty: Number(body.defectQuantity || 0),
        p_actor_id: session.userId,
      });
      if (error) {
        const isConflict =
          error.message.includes("BATCH_ALREADY_COMPLETED") ||
          error.message.includes("QC_APPROVAL_REQUIRED");
        return NextResponse.json({ ok: false, message: error.message }, { status: isConflict ? 409 : 400 });
      }
      return NextResponse.json({ ok: true, result: data });
    }

    if (body.action === "move_stage" && body.stage) {
      if (body.stage === "COMPLETED") {
        return NextResponse.json(
          { ok: false, message: "Use the Complete Batch action after QC approval to post finished inventory." },
          { status: 400 }
        );
      }
      const { error } = await supabase
        .from("production_batches")
        .update({ stage: body.stage })
        .eq("id", body.id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, message: "Unsupported action" }, { status: 400 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
