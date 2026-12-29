import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:read")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const [qcRes, batchRes, prodRes] = await Promise.all([
      supabase
        .from("qc_inspections")
        .select("*, products(title), production_batches(batch_code)")
        .order("created_at", { ascending: false }),
      supabase
        .from("production_batches")
        .select("id, batch_code, product_id, variant_id, planned_quantity, stage")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
      supabase.from("products").select("id, title").is("deleted_at", null).order("title"),
    ]);
    if (qcRes.error) throw qcRes.error;
    return NextResponse.json({
      ok: true,
      inspections: qcRes.data ?? [],
      batches: batchRes.data ?? [],
      products: prodRes.data ?? [],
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

    const unitsInspected = Number(body?.unitsInspected || 1);
    const unitsPassed = Number(body?.unitsPassed || 0);
    const unitsFailed = Number(body?.unitsFailed || 0);
    const status = String(body?.status || (unitsFailed > 0 && unitsPassed === 0 ? "FAILED" : "PASSED"));
    // Failed inspections can NEVER be final_approved for saleable stock
    const finalApproved = status === "PASSED" && unitsPassed > 0 && Boolean(body?.finalApproved);

    const { data, error } = await supabase
      .from("qc_inspections")
      .insert({
        batch_id: body?.batchId || null,
        product_id: body?.productId,
        variant_id: body?.variantId || null,
        inspector_name: String(body?.inspectorName || session.fullName),
        inspection_date: String(body?.inspectionDate || new Date().toISOString().slice(0, 10)),
        checklist: body?.checklist || {},
        units_inspected: unitsInspected,
        units_passed: unitsPassed,
        units_failed: unitsFailed,
        status,
        rework_instructions: body?.reworkInstructions ? String(body.reworkInstructions) : null,
        defect_photo_urls: Array.isArray(body?.defectPhotoUrls) ? body.defectPhotoUrls : [],
        final_approved: finalApproved,
        approved_by: finalApproved ? session.userId : null,
      })
      .select("id")
      .single();
    if (error) throw error;

    return NextResponse.json({ ok: true, id: data.id, finalApproved }, { status: 201 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
