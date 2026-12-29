"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Archive,
  CheckCircle2,
  Eye,
  History,
  Lock,
  Plus,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import type { AppRole, WorkflowStatus } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

interface AdminEventItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  lifecycle: "upcoming" | "ongoing" | "previous";
  workflow_status: WorkflowStatus;
  visibility: "PRIVATE" | "TEAM_ONLY" | "PUBLIC";
  featured: boolean;
  show_in_journey: boolean;
  show_in_gallery: boolean;
  event_date: string;
  display_date: string;
  display_time: string | null;
  location: string;
  city: string;
  cover_image_url: string | null;
  registration_url: string | null;
  participation: string;
  objectives: string[];
  tags: string[];
  deleted_at: string | null;
  event_private_details?:
    | { private_notes: string; internal_budget: number | null; actual_expense: number | null }
    | Array<{ private_notes: string; internal_budget: number | null; actual_expense: number | null }>
    | null;
  event_outcomes?: Array<{ summary: string }>;
  event_collaborators?: Array<{ collaborator_name: string; role: string | null; is_public: boolean }>;
}

interface RevisionItem {
  id: string;
  entity_id: string;
  version_number: number;
  change_summary: string | null;
  created_at: string;
}

const EMPTY_FORM = {
  id: "",
  title: "",
  slug: "",
  description: "",
  category: "Exhibition",
  lifecycle: "upcoming" as "upcoming" | "ongoing" | "previous",
  workflowStatus: "DRAFT" as WorkflowStatus,
  visibility: "PRIVATE" as "PRIVATE" | "TEAM_ONLY" | "PUBLIC",
  featured: false,
  showInJourney: false,
  showInGallery: false,
  eventDate: new Date().toISOString().slice(0, 10),
  displayDate: "2026",
  displayTime: "",
  location: "",
  city: "New Delhi",
  coverImageUrl: "/images/moment-exhibition.jpg",
  registrationUrl: "",
  participation: "",
  objectivesText: "",
  outcomesText: "",
  collaboratorsText: "",
  privateNotes: "",
  internalBudget: "",
  actualExpense: "",
  changeSummary: "",
};

