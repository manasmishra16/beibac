"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Archive,
  Calculator,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Globe,
  History,
  Lock,
  MessageSquareHeart,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Upload,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/finance/money";
import { exportRowsToCsv } from "@/lib/finance/exports";

interface DesignArchiveItem {
  id: string;
  stage: string;
  title: string;
  notes: string;
  media_url: string | null;
  revision_number: number;
  recorded_on: string;
  linked_event_id: string | null;
  linked_milestone_id: string | null;
}

interface ProductFeedbackItem {
  id: string;
  customer_name: string;
  satisfaction_rating: number;
  comfort_observations: string;
  requested_improvements: string;
  created_at: string;
}

interface ProductCosting {
  fabric_cost: number;
  accessories_cost: number;
  labour_cost: number;
  embroidery_cost: number;
  packaging_cost: number;
  transport_cost: number;
  overhead_cost: number;
  units_per_batch: number;
  total_manufacturing_cost: number;
  cost_per_unit: number;
}

interface ProductRow {
  id: string;
  slug: string;
  sku: string | null;
  title: string;
  category: string;
  subcategory: string | null;
  tagline: string;
  description: string;
  fabric_composition: string;
  material_info: string;
  care_instructions: string[];
  available_colors: string[];
  size_options: string[];
  adaptive_attributes: string[];
  customisation_options: string;
  price_amount: number | null;
  discount_amount: number;
  show_price_publicly: boolean;
  availability_note: string;
  seo_title: string | null;
  seo_description: string | null;
  before_image_url: string | null;
  before_image_caption: string | null;
  after_image_url: string | null;
  after_image_caption: string | null;
  passport_code: string | null;
  featured: boolean;
  workflow_status: string;
  visibility: string;
  deleted_at: string | null;
  collections: { id: string; title: string } | null;
  product_variants: { id: string; sku: string; available_stock: number; sold_stock: number }[];
  costing: ProductCosting | null;
  designArchive: DesignArchiveItem[];
  feedback: ProductFeedbackItem[];
}

const ADAPTIVE_OPTIONS = [
  "Easy-access zippers",
  "Magnetic closure options",
  "Adjustable waistbands",
  "Assistive pull loops",
  "Seated-wear design",
  "One-handed dressing features",
  "Sensory-friendly fabrics",
  "Custom fitting",
];

