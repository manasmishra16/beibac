"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatINR,
  fromPaise,
  getIndianFinancialYearBounds,
  toPaise,
} from "@/lib/finance/money";
import {
  downloadBrandedReportPdf,
  exportRowsToCsv,
  exportRowsToExcel,
} from "@/lib/finance/exports";

interface AnalyticsPayload {
  revenues: {
    id: string;
    source: string;
    category: string;
    amount: number;
    received_on: string;
    payment_status: string;
    event_id: string | null;
  }[];
  expenses: {
    id: string;
    title: string;
    category: string;
    amount: number;
    incurred_on: string;
    payment_status: string;
    event_id: string | null;
  }[];
  invoices: {
    id: string;
    invoice_number: string;
    customer_name: string;
    status: string;
    issue_date: string;
    due_date: string | null;
    total_amount: number;
    paid_amount: number;
    balance_due: number;
  }[];
  contacts: {
    id: string;
    full_name: string;
    organisation: string | null;
    contact_category: string;
    city: string | null;
    state: string | null;
    source: string | null;
    created_at: string;
  }[];
  enquiries: {
    id: string;
    type: string;
    crm_status: string;
    created_at: string;
  }[];
  partners: {
    id: string;
    name: string;
    partner_type: string;
    pipeline_stage: string;
    expected_value: number | null;
    city: string | null;
    visibility: string;
    created_at: string;
  }[];
  events: {
    id: string;
    title: string;
    event_date: string | null;
    location: string;
    lifecycle: string;
  }[];
  suppliers: {
    id: string;
    name: string;
    supplier_type: string;
    outstanding_balance: number;
  }[];
  products?: { id: string; title: string; category: string; price_amount: number | null }[];
  variants?: { id: string; product_id: string; available_stock: number; sold_stock: number; returned_stock: number; unit_price: number | null }[];
  orders?: { id: string; status: string; total_amount: number; created_at: string; delivered_at: string | null }[];
  orderItems?: { id: string; title: string; quantity: number; returned_quantity: number; line_total: number }[];
  batches?: { id: string; stage: string; planned_quantity: number; completed_quantity: number }[];
  productFeedback?: { id: string; satisfaction_rating: number }[];
}

const COLORS = ["#682D40", "#C6A66B", "#81947D", "#4A202E", "#8C7040", "#5F6F5C"];

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-52 flex flex-col items-center justify-center text-center border border-dashed border-[var(--admin-border)] p-4">
      <BarChart3 className="w-5 h-5 text-[var(--admin-text-muted)] mb-1.5" aria-hidden="true" />
      <p className="text-xs text-[var(--admin-text-muted)] max-w-xs">{message}</p>
    </div>
  );
}

