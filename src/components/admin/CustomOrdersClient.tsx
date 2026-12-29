"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Lock, Plus, Ruler, X } from "lucide-react";

interface CustomOrderRow {
  id: string;
  order_ref: string;
  customer_name: string;
  customer_phone: string | null;
  measurements: Record<string, string>;
  preferred_fitting: string | null;
  fabric_selection: string | null;
  closure_preferences: string | null;
  trial_date: string | null;
  delivery_deadline: string | null;
  customer_approved: boolean;
  status: string;
}

const CUSTOM_STATUSES = [
  "CONSULTATION",
  "MEASURED",
  "CUTTING",
  "TRIAL",
  "ALTERATIONS",
  "APPROVED",
  "COMPLETED",
] as const;

export function CustomOrdersClient() {
  const [orders, setOrders] = useState<CustomOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    chest: "",
    waist: "",
    hips: "",
    inseam: "",
    preferredFitting: "Relaxed / Seated Comfort",
    fabricSelection: "",
    colorPreferences: "",
    closurePreferences: "Dual-side concealed zippers + pull loops",
    alterations: "",
    trialDate: "",
    deliveryDeadline: "",
    consentGiven: false,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/custom-orders");
      const data = (await res.json()) as { ok?: boolean; customOrders?: CustomOrderRow[] };
      if (res.ok && data.ok) setOrders(data.customOrders ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/custom-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        measurements: {
          chest: form.chest,
          waist: form.waist,
          hips: form.hips,
          inseam: form.inseam,
        },
        preferredFitting: form.preferredFitting,
        fabricSelection: form.fabricSelection,
        colorPreferences: form.colorPreferences,
        closurePreferences: form.closurePreferences,
        alterations: form.alterations,
        trialDate: form.trialDate,
        deliveryDeadline: form.deliveryDeadline,
        consentGiven: form.consentGiven,
      }),
    });
    if (res.ok) {
      setModalOpen(false);
      setFeedback("Confidential bespoke custom order created.");
      await load();
    }
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch("/api/admin/custom-orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setFeedback(`Updated bespoke order stage to ${status}.`);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium inline-flex items-center gap-1.5">
            <Lock className="w-3 h-3" aria-hidden="true" />
            Confidential Bespoke Tailoring · Garment Measurements Only (No Medical Data)
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Custom Clothing Orders</h1>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer self-start">
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Bespoke Order</span>
        </button>
      </div>

      {feedback && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#3B5538] dark:text-[#A5BDA1]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-full admin-card p-8 text-center text-xs text-[var(--admin-text-muted)]">Loading custom orders...</div>
        ) : orders.length === 0 ? (
          <div className="col-span-full admin-card p-10 text-center space-y-2">
            <Ruler className="w-6 h-6 mx-auto text-[var(--admin-text-muted)]" aria-hidden="true" />
            <p className="text-xs text-[var(--admin-text-muted)]">No bespoke adaptive clothing orders yet.</p>
          </div>
        ) : (
          orders.map((o) => (
            <div key={o.id} className="admin-card p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[0.66rem] text-[var(--admin-accent)]">{o.order_ref}</p>
                  <h2 className="font-serif text-lg">{o.customer_name}</h2>
                  <p className="text-[var(--admin-text-muted)]">{o.preferred_fitting || "Custom fit"} · {o.closure_preferences || "Standard closures"}</p>
                </div>
                <select
                  aria-label={`Stage for ${o.order_ref}`}
                  value={o.status}
                  onChange={(e) => void updateStatus(o.id, e.target.value)}
                  className="px-2 py-1 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                >
                  {CUSTOM_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="admin-surface-alt p-3 grid grid-cols-4 gap-2 font-mono text-[0.68rem]">
                <div>Chest: {o.measurements?.chest || "—"}</div>
                <div>Waist: {o.measurements?.waist || "—"}</div>
                <div>Hips: {o.measurements?.hips || "—"}</div>
                <div>Inseam: {o.measurements?.inseam || "—"}</div>
              </div>
              <p className="text-[0.68rem] text-[var(--admin-text-muted)]">
                Trial: {o.trial_date || "TBD"} · Delivery: {o.delivery_deadline || "TBD"}
              </p>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-label="New Custom Clothing Order" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-xl admin-card p-6 max-h-[90vh] overflow-y-auto space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">New Bespoke Adaptive Order</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input type="text" required placeholder="Customer Name *" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" placeholder="Phone" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div className="grid grid-cols-4 gap-2">
                <input type="text" placeholder="Chest (in)" value={form.chest} onChange={(e) => setForm({ ...form, chest: e.target.value })} className="px-2.5 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" placeholder="Waist (in)" value={form.waist} onChange={(e) => setForm({ ...form, waist: e.target.value })} className="px-2.5 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" placeholder="Hips (in)" value={form.hips} onChange={(e) => setForm({ ...form, hips: e.target.value })} className="px-2.5 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" placeholder="Inseam (in)" value={form.inseam} onChange={(e) => setForm({ ...form, inseam: e.target.value })} className="px-2.5 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="text" placeholder="Preferred Fitting" value={form.preferredFitting} onChange={(e) => setForm({ ...form, preferredFitting: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" placeholder="Closure Preferences" value={form.closurePreferences} onChange={(e) => setForm({ ...form, closurePreferences: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">Trial Date</label>
                  <input type="date" value={form.trialDate} onChange={(e) => setForm({ ...form, trialDate: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1">Delivery Deadline</label>
                  <input type="date" value={form.deliveryDeadline} onChange={(e) => setForm({ ...form, deliveryDeadline: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <label className="flex items-start gap-2 cursor-pointer pt-1">
                <input type="checkbox" required checked={form.consentGiven} onChange={(e) => setForm({ ...form, consentGiven: e.target.checked })} className="mt-0.5" />
                <span>Customer explicitly consented to storing garment tailoring measurements (no medical diagnoses recorded).</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Save Bespoke Order</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