export function AdminEventsManager({ roles }: { roles: AppRole[] }) {
  const canPublish = roles.includes("SUPER_ADMIN") || roles.includes("ADMIN");
  const canPrivate = roles.includes("SUPER_ADMIN") || roles.includes("ADMIN");

  const [events, setEvents] = useState<AdminEventItem[]>([]);
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/events");
      const data = (await res.json()) as {
        ok?: boolean;
        events?: AdminEventItem[];
        revisions?: RevisionItem[];
      };
      if (res.ok && data.ok) {
        setEvents(data.events ?? []);
        setRevisions(data.revisions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadEvents();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadEvents]);

  const startEdit = (ev: AdminEventItem) => {
    const priv = Array.isArray(ev.event_private_details)
      ? ev.event_private_details[0]
      : ev.event_private_details;

    setForm({
      id: ev.id,
      title: ev.title,
      slug: ev.slug,
      description: ev.description,
      category: ev.category,
      lifecycle: ev.lifecycle,
      workflowStatus: ev.workflow_status,
      visibility: ev.visibility,
      featured: ev.featured,
      showInJourney: ev.show_in_journey,
      showInGallery: ev.show_in_gallery,
      eventDate: ev.event_date.slice(0, 10),
      displayDate: ev.display_date,
      displayTime: ev.display_time ?? "",
      location: ev.location,
      city: ev.city,
      coverImageUrl: ev.cover_image_url ?? "",
      registrationUrl: ev.registration_url ?? "",
      participation: ev.participation ?? "",
      objectivesText: (ev.objectives ?? []).join("\n"),
      outcomesText: (ev.event_outcomes ?? []).map((o) => o.summary).join("\n"),
      collaboratorsText: (ev.event_collaborators ?? [])
        .map((c) => c.collaborator_name)
        .join(", "),
      privateNotes: priv?.private_notes ?? "",
      internalBudget: priv?.internal_budget != null ? String(priv.internal_budget) : "",
      actualExpense: priv?.actual_expense != null ? String(priv.actual_expense) : "",
      changeSummary: "",
    });
    setFormOpen(true);
    setError(null);
    setFeedback(null);
  };

  const handleSave = async (overrideStatus?: WorkflowStatus) => {
    setSaving(true);
    setError(null);
    setFeedback(null);

    const statusToSave = overrideStatus ?? form.workflowStatus;
    const visibilityToSave =
      statusToSave === "PUBLISHED" ? "PUBLIC" : form.visibility;

    try {
      const res = await fetch("/api/admin/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id || undefined,
          slug:
            form.slug.trim() ||
            form.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, ""),
          title: form.title,
          description: form.description,
          category: form.category,
          lifecycle: form.lifecycle,
          workflowStatus: statusToSave,
          visibility: visibilityToSave,
          featured: form.featured,
          showInJourney: form.showInJourney,
          showInGallery: form.showInGallery,
          eventDate: form.eventDate,
          displayDate: form.displayDate,
          displayTime: form.displayTime,
          location: form.location,
          city: form.city,
          coverImageUrl: form.coverImageUrl,
          registrationUrl: form.registrationUrl,
          participation: form.participation,
          objectives: form.objectivesText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          outcomes: form.outcomesText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          collaborators: form.collaboratorsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .map((name) => ({ name, role: "", isPublic: true })),
          privateNotes: form.privateNotes,
          internalBudget: form.internalBudget ? Number(form.internalBudget) : null,
          actualExpense: form.actualExpense ? Number(form.actualExpense) : null,
          changeSummary: form.changeSummary,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Could not save event.");
        return;
      }
      setFeedback(`Event saved (${statusToSave}). Public caches revalidated.`);
      setFormOpen(false);
      setForm(EMPTY_FORM);
      await loadEvents();
    } catch {
      setError("Network error while saving event.");
    } finally {
      setSaving(false);
    }
  };

  const handleLifecycleAction = async (
    ev: AdminEventItem,
    action: "archive" | "restore" | "publish"
  ) => {
    await fetch("/api/admin/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ev.id, slug: ev.slug, action }),
    });
    await loadEvents();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 hairline-b">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
            Reference End-to-End CRUD Module
          </p>
          <h1 className="mt-2 font-serif text-4xl text-charcoal">
            Event Management
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM);
            setFormOpen(true);
            setError(null);
            setFeedback(null);
          }}
          className="inline-flex items-center gap-2 px-5 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] hover:bg-burgundy-deep cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create Event</span>
        </button>
      </div>

      {feedback && (
        <div role="status" className="p-4 bg-ivory-warm border-l-2 border-sage-deep flex items-center gap-2.5 text-sm">
          <CheckCircle2 className="w-4 h-4 text-sage-deep" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Event Editor Form */}
      {formOpen && (
        <div className="bg-ivory-warm border border-[var(--beibac-border-strong)] p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-charcoal">
              {form.id ? "Edit Event Record" : "New Event"}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close event editor"
              className="p-1.5 text-charcoal hover:text-burgundy cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                Event Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full bg-ivory border border-[var(--beibac-border-strong)] px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                URL Slug *
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="auto-generated-from-title"
                className="w-full bg-ivory border border-[var(--beibac-border-strong)] px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                Date *
              </label>
              <input
                type="date"
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                className="w-full bg-ivory border border-[var(--beibac-border-strong)] px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                Venue / Location *
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full bg-ivory border border-[var(--beibac-border-strong)] px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                City
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full bg-ivory border border-[var(--beibac-border-strong)] px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                Collaborators (comma-separated)
              </label>
              <input
                type="text"
                value={form.collaboratorsText}
                onChange={(e) =>
                  setForm({ ...form, collaboratorsText: e.target.value })
                }
                className="w-full bg-ivory border border-[var(--beibac-border-strong)] px-3 py-2"
              />
            </div>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                Public Description *
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full bg-ivory border border-[var(--beibac-border-strong)] px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Objectives (one per line)
                </label>
                <textarea
                  rows={3}
                  value={form.objectivesText}
                  onChange={(e) =>
                    setForm({ ...form, objectivesText: e.target.value })
                  }
                  className="w-full bg-ivory border border-[var(--beibac-border-strong)] px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Outcomes &amp; Achievements (one per line)
                </label>
                <textarea
                  rows={3}
                  value={form.outcomesText}
                  onChange={(e) =>
                    setForm({ ...form, outcomesText: e.target.value })
                  }
                  className="w-full bg-ivory border border-[var(--beibac-border-strong)] px-3 py-2"
                />
              </div>
            </div>

            {/* Publication Surface Switches */}
            <div className="flex flex-wrap gap-6 pt-2 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showInJourney}
                  onChange={(e) =>
                    setForm({ ...form, showInJourney: e.target.checked })
                  }
                />
                <span>Include in Public Journey Timeline</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showInGallery}
                  onChange={(e) =>
                    setForm({ ...form, showInGallery: e.target.checked })
                  }
                />
                <span>Include in Public Media Gallery</span>
              </label>
            </div>
          </div>

          {/* Confidential Private Notes & Expenses (ADMIN/SUPER_ADMIN ONLY) */}
          {canPrivate && (
            <div className="p-5 bg-ivory border-l-2 border-burgundy space-y-4">
              <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-burgundy font-medium">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Confidential Private Notes &amp; Expenses (Never Exposed Publicly)
              </p>
              <textarea
                rows={2}
                value={form.privateNotes}
                onChange={(e) => setForm({ ...form, privateNotes: e.target.value })}
                placeholder="Internal reflections, contact notes, confidential debrief..."
                className="w-full bg-ivory-warm border border-[var(--beibac-border)] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.internalBudget}
                  onChange={(e) =>
                    setForm({ ...form, internalBudget: e.target.value })
                  }
                  placeholder="Internal Budget (INR)"
                  className="bg-ivory-warm border border-[var(--beibac-border)] px-3 py-2"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.actualExpense}
                  onChange={(e) =>
                    setForm({ ...form, actualExpense: e.target.value })
                  }
                  placeholder="Actual Expense (INR)"
                  className="bg-ivory-warm border border-[var(--beibac-border)] px-3 py-2"
                />
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-burgundy font-medium">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave("DRAFT")}
              className="px-6 py-3 border border-[var(--beibac-border-strong)] bg-ivory text-xs uppercase tracking-[0.16em] text-charcoal hover:border-burgundy cursor-pointer"
            >
              Save as Draft
            </button>

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 px-5 py-3 border border-[var(--beibac-border-strong)] bg-ivory text-xs uppercase tracking-[0.16em] text-charcoal hover:border-burgundy cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preview Public</span>
            </button>

            {canPublish && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave("PUBLISHED")}
                className="inline-flex items-center gap-1.5 px-6 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] hover:bg-burgundy-deep cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Publish Event</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Public Preview Modal (Proves private notes & expenses never appear publicly) */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Public Event Preview"
          className="fixed inset-0 z-50 bg-charcoal/65 flex items-center justify-center p-4"
        >
          <div className="bg-ivory border border-[var(--beibac-border-strong)] max-w-2xl w-full p-6 sm:p-8 space-y-4">
            <div className="flex justify-between items-center pb-3 hairline-b">
              <span className="text-xs uppercase tracking-[0.2em] text-burgundy">
                Public Visitor Preview (Private Notes Stripped)
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <h3 className="font-serif text-3xl text-charcoal">
              {form.title || "Untitled Event"}
            </h3>
            <p className="text-xs uppercase tracking-[0.16em] text-charcoal-soft">
              {form.displayDate} · {form.location}, {form.city}
            </p>
            <p className="text-sm text-charcoal-soft leading-relaxed">
              {form.description}
            </p>
          </div>
        </div>
      )}

      {/* Events List */}
      <div className="space-y-4">
        {loading ? (
          <p className="text-sm text-charcoal-soft">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-charcoal-soft bg-ivory-warm p-6 border border-[var(--beibac-border)]">
            No events stored in PostgreSQL yet. Create your first event above or
            run <code className="text-xs">npx tsx supabase/seed.ts</code>.
          </p>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="bg-ivory-warm border border-[var(--beibac-border)] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[0.68rem] uppercase tracking-[0.16em]">
                  <span
                    className={cn(
                      "px-2 py-0.5 font-medium",
                      ev.workflow_status === "PUBLISHED"
                        ? "bg-sage-deep text-ivory"
                        : ev.workflow_status === "ARCHIVED"
                        ? "bg-charcoal text-ivory"
                        : "bg-ivory text-burgundy border border-burgundy/30"
                    )}
                  >
                    {ev.workflow_status}
                  </span>
                  <span className="text-charcoal-soft">{ev.visibility}</span>
                  <span className="text-charcoal-soft">· {ev.display_date}</span>
                </div>
                <h3 className="font-serif text-2xl text-charcoal">{ev.title}</h3>
                <p className="text-xs text-charcoal-soft">
                  {ev.location}, {ev.city}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(ev)}
                  className="px-4 py-2 border border-[var(--beibac-border-strong)] bg-ivory text-xs uppercase tracking-[0.14em] hover:border-burgundy cursor-pointer"
                >
                  Edit
                </button>
                {canPublish && ev.workflow_status !== "PUBLISHED" && !ev.deleted_at && (
                  <button
                    type="button"
                    onClick={() => handleLifecycleAction(ev, "publish")}
                    className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer"
                  >
                    Publish
                  </button>
                )}
                {canPublish && !ev.deleted_at && (
                  <button
                    type="button"
                    onClick={() => handleLifecycleAction(ev, "archive")}
                    className="inline-flex items-center gap-1 px-3 py-2 border border-[var(--beibac-border-strong)] bg-ivory text-xs text-charcoal-soft hover:text-burgundy cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Archive</span>
                  </button>
                )}
                {canPublish && ev.deleted_at && (
                  <button
                    type="button"
                    onClick={() => handleLifecycleAction(ev, "restore")}
                    className="inline-flex items-center gap-1 px-3 py-2 bg-sage-deep text-ivory text-xs cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restore</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modification History */}
      {revisions.length > 0 && (
        <section className="pt-8 hairline-t space-y-4">
          <h2 className="inline-flex items-center gap-2 font-serif text-2xl text-charcoal">
            <History className="w-5 h-5 text-burgundy" aria-hidden="true" />
            <span>Modification History</span>
          </h2>
          <ul className="divide-y divide-[var(--beibac-border)] text-xs bg-ivory-warm border border-[var(--beibac-border)] px-5">
            {revisions.map((rev) => (
              <li key={rev.id} className="py-3 flex justify-between gap-4">
                <span>
                  <strong className="text-burgundy">v{rev.version_number}</strong>{" "}
                  — {rev.change_summary || "Updated record"}
                </span>
                <span className="text-charcoal-soft">
                  {new Date(rev.created_at).toLocaleString("en-IN")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
