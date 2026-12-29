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
      prodRes,
      varRes,
      ordRes,
      ordItemRes,
      batchRes,
      costRes,
      fbRes,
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
      supabase
        .from("products")
        .select("id, title, category, price_amount, workflow_status")
        .is("deleted_at", null),
      supabase
        .from("product_variants")
        .select("id, product_id, sku, size_label, color_label, available_stock, sold_stock, returned_stock, unit_price"),
      supabase
        .from("orders")
        .select("id, order_number, channel, status, total_amount, created_at, delivered_at")
        .is("deleted_at", null),
      supabase
        .from("order_items")
        .select("id, order_id, product_id, variant_id, title, quantity, returned_quantity, line_total"),
      supabase
        .from("production_batches")
        .select("id, stage, planned_quantity, completed_quantity, defect_quantity, labour_cost, material_cost")
        .is("deleted_at", null),
      supabase
        .from("product_private_costing")
        .select("product_id, cost_per_unit, total_manufacturing_cost"),
      supabase
        .from("product_feedback")
        .select("id, product_id, satisfaction_rating"),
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
      products: prodRes.data ?? [],
      variants: varRes.data ?? [],
      orders: ordRes.data ?? [],
      orderItems: ordItemRes.data ?? [],
      batches: batchRes.data ?? [],
      costing: costRes.data ?? [],
      productFeedback: fbRes.data ?? [],
    });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
