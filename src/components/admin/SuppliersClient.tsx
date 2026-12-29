"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  IndianRupee,
  Plus,
  Search,
  Truck,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/finance/money";

interface SupplierPurchase {
  id: string;
  record_type: string;
  description: string;
  amount: number;
  status: string;
  record_date: string;
  reference_number: string | null;
}

interface SupplierRecord {
  id: string;
  name: string;
  supplier_type: string;
  craft_specialty: string | null;
  city: string | null;
  contact_name: string | null;
  contact_email: string | null;
  phone: string | null;
  payment_terms: string | null;
  outstanding_balance: number;
  supplier_purchases: SupplierPurchase[];
}

const SUPPLIER_TYPES = [
  "FABRIC_SUPPLIER",
  "TAILOR",
  "EMBROIDERY_ARTISAN",
  "PACKAGING_SUPPLIER",
  "MANUFACTURING_PARTNER",
  "LOGISTICS_PROVIDER",
] as const;

export function SuppliersClient() {
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    supplierType: "FABRIC_SUPPLIER" as (typeof SUPPLIER_TYPES)[number],
    craftSpecialty: "",
    city: "",
    contactName: "",
    contactEmail: "",
    phone: "",
    paymentTerms: "",
    notes: "",
  });

  const [activeSupplier, setActiveSupplier] = useState<SupplierRecord | null>(null);
  const [recordForm, setRecordForm] = useState({
    recordType: "PURCHASE" as "QUOTATION" | "PURCHASE" | "PAYMENT",
    description: "",
    amount: "",
    recordDate: new Date().toISOString().slice(0, 10),
    referenceNumber: "",
    notes: "",
  });

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/suppliers");
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        suppliers?: SupplierRecord[];
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Unable to load suppliers.");
        return;
      }
      setSuppliers(data.suppliers ?? []);
    } catch {
      setError("Network error while loading suppliers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadSuppliers(), 0);
    return () => window.clearTimeout(t);
  }, [loadSuppliers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (typeFilter !== "ALL" && s.supplier_type !== typeFilter) return false;
      if (
        q &&
        !`${s.name} ${s.craft_specialty || ""} ${s.city || ""} ${s.contact_name || ""}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [suppliers, search, typeFilter]);

  const totalOutstanding = useMemo(
    () => suppliers.reduce((acc, s) => acc + Number(s.outstanding_balance || 0), 0),
    [suppliers]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Could not create supplier.");
        return;
      }
      setCreateOpen(false);
      setForm({
        name: "",
        supplierType: "FABRIC_SUPPLIER",
        craftSpecialty: "",
        city: "",
        contactName: "",
        contactEmail: "",
        phone: "",
        paymentTerms: "",
        notes: "",
      });
      setFeedback("Supplier added to BEIBAC artisan & vendor directory.");
      await loadSuppliers();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSupplier) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "record_purchase",
          supplierId: activeSupplier.id,
          recordType: recordForm.recordType,
          description: recordForm.description,
          amount: Number(recordForm.amount),
          recordDate: recordForm.recordDate,
          referenceNumber: recordForm.referenceNumber,
          notes: recordForm.notes,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        outstandingBalance?: number;
        message?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Failed to record supplier entry.");
        return;
      }
      setActiveSupplier(null);
      setRecordForm({
        recordType: "PURCHASE",
        description: "",
        amount: "",
        recordDate: new Date().toISOString().slice(0, 10),
        referenceNumber: "",
        notes: "",
      });
      setFeedback(
        `Recorded ${recordForm.recordType.toLowerCase()}. Updated balance: ${formatINR(data.outstandingBalance ?? 0)}.`
      );
      await loadSuppliers();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Artisan, Fabric &amp; Logistics Network · Outstanding: {formatINR(totalOutstanding)}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Supplier Management</h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Track fabric suppliers, tailors, embroidery artisans, packaging vendors, and logistics partners with live purchase and payment balances.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep cursor-pointer self-start"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add Supplier</span>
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

      <div className="admin-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supplier, specialty, city..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-transparent border border-[var(--admin-border-strong)]"
          />
        </div>
        <select
          aria-label="Filter suppliers by type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
        >
          <option value="ALL">All Supplier Types</option>
          {SUPPLIER_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full admin-card p-8 text-center text-xs text-[var(--admin-text-muted)]">
            Loading suppliers...
          </div>
        ) : filtered.length === 0 ? (
          <div className="col-span-full admin-card p-10 text-center space-y-2">
            <Truck className="w-6 h-6 mx-auto text-[var(--admin-text-muted)]" aria-hidden="true" />
            <p className="text-xs text-[var(--admin-text-muted)]">
              No suppliers recorded yet. Add your first fabric vendor, tailor, or artisan partner.
            </p>
          </div>
        ) : (
          filtered.map((s) => (
            <div key={s.id} className="admin-card p-5 flex flex-col justify-between gap-4 text-xs">
              <div className="space-y-1.5">
                <span className="text-[0.62rem] uppercase tracking-[0.14em] text-[var(--admin-accent)] font-medium">
                  {(s.supplier_type || "FABRIC_SUPPLIER").replace(/_/g, " ")}
                </span>
                <h2 className="font-serif text-lg">{s.name}</h2>
                <p className="text-[var(--admin-text-muted)]">
                  {[s.craft_specialty, s.city].filter(Boolean).join(" · ") || "—"}
                </p>
                {s.contact_name && (
                  <p className="text-[0.7rem]">
                    Contact: {s.contact_name} {s.phone ? `· ${s.phone}` : ""}
                  </p>
                )}
              </div>

              <div className="border-t border-[var(--admin-border)] pt-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[0.62rem] uppercase tracking-[0.12em] text-[var(--admin-text-muted)]">
                    Outstanding Balance
                  </p>
                  <p className="font-mono text-sm font-semibold">
                    {formatINR(s.outstanding_balance || 0)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSupplier(s)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-burgundy text-ivory hover:bg-burgundy-deep cursor-pointer"
                >
                  <IndianRupee className="w-3 h-3" aria-hidden="true" />
                  <span>Log Order / Pay</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Supplier Modal */}
      {createOpen && (
        <div role="dialog" aria-modal="true" aria-label="Add Supplier" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-xl admin-card p-6 max-h-[90vh] overflow-y-auto space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">Add Supplier / Artisan</h2>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Supplier Name *</label>
                  <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Category</label>
                  <select value={form.supplierType} onChange={(e) => setForm({ ...form, supplierType: e.target.value as typeof form.supplierType })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    {SUPPLIER_TYPES.map((t) => (
                      <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Craft / Material Specialty</label>
                  <input type="text" value={form.craftSpecialty} onChange={(e) => setForm({ ...form, craftSpecialty: e.target.value })} placeholder="e.g. Stretch denim, handloom cotton" className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">City</label>
                  <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Contact Person</label>
                  <input type="text" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Email</label>
                  <input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Phone</label>
                  <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">
                  {submitting ? "Saving..." : "Save Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Purchase / Payment Modal */}
      {activeSupplier && (
        <div role="dialog" aria-modal="true" aria-label="Supplier Order & Payment Ledger" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-lg admin-card p-6 max-h-[90vh] overflow-y-auto space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h2 className="font-serif text-lg">{activeSupplier.name}</h2>
                <p className="text-[var(--admin-text-muted)]">
                  Current Balance: {formatINR(activeSupplier.outstanding_balance || 0)}
                </p>
              </div>
              <button type="button" onClick={() => setActiveSupplier(null)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {(activeSupplier.supplier_purchases ?? []).length > 0 && (
              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {activeSupplier.supplier_purchases.map((p) => (
                  <div key={p.id} className="admin-surface-alt p-2.5 flex justify-between gap-2">
                    <div>
                      <span className="text-[0.62rem] uppercase text-[var(--admin-accent)]">{p.record_type}</span>
                      <p>{p.description}</p>
                    </div>
                    <div className="text-right font-mono">
                      <p>{formatINR(p.amount)}</p>
                      <p className="text-[0.65rem] text-[var(--admin-text-muted)]">{p.record_date}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleRecordEntry} className="space-y-3 border-t border-[var(--admin-border)] pt-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Entry Type</label>
                  <select value={recordForm.recordType} onChange={(e) => setRecordForm({ ...recordForm, recordType: e.target.value as typeof recordForm.recordType })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    <option value="QUOTATION">Quotation</option>
                    <option value="PURCHASE">Purchase Order</option>
                    <option value="PAYMENT">Payment Made</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Date</label>
                  <input type="date" required value={recordForm.recordDate} onChange={(e) => setRecordForm({ ...recordForm, recordDate: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Description *</label>
                  <input type="text" required value={recordForm.description} onChange={(e) => setRecordForm({ ...recordForm, description: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Amount (INR) *</label>
                  <input type="number" step="0.01" min="0.01" required value={recordForm.amount} onChange={(e) => setRecordForm({ ...recordForm, amount: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setActiveSupplier(null)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">
                  {submitting ? "Saving..." : "Save Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
