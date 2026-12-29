import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

const customOrderSchema = z.object({
  id: z.string().uuid().optional(),
  customerName: z.string().trim().min(2).max(160),
  customerPhone: z.string().trim().max(40).optional().default(""),
  measurements: z.record(z.string(), z.string()).default({}),
  preferredFitting: z.string().trim().max(120).optional().default(""),
  fabricSelection: z.string().trim().max(200).optional().default(""),
  colorPreferences: z.string().trim().max(200).optional().default(""),
  closurePreferences: z.string().trim().max(200).optional().default(""),
  alterations: z.string().trim().max(1000).optional().default(""),
  trialDate: z.string().optional().default(""),
  deliveryDeadline: z.string().optional().default(""),
  customerApproved: z.boolean().default(false),
  consentGiven: z.boolean().refine((v) => v === true, "Explicit customer consent is required to store garment measurements."),
  status: z.enum(["CONSULTATION", "MEASURED", "CUTTING", "TRIAL", "ALTERATIONS", "APPROVED", "COMPLETED"]).default("CONSULTATION"),
  internalNotes: z.string().trim().max(2000).optional().default(""),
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
      .from("custom_orders")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ ok: true, customOrders: data ?? [] });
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
    const body = await request.json().catch(() => null);
    const parsed = customOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message || "Invalid custom order." }, { status: 400 });
    }
    const d = parsed.data;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const orderRef = `CST-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    const { data, error } = await supabase
      .from("custom_orders")
      .insert({
        order_ref: orderRef,
        customer_name: d.customerName,
        customer_phone: d.customerPhone || null,
        measurements: d.measurements,
        preferred_fitting: d.preferredFitting || null,
        fabric_selection: d.fabricSelection || null,
        color_preferences: d.colorPreferences || null,
        closure_preferences: d.closurePreferences || null,
        alterations: d.alterations || null,
        trial_date: d.trialDate || null,
        delivery_deadline: d.deliveryDeadline || null,
        customer_approved: d.customerApproved,
        consent_given: d.consentGiven,
        status: d.status,
        internal_notes: d.internalNotes || null,
        created_by: session.userId,
      })
      .select("id, order_ref")
      .single();
    if (error) throw error;
    return NextResponse.json({ ok: true, id: data.id, orderRef: data.order_ref }, { status: 201 });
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
      status?: string;
      customerApproved?: boolean;
    } | null;
    if (!body?.id) return NextResponse.json({ ok: false }, { status: 400 });
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const updates: Record<string, unknown> = {};
    if (body.status) updates.status = body.status;
    if (typeof body.customerApproved === "boolean") updates.customer_approved = body.customerApproved;

    const { error } = await supabase.from("custom_orders").update(updates).eq("id", body.id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
