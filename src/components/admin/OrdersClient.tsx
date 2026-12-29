"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  FileText,
  Plus,
  RotateCcw,
  ShoppingBag,
  Store,
  XCircle,
} from "lucide-react";
import { formatINR } from "@/lib/finance/money";

interface OrderItemRow {
  id: string;
  sku: string | null;
  title: string;
  variant_label: string | null;
  quantity: number;
  returned_quantity: number;
  unit_price: number;
  line_total: number;
}

interface OrderRow {
  id: string;
  order_number: string;
  channel: string;
  status: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  total_amount: number;
  advance_paid: number;
  balance_due: number;
  tracking_reference: string | null;
  invoice_id: string | null;
  created_at: string;
  order_items: OrderItemRow[];
  invoices: { invoice_number: string; status: string } | null;
}

interface VariantOption {
  id: string;
  sku: string | null;
  variant_name: string;
  available_stock: number;
  unit_price: number | null;
  products: { title: string; price_amount: number | null } | null;
}

const ORDER_STATUSES = [
  "NEW",
  "CONFIRMED",
  "AWAITING_PAYMENT",
  "IN_PRODUCTION",
  "READY",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
] as const;

export function OrdersClient() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [variants, setVariants] = useState<VariantOption[]>([]);
  const [events, setEvents] = useState<{ id: string; title: string; display_date: string }[]>([]);
  const [mode, setMode] = useState<"orders" | "pos">("orders");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Order / Exhibition POS Form
  const [posForm, setPosForm] = useState({
    channel: "EXHIBITION",
    eventId: "",
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    customerConsent: true,
    variantId: "",
    quantity: "1",
    discountAmount: "0",
    advancePaid: "",
    paymentMethod: "UPI",
    deliveryAddress: "",
    generateInvoice: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/orders");
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        orders?: OrderRow[];
        variants?: VariantOption[];
        events?: { id: string; title: string; display_date: string }[];
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Unable to load orders.");
        return;
      }
      setOrders(data.orders ?? []);
      setVariants(data.variants ?? []);
      setEvents(data.events ?? []);
      if (data.variants?.length && !posForm.variantId) {
        const inStock = data.variants.find((v) => v.available_stock > 0) || data.variants[0];
        setPosForm((prev) => ({ ...prev, variantId: inStock?.id || "" }));
      }
    } finally {
      setLoading(false);
    }
  }, [posForm.variantId]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const selectedVariant = variants.find((v) => v.id === posForm.variantId);
  const unitPrice = selectedVariant?.unit_price ?? selectedVariant?.products?.price_amount ?? 0;
  const estTotal = Math.max(
    0,
    Number(unitPrice) * Math.max(1, Number(posForm.quantity || 1)) - Number(posForm.discountAmount || 0)
  );

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!posForm.variantId) {
      setError("Select an in-stock SKU variant.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: mode === "pos" ? "EXHIBITION" : posForm.channel,
          eventId: posForm.eventId || null,
          customerName: posForm.customerName,
          customerEmail: posForm.customerEmail,
          customerPhone: posForm.customerPhone,
          customerConsent: posForm.customerConsent,
          deliveryAddress: posForm.deliveryAddress,
          discountAmount: Number(posForm.discountAmount || 0),
          advancePaid: posForm.advancePaid !== "" ? Number(posForm.advancePaid) : estTotal,
          paymentMethod: posForm.paymentMethod,
          generateInvoice: posForm.generateInvoice,
          idempotencyKey: `ui-ord-${Date.now()}`,
          items: [
            {
              variantId: posForm.variantId,
              quantity: Number(posForm.quantity || 1),
              unitPrice: Number(unitPrice),
            },
          ],
        }),
      });
      const data = (await res.json()) as { ok?: boolean; orderNumber?: string; invoiceNumber?: string; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Order could not be created.");
        return;
      }
      setFeedback(
        `Created ${data.orderNumber}${data.invoiceNumber ? ` + Invoice ${data.invoiceNumber}` : ""} with atomic stock update.`
      );
      setPosForm((prev) => ({ ...prev, customerName: "", customerEmail: "", customerPhone: "", advancePaid: "" }));
      setMode("orders");
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderAction = async (
    orderId: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    setError(null);
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: orderId, ...payload }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string };
    if (!res.ok || !data.ok) {
      setError(data.message || "Order action failed.");
      return;
    }
    setFeedback(successMsg);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Omnichannel Orders &amp; Mobile Exhibition Quick Sale
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Order Management &amp; POS</h1>
        </div>
        <div className="inline-flex border border-[var(--admin-border-strong)] self-start">
          <button
            type="button"
            onClick={() => setMode("orders")}
            className={`px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer ${mode === "orders" ? "bg-burgundy text-ivory" : ""}`}
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Orders ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("pos")}
            className={`px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer ${mode === "pos" ? "bg-burgundy text-ivory" : ""}`}
          >
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exhibition Sales Mode</span>
          </button>
        </div>
      </div>

      {error && <div role="alert" className="p-3.5 border border-red-400/50 bg-red-500/10 text-xs text-red-700 dark:text-red-300">{error}</div>}
      {feedback && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#3B5538] dark:text-[#A5BDA1]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {mode === "pos" ? (
        <form onSubmit={handleSubmitOrder} className="admin-card p-5 sm:p-6 max-w-2xl space-y-4 text-xs">
          <div className="border-b border-[var(--admin-border)] pb-3">
            <h2 className="font-serif text-xl">Exhibition Quick Sale &amp; Order Entry</h2>
            <p className="text-[var(--admin-text-muted)]">
              Atomically deducts stock, registers consented CRM contact, records payment, and generates a branded invoice in one step.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 font-medium">Channel</label>
              <select value={posForm.channel} onChange={(e) => setPosForm({ ...posForm, channel: e.target.value })} className="w-full px-3 py-2.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                <option value="EXHIBITION">Physical Exhibition</option>
                <option value="INSTAGRAM">Instagram Enquiry</option>
                <option value="WHATSAPP">WhatsApp Enquiry</option>
                <option value="OFFLINE">Studio / Offline</option>
                <option value="DIRECT">Direct Customer</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 font-medium">Linked Exhibition / Event</label>
              <select value={posForm.eventId} onChange={(e) => setPosForm({ ...posForm, eventId: e.target.value })} className="w-full px-3 py-2.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                <option value="">None / Studio</option>
                {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block mb-1 font-medium">Product SKU Variant *</label>
            <select required value={posForm.variantId} onChange={(e) => setPosForm({ ...posForm, variantId: e.target.value })} className="w-full px-3 py-2.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
              <option value="">Select SKU...</option>
              {variants.map((v) => (
                <option key={v.id} value={v.id} disabled={v.available_stock <= 0}>
                  {v.sku} — {v.products?.title || v.variant_name} (Stock: {v.available_stock}) · {formatINR(v.unit_price ?? v.products?.price_amount ?? 0)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block mb-1 font-medium">Quantity</label>
              <input type="number" min="1" required value={posForm.quantity} onChange={(e) => setPosForm({ ...posForm, quantity: e.target.value })} className="w-full px-3 py-2.5 bg-transparent border border-[var(--admin-border-strong)]" />
            </div>
            <div>
              <label className="block mb-1 font-medium">Discount (INR)</label>
              <input type="number" min="0" step="0.01" value={posForm.discountAmount} onChange={(e) => setPosForm({ ...posForm, discountAmount: e.target.value })} className="w-full px-3 py-2.5 bg-transparent border border-[var(--admin-border-strong)]" />
            </div>
            <div>
              <label className="block mb-1 font-medium">Amount Received (INR)</label>
              <input type="number" min="0" step="0.01" placeholder={String(estTotal)} value={posForm.advancePaid} onChange={(e) => setPosForm({ ...posForm, advancePaid: e.target.value })} className="w-full px-3 py-2.5 bg-transparent border border-[var(--admin-border-strong)]" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" required placeholder="Customer Name *" value={posForm.customerName} onChange={(e) => setPosForm({ ...posForm, customerName: e.target.value })} className="px-3 py-2.5 bg-transparent border border-[var(--admin-border-strong)]" />
            <input type="email" placeholder="Email (optional)" value={posForm.customerEmail} onChange={(e) => setPosForm({ ...posForm, customerEmail: e.target.value })} className="px-3 py-2.5 bg-transparent border border-[var(--admin-border-strong)]" />
            <input type="text" placeholder="Phone (optional)" value={posForm.customerPhone} onChange={(e) => setPosForm({ ...posForm, customerPhone: e.target.value })} className="px-3 py-2.5 bg-transparent border border-[var(--admin-border-strong)]" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 admin-surface-alt p-3.5">
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={posForm.customerConsent} onChange={(e) => setPosForm({ ...posForm, customerConsent: e.target.checked })} />
                <span>Customer consented to CRM contact registration</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={posForm.generateInvoice} onChange={(e) => setPosForm({ ...posForm, generateInvoice: e.target.checked })} />
                <span>Auto-generate branded BEIBAC invoice &amp; sync payment</span>
              </label>
            </div>
            <div className="text-right font-mono">
              <p className="text-[0.65rem] text-[var(--admin-text-muted)]">Order Total</p>
              <p className="text-lg font-bold text-[var(--admin-accent)]">{formatINR(estTotal)}</p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMode("orders")} className="px-4 py-2.5 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
            <button type="submit" disabled={submitting} className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{submitting ? "Processing..." : "Complete Quick Sale"}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="admin-card overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border-strong)] text-[0.65rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
                <th className="p-3">Order &amp; Channel</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Total / Due</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">Loading orders...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={5} className="p-10 text-center text-[var(--admin-text-muted)]">No orders yet. Open Exhibition Sales Mode to record your first order.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td className="p-3">
                      <p className="font-mono font-medium">{o.order_number}</p>
                      <p className="text-[0.66rem] text-[var(--admin-text-muted)]">{o.channel} {o.invoices?.invoice_number ? `· ${o.invoices.invoice_number}` : ""}</p>
                    </td>
                    <td className="p-3">
                      <p className="font-medium">{o.customer_name}</p>
                      <p className="text-[0.66rem] text-[var(--admin-text-muted)]">{o.order_items.map((i) => `${i.quantity}× ${i.title}`).join(", ")}</p>
                    </td>
                    <td className="p-3">
                      <select
                        aria-label={`Status for ${o.order_number}`}
                        value={o.status}
                        disabled={o.status === "CANCELLED"}
                        onChange={(e) =>
                          void handleOrderAction(
                            o.id,
                            { action: "update_status", status: e.target.value },
                            `Order ${o.order_number} marked ${e.target.value}.`
                          )
                        }
                        className="px-2 py-1 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                      >
                        {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                      </select>
                    </td>
                    <td className="p-3 text-right font-mono">
                      <p>{formatINR(o.total_amount)}</p>
                      <p className="text-[0.66rem] text-[var(--admin-text-muted)]">Due: {formatINR(o.balance_due)}</p>
                    </td>
                    <td className="p-3 text-right whitespace-nowrap space-x-2">
                      {!o.invoice_id && o.status !== "CANCELLED" && (
                        <button
                          type="button"
                          onClick={() => void handleOrderAction(o.id, { action: "generate_invoice" }, "Branded invoice generated for order.")}
                          className="inline-flex items-center gap-1 px-2 py-1 border border-[var(--admin-border-strong)] cursor-pointer"
                        >
                          <FileText className="w-3 h-3" aria-hidden="true" />
                          <span>Invoice</span>
                        </button>
                      )}
                      {o.status !== "CANCELLED" && o.order_items[0] && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleOrderAction(
                              o.id,
                              { action: "return_item", orderItemId: o.order_items[0].id, returnQty: 1, restock: true },
                              "Recorded return and restored stock."
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 border border-[var(--admin-border-strong)] cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Return</span>
                        </button>
                      )}
                      {o.status !== "CANCELLED" && (
                        <button
                          type="button"
                          onClick={() => void handleOrderAction(o.id, { action: "cancel_order" }, "Order cancelled and stock restored.")}
                          className="inline-flex items-center gap-1 px-2 py-1 border border-red-400/50 text-red-700 dark:text-red-300 cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
