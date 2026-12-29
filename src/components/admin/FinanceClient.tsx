"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  RotateCcw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR } from "@/lib/finance/money";
import {
  downloadBrandedReportPdf,
  exportRowsToCsv,
  exportRowsToExcel,
} from "@/lib/finance/exports";

interface LedgerEntry {
  id: string;
  transactionRef: string;
  kind: "INCOME" | "EXPENSE";
  date: string;
  category: string;
  description: string;
  counterparty: string;
  amount: number;
  paymentMethod: string;
  paymentStatus: string;
  referenceNumber: string;
  projectId: string | null;
  projectTitle: string | null;
  eventId: string | null;
  eventTitle: string | null;
  invoiceId: string | null;
  isRecurring: boolean;
}

interface FinanceSummary {
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  invoicedRevenue: number;
  outstandingReceivables: number;
  outstandingPayables: number;
}

const CHART_COLORS = ["#682D40", "#C6A66B", "#81947D", "#4A202E", "#8C7040", "#5F6F5C"];

export function FinanceClient() {
  const [summary, setSummary] = useState<FinanceSummary>({
    totalIncome: 0,
    totalExpenses: 0,
    netCashFlow: 0,
    invoicedRevenue: 0,
    outstandingReceivables: 0,
    outstandingPayables: 0,
  });
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([]);
  const [events, setEvents] = useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"ALL" | "INCOME" | "EXPENSE">("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    kind: "EXPENSE" as "INCOME" | "EXPENSE",
    date: new Date().toISOString().slice(0, 10),
    category: "Fabric & Materials",
    description: "",
    amount: "",
    paymentMethod: "UPI" as "CASH" | "UPI" | "BANK_TRANSFER" | "CARD" | "OTHER",
    paymentStatus: "PAID" as "PAID" | "PENDING" | "PARTIAL",
    counterparty: "",
    projectId: "",
    eventId: "",
    referenceNumber: "",
    isRecurring: false,
    recurrenceRule: "",
    notes: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/finance");
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        summary?: FinanceSummary;
        ledger?: LedgerEntry[];
        projects?: { id: string; title: string }[];
        events?: { id: string; title: string }[];
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Unable to load financial ledger.");
        return;
      }
      if (data.summary) setSummary(data.summary);
      setLedger(data.ledger ?? []);
      setProjects(data.projects ?? []);
      setEvents(data.events ?? []);
    } catch {
      setError("Network error while loading financial ledger.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(t);
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ledger.filter((row) => {
      if (kindFilter !== "ALL" && row.kind !== kindFilter) return false;
      if (statusFilter !== "ALL" && row.paymentStatus !== statusFilter) return false;
      if (methodFilter !== "ALL" && row.paymentMethod !== methodFilter) return false;
      if (fromDate && row.date < fromDate) return false;
      if (toDate && row.date > toDate) return false;
      if (q) {
        const hay = `${row.transactionRef} ${row.description} ${row.category} ${row.counterparty} ${row.referenceNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ledger, kindFilter, statusFilter, methodFilter, fromDate, toDate, search]);

  // Monthly chart data (non-reversed entries only)
  const monthlyData = useMemo(() => {
    const map = new Map<string, { month: string; income: number; expense: number }>();
    filtered
      .filter((r) => r.paymentStatus !== "REVERSED")
      .forEach((r) => {
        const key = r.date.slice(0, 7);
        const cur = map.get(key) ?? { month: key, income: 0, expense: 0 };
        if (r.kind === "INCOME") cur.income = Number((cur.income + r.amount).toFixed(2));
        else cur.expense = Number((cur.expense + r.amount).toFixed(2));
        map.set(key, cur);
      });
    return Array.from(map.values()).sort((a, b) => (a.month < b.month ? -1 : 1));
  }, [filtered]);

  // Category-wise expense breakdown
  const categoryExpenses = useMemo(() => {
    const map = new Map<string, number>();
    filtered
      .filter((r) => r.kind === "EXPENSE" && r.paymentStatus !== "REVERSED")
      .forEach((r) => {
        map.set(r.category, Number(((map.get(r.category) ?? 0) + r.amount).toFixed(2)));
      });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filtered]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(form.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid positive INR amount.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: form.kind,
          date: form.date,
          category: form.category,
          description: form.description,
          amount: numericAmount,
          paymentMethod: form.paymentMethod,
          paymentStatus: form.paymentStatus,
          counterparty: form.counterparty,
          projectId: form.projectId || null,
          eventId: form.eventId || null,
          referenceNumber: form.referenceNumber,
          isRecurring: form.isRecurring,
          recurrenceRule: form.recurrenceRule,
          notes: form.notes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Could not record transaction.");
        return;
      }
      setModalOpen(false);
      setForm({
        kind: "EXPENSE",
        date: new Date().toISOString().slice(0, 10),
        category: "Fabric & Materials",
        description: "",
        amount: "",
        paymentMethod: "UPI",
        paymentStatus: "PAID",
        counterparty: "",
        projectId: "",
        eventId: "",
        referenceNumber: "",
        isRecurring: false,
        recurrenceRule: "",
        notes: "",
      });
      setFeedback("Transaction recorded in the BEIBAC financial ledger.");
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusAction = async (
    entry: LedgerEntry,
    action: "reverse" | "mark_paid"
  ) => {
    if (
      action === "reverse" &&
      !window.confirm(
        `Mark ${entry.transactionRef} (${formatINR(entry.amount)}) as REVERSED? Reversed entries remain audited and are excluded from cash totals.`
      )
    ) {
      return;
    }
    const res = await fetch("/api/admin/finance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: entry.id, kind: entry.kind, action }),
    });
    if (res.ok) {
      setFeedback(
        action === "reverse"
          ? `Reversed ${entry.transactionRef} with audit trail.`
          : `Marked ${entry.transactionRef} as PAID.`
      );
      await loadData();
    }
  };

  const exportRows = () =>
    filtered.map((r) => ({
      "Transaction ID": r.transactionRef,
      Date: r.date,
      Type: r.kind,
      Category: r.category,
      Description: r.description,
      Counterparty: r.counterparty,
      "Amount (INR)": r.amount,
      "Payment Method": r.paymentMethod,
      Status: r.paymentStatus,
      Reference: r.referenceNumber,
      Project: r.projectTitle || "",
      Event: r.eventTitle || "",
    }));

  const handlePdfReport = () => {
    downloadBrandedReportPdf({
      title: "Income & Expense Statement",
      subtitle: `Net Cash Flow: ${formatINR(summary.netCashFlow)} · Income: ${formatINR(summary.totalIncome)} · Expenses: ${formatINR(summary.totalExpenses)}`,
      columns: ["Ref", "Date", "Type", "Category", "Description", "Method", "Status", "Amount (INR)"],
      rows: filtered.map((r) => [
        r.transactionRef,
        r.date,
        r.kind,
        r.category,
        r.description,
        r.paymentMethod,
        r.paymentStatus,
        formatINR(r.amount),
      ]),
      filename: `beibac-finance-statement-${new Date().toISOString().slice(0, 10)}`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Confidential Business Ledger · INR
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">
            Financial Management
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Exact paise-precision accounting. Event expenses, project costs, and invoice payments unify here without double-counting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/invoices"
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs hover:border-[var(--admin-accent)]"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Invoices</span>
          </Link>
          <button
            type="button"
            onClick={() => exportRowsToCsv(exportRows(), "beibac-finance-ledger")}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs hover:border-[var(--admin-accent)] disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportRowsToExcel(exportRows(), "Finance Ledger", "beibac-finance-ledger")}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs hover:border-[var(--admin-accent)] disabled:opacity-40 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={handlePdfReport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs hover:border-[var(--admin-accent)] disabled:opacity-40 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>PDF Statement</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Record Transaction</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 border border-red-400/50 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {feedback && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-sage shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* 6 Exact KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          {
            label: "Total Income (Paid)",
            value: formatINR(summary.totalIncome),
            note: "Confirmed cash received",
            accent: "text-[#3B5538] dark:text-[#A5BDA1]",
          },
          {
            label: "Total Expenses (Paid)",
            value: formatINR(summary.totalExpenses),
            note: "Settled expenditure",
            accent: "text-burgundy dark:text-[#DFC48E]",
          },
          {
            label: "Net Cash Flow",
            value: formatINR(summary.netCashFlow),
            note: "Paid Income − Paid Expenses",
            accent: summary.netCashFlow >= 0 ? "text-[#3B5538] dark:text-[#A5BDA1]" : "text-red-700 dark:text-red-300",
          },
          {
            label: "Invoiced Revenue",
            value: formatINR(summary.invoicedRevenue),
            note: "Issued / paid invoices",
            accent: "",
          },
          {
            label: "Outstanding Receivables",
            value: formatINR(summary.outstandingReceivables),
            note: "Unpaid invoice balances",
            accent: "text-[#7C4A03] dark:text-amber-300",
          },
          {
            label: "Outstanding Payables",
            value: formatINR(summary.outstandingPayables),
            note: "Pending expenses & suppliers",
            accent: "text-[#7C4A03] dark:text-amber-300",
          },
        ].map((kpi) => (
          <div key={kpi.label} className="admin-card p-4 space-y-1.5">
            <p className="text-[0.65rem] uppercase tracking-[0.16em] text-[var(--admin-text-muted)]">
              {kpi.label}
            </p>
            <p className={`font-serif text-xl sm:text-2xl ${kpi.accent}`}>
              {loading ? "—" : kpi.value}
            </p>
            <p className="text-[0.68rem] text-[var(--admin-text-muted)]">{kpi.note}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 admin-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif text-lg">Monthly Income vs Expenditure</h2>
              <p className="text-xs text-[var(--admin-text-muted)]">
                Actual non-reversed ledger totals grouped by month
              </p>
            </div>
          </div>
          {monthlyData.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-[var(--admin-border)] p-6">
              <Wallet className="w-6 h-6 text-[var(--admin-text-muted)] mb-2" aria-hidden="true" />
              <p className="text-xs text-[var(--admin-text-muted)]">
                No transactions recorded yet. Record an income or expense entry to view monthly financial trends.
              </p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                  <Bar dataKey="income" name="Income" fill="#81947D" />
                  <Bar dataKey="expense" name="Expense" fill="#682D40" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="admin-card p-5">
          <h2 className="font-serif text-lg">Category-wise Expenditure</h2>
          <p className="text-xs text-[var(--admin-text-muted)] mb-4">
            Distribution across expense categories
          </p>
          {categoryExpenses.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-center border border-dashed border-[var(--admin-border)] p-6">
              <p className="text-xs text-[var(--admin-text-muted)]">
                No expenses recorded in this filter range.
              </p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryExpenses}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={78}
                  >
                    {categoryExpenses.map((c, idx) => (
                      <Cell key={c.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Filters & Ledger Table */}
      <div className="admin-card p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ref, description, category, counterparty..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-transparent border border-[var(--admin-border-strong)] focus:outline-none focus:border-[var(--admin-accent)]"
            />
          </div>
          <select
            aria-label="Filter by transaction type"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as "ALL" | "INCOME" | "EXPENSE")}
            className="px-3 py-2 text-xs bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
          >
            <option value="ALL">All Types</option>
            <option value="INCOME">Income Only</option>
            <option value="EXPENSE">Expenses Only</option>
          </select>
          <select
            aria-label="Filter by payment method"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
          >
            <option value="ALL">All Methods</option>
            <option value="UPI">UPI</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="CASH">Cash</option>
            <option value="CARD">Card</option>
            <option value="OTHER">Other</option>
          </select>
          <select
            aria-label="Filter by payment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
            <option value="PARTIAL">Partial</option>
            <option value="REVERSED">Reversed</option>
          </select>
          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-2.5 py-2 text-xs bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
          />
          <input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-2.5 py-2 text-xs bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border-strong)] text-[0.66rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
                <th className="py-2.5 pr-3">Ref & Date</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Description & Category</th>
                <th className="py-2.5 px-3">Linked</th>
                <th className="py-2.5 px-3">Method & Status</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[var(--admin-text-muted)]">
                    Loading live financial ledger...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[var(--admin-text-muted)]">
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={`${row.kind}-${row.id}`} className="hover:bg-[var(--admin-accent-soft)]/40">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <p className="font-mono text-[0.7rem] font-medium">{row.transactionRef}</p>
                      <p className="text-[0.68rem] text-[var(--admin-text-muted)]">{row.date}</p>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[0.64rem] uppercase tracking-[0.1em] ${
                          row.kind === "INCOME"
                            ? "bg-sage/20 text-[#3B5538] dark:text-[#A5BDA1]"
                            : "bg-burgundy/15 text-burgundy dark:text-[#DFC48E]"
                        }`}
                      >
                        {row.kind === "INCOME" ? (
                          <ArrowDownLeft className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        )}
                        {row.kind}
                      </span>
                    </td>
                    <td className="py-3 px-3 max-w-[260px]">
                      <p className="font-medium truncate">{row.description}</p>
                      <p className="text-[0.68rem] text-[var(--admin-text-muted)] truncate">
                        {row.category} · {row.counterparty}
                        {row.isRecurring ? " · Recurring" : ""}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-[0.68rem] text-[var(--admin-text-muted)]">
                      {row.projectTitle && <p>Project: {row.projectTitle}</p>}
                      {row.eventTitle && <p>Event: {row.eventTitle}</p>}
                      {row.invoiceId && <p>Linked Invoice</p>}
                      {!row.projectTitle && !row.eventTitle && !row.invoiceId && "Standalone"}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <p>{row.paymentMethod.replace("_", " ")}</p>
                      <span
                        className={`text-[0.65rem] uppercase tracking-[0.12em] ${
                          row.paymentStatus === "REVERSED"
                            ? "line-through text-red-700 dark:text-red-300"
                            : row.paymentStatus === "PAID"
                            ? "text-[#3B5538] dark:text-[#A5BDA1]"
                            : "text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        {row.paymentStatus}
                      </span>
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono font-medium whitespace-nowrap ${
                        row.paymentStatus === "REVERSED"
                          ? "line-through text-[var(--admin-text-muted)]"
                          : ""
                      }`}
                    >
                      {row.kind === "INCOME" ? "+" : "−"} {formatINR(row.amount)}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap space-x-2">
                      {row.paymentStatus !== "PAID" && row.paymentStatus !== "REVERSED" && (
                        <button
                          type="button"
                          onClick={() => void handleStatusAction(row, "mark_paid")}
                          className="text-[0.68rem] underline text-[#3B5538] dark:text-[#A5BDA1] hover:opacity-80 cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      )}
                      {row.paymentStatus !== "REVERSED" && (
                        <button
                          type="button"
                          onClick={() => void handleStatusAction(row, "reverse")}
                          className="inline-flex items-center gap-1 text-[0.68rem] text-[var(--admin-text-muted)] hover:text-red-600 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          Reverse
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Transaction Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Record Financial Transaction"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
        >
          <div className="w-full max-w-xl admin-card p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">Record Financial Transaction</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Transaction Type</label>
                  <select
                    value={form.kind}
                    onChange={(e) =>
                      setForm({ ...form, kind: e.target.value as "INCOME" | "EXPENSE" })
                    }
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                  >
                    <option value="EXPENSE">Expense</option>
                    <option value="INCOME">Income</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Date</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Category</label>
                  <input
                    type="text"
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Exhibition, Tailoring, Product Sale"
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Amount (INR)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-medium">Description</label>
                <input
                  type="text"
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Clear audit description"
                  className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Payment Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paymentMethod: e.target.value as typeof form.paymentMethod,
                      })
                    }
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                  >
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="CASH">Cash</option>
                    <option value="CARD">Card</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Payment Status</label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paymentStatus: e.target.value as typeof form.paymentStatus,
                      })
                    }
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                  >
                    <option value="PAID">Paid</option>
                    <option value="PENDING">Pending</option>
                    <option value="PARTIAL">Partial</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Reference / UTR</label>
                  <input
                    type="text"
                    value={form.referenceNumber}
                    onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
                    placeholder="Optional UTR / Ref"
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Related Project (optional)</label>
                  <select
                    value={form.projectId}
                    onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                  >
                    <option value="">None</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Related Event (optional)</label>
                  <select
                    value={form.eventId}
                    onChange={(e) => setForm({ ...form, eventId: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                  >
                    <option value="">None</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {form.kind === "EXPENSE" && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isRecurring}
                    onChange={(e) => setForm({ ...form, isRecurring: e.target.checked })}
                  />
                  <span>Recurring expense</span>
                </label>
              )}

              <div>
                <label className="block mb-1 font-medium">Internal Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] hover:bg-burgundy-deep disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Saving..." : "Save Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
