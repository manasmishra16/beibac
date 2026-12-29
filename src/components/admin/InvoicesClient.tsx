"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  FileText,
  IndianRupee,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { calculateInvoiceTotals, formatINR } from "@/lib/finance/money";
import { downloadBrandedInvoicePdf } from "@/lib/finance/exports";

interface InvoiceLineItem {
  id?: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

interface InvoicePayment {
  id: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  reference_number: string | null;
  is_advance: boolean;
}

interface InvoiceRecord {
  id: string;
  invoice_number: string;
  customer_name: string;
  customer_email: string | null;
  customer_address: string | null;
  status: string;
  issue_date: string;
  due_date: string | null;
  subtotal: number;
  discount_amount: number;
  tax_enabled: boolean;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  paid_amount: number;
  balance_due: number;
  notes: string | null;
  terms: string | null;
  invoice_line_items: InvoiceLineItem[];
  invoice_payments: InvoicePayment[];
}

export function InvoicesClient() {
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    customerName: "",
    customerEmail: "",
    customerAddress: "",
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
    discountAmount: 0,
    taxEnabled: false,
    taxRate: 0,
    notes: "",
    terms: "Payment due within 14 days of issue date.",
    status: "DRAFT" as "DRAFT" | "ISSUED",
  });
  const [items, setItems] = useState([
    { description: "", quantity: 1, unitPrice: 0 },
  ]);

  // Payment modal
  const [payInvoice, setPayInvoice] = useState<InvoiceRecord | null>(null);
  const [payForm, setPayForm] = useState({
    amount: "",
    paymentMethod: "UPI",
    paymentDate: new Date().toISOString().slice(0, 10),
    referenceNumber: "",
    isAdvance: false,
    notes: "",
  });

  // Preview modal
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/invoices");
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        invoices?: InvoiceRecord[];
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Failed to load invoices.");
        return;
      }
      setInvoices(data.invoices ?? []);
    } catch {
      setError("Network error while loading invoices.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadInvoices(), 0);
    return () => window.clearTimeout(t);
  }, [loadInvoices]);

  const liveTotals = useMemo(
    () =>
      calculateInvoiceTotals({
        items,
        discountAmount: Number(form.discountAmount || 0),
        taxEnabled: form.taxEnabled,
        taxRate: Number(form.taxRate || 0),
        paidAmount: 0,
      }),
    [items, form.discountAmount, form.taxEnabled, form.taxRate]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== "ALL" && inv.status !== statusFilter) return false;
      if (
        q &&
        !`${inv.invoice_number} ${inv.customer_name} ${inv.customer_email || ""}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [invoices, search, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((i) => i.description.trim().length > 0 && i.quantity > 0);
    if (validItems.length === 0) {
      setError("Add at least one line item with a description.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          discountAmount: Number(form.discountAmount || 0),
          taxRate: form.taxEnabled ? Number(form.taxRate || 0) : 0,
          items: validItems,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; invoiceNumber?: string; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Could not create invoice.");
        return;
      }
      setCreateOpen(false);
      setForm({
        customerName: "",
        customerEmail: "",
        customerAddress: "",
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: "",
        discountAmount: 0,
        taxEnabled: false,
        taxRate: 0,
        notes: "",
        terms: "Payment due within 14 days of issue date.",
        status: "DRAFT",
      });
      setItems([{ description: "", quantity: 1, unitPrice: 0 }]);
      setFeedback(`Created invoice ${data.invoiceNumber}.`);
      await loadInvoices();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoice) return;
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const idempotencyKey = `${payInvoice.id}-${payForm.paymentDate}-${payForm.amount}-${payForm.referenceNumber || Date.now()}`;
      const res = await fetch("/api/admin/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: payInvoice.id,
          action: "record_payment",
          amount: Number(payForm.amount),
          paymentMethod: payForm.paymentMethod,
          paymentDate: payForm.paymentDate,
          referenceNumber: payForm.referenceNumber,
          idempotencyKey,
          isAdvance: payForm.isAdvance,
          notes: payForm.notes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Failed to record payment.");
        return;
      }
      setPayInvoice(null);
      setFeedback(`Recorded payment for ${payInvoice.invoice_number} and synced to Finance Ledger.`);
      await loadInvoices();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimpleAction = async (
    inv: InvoiceRecord,
    action: "issue" | "cancel" | "duplicate"
  ) => {
    const res = await fetch("/api/admin/invoices", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: inv.id, action }),
    });
    const data = (await res.json()) as { ok?: boolean; invoiceNumber?: string; message?: string };
    if (res.ok && data.ok) {
      setFeedback(
        action === "duplicate"
          ? `Duplicated as draft ${data.invoiceNumber}.`
          : `Invoice ${inv.invoice_number} updated (${action}).`
      );
      await loadInvoices();
    } else {
      setError(data.message || "Action failed.");
    }
  };

  const triggerPdf = (inv: InvoiceRecord) => {
    downloadBrandedInvoicePdf({
      ...inv,
      items: (inv.invoice_line_items ?? []).map((it) => ({
        description: it.description,
        quantity: Number(it.quantity),
        unit_price: Number(it.unit_price),
        line_total: Number(it.line_total),
      })),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            BEIBAC Billing & Receivables
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Invoice Management</h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Branded burgundy & ivory PDF invoices with atomic partial payments. Statutory GST fields remain disabled until verified tax registration is configured.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep cursor-pointer self-start"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Invoice</span>
        </button>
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

      {/* Filters */}
      <div className="admin-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice number or customer..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-transparent border border-[var(--admin-border-strong)]"
          />
        </div>
        <select
          aria-label="Filter invoices by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
        >
          <option value="ALL">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="ISSUED">Issued</option>
          <option value="PARTIALLY_PAID">Partially Paid</option>
          <option value="PAID">Paid</option>
          <option value="OVERDUE">Overdue</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* Invoices Table */}
      <div className="admin-card overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--admin-border-strong)] text-[0.66rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
              <th className="p-3.5">Invoice</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Dates</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Total</th>
              <th className="p-3.5 text-right">Paid / Due</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                  Loading invoices...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-[var(--admin-text-muted)]">
                  No invoices created yet. Click &ldquo;New Invoice&rdquo; to generate a branded BEIBAC invoice.
                </td>
              </tr>
            ) : (
              filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-[var(--admin-accent-soft)]/40">
                  <td className="p-3.5 font-mono font-medium whitespace-nowrap">
                    {inv.invoice_number}
                  </td>
                  <td className="p-3.5">
                    <p className="font-medium">{inv.customer_name}</p>
                    {inv.customer_email && (
                      <p className="text-[0.68rem] text-[var(--admin-text-muted)]">
                        {inv.customer_email}
                      </p>
                    )}
                  </td>
                  <td className="p-3.5 whitespace-nowrap text-[0.68rem] text-[var(--admin-text-muted)]">
                    <p>Issued: {inv.issue_date}</p>
                    {inv.due_date && <p>Due: {inv.due_date}</p>}
                  </td>
                  <td className="p-3.5 whitespace-nowrap">
                    <span className="px-2 py-0.5 text-[0.64rem] uppercase tracking-[0.12em] bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]">
                      {inv.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="p-3.5 text-right font-mono font-medium whitespace-nowrap">
                    {formatINR(inv.total_amount)}
                  </td>
                  <td className="p-3.5 text-right font-mono whitespace-nowrap">
                    <p className="text-[#3B5538] dark:text-[#A5BDA1]">Paid: {formatINR(inv.paid_amount)}</p>
                    <p className="text-[0.68rem] text-[var(--admin-text-muted)]">
                      Due: {formatINR(inv.balance_due)}
                    </p>
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => setPreviewInvoice(inv)}
                      title="Print Preview"
                      className="inline-flex items-center gap-1 px-2 py-1 border border-[var(--admin-border)] hover:border-[var(--admin-accent)] cursor-pointer"
                    >
                      <Printer className="w-3 h-3" aria-hidden="true" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerPdf(inv)}
                      title="Download Branded PDF"
                      className="inline-flex items-center gap-1 px-2 py-1 border border-[var(--admin-border)] hover:border-[var(--admin-accent)] cursor-pointer"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>PDF</span>
                    </button>
                    {inv.status !== "PAID" && inv.status !== "CANCELLED" && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayInvoice(inv);
                          setPayForm({
                            amount: String(inv.balance_due),
                            paymentMethod: "UPI",
                            paymentDate: new Date().toISOString().slice(0, 10),
                            referenceNumber: "",
                            isAdvance: false,
                            notes: "",
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-burgundy text-ivory hover:bg-burgundy-deep cursor-pointer"
                      >
                        <IndianRupee className="w-3 h-3" aria-hidden="true" />
                        <span>Pay</span>
                      </button>
                    )}
                    {inv.status === "DRAFT" && (
                      <button
                        type="button"
                        onClick={() => void handleSimpleAction(inv, "issue")}
                        className="text-[0.68rem] underline cursor-pointer"
                      >
                        Issue
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleSimpleAction(inv, "duplicate")}
                      title="Duplicate as Draft"
                      className="p-1 text-[var(--admin-text-muted)] hover:text-[var(--admin-accent)] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Invoice Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Branded Invoice"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
        >
          <div className="w-full max-w-3xl admin-card p-6 max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[var(--admin-accent)]" aria-hidden="true" />
                <h2 className="font-serif text-xl">Create Branded Invoice</h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Customer Email</label>
                  <input
                    type="email"
                    value={form.customerEmail}
                    onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Initial Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as "DRAFT" | "ISSUED" })
                    }
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="ISSUED">Issued</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block mb-1 font-medium">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={form.issueDate}
                    onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block mb-1 font-medium">Due Date</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block mb-1 font-medium">Billing Address</label>
                  <input
                    type="text"
                    value={form.customerAddress}
                    onChange={(e) => setForm({ ...form, customerAddress: e.target.value })}
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2 border-t border-[var(--admin-border)] pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium uppercase tracking-[0.14em] text-[0.65rem]">
                    Line Items
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setItems([...items, { description: "", quantity: 1, unitPrice: 0 }])
                    }
                    className="text-[0.7rem] text-[var(--admin-accent)] underline cursor-pointer"
                  >
                    + Add Line Item
                  </button>
                </div>
                {items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      required
                      placeholder="Garment / service description"
                      value={it.description}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setItems(next);
                      }}
                      className="col-span-6 px-2.5 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                    />
                    <input
                      type="number"
                      min="1"
                      step="1"
                      aria-label="Quantity"
                      value={it.quantity}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], quantity: Number(e.target.value) };
                        setItems(next);
                      }}
                      className="col-span-2 px-2 py-2 bg-transparent border border-[var(--admin-border-strong)] text-right"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      aria-label="Unit price INR"
                      value={it.unitPrice}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...next[idx], unitPrice: Number(e.target.value) };
                        setItems(next);
                      }}
                      className="col-span-3 px-2 py-2 bg-transparent border border-[var(--admin-border-strong)] text-right"
                    />
                    <button
                      type="button"
                      disabled={items.length === 1}
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                      aria-label="Remove line item"
                      className="col-span-1 p-1.5 text-[var(--admin-text-muted)] hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Totals & Optional Tax */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--admin-border)] pt-3">
                <div className="space-y-2">
                  <div>
                    <label className="block mb-1 font-medium">Discount (INR)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.discountAmount}
                      onChange={(e) =>
                        setForm({ ...form, discountAmount: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                    />
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={form.taxEnabled}
                      onChange={(e) => setForm({ ...form, taxEnabled: e.target.checked })}
                    />
                    <span>Enable optional tax rate (disabled by default — non-GST)</span>
                  </label>
                  {form.taxEnabled && (
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={form.taxRate}
                      onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })}
                      placeholder="Tax %"
                      className="w-32 px-3 py-1.5 bg-transparent border border-[var(--admin-border-strong)]"
                    />
                  )}
                </div>

                <div className="admin-surface-alt p-4 space-y-1.5 font-mono">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatINR(liveTotals.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Discount:</span>
                    <span>− {formatINR(liveTotals.discountAmount)}</span>
                  </div>
                  {form.taxEnabled && (
                    <div className="flex justify-between">
                      <span>Tax ({form.taxRate}%):</span>
                      <span>{formatINR(liveTotals.taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-sm border-t border-[var(--admin-border)] pt-1.5 text-[var(--admin-accent)]">
                    <span>Total INR:</span>
                    <span>{formatINR(liveTotals.totalAmount)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Notes</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Terms</label>
                  <textarea
                    rows={2}
                    value={form.terms}
                    onChange={(e) => setForm({ ...form, terms: e.target.value })}
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] hover:bg-burgundy-deep cursor-pointer"
                >
                  {submitting ? "Creating..." : "Create Invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {payInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Record Invoice Payment"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
        >
          <div className="w-full max-w-md admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h2 className="font-serif text-lg">Record Payment</h2>
                <p className="text-[var(--admin-text-muted)]">
                  {payInvoice.invoice_number} · Balance Due: {formatINR(payInvoice.balance_due)}
                </p>
              </div>
              <button type="button" onClick={() => setPayInvoice(null)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div>
                <label className="block mb-1 font-medium">Payment Amount (INR) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={payInvoice.balance_due}
                  required
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                  className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Method</label>
                  <select
                    value={payForm.paymentMethod}
                    onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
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
                  <label className="block mb-1 font-medium">Payment Date</label>
                  <input
                    type="date"
                    required
                    value={payForm.paymentDate}
                    onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })}
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
              </div>
              <div>
                <label className="block mb-1 font-medium">UTR / Reference Number</label>
                <input
                  type="text"
                  value={payForm.referenceNumber}
                  onChange={(e) => setPayForm({ ...payForm, referenceNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={payForm.isAdvance}
                  onChange={(e) => setPayForm({ ...payForm, isAdvance: e.target.checked })}
                />
                <span>Mark as advance payment</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayInvoice(null)}
                  className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer"
                >
                  {submitting ? "Recording..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Print Preview Modal */}
      {previewInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Invoice Print Preview"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
        >
          <div className="w-full max-w-2xl bg-[#FAF7F2] text-[#242424] shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="bg-[#682D40] text-[#FAF7F2] p-6 flex items-start justify-between">
              <div>
                <p className="font-serif text-2xl tracking-[0.24em]">BEIBAC</p>
                <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#DFC48E] mt-1">
                  Brand Embraces Inner Beauty &amp; Confidence · New Delhi
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-[0.2em]">Invoice</p>
                <p className="font-mono text-sm mt-0.5">{previewInvoice.invoice_number}</p>
                <p className="text-[0.68rem] text-[#DFC48E]">{previewInvoice.status}</p>
              </div>
            </div>
            <div className="p-6 space-y-5 text-xs">
              <div className="flex justify-between gap-4">
                <div>
                  <p className="text-[0.65rem] uppercase tracking-[0.16em] text-[#682D40] font-semibold">
                    Bill To
                  </p>
                  <p className="font-medium text-sm mt-1">{previewInvoice.customer_name}</p>
                  {previewInvoice.customer_email && <p>{previewInvoice.customer_email}</p>}
                  {previewInvoice.customer_address && <p>{previewInvoice.customer_address}</p>}
                </div>
                <div className="text-right">
                  <p>Issue Date: {previewInvoice.issue_date}</p>
                  {previewInvoice.due_date && <p>Due Date: {previewInvoice.due_date}</p>}
                </div>
              </div>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#682D40] text-[#FAF7F2]">
                    <th className="p-2 text-left">Description</th>
                    <th className="p-2 text-right">Qty</th>
                    <th className="p-2 text-right">Unit</th>
                    <th className="p-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#682D40]/15">
                  {(previewInvoice.invoice_line_items ?? []).map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-2">{it.description}</td>
                      <td className="p-2 text-right">{it.quantity}</td>
                      <td className="p-2 text-right">{formatINR(it.unit_price)}</td>
                      <td className="p-2 text-right">{formatINR(it.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex justify-end">
                <div className="w-60 space-y-1 font-mono">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatINR(previewInvoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total:</span>
                    <span>{formatINR(previewInvoice.total_amount)}</span>
                  </div>
                  <div className="flex justify-between text-[#5F6F5C]">
                    <span>Paid:</span>
                    <span>{formatINR(previewInvoice.paid_amount)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-[#682D40] border-t border-[#682D40]/20 pt-1">
                    <span>Balance Due:</span>
                    <span>{formatINR(previewInvoice.balance_due)}</span>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#682D40]/15">
                <button
                  type="button"
                  onClick={() => triggerPdf(previewInvoice)}
                  className="px-4 py-2 bg-[#682D40] text-[#FAF7F2] uppercase tracking-[0.14em] cursor-pointer"
                >
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewInvoice(null)}
                  className="px-4 py-2 border border-[#682D40]/30 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