export function ProductsStudioClient() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [collections, setCollections] = useState<{ id: string; title: string }[]>([]);
  const [canSeeFinance, setCanSeeFinance] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Create/Edit Product Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    id: "",
    title: "",
    sku: "",
    collectionId: "",
    category: "Adaptive Clothing",
    subcategory: "",
    tagline: "",
    description: "",
    fabricComposition: "",
    careText: "",
    colorsText: "Indigo, Charcoal",
    sizesText: "S, M, L, XL",
    adaptiveAttributes: [] as string[],
    customisationOptions: "",
    priceAmount: "",
    discountAmount: "0",
    showPricePublicly: false,
    availabilityNote: "Made to order / studio showcase.",
    seoTitle: "",
    seoDescription: "",
    beforeImageUrl: "",
    beforeImageCaption: "",
    afterImageUrl: "",
    afterImageCaption: "",
    coverImageUrl: "",
    featured: false,
    // Confidential Costing Calculator
    fabricCost: "0",
    accessoriesCost: "0",
    labourCost: "0",
    embroideryCost: "0",
    packagingCost: "0",
    transportCost: "0",
    overheadCost: "0",
    unitsPerBatch: "1",
  });

  // Modals: Passport QR, Design Archive, Feedback, Preview, Bulk Import
  const [passportProduct, setPassportProduct] = useState<ProductRow | null>(null);
  const [passportQrUrl, setPassportQrUrl] = useState<string>("");
  const [archiveProduct, setArchiveProduct] = useState<ProductRow | null>(null);
  const [archiveForm, setArchiveForm] = useState({
    stage: "SKETCH",
    title: "",
    notes: "",
    mediaUrl: "",
    revisionNumber: "1",
    recordedOn: new Date().toISOString().slice(0, 10),
    linkToPreviousWork: false,
    publishToJourney: false,
  });
  const [fbProduct, setFbProduct] = useState<ProductRow | null>(null);
  const [fbForm, setFbForm] = useState({
    customerName: "",
    satisfactionRating: 5,
    comfortObservations: "",
    requestedImprovements: "",
  });
  const [previewProduct, setPreviewProduct] = useState<ProductRow | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/products");
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        products?: ProductRow[];
        collections?: { id: string; title: string }[];
        canSeeFinance?: boolean;
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Unable to load products.");
        return;
      }
      setProducts(data.products ?? []);
      setCollections(data.collections ?? []);
      setCanSeeFinance(Boolean(data.canSeeFinance));
    } catch {
      setError("Network error while loading products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  // Live Product Costing Calculator (clearly distinguishes Gross Margin vs Markup)
  const costingCalc = useMemo(() => {
    const total =
      Number(form.fabricCost || 0) +
      Number(form.accessoriesCost || 0) +
      Number(form.labourCost || 0) +
      Number(form.embroideryCost || 0) +
      Number(form.packagingCost || 0) +
      Number(form.transportCost || 0) +
      Number(form.overheadCost || 0);
    const units = Math.max(1, Number(form.unitsPerBatch || 1));
    const costPerUnit = Number((total / units).toFixed(2));
    const selling = Number(form.priceAmount || 0);
    const profit = Number((selling - costPerUnit).toFixed(2));
    const grossMarginPct = selling > 0 ? Number(((profit / selling) * 100).toFixed(1)) : 0;
    const markupPct = costPerUnit > 0 ? Number(((profit / costPerUnit) * 100).toFixed(1)) : 0;
    return { total: Number(total.toFixed(2)), costPerUnit, profit, grossMarginPct, markupPct };
  }, [form]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!showArchived && p.deleted_at) return false;
      if (showArchived && !p.deleted_at) return false;
      if (q && !`${p.title} ${p.sku || ""} ${p.category} ${p.slug}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, search, showArchived]);

  const openPassport = async (p: ProductRow) => {
    setPassportProduct(p);
    const url = `${window.location.origin}/collections/${p.slug}?passport=${encodeURIComponent(p.passport_code || p.slug)}`;
    const qrDataUrl = await QRCode.toDataURL(url, {
      width: 240,
      margin: 2,
      color: { dark: "#682D40", light: "#FAF7F2" },
    });
    setPassportQrUrl(qrDataUrl);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id || undefined,
          title: form.title,
          sku: form.sku,
          collectionId: form.collectionId || null,
          category: form.category,
          subcategory: form.subcategory,
          tagline: form.tagline,
          description: form.description,
          fabricComposition: form.fabricComposition,
          careInstructions: form.careText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          availableColors: form.colorsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          sizeOptions: form.sizesText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          adaptiveAttributes: form.adaptiveAttributes,
          customisationOptions: form.customisationOptions,
          priceAmount: form.priceAmount ? Number(form.priceAmount) : null,
          discountAmount: Number(form.discountAmount || 0),
          showPricePublicly: form.showPricePublicly,
          availabilityNote: form.availabilityNote,
          seoTitle: form.seoTitle,
          seoDescription: form.seoDescription,
          beforeImageUrl: form.beforeImageUrl,
          beforeImageCaption: form.beforeImageCaption,
          afterImageUrl: form.afterImageUrl,
          afterImageCaption: form.afterImageCaption,
          coverImageUrl: form.coverImageUrl,
          featured: form.featured,
          costing: canSeeFinance
            ? {
                fabricCost: Number(form.fabricCost || 0),
                accessoriesCost: Number(form.accessoriesCost || 0),
                labourCost: Number(form.labourCost || 0),
                embroideryCost: Number(form.embroideryCost || 0),
                packagingCost: Number(form.packagingCost || 0),
                transportCost: Number(form.transportCost || 0),
                overheadCost: Number(form.overheadCost || 0),
                unitsPerBatch: Math.max(1, Number(form.unitsPerBatch || 1)),
              }
            : undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Could not save product.");
        return;
      }
      setModalOpen(false);
      setFeedbackMsg(form.id ? "Product updated." : "Product created with SKU variants and Digital Passport.");
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleLifecycle = async (
    p: ProductRow,
    action: "publish" | "unpublish" | "archive" | "restore" | "duplicate"
  ) => {
    const res = await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, action }),
    });
    if (res.ok) {
      setFeedbackMsg(`Product "${p.title}" updated (${action}).`);
      await load();
    }
  };

  const handleAddArchive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archiveProduct) return;
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_design_archive",
        productId: archiveProduct.id,
        ...archiveForm,
        revisionNumber: Number(archiveForm.revisionNumber || 1),
      }),
    });
    if (res.ok) {
      setFeedbackMsg(
        archiveForm.linkToPreviousWork
          ? "Saved design milestone and linked launch to Previous Work archive."
          : "Saved to Product Design Archive."
      );
      setArchiveForm({
        stage: "SKETCH",
        title: "",
        notes: "",
        mediaUrl: "",
        revisionNumber: "1",
        recordedOn: new Date().toISOString().slice(0, 10),
        linkToPreviousWork: false,
        publishToJourney: false,
      });
      setArchiveProduct(null);
      await load();
    }
  };

  const handleAddFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbProduct) return;
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_feedback",
        productId: fbProduct.id,
        ...fbForm,
      }),
    });
    if (res.ok) {
      setFeedbackMsg("Customer product feedback recorded.");
      setFbForm({ customerName: "", satisfactionRating: 5, comfortObservations: "", requestedImprovements: "" });
      setFbProduct(null);
      await load();
    }
  };

  const parsedImport = useMemo(() => {
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    return lines.slice(1).map((line) => {
      const vals = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
      const o: Record<string, string> = {};
      headers.forEach((h, i) => {
        o[h] = vals[i] ?? "";
      });
      return o;
    });
  }, [csvText]);

  const handleBulkImport = async () => {
    if (parsedImport.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_import", rows: parsedImport }),
      });
      const data = (await res.json()) as { ok?: boolean; imported?: number; skipped?: number };
      if (res.ok && data.ok) {
        setImportOpen(false);
        setCsvText("");
        setFeedbackMsg(`Imported ${data.imported ?? 0} product(s); skipped ${data.skipped ?? 0} duplicate SKU(s).`);
        await load();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Adaptive Fashion Catalogue, Costing &amp; Digital Passports
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Product Studio</h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Manage SKUs, selectable adaptive attributes, confidential costing, design archives, customer feedback, and QR Digital Product Passports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportRowsToCsv(
                [{ title: "Example Adaptive Kurta", sku: "BEI-KRT-01", category: "Adaptive Clothing", fabric: "Handloom Cotton", price: "2499", size: "M", color: "Ivory", stock: "5" }],
                "beibac-product-import-template"
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Template</span>
          </button>
          {canSeeFinance && (
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bulk Import</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setForm({
                id: "",
                title: "",
                sku: "",
                collectionId: collections[0]?.id || "",
                category: "Adaptive Clothing",
                subcategory: "",
                tagline: "",
                description: "",
                fabricComposition: "",
                careText: "",
                colorsText: "Indigo, Charcoal",
                sizesText: "S, M, L, XL",
                adaptiveAttributes: [],
                customisationOptions: "",
                priceAmount: "",
                discountAmount: "0",
                showPricePublicly: false,
                availabilityNote: "Made to order / studio showcase.",
                seoTitle: "",
                seoDescription: "",
                beforeImageUrl: "",
                beforeImageCaption: "",
                afterImageUrl: "",
                afterImageCaption: "",
                coverImageUrl: "",
                featured: false,
                fabricCost: "0",
                accessoriesCost: "0",
                labourCost: "0",
                embroideryCost: "0",
                packagingCost: "0",
                transportCost: "0",
                overheadCost: "0",
                unitsPerBatch: "1",
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Product</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 border border-red-400/50 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {feedbackMsg && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#3B5538] dark:text-[#A5BDA1] shrink-0" aria-hidden="true" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Search & Archive Toggle */}
      <div className="admin-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by title, SKU, or category..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-transparent border border-[var(--admin-border-strong)]"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowArchived((s) => !s)}
          className="px-3 py-2 text-xs border border-[var(--admin-border-strong)] cursor-pointer"
        >
          {showArchived ? "Show Active Products" : "View Archived"}
        </button>
      </div>

      {/* Product List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-full admin-card p-8 text-center text-xs text-[var(--admin-text-muted)]">
            Loading BEIBAC Product Studio...
          </div>
        ) : filtered.length === 0 ? (
          <div className="col-span-full admin-card p-10 text-center text-xs text-[var(--admin-text-muted)]">
            No products match this view.
          </div>
        ) : (
          filtered.map((p) => {
            const totalStock = (p.product_variants ?? []).reduce((a, v) => a + Number(v.available_stock || 0), 0);
            const avgRating =
              p.feedback.length > 0
                ? (p.feedback.reduce((a, f) => a + f.satisfaction_rating, 0) / p.feedback.length).toFixed(1)
                : null;
            return (
              <div key={p.id} className="admin-card p-5 space-y-4 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[0.66rem] text-[var(--admin-accent)]">
                        {p.sku || p.passport_code || "NO-SKU"}
                      </span>
                      <span className="px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.12em] bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]">
                        {p.workflow_status}
                      </span>
                      {p.visibility === "PUBLIC" ? (
                        <Globe className="w-3.5 h-3.5 text-[#3B5538] dark:text-[#A5BDA1]" aria-label="Public" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" aria-label="Private" />
                      )}
                    </div>
                    <h2 className="font-serif text-xl mt-1">{p.title}</h2>
                    <p className="text-[var(--admin-text-muted)]">
                      {p.category}
                      {p.collections?.title ? ` · ${p.collections.title}` : ""} · Stock: {totalStock}
                      {avgRating ? ` · Rating: ${avgRating}/5 (${p.feedback.length})` : ""}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-semibold">
                      {p.price_amount ? formatINR(p.price_amount) : "Price unset"}
                    </p>
                    {canSeeFinance && p.costing && (
                      <p className="text-[0.66rem] text-[var(--admin-text-muted)]">
                        Cost: {formatINR(p.costing.cost_per_unit)}/u
                      </p>
                    )}
                  </div>
                </div>

                {(p.adaptive_attributes ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {p.adaptive_attributes.map((attr) => (
                      <span key={attr} className="px-2 py-0.5 text-[0.64rem] admin-surface-alt">
                        {attr}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--admin-border)]">
                  <button
                    type="button"
                    onClick={() => void openPassport(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--admin-border-strong)] hover:border-[var(--admin-accent)] cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Passport QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setArchiveProduct(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--admin-border-strong)] hover:border-[var(--admin-accent)] cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Design Archive ({p.designArchive.length})</span>
                  </button>
                  {canSeeFinance && (
                    <button
                      type="button"
                      onClick={() => setFbProduct(p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--admin-border-strong)] hover:border-[var(--admin-accent)] cursor-pointer"
                    >
                      <MessageSquareHeart className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Feedback ({p.feedback.length})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewProduct(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--admin-border-strong)] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </button>
                  {!p.deleted_at ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void handleLifecycle(
                            p,
                            p.workflow_status === "PUBLISHED" ? "unpublish" : "publish"
                          )
                        }
                        className="px-2.5 py-1.5 bg-burgundy text-ivory cursor-pointer"
                      >
                        {p.workflow_status === "PUBLISHED" ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleLifecycle(p, "duplicate")}
                        aria-label={`Duplicate ${p.title}`}
                        className="p-1.5 border border-[var(--admin-border)] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleLifecycle(p, "archive")}
                        aria-label={`Archive ${p.title}`}
                        className="p-1.5 border border-[var(--admin-border)] cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleLifecycle(p, "restore")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-burgundy text-ivory cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Restore</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create/Edit Product + Interactive Costing Calculator Modal */}
      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-label="Product Studio Editor" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-4xl admin-card p-6 max-h-[92vh] overflow-y-auto space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">New Product &amp; Costing Studio</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Product Name *</label>
                  <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Unique SKU</label>
                  <input type="text" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="BEI-DNM-01" className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Collection</label>
                  <select value={form.collectionId} onChange={(e) => setForm({ ...form, collectionId: e.target.value })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    <option value="">Unassigned</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Category</label>
                  <input type="text" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Sizes (comma separated)</label>
                  <input type="text" value={form.sizesText} onChange={(e) => setForm({ ...form, sizesText: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Colours (comma separated)</label>
                  <input type="text" value={form.colorsText} onChange={(e) => setForm({ ...form, colorsText: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Description</label>
                  <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Fabric Composition &amp; Care</label>
                  <textarea rows={2} value={form.fabricComposition} onChange={(e) => setForm({ ...form, fabricComposition: e.target.value })} placeholder="98% Organic Cotton, 2% Elastane..." className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>

              {/* Selectable Adaptive Clothing Attributes */}
              <div className="space-y-2 border-t border-[var(--admin-border)] pt-3">
                <p className="font-medium uppercase tracking-[0.14em] text-[0.65rem] text-[var(--admin-accent)]">
                  Verified Adaptive Attributes (select only features this garment actually possesses)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ADAPTIVE_OPTIONS.map((opt) => {
                    const checked = form.adaptiveAttributes.includes(opt);
                    return (
                      <label key={opt} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              adaptiveAttributes: e.target.checked
                                ? [...form.adaptiveAttributes, opt]
                                : form.adaptiveAttributes.filter((x) => x !== opt),
                            })
                          }
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Product Cost Calculator (Confidential) */}
              {canSeeFinance && (
                <div className="admin-surface-alt p-4 space-y-3 border border-[var(--admin-border-strong)]">
                  <div className="flex items-center gap-2 font-medium text-[var(--admin-accent)]">
                    <Calculator className="w-4 h-4" aria-hidden="true" />
                    <span>Confidential Product Costing &amp; Margin Scenario Calculator (INR)</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(
                      [
                        ["fabricCost", "Fabric Cost"],
                        ["accessoriesCost", "Accessories / Trims"],
                        ["labourCost", "Labour Cost"],
                        ["embroideryCost", "Embroidery Cost"],
                        ["packagingCost", "Packaging"],
                        ["transportCost", "Transport"],
                        ["overheadCost", "Allocated Overheads"],
                        ["unitsPerBatch", "Units in Batch"],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key}>
                        <label className="block mb-1 text-[0.66rem]">{label}</label>
                        <input
                          type="number"
                          min={key === "unitsPerBatch" ? "1" : "0"}
                          step={key === "unitsPerBatch" ? "1" : "0.01"}
                          value={form[key]}
                          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                          className="w-full px-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-[var(--admin-border)] font-mono">
                    <div>
                      <p className="text-[0.62rem] text-[var(--admin-text-muted)]">Selling Price (INR)</p>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.priceAmount}
                        onChange={(e) => setForm({ ...form, priceAmount: e.target.value })}
                        placeholder="0.00"
                        className="w-full mt-0.5 px-2 py-1 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                      />
                    </div>
                    <div>
                      <p className="text-[0.62rem] text-[var(--admin-text-muted)]">Total Mfg Cost</p>
                      <p className="font-semibold mt-1">{formatINR(costingCalc.total)}</p>
                    </div>
                    <div>
                      <p className="text-[0.62rem] text-[var(--admin-text-muted)]">Cost / Unit</p>
                      <p className="font-semibold mt-1">{formatINR(costingCalc.costPerUnit)}</p>
                    </div>
                    <div>
                      <p className="text-[0.62rem] text-[var(--admin-text-muted)]">Gross Margin %</p>
                      <p className="font-semibold mt-1 text-[#3B5538] dark:text-[#A5BDA1]">
                        {costingCalc.grossMarginPct}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[0.62rem] text-[var(--admin-text-muted)]">Markup %</p>
                      <p className="font-semibold mt-1 text-[var(--admin-accent)]">
                        {costingCalc.markupPct}%
                      </p>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.showPricePublicly}
                      onChange={(e) => setForm({ ...form, showPricePublicly: e.target.checked })}
                    />
                    <span>Show selling price on public website (costing &amp; margins remain strictly private)</span>
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">
                  {submitting ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Digital Product Passport QR Modal */}
      {passportProduct && (
        <div role="dialog" aria-modal="true" aria-label="Digital Product Passport QR" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-md admin-card p-6 space-y-4 text-xs text-center">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2 text-left">
              <div>
                <p className="text-[0.62rem] uppercase tracking-[0.18em] text-[var(--admin-accent)]">Digital Product Passport</p>
                <h2 className="font-serif text-lg">{passportProduct.title}</h2>
              </div>
              <button type="button" onClick={() => setPassportProduct(null)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {passportQrUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={passportQrUrl}
                alt={`Digital Product Passport QR code for ${passportProduct.title}`}
                className="mx-auto border border-[var(--admin-border-strong)] p-2 bg-[#FAF7F2]"
                width={220}
                height={220}
              />
            )}
            <p className="font-mono text-[0.72rem]">{passportProduct.passport_code}</p>
            <p className="text-[var(--admin-text-muted)]">
              Scans directly to <code>/collections/{passportProduct.slug}</code> with verified adaptive features, fabric composition, and garment care instructions.
            </p>
            <div className="flex justify-center gap-2">
              <a
                href={passportQrUrl}
                download={`${passportProduct.slug}-passport-qr.png`}
                className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em]"
              >
                Download QR Tag
              </a>
              <button type="button" onClick={() => setPassportProduct(null)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Design Archive & Launch History Modal */}
      {archiveProduct && (
        <div role="dialog" aria-modal="true" aria-label="Product Design Archive" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-xl admin-card p-6 max-h-[90vh] overflow-y-auto space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h2 className="font-serif text-lg">{archiveProduct.title} — Design Archive</h2>
                <p className="text-[var(--admin-text-muted)]">Sketches, prototypes, revisions, and Previous Work launch links</p>
              </div>
              <button type="button" onClick={() => setArchiveProduct(null)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {archiveProduct.designArchive.length === 0 ? (
                <p className="text-[var(--admin-text-muted)]">No design archive entries logged yet.</p>
              ) : (
                archiveProduct.designArchive.map((a) => (
                  <div key={a.id} className="admin-surface-alt p-3">
                    <p className="text-[0.64rem] uppercase tracking-[0.14em] text-[var(--admin-accent)]">
                      {a.stage} · Rev {a.revision_number} · {a.recorded_on}
                    </p>
                    <p className="font-medium mt-0.5">{a.title}</p>
                    <p className="text-[var(--admin-text-muted)] mt-0.5">{a.notes}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleAddArchive} className="space-y-3 border-t border-[var(--admin-border)] pt-3">
              <div className="grid grid-cols-2 gap-3">
                <select value={archiveForm.stage} onChange={(e) => setArchiveForm({ ...archiveForm, stage: e.target.value })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                  <option value="SKETCH">Initial Sketch</option>
                  <option value="PROTOTYPE">Prototype</option>
                  <option value="REVISION">Design Revision</option>
                  <option value="FINAL_PHOTO">Final Photograph</option>
                  <option value="LAUNCH_HISTORY">Completed Launch</option>
                </select>
                <input type="date" value={archiveForm.recordedOn} onChange={(e) => setArchiveForm({ ...archiveForm, recordedOn: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <input type="text" required placeholder="Milestone title" value={archiveForm.title} onChange={(e) => setArchiveForm({ ...archiveForm, title: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <textarea rows={2} placeholder="Design notes & observations..." value={archiveForm.notes} onChange={(e) => setArchiveForm({ ...archiveForm, notes: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={archiveForm.linkToPreviousWork} onChange={(e) => setArchiveForm({ ...archiveForm, linkToPreviousWork: e.target.checked })} />
                <span>Automatically log this launch into internal Previous Work archive</span>
              </label>
              {archiveForm.linkToPreviousWork && (
                <label className="flex items-center gap-2 cursor-pointer pl-5">
                  <input type="checkbox" checked={archiveForm.publishToJourney} onChange={(e) => setArchiveForm({ ...archiveForm, publishToJourney: e.target.checked })} />
                  <span>Also publish milestone to public Brand Journey timeline</span>
                </label>
              )}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setArchiveProduct(null)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Close</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Save Archive Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Product Feedback Modal */}
      {fbProduct && (
        <div role="dialog" aria-modal="true" aria-label="Product Customer Feedback" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-lg admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-lg">{fbProduct.title} — Customer Feedback</h2>
              <button type="button" onClick={() => setFbProduct(null)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleAddFeedback} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input type="text" required placeholder="Customer Name" value={fbForm.customerName} onChange={(e) => setFbForm({ ...fbForm, customerName: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <select value={fbForm.satisfactionRating} onChange={(e) => setFbForm({ ...fbForm, satisfactionRating: Number(e.target.value) })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>Satisfaction: {r} / 5</option>
                  ))}
                </select>
              </div>
              <textarea rows={2} required placeholder="Comfort observations (fit, closures, fabric feel)..." value={fbForm.comfortObservations} onChange={(e) => setFbForm({ ...fbForm, comfortObservations: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <textarea rows={2} placeholder="Requested improvements..." value={fbForm.requestedImprovements} onChange={(e) => setFbForm({ ...fbForm, requestedImprovements: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setFbProduct(null)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Record Feedback</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Public Preview Modal */}
      {previewProduct && (
        <div role="dialog" aria-modal="true" aria-label="Public Product Preview" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-xl bg-[#FAF7F2] text-[#242424] p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#682D40]/20 pb-3">
              <span className="uppercase tracking-[0.18em] text-[#682D40] font-semibold">Live Public Preview (No Costing Exposed)</span>
              <button type="button" onClick={() => setPreviewProduct(null)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <h2 className="font-serif text-2xl">{previewProduct.title}</h2>
            <p className="text-[#4A4744]">{previewProduct.description || previewProduct.tagline}</p>
            <p className="font-medium">
              {previewProduct.show_price_publicly && previewProduct.price_amount
                ? formatINR(previewProduct.price_amount)
                : previewProduct.availability_note}
            </p>
            {(previewProduct.adaptive_attributes ?? []).length > 0 && (
              <ul className="list-disc pl-5 space-y-1">
                {previewProduct.adaptive_attributes.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {importOpen && (
        <div role="dialog" aria-modal="true" aria-label="Bulk Product Import" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-xl admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-lg">Bulk Product Import (CSV)</h2>
              <button type="button" onClick={() => setImportOpen(false)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <p className="text-[var(--admin-text-muted)]">Headers: <code>title,sku,category,fabric,price,size,color,stock</code></p>
            <textarea rows={5} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="w-full p-3 font-mono bg-transparent border border-[var(--admin-border-strong)]" />
            {parsedImport.length > 0 && <p className="text-[#3B5538] dark:text-[#A5BDA1]">Validated {parsedImport.length} row(s). Duplicate SKUs will be skipped automatically.</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setImportOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
              <button type="button" disabled={parsedImport.length === 0 || submitting} onClick={() => void handleBulkImport()} className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] disabled:opacity-40 cursor-pointer">
                Import {parsedImport.length} Products
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
