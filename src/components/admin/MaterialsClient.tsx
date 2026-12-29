"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Plus, ShoppingCart, X } from "lucide-react";
import { formatINR } from "@/lib/finance/money";

interface MaterialRow {
  id: string;
  name: string;
  sku: string | null;
  category: string;
  unit: string;
  unit_cost: number;
  quantity_on_hand: number;
  reorder_threshold: number;
  storage_location: string;
  last_purchase_date: string | null;
  suppliers: { id: string; name: string } | null;
}

const MAT_CATEGORIES = [
  "FABRIC", "THREAD", "ZIPPER", "BUTTON", "ELASTIC",
  "EMBROIDERY", "HANDMADE_ACCESSORY", "PACKAGING",
] as const;

export function MaterialsClient() {
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [suppliers, setSuppliers] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    sku: "",
    category: "FABRIC" as (typeof MAT_CATEGORIES)[number],
    unit: "METRES" as "METRES" | "CENTIMETRES" | "KILOGRAMS" | "PIECES",
    supplierId: "",
    unitCost: "0",
    quantityOnHand: "0",
    reorderThreshold: "5",
  });

  const [buyMat, setBuyMat] = useState<MaterialRow | null>(null);
  const [buyForm, setBuyForm] = useState({
    quantity: "10",
    unitCost: "0",
    paymentMethod: "UPI",
    recordInFinance: true,
    notes: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/materials");
      const data = (await res.json()) as {
        ok?: boolean;
        materials?: MaterialRow[];
        suppliers?: { id: string; name: string }[];
      };
      if (res.ok && data.ok) {
        setMaterials(data.materials ?? []);
        setSuppliers(data.suppliers ?? []);
      }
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
    const res = await fetch("/api/admin/materials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        supplierId: form.supplierId || null,
        unitCost: Number(form.unitCost || 0),
        quantityOnHand: Number(form.quantityOnHand || 0),
        reorderThreshold: Number(form.reorderThreshold || 5),
      }),
    });
    if (res.ok) {
      setCreateOpen(false);
      setFeedback("Raw material added.");
      await load();
    }
  };

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyMat) return;
    const res = await fetch("/api/admin/materials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "record_purchase",
        materialId: buyMat.id,
        quantity: Number(buyForm.quantity),
        unitCost: Number(buyForm.unitCost),
        paymentMethod: buyForm.paymentMethod,
        recordInFinance: buyForm.recordInFinance,
        notes: buyForm.notes,
      }),
    });
    if (res.ok) {
      setBuyMat(null);
      setFeedback("Material purchase recorded and synced once to Finance Ledger (no duplicate expense).");
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Fabrics, Trims, Zippers &amp; Packaging Stock
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Raw Material Management</h1>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer self-start">
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add Material</span>
        </button>
      </div>

      {feedback && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#3B5538] dark:text-[#A5BDA1]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="admin-card overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--admin-border-strong)] text-[0.65rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
              <th className="p-3">Material &amp; Category</th>
              <th className="p-3">Supplier</th>
              <th className="p-3 text-right">On Hand</th>
              <th className="p-3 text-right">Unit Cost</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">Loading raw materials...</td></tr>
            ) : materials.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">No raw materials logged yet.</td></tr>
            ) : (
              materials.map((m) => {
                const low = Number(m.quantity_on_hand) <= Number(m.reorder_threshold);
                return (
                  <tr key={m.id}>
                    <td className="p-3">
                      <p className="font-medium">{m.name}</p>
                      <p className="text-[0.68rem] text-[var(--admin-text-muted)]">{m.category.replace(/_/g, " ")} {m.sku ? `· ${m.sku}` : ""}</p>
                    </td>
                    <td className="p-3">{m.suppliers?.name || "Direct"}</td>
                    <td className={`p-3 text-right font-mono font-semibold ${low ? "text-[#7C4A03] dark:text-amber-300" : ""}`}>
                      {m.quantity_on_hand} {m.unit.toLowerCase()}
                    </td>
                    <td className="p-3 text-right font-mono">{formatINR(m.unit_cost)}</td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setBuyMat(m);
                          setBuyForm({ quantity: "10", unitCost: String(m.unit_cost || 0), paymentMethod: "UPI", recordInFinance: true, notes: "" });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-burgundy text-ivory cursor-pointer"
                      >
                        <ShoppingCart className="w-3 h-3" aria-hidden="true" />
                        <span>Purchase</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {createOpen && (
        <div role="dialog" aria-modal="true" aria-label="Add Raw Material" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-lg admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">Add Raw Material</h2>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input type="text" required placeholder="Material Name (e.g. 12oz Stretch Indigo Denim)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <div className="grid grid-cols-2 gap-3">
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as typeof form.category })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                  {MAT_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, " ")}</option>)}
                </select>
                <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value as typeof form.unit })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                  <option value="METRES">Metres</option>
                  <option value="CENTIMETRES">Centimetres</option>
                  <option value="KILOGRAMS">Kilograms</option>
                  <option value="PIECES">Pieces</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input type="number" step="0.01" min="0" placeholder="Unit Cost INR" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="number" step="0.01" min="0" placeholder="On Hand" value={form.quantityOnHand} onChange={(e) => setForm({ ...form, quantityOnHand: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="number" step="0.01" min="0" placeholder="Reorder Min" value={form.reorderThreshold} onChange={(e) => setForm({ ...form, reorderThreshold: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                <option value="">Optional Linked Supplier</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {buyMat && (
        <div role="dialog" aria-modal="true" aria-label="Record Material Purchase" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-md admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-lg">Purchase — {buyMat.name}</h2>
              <button type="button" onClick={() => setBuyMat(null)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <form onSubmit={handlePurchase} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1">Quantity ({buyMat.unit.toLowerCase()})</label>
                  <input type="number" step="0.01" min="0.01" required value={buyForm.quantity} onChange={(e) => setBuyForm({ ...buyForm, quantity: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1">Unit Cost (INR)</label>
                  <input type="number" step="0.01" min="0" required value={buyForm.unitCost} onChange={(e) => setBuyForm({ ...buyForm, unitCost: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={buyForm.recordInFinance} onChange={(e) => setBuyForm({ ...buyForm, recordInFinance: e.target.checked })} />
                <span>Sync single expense entry to Phase 5 Finance Ledger</span>
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setBuyMat(null)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Record Purchase</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
