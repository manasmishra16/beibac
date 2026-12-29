"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardCheck, Plus, X } from "lucide-react";

interface QcRow {
  id: string;
  inspector_name: string;
  inspection_date: string;
  units_inspected: number;
  units_passed: number;
  units_failed: number;
  status: string;
  final_approved: boolean;
  rework_instructions: string | null;
  products: { title: string } | null;
  production_batches: { batch_code: string } | null;
}

const CHECKLIST_ITEMS = [
  "Stitching quality",
  "Fabric condition",
  "Closure functionality (zippers / magnets / pull loops)",
  "Garment measurements",
  "Finishing & thread trim",
  "Packaging & Digital Passport tag",
  "Verified adaptive design check",
];

export function QualityClient() {
  const [inspections, setInspections] = useState<QcRow[]>([]);
  const [batches, setBatches] = useState<{ id: string; batch_code: string; product_id: string; variant_id: string | null; planned_quantity: number }[]>([]);
  const [products, setProducts] = useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    batchId: "",
    productId: "",
    inspectorName: "",
    unitsInspected: "10",
    unitsPassed: "10",
    unitsFailed: "0",
    status: "PASSED" as "PASSED" | "FAILED" | "REWORK_REQUIRED",
    reworkInstructions: "",
    finalApproved: true,
    checks: Object.fromEntries(CHECKLIST_ITEMS.map((c) => [c, true])) as Record<string, boolean>,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/quality");
      const data = (await res.json()) as {
        ok?: boolean;
        inspections?: QcRow[];
        batches?: { id: string; batch_code: string; product_id: string; variant_id: string | null; planned_quantity: number }[];
        products?: { id: string; title: string }[];
      };
      if (res.ok && data.ok) {
        setInspections(data.inspections ?? []);
        setBatches(data.batches ?? []);
        setProducts(data.products ?? []);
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
    const res = await fetch("/api/admin/quality", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        batchId: form.batchId || null,
        productId: form.productId,
        inspectorName: form.inspectorName || "BEIBAC QC Lead",
        unitsInspected: Number(form.unitsInspected || 1),
        unitsPassed: Number(form.unitsPassed || 0),
        unitsFailed: Number(form.unitsFailed || 0),
        status: form.status,
        reworkInstructions: form.reworkInstructions,
        finalApproved: form.status === "PASSED" && form.finalApproved,
        checklist: form.checks,
      }),
    });
    if (res.ok) {
      setModalOpen(false);
      setFeedback("Quality Control inspection recorded. Failed units are blocked from saleable inventory.");
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Garment Inspection &amp; Rework Governance
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Quality Control</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            const firstBatch = batches[0];
            setForm({
              ...form,
              batchId: firstBatch?.id || "",
              productId: firstBatch?.product_id || products[0]?.id || "",
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer self-start"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Log QC Inspection</span>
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
              <th className="p-3">Date &amp; Batch</th>
              <th className="p-3">Product</th>
              <th className="p-3">Inspector</th>
              <th className="p-3 text-right">Pass / Fail</th>
              <th className="p-3">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {loading ? (
              <tr><td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">Loading QC inspections...</td></tr>
            ) : inspections.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-10 text-center text-[var(--admin-text-muted)]">
                  <ClipboardCheck className="w-6 h-6 mx-auto mb-2" aria-hidden="true" />
                  No QC inspections logged yet.
                </td>
              </tr>
            ) : (
              inspections.map((q) => (
                <tr key={q.id}>
                  <td className="p-3">
                    <p className="font-mono">{q.production_batches?.batch_code || "Standalone"}</p>
                    <p className="text-[0.68rem] text-[var(--admin-text-muted)]">{q.inspection_date}</p>
                  </td>
                  <td className="p-3 font-medium">{q.products?.title || "—"}</td>
                  <td className="p-3">{q.inspector_name}</td>
                  <td className="p-3 text-right font-mono">{q.units_passed} / {q.units_failed}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 text-[0.64rem] uppercase tracking-[0.12em] ${q.status === "PASSED" && q.final_approved ? "bg-sage/20 text-[#3B5538] dark:text-[#A5BDA1]" : "bg-red-500/15 text-red-700 dark:text-red-300"}`}>
                      {q.status} {q.final_approved ? "· APPROVED" : ""}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-label="Log QC Inspection" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-xl admin-card p-6 max-h-[90vh] overflow-y-auto space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">Quality Control Inspection</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <select value={form.batchId} onChange={(e) => {
                  const b = batches.find((x) => x.id === e.target.value);
                  setForm({ ...form, batchId: e.target.value, productId: b?.product_id || form.productId });
                }} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                  <option value="">Standalone Inspection</option>
                  {batches.map((b) => <option key={b.id} value={b.id}>{b.batch_code}</option>)}
                </select>
                <select required value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                  {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input type="number" min="1" required placeholder="Inspected" value={form.unitsInspected} onChange={(e) => setForm({ ...form, unitsInspected: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="number" min="0" required placeholder="Passed" value={form.unitsPassed} onChange={(e) => setForm({ ...form, unitsPassed: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="number" min="0" required placeholder="Failed" value={form.unitsFailed} onChange={(e) => setForm({ ...form, unitsFailed: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div className="space-y-1.5 border-t border-[var(--admin-border)] pt-2">
                {CHECKLIST_ITEMS.map((item) => (
                  <label key={item} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.checks[item])}
                      onChange={(e) => setForm({ ...form, checks: { ...form.checks, [item]: e.target.checked } })}
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                  <option value="PASSED">Passed</option>
                  <option value="REWORK_REQUIRED">Rework Required</option>
                  <option value="FAILED">Failed (Block Inventory)</option>
                </select>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" disabled={form.status !== "PASSED"} checked={form.status === "PASSED" && form.finalApproved} onChange={(e) => setForm({ ...form, finalApproved: e.target.checked })} />
                  <span>Final Approval for Stock</span>
                </label>
              </div>
              <textarea rows={2} placeholder="Rework instructions (if any)" value={form.reworkInstructions} onChange={(e) => setForm({ ...form, reworkInstructions: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Save QC Record</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
