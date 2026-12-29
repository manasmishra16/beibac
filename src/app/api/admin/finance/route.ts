import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";
import { fromPaise, toPaise } from "@/lib/finance/money";

const ledgerEntrySchema = z.object({
  id: z.string().uuid().optional(),
  kind: z.enum(["INCOME", "EXPENSE"]),
  date: z.string().min(8),
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().min(2).max(500),
  amount: z.number().positive("Amount must be greater than zero."),
  paymentMethod: z.enum(["CASH", "UPI", "BANK_TRANSFER", "CARD", "OTHER"]).default("UPI"),
  paymentStatus: z.enum(["PAID", "PENDING", "PARTIAL", "REVERSED"]).default("PAID"),
  counterparty: z.string().trim().max(160).optional().default(""),
  contactId: z.string().uuid().nullable().optional(),
  supplierId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
  eventId: z.string().uuid().nullable().optional(),
  referenceNumber: z.string().trim().max(120).optional().default(""),
  isRecurring: z.boolean().optional().default(false),
  recurrenceRule: z.string().trim().max(60).optional().default(""),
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

    const [revRes, expRes, invRes, supPurchRes, projRes, evtRes] = await Promise.all([
      supabase
        .from("revenue_entries")
        .select("*, projects(title), events(title)")
        .is("deleted_at", null)
        .order("received_on", { ascending: false }),
      supabase
        .from("expenses")
        .select("*, projects(title), events(title), suppliers(name)")
        .is("deleted_at", null)
        .order("incurred_on", { ascending: false }),
      supabase
        .from("invoices")
        .select("id, invoice_number, status, total_amount, paid_amount, balance_due, due_date")
        .is("deleted_at", null),
      supabase
        .from("supplier_purchases")
        .select("id, amount, status, record_type")
        .eq("record_type", "PURCHASE")
        .neq("status", "PAID")
        .neq("status", "CANCELLED"),
      supabase.from("projects").select("id, title").is("deleted_at", null).order("title"),
      supabase.from("events").select("id, title").is("deleted_at", null).order("event_date", { ascending: false }),
    ]);

    const revenues = revRes.data ?? [];
    const expenses = expRes.data ?? [];
    const invoices = invRes.data ?? [];

    // Exact decimal paise calculations (never double-counting reversed entries)
    const totalIncomePaise = revenues
      .filter((r) => r.payment_status === "PAID")
      .reduce((acc, r) => acc + toPaise(r.amount), 0);

    const totalExpensesPaise = expenses
      .filter((e) => e.payment_status === "PAID")
      .reduce((acc, e) => acc + toPaise(e.amount), 0);

    const invoicedRevenuePaise = invoices
      .filter((i) => i.status !== "DRAFT" && i.status !== "CANCELLED")
      .reduce((acc, i) => acc + toPaise(i.total_amount), 0);

    const receivablesPaise = invoices
      .filter((i) => i.status !== "DRAFT" && i.status !== "CANCELLED" && i.status !== "PAID")
      .reduce((acc, i) => acc + toPaise(i.balance_due), 0);

    const pendingExpensesPaise = expenses
      .filter((e) => e.payment_status === "PENDING" || e.payment_status === "PARTIAL")
      .reduce((acc, e) => acc + toPaise(e.amount), 0);

    const supplierPayablesPaise = (supPurchRes.data ?? []).reduce(
      (acc, p) => acc + toPaise(p.amount),
      0
    );

    const payablesPaise = pendingExpensesPaise + supplierPayablesPaise;

    const unifiedLedger = [
      ...revenues.map((r) => ({
        id: r.id,
        transactionRef: r.transaction_ref || `INC-${r.id.slice(0, 6).toUpperCase()}`,
        kind: "INCOME" as const,
        date: r.received_on,
        category: r.category,
        description: r.notes || r.source,
        counterparty: r.source,
        amount: Number(r.amount),
        paymentMethod: r.payment_method || "BANK_TRANSFER",
        paymentStatus: r.payment_status || "PAID",
        referenceNumber: r.reference_number || "",
        projectId: r.project_id,
        projectTitle: (r.projects as { title?: string } | null)?.title ?? null,
        eventId: r.event_id,
        eventTitle: (r.events as { title?: string } | null)?.title ?? null,
        invoiceId: r.invoice_id,
        isRecurring: false,
      })),
      ...expenses.map((e) => ({
        id: e.id,
        transactionRef: e.transaction_ref || `EXP-${e.id.slice(0, 6).toUpperCase()}`,
        kind: "EXPENSE" as const,
        date: e.incurred_on,
        category: e.category,
        description: e.title,
        counterparty: (e.suppliers as { name?: string } | null)?.name || "Direct Vendor",
        amount: Number(e.amount),
        paymentMethod: e.payment_method || "UPI",
        paymentStatus: e.payment_status || "PAID",
        referenceNumber: e.reference_number || "",
        projectId: e.project_id,
        projectTitle: (e.projects as { title?: string } | null)?.title ?? null,
        eventId: e.event_id,
        eventTitle: (e.events as { title?: string } | null)?.title ?? null,
        invoiceId: null,
        isRecurring: Boolean(e.is_recurring),
      })),
    ].sort((a, b) => (a.date < b.date ? 1 : -1));

    return NextResponse.json({
      ok: true,
      summary: {
        totalIncome: fromPaise(totalIncomePaise),
        totalExpenses: fromPaise(totalExpensesPaise),
        netCashFlow: fromPaise(totalIncomePaise - totalExpensesPaise),
        invoicedRevenue: fromPaise(invoicedRevenuePaise),
        outstandingReceivables: fromPaise(receivablesPaise),
        outstandingPayables: fromPaise(payablesPaise),
      },
      ledger: unifiedLedger,
      projects: projRes.data ?? [],
      events: evtRes.data ?? [],
    });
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
    const parsed = ledgerEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Invalid transaction." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const txRef = `${d.kind === "INCOME" ? "INC" : "EXP"}-${new Date().getFullYear()}-${Date.now()
      .toString(36)
      .toUpperCase()
      .slice(-5)}`;

    let savedId = d.id;

    if (d.kind === "INCOME") {
      const payload = {
        source: d.counterparty || d.description,
        category: d.category,
        amount: fromPaise(toPaise(d.amount)),
        received_on: d.date,
        payment_method: d.paymentMethod,
        payment_status: d.paymentStatus,
        reference_number: d.referenceNumber || null,
        project_id: d.projectId || null,
        event_id: d.eventId || null,
        contact_id: d.contactId || null,
        notes: d.description + (d.notes ? ` — ${d.notes}` : ""),
      };

      if (d.id) {
        const { error } = await supabase.from("revenue_entries").update(payload).eq("id", d.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("revenue_entries")
          .insert({ ...payload, transaction_ref: txRef, created_by: session.userId })
          .select("id")
          .single();
        if (error) throw error;
        savedId = data.id;
      }
    } else {
      const payload = {
        title: d.description,
        category: d.category,
        amount: fromPaise(toPaise(d.amount)),
        incurred_on: d.date,
        payment_method: d.paymentMethod,
        payment_status: d.paymentStatus,
        reference_number: d.referenceNumber || null,
        project_id: d.projectId || null,
        event_id: d.eventId || null,
        supplier_id: d.supplierId || null,
        contact_id: d.contactId || null,
        is_recurring: d.isRecurring,
        recurrence_rule: d.recurrenceRule || null,
        notes: d.notes || null,
      };

      if (d.id) {
        const { error } = await supabase.from("expenses").update(payload).eq("id", d.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("expenses")
          .insert({ ...payload, transaction_ref: txRef, created_by: session.userId })
          .select("id")
          .single();
        if (error) throw error;
        savedId = data.id;
      }
    }

    await Promise.all([
      supabase.from("audit_logs").insert({
        actor_id: session.userId,
        action: d.id ? `FINANCE_${d.kind}_UPDATED` : `FINANCE_${d.kind}_CREATED`,
        entity_type: d.kind === "INCOME" ? "revenue_entries" : "expenses",
        entity_id: savedId,
        metadata: { amount: d.amount, category: d.category, method: d.paymentMethod },
      }),
      supabase.from("activity_logs").insert({
        actor_id: session.userId,
        summary: `Recorded ${d.kind.toLowerCase()} "${d.description}" (₹${d.amount})`,
        entity_type: "finance",
        entity_id: savedId,
      }),
    ]);

    return NextResponse.json({ ok: true, id: savedId }, { status: d.id ? 200 : 201 });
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
      kind?: "INCOME" | "EXPENSE";
      action?: "reverse" | "mark_paid";
    } | null;

    if (!body?.id || !body?.kind || !body?.action) {
      return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const table = body.kind === "INCOME" ? "revenue_entries" : "expenses";
    const nextStatus = body.action === "reverse" ? "REVERSED" : "PAID";

    const { error } = await supabase
      .from(table)
      .update({ payment_status: nextStatus })
      .eq("id", body.id);
    if (error) throw error;

    await supabase.from("audit_logs").insert({
      actor_id: session.userId,
      action: `FINANCE_${body.action.toUpperCase()}`,
      entity_type: table,
      entity_id: body.id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
