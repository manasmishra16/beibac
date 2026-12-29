"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  Eye,
  Lock,
  Plus,
  Printer,
  Search,
  Send,
  X,
} from "lucide-react";
import type { AppRole } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

export interface HistoricalRecord {
  id: string;
  source: "event" | "project" | "task";
  slug?: string;
  title: string;
  dateISO: string;
  year: string;
  monthLabel: string;
  category: string;
  location: string;
  organiser?: string;
  description: string;
  workflowStatus: string;
  visibility: string;
  showInJourney?: boolean;
  showInGallery?: boolean;
  privateNotes?: string;
  expenses?: number | null;
  revenue?: number | null;
}

const CATEGORIES = [
  "All",
  "Exhibition",
  "Workshop",
  "Awareness Campaign",
  "Product Launch",
  "Collaboration",
  "Meeting",
  "Achievement",
  "Social Initiative",
  "Media Appearance",
  "Inclusion Summit",
  "Community Meet",
  "Education Dialogue",
  "Completed Project",
  "Completed Task",
];

export function PreviousWorkClient({
  initialRecords,
  roles,
}: {
  initialRecords: HistoricalRecord[];
  roles: AppRole[];
}) {
  const canPublish = roles.includes("SUPER_ADMIN") || roles.includes("ADMIN");
  const canPrivate = roles.includes("SUPER_ADMIN") || roles.includes("ADMIN");

  const [records, setRecords] = useState<HistoricalRecord[]>(initialRecords);
  const [selectedYear, setSelectedYear] = useState("All Years");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [previewRec, setPreviewRec] = useState<HistoricalRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    date: "2025-08-15",
    category: "Exhibition",
    location: "New Delhi",
    organiser: "BEIBAC",
    description: "",
    outcomes: "",
    showInJourney: true,
    showInGallery: false,
    privateNotes: "",
    expenses: "",
  });

  const years = useMemo(
    () => [
      "All Years",
      ...Array.from(new Set(records.map((r) => r.year))).sort(
        (a, b) => Number(b) - Number(a)
      ),
    ],
    [records]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (selectedYear !== "All Years" && r.year !== selectedYear) return false;
      if (selectedCategory !== "All" && r.category !== selectedCategory) return false;
      if (q) {
        const hay = `${r.title} ${r.description} ${r.location} ${r.category} ${r.year}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, selectedYear, selectedCategory, query]);

  // Group filtered records by Year -> Month
  const grouped = useMemo(() => {
    const map = new Map<string, HistoricalRecord[]>();
    for (const rec of filtered) {
      const key = `${rec.year} · ${rec.monthLabel}`;
      const list = map.get(key) ?? [];
      list.push(rec);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const handleRecordHistorical = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const slug = `${form.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}-${form.date.slice(0, 4)}`;

      const res = await fetch("/api/admin/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          title: form.title,
          description: form.description,
          category: form.category,
          lifecycle: "previous",
          workflowStatus: "DRAFT",
          visibility: "PRIVATE",
          featured: false,
          showInJourney: form.showInJourney,
          showInGallery: form.showInGallery,
          eventDate: form.date,
          displayDate: form.date.slice(0, 4),
          location: form.location,
          city: form.location,
          outcomes: form.outcomes.split("\n").map((s) => s.trim()).filter(Boolean),
          privateNotes: form.privateNotes,
          actualExpense: form.expenses ? Number(form.expenses) : null,
          changeSummary: "Recorded historical activity in Previous Work archive",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; id?: string };
      if (res.ok && data.ok) {
        const d = new Date(form.date);
        const newRec: HistoricalRecord = {
          id: data.id || slug,
          source: "event",
          slug,
          title: form.title,
          dateISO: form.date,
          year: form.date.slice(0, 4),
          monthLabel: d.toLocaleDateString("en-IN", { month: "long" }),
          category: form.category,
          location: form.location,
          organiser: form.organiser,
          description: form.description,
          workflowStatus: "DRAFT",
          visibility: "PRIVATE",
          showInJourney: form.showInJourney,
          showInGallery: form.showInGallery,
          privateNotes: form.privateNotes,
          expenses: form.expenses ? Number(form.expenses) : null,
        };
        setRecords((prev) => [newRec, ...prev]);
        setModalOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePublishEvent = async (rec: HistoricalRecord) => {
    if (rec.source !== "event") return;
    await fetch("/api/admin/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: rec.id, slug: rec.slug, action: "publish" }),
    });
    setRecords((prev) =>
      prev.map((r) =>
        r.id === rec.id
          ? { ...r, workflowStatus: "PUBLISHED", visibility: "PUBLIC" }
          : r
      )
    );
  };

  const exportSingleJson = (rec: HistoricalRecord) => {
    const safeExport = {
      title: rec.title,
      date: rec.dateISO,
      category: rec.category,
      location: rec.location,
      description: rec.description,
      status: rec.workflowStatus,
    };
    const blob = new Blob([JSON.stringify(safeExport, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `beibac-history-${rec.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--admin-border)]">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Digital History · Unified Archive (Events + Completed Projects &amp; Work)
          </p>
          <h1 className="mt-1.5 font-serif text-4xl">Previous Work</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 admin-card text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Report</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.16em] hover:bg-burgundy-deep cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Record Historical Work</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search exhibitions, UDAAN, Shiksha Samvad, completed projects..."
            className="w-full pl-9 pr-3 py-2 admin-card text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter archive by year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-3 py-2 admin-card text-xs uppercase tracking-[0.12em]"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter archive by category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 admin-card text-xs uppercase tracking-[0.12em]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Year & Month Grouped Digital History */}
      {grouped.length === 0 ? (
        <div className="admin-card p-12 text-center space-y-2">
          <p className="font-serif text-3xl">No Historical Records Found</p>
          <p className="text-sm text-[var(--admin-text-muted)]">
            Completed projects, completed tasks, and past events appear here
            automatically without duplicating data.
          </p>
        </div>
      ) : (
        <div className="space-y-10">
          {grouped.map(([groupTitle, items]) => (
            <section key={groupTitle} className="space-y-4">
              <h2 className="text-xs uppercase tracking-[0.22em] text-[var(--admin-accent)] font-semibold border-b border-[var(--admin-border)] pb-2">
                {groupTitle} ({items.length})
              </h2>
              <div className="space-y-4">
                {items.map((rec) => (
                  <article key={`${rec.source}-${rec.id}`} className="admin-card p-5 sm:p-6 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-[0.65rem] uppercase tracking-[0.16em]">
                          <span className="px-2 py-0.5 bg-burgundy text-ivory">
                            {rec.category}
                          </span>
                          <span className="px-2 py-0.5 admin-surface-alt">
                            Source: {rec.source}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5",
                              rec.workflowStatus === "PUBLISHED"
                                ? "bg-[var(--admin-sage-soft)] text-[var(--admin-sage)]"
                                : "admin-surface-alt text-[var(--admin-text-muted)]"
                            )}
                          >
                            {rec.workflowStatus} · {rec.visibility}
                          </span>
                        </div>
                        <h3 className="font-serif text-2xl sm:text-3xl">
                          {rec.source === "project" ? (
                            <Link href={`/admin/projects/${rec.id}`} className="hover:text-[var(--admin-accent)]">
                              {rec.title}
                            </Link>
                          ) : (
                            rec.title
                          )}
                        </h3>
                        <p className="text-xs text-[var(--admin-text-muted)]">
                          {rec.dateISO.slice(0, 10)} · {rec.location}
                        </p>
                        <p className="text-sm text-[var(--admin-text-muted)] max-w-3xl leading-relaxed">
                          {rec.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                        <button
                          type="button"
                          onClick={() => setPreviewRec(rec)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 admin-surface-alt text-xs hover:border-[var(--admin-accent)] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Public Preview</span>
                        </button>

                        {canPublish &&
                          rec.source === "event" &&
                          rec.workflowStatus !== "PUBLISHED" && (
                            <button
                              type="button"
                              onClick={() => handlePublishEvent(rec)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 bg-burgundy text-ivory text-xs cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Publish</span>
                            </button>
                          )}

                        <button
                          type="button"
                          onClick={() => exportSingleJson(rec)}
                          aria-label={`Export ${rec.title} as JSON`}
                          className="p-2 admin-surface-alt hover:border-[var(--admin-accent)] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {canPrivate && (rec.privateNotes || rec.expenses != null) && (
                      <div className="pt-3 border-t border-[var(--admin-border)] flex flex-wrap items-center gap-4 text-xs text-[var(--admin-text-muted)]">
                        <span className="inline-flex items-center gap-1 text-[var(--admin-accent)] font-medium">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          Internal Only:
                        </span>
                        {rec.expenses != null && (
                          <span>Expense: ₹{rec.expenses.toLocaleString("en-IN")}</span>
                        )}
                        {rec.privateNotes && (
                          <span className="truncate max-w-md">{rec.privateNotes}</span>
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Public Preview Modal */}
      {previewRec && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Public Historical Preview"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="admin-card max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <span className="text-xs uppercase tracking-[0.18em] text-[var(--admin-accent)]">
                Public Visitor Preview (Internal Notes &amp; Financials Excluded)
              </span>
              <button
                type="button"
                onClick={() => setPreviewRec(null)}
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <h3 className="font-serif text-3xl">{previewRec.title}</h3>
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--admin-text-muted)]">
              {previewRec.year} · {previewRec.category} · {previewRec.location}
            </p>
            <p className="text-sm text-[var(--admin-text-muted)] leading-relaxed">
              {previewRec.description}
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs text-[var(--admin-sage)]">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Private expenses and internal notes are stripped from public views.
            </p>
          </div>
        </div>
      )}

      {/* Record Historical Work Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Record Historical Work"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleRecordHistorical}
            className="admin-card max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-4 text-sm"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h2 className="font-serif text-3xl">Record Previous Work</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Activity Date *
                </label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                >
                  {CATEGORIES.filter((c) => c !== "All").map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Location *
                </label>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                Public Description *
              </label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full admin-surface-alt px-3 py-2"
              />
            </div>

            <div className="flex flex-wrap gap-5 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showInJourney}
                  onChange={(e) =>
                    setForm({ ...form, showInJourney: e.target.checked })
                  }
                />
                <span>Include in Journey Timeline when published</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showInGallery}
                  onChange={(e) =>
                    setForm({ ...form, showInGallery: e.target.checked })
                  }
                />
                <span>Include in Public Gallery when published</span>
              </label>
            </div>

            {canPrivate && (
              <div className="p-4 admin-surface-alt border-l-2 border-l-burgundy space-y-3">
                <p className="text-xs uppercase tracking-[0.14em] text-[var(--admin-accent)] font-medium">
                  Confidential Notes &amp; Expenses (Internal Only)
                </p>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.expenses}
                  onChange={(e) => setForm({ ...form, expenses: e.target.value })}
                  placeholder="Expenses (INR)"
                  className="w-full admin-card px-3 py-2"
                />
                <textarea
                  rows={2}
                  value={form.privateNotes}
                  onChange={(e) =>
                    setForm({ ...form, privateNotes: e.target.value })
                  }
                  placeholder="Private notes..."
                  className="w-full admin-card px-3 py-2"
                />
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 admin-card text-xs uppercase cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.16em] cursor-pointer"
              >
                {saving ? "Saving..." : "Save as Draft Record"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
