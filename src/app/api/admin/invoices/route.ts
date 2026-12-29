import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";
import { calculateInvoiceTotals } from "@/lib/finance/money";

const invoiceCreateSchema = z.object({
  id: z.string().uuid().optional(),
  customerName: z.string().trim().min(2, "Customer name is required.").max(180),
  customerEmail: z.string().trim().max(180).optional().default(""),
  customerAddress: z.string().trim().max(400).optional().default(""),
  contactId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
  eventId: z.string().uuid().nullable().optional(),
  issueDate: z.string().min(8),
  dueDate: z.string().optional().default(""),
  discountAmount: z.number().nonnegative().default(0),
  taxEnabled: z.boolean().default(false),
  taxRate: z.number().min(0).max(100).default(0),
  notes: z.string().trim().max(2000).optional().default(""),
  terms: z.string().trim().max(2000).optional().default(""),
  status: z
    .enum(["DRAFT", "ISSUED", "PARTIALLY_PAID", "PAID", "OVERDUE", "CANCELLED"])
    .default("DRAFT"),
  items: z
    .array(
      z.object({
        description: z.string().trim().min(1),
        quantity: z.number().positive(),
        unitPrice: z.number().nonnegative(),
      })
    )
    .min(1, "Add at least one line item."),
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
      .from("invoices")
      .select("*, invoice_line_items(*), invoice_payments(*)")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ ok: true, invoices: data ?? [] });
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

    const body = await request.json().catch(() => null);
    const parsed = invoiceCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Invalid invoice." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const totals = calculateInvoiceTotals({
      items: d.items,
      discountAmount: d.discountAmount,
      taxEnabled: d.taxEnabled,
      taxRate: d.taxRate,
      paidAmount: 0,
    });

    const year = new Date().getFullYear();
    const { count } = await supabase
      .from("invoices")
      .select("*", { count: "exact", head: true });
    const invoiceNumber = `BEIBAC-${year}-${String((count ?? 0) + 1).padStart(4, "0")}`;

    const { data: inv, error } = await supabase
      .from("invoices")
      .insert({
        invoice_number: invoiceNumber,
        contact_id: d.contactId || null,
        customer_name: d.customerName,
        customer_email: d.customerEmail || null,
        customer_address: d.customerAddress || null,
        project_id: d.projectId || null,
        event_id: d.eventId || null,
        status: d.status,
        issue_date: d.issueDate,
        due_date: d.dueDate || null,
        subtotal: totals.subtotal,
        discount_amount: totals.discountAmount,
        tax_enabled: d.taxEnabled,
        tax_rate: d.taxRate,
        tax_amount: totals.taxAmount,
        total_amount: totals.totalAmount,
        paid_amount: 0,
        balance_due: totals.balanceDue,
        notes: d.notes || null,
        terms: d.terms || null,
        created_by: session.userId,
        updated_by: session.userId,
      })
      .select("id, invoice_number")
      .single();

    if (error) throw error;

    await supabase.from("invoice_line_items").insert(
      d.items.map((item, idx) => ({
        invoice_id: inv.id,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        line_total: totals.lineTotals[idx] ?? 0,
        sort_order: idx,
      }))
    );

    await Promise.all([
      supabase.from("audit_logs").insert({
        actor_id: session.userId,
        action: "INVOICE_CREATED",
        entity_type: "invoices",
        entity_id: inv.id,
        metadata: { invoice_number: inv.invoice_number, total: totals.totalAmount },
      }),
      supabase.from("activity_logs").insert({
        actor_id: session.userId,
        summary: `Created invoice ${inv.invoice_number} for ${d.customerName}`,
        entity_type: "invoices",
        entity_id: inv.id,
      }),
    ]);

    return NextResponse.json(
      { ok: true, id: inv.id, invoiceNumber: inv.invoice_number },
      { status: 201 }
    );
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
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
      action?: "record_payment" | "issue" | "cancel" | "duplicate";
      amount?: number;
      paymentMethod?: string;
      paymentDate?: string;
      referenceNumber?: string;
      idempotencyKey?: string;
      isAdvance?: boolean;
      notes?: string;
    } | null;

    if (!body?.id || !body?.action) {
      return NextResponse.json({ ok: false, message: "Missing id or action." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    if (body.action === "record_payment") {
      const { data, error } = await supabase.rpc("record_invoice_payment", {
        p_invoice_id: body.id,
        p_amount: Number(body.amount || 0),
        p_payment_method: body.paymentMethod || "UPI",
        p_payment_date: body.paymentDate || new Date().toISOString().slice(0, 10),
        p_reference_number: body.referenceNumber || null,
        p_idempotency_key: body.idempotencyKey || null,
        p_is_advance: Boolean(body.isAdvance),
        p_notes: body.notes || null,
        p_actor_id: session.userId,
      });

      if (error) {
        const isDuplicate = error.message.toLowerCase().includes("duplicate");
        return NextResponse.json(
          { ok: false, message: error.message },
          { status: isDuplicate ? 409 : 400 }
        );
      }

      await supabase.from("audit_logs").insert({
        actor_id: session.userId,
        action: "INVOICE_PAYMENT_RECORDED",
        entity_type: "invoices",
        entity_id: body.id,
        metadata: { amount: body.amount, method: body.paymentMethod },
      });

      return NextResponse.json({ ok: true, payment: data });
    }

    if (body.action === "issue" || body.action === "cancel") {
      const status = body.action === "issue" ? "ISSUED" : "CANCELLED";
      const { error } = await supabase
        .from("invoices")
        .update({ status, updated_by: session.userId })
        .eq("id", body.id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }

    if (body.action === "duplicate") {
      const { data: src } = await supabase
        .from("invoices")
        .select("*, invoice_line_items(*)")
        .eq("id", body.id)
        .single();
      if (!src) return NextResponse.json({ ok: false, message: "Not found" }, { status: 404 });

      const { count } = await supabase
        .from("invoices")
        .select("*", { count: "exact", head: true });
      const nextNum = `BEIBAC-${new Date().getFullYear()}-${String((count ?? 0) + 1).padStart(4, "0")}`;

      const { data: dup, error } = await supabase
        .from("invoices")
        .insert({
          invoice_number: nextNum,
          contact_id: src.contact_id,
          customer_name: src.customer_name,
          customer_email: src.customer_email,
          customer_address: src.customer_address,
          project_id: src.project_id,
          event_id: src.event_id,
          status: "DRAFT",
          issue_date: new Date().toISOString().slice(0, 10),
          subtotal: src.subtotal,
          discount_amount: src.discount_amount,
          tax_enabled: src.tax_enabled,
          tax_rate: src.tax_rate,
          tax_amount: src.tax_amount,
          total_amount: src.total_amount,
          paid_amount: 0,
          balance_due: src.total_amount,
          notes: src.notes,
          terms: src.terms,
          created_by: session.userId,
        })
        .select("id, invoice_number")
        .single();
      if (error) throw error;

      const items = (src.invoice_line_items as Array<{
        description: string;
        quantity: number;
        unit_price: number;
        line_total: number;
        sort_order: number;
      }>) ?? [];

      if (items.length > 0) {
        await supabase.from("invoice_line_items").insert(
          items.map((it) => ({
            invoice_id: dup.id,
            description: it.description,
            quantity: it.quantity,
            unit_price: it.unit_price,
            line_total: it.line_total,
            sort_order: it.sort_order,
          }))
        );
      }

      return NextResponse.json({ ok: true, id: dup.id, invoiceNumber: dup.invoice_number });
    }

    return NextResponse.json({ ok: false, message: "Unsupported action" }, { status: 400 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
