import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "finance:access")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const [
      revRes,
      expRes,
      invRes,
      contactRes,
      enqRes,
      partnerRes,
      eventRes,
      supplierRes,
    ] = await Promise.all([
      supabase
        .from("revenue_entries")
        .select("id, source, category, amount, received_on, payment_status, event_id")
        .is("deleted_at", null),
      supabase
        .from("expenses")
        .select("id, title, category, amount, incurred_on, payment_status, event_id")
        .is("deleted_at", null),
      supabase
        .from("invoices")
        .select("id, invoice_number, customer_name, status, issue_date, due_date, total_amount, paid_amount, balance_due")
        .is("deleted_at", null),
      supabase
        .from("contacts")
        .select("id, full_name, organisation, contact_category, city, state, source, created_at")
        .is("deleted_at", null)
        .is("merged_into_id", null),
      supabase
        .from("enquiries")
        .select("id, type, crm_status, created_at")
        .is("deleted_at", null),
      supabase
        .from("partners")
        .select("id, name, partner_type, pipeline_stage, expected_value, city, visibility, created_at")
        .is("deleted_at", null),
      supabase
        .from("events")
        .select("id, title, event_date, location, lifecycle")
        .is("deleted_at", null),
      supabase
        .from("suppliers")
        .select("id, name, supplier_type, outstanding_balance")
        .is("deleted_at", null),
    ]);

    return NextResponse.json({
      ok: true,
      revenues: revRes.data ?? [],
      expenses: expRes.data ?? [],
      invoices: invRes.data ?? [],
      contacts: contactRes.data ?? [],
      enquiries: enqRes.data ?? [],
      partners: partnerRes.data ?? [],
      events: eventRes.data ?? [],
      suppliers: supplierRes.data ?? [],
    });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
