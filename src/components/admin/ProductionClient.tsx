"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Layers, Plus, X } from "lucide-react";
import { formatINR } from "@/lib/finance/money";

interface BatchRow {
  id: string;
  batch_code: string;
  product_id: string;
  variant_id: string | null;
  stage: string;
  assigned_artisan: string | null;
  planned_quantity: number;
  completed_quantity: number;
  defect_quantity: number;
  labour_cost: number;
  material_cost: number;
  deadline: string | null;
  inventory_posted: boolean;
  products: { id: string; title: string } | null;
  product_variants: { id: string; sku: string | null; variant_name: string } | null;
}

const STAGES = [
  "DESIGN",
  "APPROVED",
  "MATERIAL_ALLOCATION",
  "CUTTING",
  "STITCHING",
  "EMBROIDERY",
  "QUALITY_INSPECTION",
  "PACKAGING",
  "COMPLETED",
] as const;

export function ProductionClient() {
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [products, setProducts] = useState<{ id: string; title: string }[]>([]);
  const [variants, setVariants] = useState<{ id: string; product_id: string; sku: string | null; variant_name: string }[]>([]);
  const [materials, setMaterials] = useState<{ id: string; name: string; unit: string; quantity_on_hand: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    productId: "",
    variantId: "",
    assignedArtisan: "",
    plannedQuantity: "10",
    labourCost: "0",
    deadline: "",
    notes: "",
  });

  const [allocBatch, setAllocBatch] = useState<BatchRow | null>(null);
  const [allocMatId, setAllocMatId] = useState("");
  const [allocQty, setAllocQty] = useState("5");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/production");
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        batches?: BatchRow[];
        products?: { id: string; title: string }[];
        variants?: { id: string; product_id: string; sku: string | null; variant_name: string }[];
        materials?: { id: string; name: string; unit: string; quantity_on_hand: number }[];
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Unable to load production batches.");
        return;
      }
      setBatches(data.batches ?? []);
      setProducts(data.products ?? []);
      setVariants(data.variants ?? []);
      setMaterials(data.materials ?? []);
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
    const res = await fetch("/api/admin/production", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: form.productId,
        variantId: form.variantId || null,
        assignedArtisan: form.assignedArtisan,
        plannedQuantity: Number(form.plannedQuantity || 1),
        labourCost: Number(form.labourCost || 0),
        deadline: form.deadline,
        notes: form.notes,
      }),
    });
    if (res.ok) {
      setCreateOpen(false);
      setFeedback("Production batch created.");
      await load();
    }
  };

  const handleMoveStage = async (b: BatchRow, stage: string) => {
    setError(null);
    const res = await fetch("/api/admin/production", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: b.id, action: "move_stage", stage }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string };
    if (!res.ok || !data.ok) {
      setError(data.message || "Could not update stage.");
      return;
    }
    setFeedback(`Moved ${b.batch_code} to ${stage.replace(/_/g, " ")}.`);
    await load();
  };

  const handleComplete = async (b: BatchRow) => {
    setError(null);
    const res = await fetch("/api/admin/production", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: b.id,
        action: "complete_batch",
        completedQuantity: b.planned_quantity,
        defectQuantity: 0,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string };
    if (!res.ok || !data.ok) {
      setError(data.message || "Batch completion blocked.");
      return;
    }
    setFeedback(`Completed ${b.batch_code} and posted finished units to inventory once.`);
    await load();
  };

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocBatch || !allocMatId) return;
    setError(null);
    const res = await fetch("/api/admin/production", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "allocate_material",
        batchId: allocBatch.id,
        materialId: allocMatId,
        plannedQty: Number(allocQty),
      }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string };
    if (!res.ok || !data.ok) {
      setError(data.message || "Material allocation failed.");
      return;
    }
    setAllocBatch(null);
    setFeedback("Raw material allocated and deducted from stock.");
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            9-Stage Atelier Pipeline · QC-Gated Inventory Posting
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Manufacturing Workspace</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            const firstProd = products[0]?.id || "";
            const firstVar = variants.find((v) => v.product_id === firstProd)?.id || "";
            setForm({ ...form, productId: firstProd, variantId: firstVar });
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer self-start"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Production Batch</span>
        </button>
      </div>

      {error && <div role="alert" className="p-3.5 border border-red-400/50 bg-red-500/10 text-xs text-red-700 dark:text-red-300">{error}</div>}
      {feedback && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#3B5538] dark:text-[#A5BDA1]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <div className="admin-card p-8 text-center text-xs text-[var(--admin-text-muted)]">Loading manufacturing pipeline...</div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Production Pipeline Stages"
          className="flex gap-4 overflow-x-auto pb-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)]"
        >
          {STAGES.map((stage) => {
            const items = batches.filter((b) => b.stage === stage);
            return (
              <div key={stage} className="w-72 shrink-0 admin-card p-3.5 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2">
                  <span className="text-[0.64rem] uppercase tracking-[0.14em] font-semibold">
                    {stage.replace(/_/g, " ")}
                  </span>
                  <span className="text-[0.68rem] text-[var(--admin-text-muted)]">{items.length}</span>
                </div>
                <div className="space-y-2.5 text-xs">
                  {items.length === 0 ? (
                    <p className="text-[0.68rem] text-[var(--admin-text-muted)] py-3 text-center">No batches</p>
                  ) : (
                    items.map((b) => (
                      <div key={b.id} className="admin-surface-alt p-3 space-y-2">
                        <p className="font-mono text-[0.66rem] text-[var(--admin-accent)]">{b.batch_code}</p>
                        <p className="font-medium">{b.products?.title || "Product"}</p>
                        <p className="text-[0.68rem] text-[var(--admin-text-muted)]">
                          Qty: {b.planned_quantity} {b.assigned_artisan ? `· ${b.assigned_artisan}` : ""}
                        </p>
                        <p className="text-[0.66rem] font-mono">
                          Mat: {formatINR(b.material_cost)} · Labour: {formatINR(b.labour_cost)}
                        </p>
                        {!b.inventory_posted && (
                          <div className="space-y-1.5 pt-1">
                            <select
                              aria-label={`Move stage for ${b.batch_code}`}
                              value={b.stage}
                              onChange={(e) => void handleMoveStage(b, e.target.value)}
                              className="w-full px-2 py-1 text-[0.68rem] bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                            >
                              {STAGES.filter((s) => s !== "COMPLETED").map((s) => (
                                <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                              ))}
                            </select>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setAllocBatch(b);
                                  setAllocMatId(materials[0]?.id || "");
                                }}
                                className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 border border-[var(--admin-border-strong)] text-[0.66rem] cursor-pointer"
                              >
                                <Layers className="w-3 h-3" aria-hidden="true" />
                                Material
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleComplete(b)}
                                className="flex-1 px-2 py-1 bg-burgundy text-ivory text-[0.66rem] cursor-pointer"
                              >
                                Complete
                              </button>
                            </div>
                          </div>
                        )}
                        {b.inventory_posted && (
                          <p className="text-[0.66rem] text-[#3B5538] dark:text-[#A5BDA1] font-medium">
                            Inventory posted ({b.completed_quantity} units)
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {createOpen && (
        <div role="dialog" aria-modal="true" aria-label="New Production Batch" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-lg admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">Create Production Batch</h2>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <select required value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
              <select value={form.variantId} onChange={(e) => setForm({ ...form, variantId: e.target.value })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                <option value="">Target SKU Variant (optional)</option>
                {variants.filter((v) => v.product_id === form.productId).map((v) => (
                  <option key={v.id} value={v.id}>{v.sku} — {v.variant_name}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input type="text" placeholder="Assigned Artisan / Unit" value={form.assignedArtisan} onChange={(e) => setForm({ ...form, assignedArtisan: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="number" min="1" required placeholder="Planned Qty" value={form.plannedQuantity} onChange={(e) => setForm({ ...form, plannedQuantity: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" min="0" step="0.01" placeholder="Labour Cost (INR)" value={form.labourCost} onChange={(e) => setForm({ ...form, labourCost: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Create Batch</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {allocBatch && (
        <div role="dialog" aria-modal="true" aria-label="Allocate Material" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-md admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-lg">Allocate Material to {allocBatch.batch_code}</h2>
              <button type="button" onClick={() => setAllocBatch(null)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <form onSubmit={handleAllocate} className="space-y-3">
              <select required value={allocMatId} onChange={(e) => setAllocMatId(e.target.value)} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} ({m.quantity_on_hand} {m.unit.toLowerCase()} avail)</option>
                ))}
              </select>
              <input type="number" step="0.01" min="0.01" required value={allocQty} onChange={(e) => setAllocQty(e.target.value)} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAllocBatch(null)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Allocate</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
