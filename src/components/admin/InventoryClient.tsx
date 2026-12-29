"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Plus,
  QrCode,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { exportRowsToCsv, exportRowsToExcel } from "@/lib/finance/exports";

interface VariantRow {
  id: string;
  sku: string | null;
  variant_name: string;
  size_label: string | null;
  color_label: string | null;
  opening_stock: number;
  stock_received: number;
  reserved_stock: number;
  available_stock: number;
  damaged_stock: number;
  returned_stock: number;
  sold_stock: number;
  min_stock_threshold: number;
  storage_location: string;
  barcode_value: string | null;
  products: { id: string; title: string; slug: string } | null;
}

interface MovementRow {
  id: string;
  movement_type: string;
  quantity_delta: number;
  balance_after: number;
  notes: string | null;
  created_at: string;
  product_variants: { sku: string | null; variant_name: string } | null;
}

export function InventoryClient() {
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [products, setProducts] = useState<{ id: string; title: string; sku: string | null }[]>([]);
  const [alerts, setAlerts] = useState({ lowStockCount: 0, outOfStockCount: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Adjust modal
  const [adjustVariant, setAdjustVariant] = useState<VariantRow | null>(null);
  const [adjustForm, setAdjustForm] = useState({
    movementType: "RECEIVED",
    quantityDelta: "1",
    notes: "",
  });

  // Create variant modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newVar, setNewVar] = useState({
    productId: "",
    sku: "",
    sizeLabel: "M",
    colorLabel: "Indigo",
    openingStock: "0",
    minStockThreshold: "3",
    storageLocation: "New Delhi Studio",
  });

  // Label modal
  const [labelVariant, setLabelVariant] = useState<VariantRow | null>(null);
  const [labelQr, setLabelQr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/inventory");
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        variants?: VariantRow[];
        movements?: MovementRow[];
        products?: { id: string; title: string; sku: string | null }[];
        alerts?: { lowStockCount: number; outOfStockCount: number };
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Unable to load inventory.");
        return;
      }
      setVariants(data.variants ?? []);
      setMovements(data.movements ?? []);
      setProducts(data.products ?? []);
      if (data.alerts) setAlerts(data.alerts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return variants.filter((v) =>
      !q
        ? true
        : `${v.sku || ""} ${v.variant_name} ${v.size_label || ""} ${v.color_label || ""} ${v.storage_location}`
            .toLowerCase()
            .includes(q)
    );
  }, [variants, search]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustVariant) return;
    setError(null);
    const delta = Number(adjustForm.quantityDelta);
    const signedDelta =
      ["DAMAGED", "SOLD", "RESERVED"].includes(adjustForm.movementType)
        ? -Math.abs(delta)
        : delta;
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "adjust_stock",
        variantId: adjustVariant.id,
        movementType: adjustForm.movementType,
        quantityDelta: signedDelta,
        idempotencyKey: `adj-${adjustVariant.id}-${Date.now()}`,
        notes: adjustForm.notes,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string };
    if (!res.ok || !data.ok) {
      setError(data.message || "Stock adjustment rejected.");
      return;
    }
    setAdjustVariant(null);
    setFeedback("Atomic stock movement recorded in immutable ledger.");
    await load();
  };

  const handleCreateVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_variant",
        productId: newVar.productId,
        sku: newVar.sku,
        variantName: `${newVar.sizeLabel} / ${newVar.colorLabel}`,
        sizeLabel: newVar.sizeLabel,
        colorLabel: newVar.colorLabel,
        openingStock: Number(newVar.openingStock || 0),
        minStockThreshold: Number(newVar.minStockThreshold || 3),
        storageLocation: newVar.storageLocation,
      }),
    });
    if (res.ok) {
      setCreateOpen(false);
      setFeedback("SKU variant created.");
      await load();
    }
  };

  const openLabel = async (v: VariantRow) => {
    setLabelVariant(v);
    const qr = await QRCode.toDataURL(
      `${window.location.origin}/collections/${v.products?.slug || ""}?sku=${encodeURIComponent(v.sku || v.id)}`,
      { width: 180, margin: 1 }
    );
    setLabelQr(qr);
  };

  const exportRows = () =>
    filtered.map((v) => ({
      SKU: v.sku || "",
      Variant: v.variant_name,
      Size: v.size_label || "",
      Colour: v.color_label || "",
      Available: v.available_stock,
      Reserved: v.reserved_stock,
      Sold: v.sold_stock,
      Returned: v.returned_stock,
      Damaged: v.damaged_stock,
      Threshold: v.min_stock_threshold,
      Location: v.storage_location,
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Atomic SKU Stock Ledger · Overselling Protection Active
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Inventory Management</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => exportRowsToCsv(exportRows(), "beibac-inventory")} className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs cursor-pointer">
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            CSV
          </button>
          <button type="button" onClick={() => exportRowsToExcel(exportRows(), "Inventory", "beibac-inventory")} className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs cursor-pointer">
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Excel
          </button>
          <button
            type="button"
            onClick={() => {
              setNewVar({ ...newVar, productId: products[0]?.id || "" });
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add SKU Variant</span>
          </button>
        </div>
      </div>

      {/* Low Stock / Out of Stock Alert Banner */}
      {(alerts.lowStockCount > 0 || alerts.outOfStockCount > 0) && (
        <div className="p-3.5 border border-amber-500/50 bg-amber-500/10 text-xs flex flex-wrap items-center gap-3">
          <AlertTriangle className="w-4 h-4 text-[#7C4A03] dark:text-amber-300 shrink-0" aria-hidden="true" />
          <span>
            Inventory Alerts: <strong>{alerts.lowStockCount}</strong> low-stock SKU(s) and{" "}
            <strong>{alerts.outOfStockCount}</strong> out-of-stock SKU(s).
          </span>
        </div>
      )}

      {error && <div role="alert" className="p-3.5 border border-red-400/50 bg-red-500/10 text-xs text-red-700 dark:text-red-300">{error}</div>}
      {feedback && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#3B5538] dark:text-[#A5BDA1]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="admin-card p-4">
        <div className="relative max-w-md">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, size, colour, or storage location..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-transparent border border-[var(--admin-border-strong)]"
          />
        </div>
      </div>

      {/* SKU Table */}
      <div className="admin-card overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--admin-border-strong)] text-[0.65rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
              <th className="p-3">SKU &amp; Variant</th>
              <th className="p-3">Size / Colour</th>
              <th className="p-3 text-right">Available</th>
              <th className="p-3 text-right">Sold</th>
              <th className="p-3 text-right">Returned / Dmg</th>
              <th className="p-3">Location</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {loading ? (
              <tr><td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">Loading inventory...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">No SKU variants tracked yet.</td></tr>
            ) : (
              filtered.map((v) => {
                const isLow = v.available_stock > 0 && v.available_stock <= v.min_stock_threshold;
                const isOut = v.available_stock <= 0;
                return (
                  <tr key={v.id}>
                    <td className="p-3">
                      <p className="font-mono font-medium">{v.sku || "—"}</p>
                      <p className="text-[0.68rem] text-[var(--admin-text-muted)]">{v.products?.title || v.variant_name}</p>
                    </td>
                    <td className="p-3">{[v.size_label, v.color_label].filter(Boolean).join(" / ") || "Standard"}</td>
                    <td className="p-3 text-right font-mono font-semibold">
                      <span className={isOut ? "text-red-700 dark:text-red-300" : isLow ? "text-[#7C4A03] dark:text-amber-300" : "text-[#3B5538] dark:text-[#A5BDA1]"}>
                        {v.available_stock}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono">{v.sold_stock}</td>
                    <td className="p-3 text-right font-mono">{v.returned_stock} / {v.damaged_stock}</td>
                    <td className="p-3 text-[0.68rem] text-[var(--admin-text-muted)]">{v.storage_location}</td>
                    <td className="p-3 text-right whitespace-nowrap space-x-2">
                      <button type="button" onClick={() => setAdjustVariant(v)} className="inline-flex items-center gap-1 px-2 py-1 border border-[var(--admin-border-strong)] cursor-pointer">
                        <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                        <span>Adjust</span>
                      </button>
                      <button type="button" onClick={() => void openLabel(v)} className="inline-flex items-center gap-1 px-2 py-1 bg-burgundy text-ivory cursor-pointer">
                        <QrCode className="w-3 h-3" aria-hidden="true" />
                        <span>Label</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Immutable Stock Movement Ledger */}
      <div className="admin-card p-5 space-y-3">
        <h2 className="font-serif text-lg">Immutable Stock Movement Ledger</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[0.64rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 px-3">SKU</th>
                <th className="py-2 px-3">Movement</th>
                <th className="py-2 px-3 text-right">Delta</th>
                <th className="py-2 px-3 text-right">Balance After</th>
                <th className="py-2 pl-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {movements.length === 0 ? (
                <tr><td colSpan={6} className="py-6 text-center text-[var(--admin-text-muted)]">No movements recorded yet.</td></tr>
              ) : (
                movements.slice(0, 20).map((m) => (
                  <tr key={m.id}>
                    <td className="py-2 pr-3 text-[0.68rem] text-[var(--admin-text-muted)] whitespace-nowrap">
                      {new Date(m.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </td>
                    <td className="py-2 px-3 font-mono">{m.product_variants?.sku || "—"}</td>
                    <td className="py-2 px-3">{m.movement_type}</td>
                    <td className="py-2 px-3 text-right font-mono">{m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}</td>
                    <td className="py-2 px-3 text-right font-mono font-semibold">{m.balance_after}</td>
                    <td className="py-2 pl-3 text-[0.68rem] text-[var(--admin-text-muted)]">{m.notes || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Modal */}
      {adjustVariant && (
        <div role="dialog" aria-modal="true" aria-label="Atomic Stock Adjustment" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-md admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-lg">Adjust Stock — {adjustVariant.sku}</h2>
              <button type="button" onClick={() => setAdjustVariant(null)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <form onSubmit={handleAdjust} className="space-y-3">
              <select value={adjustForm.movementType} onChange={(e) => setAdjustForm({ ...adjustForm, movementType: e.target.value })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                <option value="RECEIVED">Stock Received (+)</option>
                <option value="ADJUSTMENT">Manual Adjustment (+/-)</option>
                <option value="DAMAGED">Mark Damaged (-)</option>
                <option value="RETURNED_RESTOCK">Customer Return Restock (+)</option>
              </select>
              <input type="number" required value={adjustForm.quantityDelta} onChange={(e) => setAdjustForm({ ...adjustForm, quantityDelta: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <input type="text" placeholder="Reason / audit notes" value={adjustForm.notes} onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAdjustVariant(null)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Apply Movement</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create SKU Variant Modal */}
      {createOpen && (
        <div role="dialog" aria-modal="true" aria-label="Add SKU Variant" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-md admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-lg">Add SKU Variant</h2>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <form onSubmit={handleCreateVariant} className="space-y-3">
              <select required value={newVar.productId} onChange={(e) => setNewVar({ ...newVar, productId: e.target.value })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
              <input type="text" required placeholder="Unique SKU (e.g. BEI-FFD-M-IND)" value={newVar.sku} onChange={(e) => setNewVar({ ...newVar, sku: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <div className="grid grid-cols-2 gap-3">
                <input type="text" placeholder="Size" value={newVar.sizeLabel} onChange={(e) => setNewVar({ ...newVar, sizeLabel: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" placeholder="Colour" value={newVar.colorLabel} onChange={(e) => setNewVar({ ...newVar, colorLabel: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" min="0" placeholder="Opening Stock" value={newVar.openingStock} onChange={(e) => setNewVar({ ...newVar, openingStock: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="number" min="0" placeholder="Low-Stock Threshold" value={newVar.minStockThreshold} onChange={(e) => setNewVar({ ...newVar, minStockThreshold: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Create SKU</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Garment Label Modal */}
      {labelVariant && (
        <div role="dialog" aria-modal="true" aria-label="Printable Garment Label" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-sm bg-[#FAF7F2] text-[#242424] p-6 space-y-3 text-center text-xs shadow-2xl">
            <p className="font-serif text-lg tracking-[0.22em] text-[#682D40]">BEIBAC</p>
            <p className="font-medium">{labelVariant.products?.title || labelVariant.variant_name}</p>
            <p className="text-[0.68rem]">{[labelVariant.size_label, labelVariant.color_label].filter(Boolean).join(" · ")}</p>
            {labelQr && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={labelQr} alt={`QR label for ${labelVariant.sku}`} className="mx-auto" width={160} height={160} />
            )}
            <p className="font-mono tracking-[0.18em] border-t border-b border-[#682D40]/20 py-1.5">
              {labelVariant.barcode_value || labelVariant.sku}
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button type="button" onClick={() => window.print()} className="px-4 py-2 bg-[#682D40] text-[#FAF7F2] uppercase tracking-[0.14em] cursor-pointer">Print Label</button>
              <button type="button" onClick={() => setLabelVariant(null)} className="px-4 py-2 border border-[#682D40]/30 cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