export function BusinessAnalyticsClient() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fyFilter, setFyFilter] = useState<"ALL" | "2025" | "2026">("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/analytics");
      const json = (await res.json()) as AnalyticsPayload & { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setError(json.message || "Unable to load business analytics.");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while loading analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const dateBounds = useMemo(() => {
    if (fyFilter === "2025") {
      const b = getIndianFinancialYearBounds(2025);
      return { start: b.startISO, end: b.endISO };
    }
    if (fyFilter === "2026") {
      const b = getIndianFinancialYearBounds(2026);
      return { start: b.startISO, end: b.endISO };
    }
    return { start: fromDate || "1900-01-01", end: toDate || "2999-12-31" };
  }, [fyFilter, fromDate, toDate]);

  const inRange = useCallback(
    (isoDate: string | null | undefined) => {
      if (!isoDate) return true;
      const d = isoDate.slice(0, 10);
      return d >= dateBounds.start && d <= dateBounds.end;
    },
    [dateBounds]
  );

  // Filtered datasets
  const revenues = useMemo(
    () =>
      (data?.revenues ?? []).filter(
        (r) => r.payment_status === "PAID" && inRange(r.received_on)
      ),
    [data, inRange]
  );
  const expenses = useMemo(
    () =>
      (data?.expenses ?? []).filter(
        (e) => e.payment_status === "PAID" && inRange(e.incurred_on)
      ),
    [data, inRange]
  );
  const invoices = useMemo(
    () => (data?.invoices ?? []).filter((i) => inRange(i.issue_date)),
    [data, inRange]
  );
  const contacts = useMemo(
    () => (data?.contacts ?? []).filter((c) => inRange(c.created_at)),
    [data, inRange]
  );
  const enquiries = useMemo(
    () => (data?.enquiries ?? []).filter((e) => inRange(e.created_at)),
    [data, inRange]
  );
  const partners = useMemo(() => data?.partners ?? [], [data]);
  const events = useMemo(() => data?.events ?? [], [data]);
  const suppliers = useMemo(() => data?.suppliers ?? [], [data]);

  // 1-3 & 10: Monthly Revenue, Income vs Expenditure, Cash Flow, Business Growth
  const monthlySeries = useMemo(() => {
    const map = new Map<string, { month: string; incomePaise: number; expensePaise: number }>();
    revenues.forEach((r) => {
      const m = r.received_on.slice(0, 7);
      const cur = map.get(m) ?? { month: m, incomePaise: 0, expensePaise: 0 };
      cur.incomePaise += toPaise(r.amount);
      map.set(m, cur);
    });
    expenses.forEach((e) => {
      const m = e.incurred_on.slice(0, 7);
      const cur = map.get(m) ?? { month: m, incomePaise: 0, expensePaise: 0 };
      cur.expensePaise += toPaise(e.amount);
      map.set(m, cur);
    });
    const sorted = Array.from(map.values()).sort((a, b) =>
      a.month < b.month ? -1 : 1
    );
    return sorted.reduce<
      {
        month: string;
        revenue: number;
        expense: number;
        netCashFlow: number;
        cumulativeCash: number;
      }[]
    >((acc, row) => {
      const netPaise = row.incomePaise - row.expensePaise;
      const prevCumPaise =
        acc.length > 0 ? toPaise(acc[acc.length - 1].cumulativeCash) : 0;
      const nextCumPaise = prevCumPaise + netPaise;
      acc.push({
        month: row.month,
        revenue: fromPaise(row.incomePaise),
        expense: fromPaise(row.expensePaise),
        netCashFlow: fromPaise(netPaise),
        cumulativeCash: fromPaise(nextCumPaise),
      });
      return acc;
    }, []);
  }, [revenues, expenses]);

  // 4: Expense Distribution
  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => {
      map.set(e.category, fromPaise(toPaise(map.get(e.category) ?? 0) + toPaise(e.amount)));
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [expenses]);

  // 5: Customer Acquisition by Month
  const customerGrowth = useMemo(() => {
    const map = new Map<string, number>();
    contacts.forEach((c) => {
      const m = c.created_at.slice(0, 7);
      map.set(m, (map.get(m) ?? 0) + 1);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([month, count]) => ({ month, count }));
  }, [contacts]);

  // 6: Enquiry Conversion Funnel
  const enquiryStatusDist = useMemo(() => {
    const map = new Map<string, number>();
    enquiries.forEach((e) => {
      const st = e.crm_status || "NEW";
      map.set(st, (map.get(st) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([status, count]) => ({ status, count }));
  }, [enquiries]);

  // 7: Partnership Pipeline
  const pipelineDist = useMemo(() => {
    const map = new Map<string, number>();
    partners.forEach((p) => {
      const st = (p.pipeline_stage || "NEW_OPPORTUNITY").replace(/_/g, " ");
      map.set(st, (map.get(st) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([stage, count]) => ({ stage, count }));
  }, [partners]);

  // 8: Event Financial Performance
  const eventPerf = useMemo(() => {
    return events
      .map((ev) => {
        const rev = fromPaise(
          revenues
            .filter((r) => r.event_id === ev.id)
            .reduce((a, r) => a + toPaise(r.amount), 0)
        );
        const exp = fromPaise(
          expenses
            .filter((e) => e.event_id === ev.id)
            .reduce((a, e) => a + toPaise(e.amount), 0)
        );
        return { event: ev.title.slice(0, 22), revenue: rev, expense: exp };
      })
      .filter((e) => e.revenue > 0 || e.expense > 0);
  }, [events, revenues, expenses]);

  // 9: Outstanding Payments Breakdown
  const outstandingBreakdown = useMemo(() => {
    const receivables = fromPaise(
      invoices
        .filter((i) => i.status !== "DRAFT" && i.status !== "CANCELLED" && i.status !== "PAID")
        .reduce((a, i) => a + toPaise(i.balance_due), 0)
    );
    const supplierPayables = fromPaise(
      suppliers.reduce((a, s) => a + toPaise(s.outstanding_balance || 0), 0)
    );
    return [
      { label: "Invoice Receivables", amount: receivables },
      { label: "Supplier Payables", amount: supplierPayables },
    ].filter((x) => x.amount > 0);
  }, [invoices, suppliers]);

  // Phase 6: Real Product, Inventory & Manufacturing Performance KPIs
  const productPerf = useMemo(() => {
    const vars = data?.variants ?? [];
    const ords = data?.orders ?? [];
    const items = data?.orderItems ?? [];
    const batches = data?.batches ?? [];
    const fbs = data?.productFeedback ?? [];

    const inventoryValuation = fromPaise(
      vars.reduce(
        (acc, v) => acc + Math.round(Number(v.available_stock || 0) * toPaise(v.unit_price || 0)),
        0
      )
    );
    const totalSoldQty = items.reduce((a, i) => a + Number(i.quantity || 0), 0);
    const totalReturnedQty = items.reduce((a, i) => a + Number(i.returned_quantity || 0), 0);
    const returnRate =
      totalSoldQty > 0 ? Number(((totalReturnedQty / totalSoldQty) * 100).toFixed(1)) : 0;

    const completedBatches = batches.filter((b) => b.stage === "COMPLETED").length;
    const prodCompletionRate =
      batches.length > 0 ? Number(((completedBatches / batches.length) * 100).toFixed(1)) : 0;

    const delivered = ords.filter((o) => o.delivered_at);
    const avgFulfilmentDays =
      delivered.length > 0
        ? Number(
            (
              delivered.reduce(
                (a, o) =>
                  a +
                  Math.max(
                    0,
                    (new Date(o.delivered_at!).getTime() - new Date(o.created_at).getTime()) /
                      86400000
                  ),
                0
              ) / delivered.length
            ).toFixed(1)
          )
        : null;

    const avgSatisfaction =
      fbs.length > 0
        ? Number(
            (fbs.reduce((a, f) => a + Number(f.satisfaction_rating || 0), 0) / fbs.length).toFixed(1)
          )
        : null;

    return {
      inventoryValuation,
      totalSoldQty,
      returnRate,
      prodCompletionRate,
      avgFulfilmentDays,
      avgSatisfaction,
    };
  }, [data]);

  // Report Generator Handlers (7 Reports in PDF, Excel, CSV)
  const buildReport = (
    reportKey:
      | "monthly"
      | "annual"
      | "income_expense"
      | "event_financial"
      | "customer"
      | "partnership"
      | "outstanding",
    format: "pdf" | "xlsx" | "csv"
  ) => {
    const stamp = new Date().toISOString().slice(0, 10);
    let title = "";
    let columns: string[] = [];
    let rows: Record<string, unknown>[] = [];

    if (reportKey === "monthly" || reportKey === "annual") {
      title = reportKey === "monthly" ? "Monthly Business Report" : "Annual Business Report";
      columns = ["Month", "Revenue (INR)", "Expenses (INR)", "Net Cash Flow (INR)", "Cumulative (INR)"];
      rows = monthlySeries.map((m) => ({
        Month: m.month,
        "Revenue (INR)": m.revenue,
        "Expenses (INR)": m.expense,
        "Net Cash Flow (INR)": m.netCashFlow,
        "Cumulative (INR)": m.cumulativeCash,
      }));
    } else if (reportKey === "income_expense") {
      title = "Income & Expense Statement";
      columns = ["Date", "Type", "Category", "Description", "Amount (INR)"];
      rows = [
        ...revenues.map((r) => ({
          Date: r.received_on,
          Type: "INCOME",
          Category: r.category,
          Description: r.source,
          "Amount (INR)": Number(r.amount),
        })),
        ...expenses.map((e) => ({
          Date: e.incurred_on,
          Type: "EXPENSE",
          Category: e.category,
          Description: e.title,
          "Amount (INR)": Number(e.amount),
        })),
      ];
    } else if (reportKey === "event_financial") {
      title = "Event Financial Report";
      columns = ["Event", "Revenue (INR)", "Expense (INR)", "Net (INR)"];
      rows = eventPerf.map((e) => ({
        Event: e.event,
        "Revenue (INR)": e.revenue,
        "Expense (INR)": e.expense,
        "Net (INR)": Number((e.revenue - e.expense).toFixed(2)),
      }));
    } else if (reportKey === "customer") {
      title = "Customer & CRM Directory Report";
      columns = ["Name", "Organisation", "Category", "City", "Source"];
      rows = contacts.map((c) => ({
        Name: c.full_name,
        Organisation: c.organisation || "",
        Category: c.contact_category,
        City: c.city || "",
        Source: c.source || "",
      }));
    } else if (reportKey === "partnership") {
      title = "Partnership Pipeline Report";
      columns = ["Partner", "Type", "Stage", "Expected Value (INR)", "Visibility"];
      rows = partners.map((p) => ({
        Partner: p.name,
        Type: p.partner_type,
        Stage: p.pipeline_stage,
        "Expected Value (INR)": p.expected_value ?? 0,
        Visibility: p.visibility,
      }));
    } else {
      title = "Outstanding Payments Report";
      columns = ["Reference", "Counterparty", "Type", "Due Date", "Balance (INR)"];
      rows = [
        ...invoices
          .filter((i) => Number(i.balance_due) > 0 && i.status !== "CANCELLED")
          .map((i) => ({
            Reference: i.invoice_number,
            Counterparty: i.customer_name,
            Type: "Receivable (Invoice)",
            "Due Date": i.due_date || "—",
            "Balance (INR)": Number(i.balance_due),
          })),
        ...suppliers
          .filter((s) => Number(s.outstanding_balance) > 0)
          .map((s) => ({
            Reference: s.supplier_type,
            Counterparty: s.name,
            Type: "Payable (Supplier)",
            "Due Date": "—",
            "Balance (INR)": Number(s.outstanding_balance),
          })),
      ];
    }

    const filename = `beibac-${reportKey}-report-${stamp}`;
    if (format === "pdf") {
      downloadBrandedReportPdf({
        title,
        subtitle: `Filter: ${fyFilter === "ALL" ? "All Records" : `FY ${fyFilter}-${Number(fyFilter) + 1}`} · Live Supabase Data`,
        columns,
        rows: rows.map((r) => columns.map((c) => String(r[c] ?? ""))),
        filename,
      });
    } else if (format === "xlsx") {
      exportRowsToExcel(rows.length > 0 ? rows : [{ Notice: "No records in selected range" }], title, filename);
    } else {
      exportRowsToCsv(rows.length > 0 ? rows : [{ Notice: "No records in selected range" }], filename);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Live PostgreSQL Business Intelligence
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">
            Business Analytics &amp; Reports
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Every metric and chart is calculated directly from live verified Supabase records. Zero synthetic trends or estimates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filter by Indian Financial Year"
            value={fyFilter}
            onChange={(e) => setFyFilter(e.target.value as "ALL" | "2025" | "2026")}
            className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
          >
            <option value="ALL">All Time / Custom</option>
            <option value="2025">FY 2025–26 (Apr–Mar)</option>
            <option value="2026">FY 2026–27 (Apr–Mar)</option>
          </select>
          {fyFilter === "ALL" && (
            <>
              <input
                type="date"
                aria-label="Analytics start date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
              />
              <input
                type="date"
                aria-label="Analytics end date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
              />
            </>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 border border-red-400/50 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Phase 6: Product, Inventory & Manufacturing Performance Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Inventory Valuation", val: formatINR(productPerf.inventoryValuation) },
          { label: "Units Sold", val: String(productPerf.totalSoldQty) },
          { label: "Return Rate", val: `${productPerf.returnRate}%` },
          { label: "Batch Completion", val: `${productPerf.prodCompletionRate}%` },
          {
            label: "Avg Fulfilment",
            val: productPerf.avgFulfilmentDays !== null ? `${productPerf.avgFulfilmentDays}d` : "—",
          },
          {
            label: "Customer Rating",
            val: productPerf.avgSatisfaction !== null ? `${productPerf.avgSatisfaction} / 5` : "—",
          },
        ].map((k) => (
          <div key={k.label} className="admin-card p-3.5 space-y-1">
            <p className="text-[0.62rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">{k.label}</p>
            <p className="font-serif text-xl">{loading ? "—" : k.val}</p>
          </div>
        ))}
      </div>

      {/* 7 Branded Business Reports Generator */}
      <div className="admin-card p-5 space-y-4">
        <div>
          <h2 className="font-serif text-lg">Business Report Generator</h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Download branded BEIBAC PDF, Excel (.xlsx), or CSV reports scoped to the active date filter.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 text-xs">
          {(
            [
              { key: "monthly", label: "Monthly Business Report" },
              { key: "annual", label: "Annual Business Report" },
              { key: "income_expense", label: "Income & Expense Statement" },
              { key: "event_financial", label: "Event Financial Report" },
              { key: "customer", label: "Customer & CRM Report" },
              { key: "partnership", label: "Partnership Pipeline Report" },
              { key: "outstanding", label: "Outstanding Payment Report" },
            ] as const
          ).map((rep) => (
            <div key={rep.key} className="admin-surface-alt p-3.5 space-y-2.5">
              <p className="font-medium">{rep.label}</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => buildReport(rep.key, "pdf")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-burgundy text-ivory text-[0.68rem] cursor-pointer"
                >
                  <FileText className="w-3 h-3" aria-hidden="true" />
                  PDF
                </button>
                <button
                  type="button"
                  onClick={() => buildReport(rep.key, "xlsx")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--admin-border-strong)] text-[0.68rem] cursor-pointer"
                >
                  <FileSpreadsheet className="w-3 h-3" aria-hidden="true" />
                  Excel
                </button>
                <button
                  type="button"
                  onClick={() => buildReport(rep.key, "csv")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--admin-border-strong)] text-[0.68rem] cursor-pointer"
                >
                  <Download className="w-3 h-3" aria-hidden="true" />
                  CSV
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 10 Interactive Recharts Visualisations */}
      {loading ? (
        <div className="admin-card p-10 text-center text-xs text-[var(--admin-text-muted)]">
          Calculating live metrics from Supabase...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Monthly Revenue */}
          <div className="admin-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg">1. Monthly Revenue</h2>
                <p className="text-[0.68rem] text-[var(--admin-text-muted)]">Confirmed paid income by calendar month (INR)</p>
              </div>
              <Link href="/admin/finance" className="text-[0.68rem] underline text-[var(--admin-accent)]">Drill down</Link>
            </div>
            {monthlySeries.length === 0 ? (
              <EmptyChart message="No paid revenue entries recorded in this period." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                    <Bar dataKey="revenue" name="Revenue" fill="#81947D" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 2. Income vs Expenditure */}
          <div className="admin-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg">2. Income vs Expenditure</h2>
                <p className="text-[0.68rem] text-[var(--admin-text-muted)]">Paid income compared against paid expenses</p>
              </div>
              <Link href="/admin/finance" className="text-[0.68rem] underline text-[var(--admin-accent)]">Ledger</Link>
            </div>
            {monthlySeries.length === 0 ? (
              <EmptyChart message="Record income or expenses to compare monthly performance." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                    <Bar dataKey="revenue" name="Income" fill="#81947D" />
                    <Bar dataKey="expense" name="Expense" fill="#682D40" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 3. Cash Flow Trend */}
          <div className="admin-card p-5 space-y-3">
            <h2 className="font-serif text-lg">3. Net Cash Flow Trend</h2>
            <p className="text-[0.68rem] text-[var(--admin-text-muted)]">Monthly net cash movement (Paid Income − Paid Expenses)</p>
            {monthlySeries.length === 0 ? (
              <EmptyChart message="No cash flow data in this range." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                    <Area type="monotone" dataKey="netCashFlow" name="Net Cash Flow" stroke="#682D40" fill="#682D40" fillOpacity={0.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 4. Expense Distribution */}
          <div className="admin-card p-5 space-y-3">
            <h2 className="font-serif text-lg">4. Expense Distribution</h2>
            <p className="text-[0.68rem] text-[var(--admin-text-muted)]">Paid expenses grouped by operational category</p>
            {expenseByCategory.length === 0 ? (
              <EmptyChart message="No categorised expenses in this period." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={expenseByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75}>
                      {expenseByCategory.map((c, idx) => (
                        <Cell key={c.name} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 5. Customer Acquisition */}
          <div className="admin-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg">5. Customer &amp; Contact Acquisition</h2>
                <p className="text-[0.68rem] text-[var(--admin-text-muted)]">New non-duplicate CRM contacts added per month</p>
              </div>
              <Link href="/admin/contacts" className="text-[0.68rem] underline text-[var(--admin-accent)]">CRM</Link>
            </div>
            {customerGrowth.length === 0 ? (
              <EmptyChart message="No CRM contacts recorded in this period." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={customerGrowth}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" name="New Contacts" stroke="#C6A66B" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 6. Enquiry Conversion */}
          <div className="admin-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg">6. Enquiry Conversion Breakdown</h2>
                <p className="text-[0.68rem] text-[var(--admin-text-muted)]">Live enquiry counts across workflow statuses</p>
              </div>
              <Link href="/admin/enquiries" className="text-[0.68rem] underline text-[var(--admin-accent)]">Inbox</Link>
            </div>
            {enquiryStatusDist.length === 0 ? (
              <EmptyChart message="No public enquiries received in this period." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={enquiryStatusDist}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Enquiries" fill="#682D40" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 7. Partnership Pipeline */}
          <div className="admin-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg">7. Partnership Pipeline</h2>
                <p className="text-[0.68rem] text-[var(--admin-text-muted)]">Active partnerships distributed across 9 pipeline stages</p>
              </div>
              <Link href="/admin/collaborations" className="text-[0.68rem] underline text-[var(--admin-accent)]">Pipeline</Link>
            </div>
            {pipelineDist.length === 0 ? (
              <EmptyChart message="No partnerships in pipeline yet." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pipelineDist}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="stage" tick={{ fontSize: 9 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Partners" fill="#C6A66B" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 8. Event Financial Performance */}
          <div className="admin-card p-5 space-y-3">
            <h2 className="font-serif text-lg">8. Event Financial Performance</h2>
            <p className="text-[0.68rem] text-[var(--admin-text-muted)]">Linked revenue and expenses per exhibition or event</p>
            {eventPerf.length === 0 ? (
              <EmptyChart message="Link income or expense transactions to an event to track event ROI." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eventPerf}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="event" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                    <Bar dataKey="revenue" name="Revenue" fill="#81947D" />
                    <Bar dataKey="expense" name="Expense" fill="#682D40" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 9. Outstanding Payments */}
          <div className="admin-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg">9. Outstanding Receivables vs Payables</h2>
                <p className="text-[0.68rem] text-[var(--admin-text-muted)]">Unpaid invoice balances compared against supplier payables</p>
              </div>
              <Link href="/admin/invoices" className="text-[0.68rem] underline text-[var(--admin-accent)]">Invoices</Link>
            </div>
            {outstandingBreakdown.length === 0 ? (
              <EmptyChart message="No outstanding receivables or supplier payables." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={outstandingBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                    <Bar dataKey="amount" name="Amount (INR)" fill="#682D40" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 10. Cumulative Business Growth */}
          <div className="admin-card p-5 space-y-3">
            <h2 className="font-serif text-lg">10. Cumulative Net Position</h2>
            <p className="text-[0.68rem] text-[var(--admin-text-muted)]">Running cumulative net cash balance across recorded months</p>
            {monthlySeries.length === 0 ? (
              <EmptyChart message="Insufficient ledger history to plot cumulative growth." />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                    <Line type="monotone" dataKey="cumulativeCash" name="Cumulative Net (INR)" stroke="#81947D" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
