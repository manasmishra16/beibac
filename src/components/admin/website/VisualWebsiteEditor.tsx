"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  Monitor,
  Redo2,
  RotateCcw,
  Save,
  Send,
  Smartphone,
  Tablet,
  Undo2,
} from "lucide-react";
import { WebsiteStudioSubnav } from "./WebsiteStudioSubnav";

interface HomepageSectionRow {
  id: string;
  section_key: string;
  title: string;
  sort_order: number;
  is_enabled: boolean;
  version: number;
  workflow_status: string;
  draft_content: Record<string, unknown>;
  published_content: Record<string, unknown>;
  updated_at: string;
}

interface RevisionRow {
  id: string;
  entity_id: string;
  version_number: number;
  change_summary: string | null;
  created_at: string;
  snapshot: { section_key?: string; published_content?: Record<string, unknown> };
}

export function VisualWebsiteEditor() {
  const [sections, setSections] = useState<HomepageSectionRow[]>([]);
  const [revisions, setRevisions] = useState<RevisionRow[]>([]);
  const [canPublish, setCanPublish] = useState(false);
  const [selectedKey, setSelectedKey] = useState("hero");
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [undoStack, setUndoStack] = useState<Record<string, unknown>[]>([]);
  const [redoStack, setRedoStack] = useState<Record<string, unknown>[]>([]);
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [showHistory, setShowHistory] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/website");
    const data = (await res.json()) as {
      ok?: boolean;
      sections?: HomepageSectionRow[];
      revisions?: RevisionRow[];
      canPublish?: boolean;
    };
    if (res.ok && data.ok) {
      const list = data.sections ?? [];
      setSections(list);
      setRevisions(data.revisions ?? []);
      setCanPublish(Boolean(data.canPublish));
      const cur = list.find((s) => s.section_key === selectedKey) ?? list[0];
      if (cur) {
        setSelectedKey(cur.section_key);
        setDraft(cur.draft_content ?? cur.published_content ?? {});
      }
    }
  }, [selectedKey]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const currentSection = sections.find((s) => s.section_key === selectedKey);

  const selectSection = (sec: HomepageSectionRow) => {
    setSelectedKey(sec.section_key);
    setDraft(sec.draft_content ?? sec.published_content ?? {});
    setUndoStack([]);
    setRedoStack([]);
    setError(null);
  };

  const updateField = (key: string, value: unknown) => {
    setUndoStack((prev) => [...prev.slice(-19), draft]);
    setRedoStack([]);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, draft]);
    setUndoStack((u) => u.slice(0, -1));
    setDraft(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, draft]);
    setRedoStack((r) => r.slice(0, -1));
    setDraft(next);
  };

  const saveDraft = async () => {
    if (!currentSection) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/website", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_homepage_draft",
          sectionKey: currentSection.section_key,
          draftContent: draft,
          expectedVersion: currentSection.version,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; version?: number; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Could not save draft.");
        return;
      }
      setLastSaved(new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" }));
      setFeedback(`Draft saved (v${data.version}). Live public homepage remains unchanged until you Publish.`);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const publishSection = async () => {
    if (!currentSection) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      // Save latest draft first so published matches editor canvas
      const saveRes = await fetch("/api/admin/website", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_homepage_draft",
          sectionKey: currentSection.section_key,
          draftContent: draft,
          expectedVersion: currentSection.version,
        }),
      });
      if (!saveRes.ok) {
        const errData = (await saveRes.json()) as { message?: string };
        setError(errData.message || "Conflict detected while saving before publish.");
        return;
      }

      const pubRes = await fetch("/api/admin/website", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish_homepage_section",
          sectionKey: currentSection.section_key,
        }),
      });
      const pubData = (await pubRes.json()) as { ok?: boolean; message?: string };
      if (!pubRes.ok || !pubData.ok) {
        setError(pubData.message || "Publishing failed.");
        return;
      }
      setFeedback(`Published "${currentSection.title}" live to the BEIBAC homepage and saved a rollback snapshot.`);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const restoreRevision = async (revId: string) => {
    const res = await fetch("/api/admin/website", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "restore_homepage_revision", revisionId: revId }),
    });
    if (res.ok) {
      setFeedback("Restored previous revision and created an audited rollback entry.");
      setShowHistory(false);
      await load();
    }
  };

  const toggleVisibility = async (sec: HomepageSectionRow) => {
    await fetch("/api/admin/website", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_homepage_section",
        sectionKey: sec.section_key,
        isEnabled: !sec.is_enabled,
      }),
    });
    await load();
  };

  const moveOrder = async (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(idx, 1);
    copy.splice(next, 0, item);
    setSections(copy);
    await fetch("/api/admin/website", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "reorder_homepage_sections",
        orderedKeys: copy.map((s) => s.section_key),
      }),
    });
  };

  const canvasMaxWidth =
    device === "mobile" ? "max-w-[390px]" : device === "tablet" ? "max-w-[768px]" : "max-w-full";

  return (
    <div className="space-y-4">
      <WebsiteStudioSubnav />

      {/* Top Editor Toolbar */}
      <div className="admin-card p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-serif text-base font-medium">Visual Website Editor</span>
          {lastSaved && (
            <span className="text-[0.68rem] text-[var(--admin-text-muted)]">
              Saved {lastSaved} IST
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={handleUndo} disabled={undoStack.length === 0} aria-label="Undo" className="p-2 border border-[var(--admin-border-strong)] disabled:opacity-30 cursor-pointer">
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button type="button" onClick={handleRedo} disabled={redoStack.length === 0} aria-label="Redo" className="p-2 border border-[var(--admin-border-strong)] disabled:opacity-30 cursor-pointer">
            <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <div className="inline-flex border border-[var(--admin-border-strong)] mx-1">
            <button type="button" onClick={() => setDevice("desktop")} aria-label="Desktop preview" className={`p-2 cursor-pointer ${device === "desktop" ? "bg-burgundy text-ivory" : ""}`}>
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setDevice("tablet")} aria-label="Tablet preview" className={`p-2 cursor-pointer ${device === "tablet" ? "bg-burgundy text-ivory" : ""}`}>
              <Tablet className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setDevice("mobile")} aria-label="Mobile preview" className={`p-2 cursor-pointer ${device === "mobile" ? "bg-burgundy text-ivory" : ""}`}>
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <button type="button" onClick={() => setShowHistory((h) => !h)} className="inline-flex items-center gap-1 px-2.5 py-2 border border-[var(--admin-border-strong)] cursor-pointer">
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            <span>History</span>
          </button>
          <Link href="/" target="_blank" className="inline-flex items-center gap-1 px-2.5 py-2 border border-[var(--admin-border-strong)]">
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Live Site</span>
          </Link>
          <button type="button" disabled={saving} onClick={() => void saveDraft()} className="inline-flex items-center gap-1 px-3 py-2 border border-[var(--admin-border-strong)] hover:border-[var(--admin-accent)] cursor-pointer">
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            disabled={saving || !canPublish}
            onClick={() => void publishSection()}
            title={canPublish ? "Publish draft to live homepage" : "Requires ADMIN or SUPER_ADMIN role"}
            className="inline-flex items-center gap-1 px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.12em] disabled:opacity-40 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Publish</span>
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

      {/* 3-Column Visual Studio Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT SIDEBAR: Sections & Layers */}
        <div className="xl:col-span-3 admin-card p-3.5 space-y-2 text-xs">
          <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[var(--admin-accent)] font-medium px-1">
            Homepage Sections
          </p>
          {sections.map((sec, idx) => (
            <div
              key={sec.section_key}
              className={`p-2.5 border flex items-center justify-between gap-2 ${
                selectedKey === sec.section_key
                  ? "border-burgundy bg-[var(--admin-accent-soft)]"
                  : "border-[var(--admin-border)]"
              }`}
            >
              <button type="button" onClick={() => selectSection(sec)} className="text-left flex-1 min-w-0 cursor-pointer">
                <p className="font-medium truncate">{sec.title}</p>
                <p className="text-[0.64rem] text-[var(--admin-text-muted)]">v{sec.version}</p>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={() => void moveOrder(idx, -1)} disabled={idx === 0} aria-label={`Move ${sec.title} up`} className="p-1 opacity-70 hover:opacity-100 disabled:opacity-25 cursor-pointer">
                  <ArrowUp className="w-3 h-3" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => void moveOrder(idx, 1)} disabled={idx === sections.length - 1} aria-label={`Move ${sec.title} down`} className="p-1 opacity-70 hover:opacity-100 disabled:opacity-25 cursor-pointer">
                  <ArrowDown className="w-3 h-3" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => void toggleVisibility(sec)} aria-label={`Toggle ${sec.title} visibility`} className="p-1 cursor-pointer">
                  {sec.is_enabled ? <Eye className="w-3.5 h-3.5 text-[#3B5538] dark:text-[#A5BDA1]" aria-hidden="true" /> : <EyeOff className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" aria-hidden="true" />}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* CENTRAL LIVE CANVAS */}
        <div className="xl:col-span-6 admin-card p-4">
          <div className={`mx-auto transition-all duration-200 border border-[var(--admin-border-strong)] bg-[#FAF7F2] text-[#242424] overflow-hidden ${canvasMaxWidth}`}>
            <div className="bg-[#682D40] text-[#FAF7F2] px-4 py-2 text-[0.64rem] uppercase tracking-[0.18em] flex items-center justify-between">
              <span>Draft Preview · {currentSection?.title || "Hero"}</span>
              <span>{device.toUpperCase()}</span>
            </div>
            <div className="p-6 sm:p-10 space-y-5">
              <p className="text-[0.66rem] uppercase tracking-[0.22em] text-[#682D40]">
                BEIBAC · New Delhi Atelier
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl leading-tight">
                {String(draft.heading || currentSection?.title || "Fashion That Adapts To You.")}
              </h2>
              {Boolean(draft.subheading || draft.subtitle || draft.intro) && (
                <p className="text-sm text-[#4A4744] max-w-xl leading-relaxed">
                  {String(draft.subheading || draft.subtitle || draft.intro)}
                </p>
              )}
              {Array.isArray(draft.values) && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  {(draft.values as string[]).map((v) => (
                    <div key={v} className="p-3 bg-white border border-[#682D40]/15 font-serif text-base">
                      {v}
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-3 pt-2">
                {Boolean(draft.primaryCtaLabel || draft.ctaLabel) && (
                  <span className="px-5 py-2.5 bg-[#682D40] text-[#FAF7F2] text-xs uppercase tracking-[0.16em]">
                    {String(draft.primaryCtaLabel || draft.ctaLabel)}
                  </span>
                )}
                {Boolean(draft.secondaryCtaLabel) && (
                  <span className="px-5 py-2.5 border border-[#682D40] text-[#682D40] text-xs uppercase tracking-[0.16em]">
                    {String(draft.secondaryCtaLabel)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR: Structured Content Properties */}
        <div className="xl:col-span-3 admin-card p-4 space-y-3 text-xs">
          <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[var(--admin-accent)] font-medium">
            Content Properties
          </p>
          <div>
            <label htmlFor="editor-heading" className="block mb-1 font-medium">Main Heading</label>
            <input
              id="editor-heading"
              type="text"
              value={String(draft.heading || "")}
              onChange={(e) => updateField("heading", e.target.value)}
              className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
            />
          </div>
          <div>
            <label htmlFor="editor-sub" className="block mb-1 font-medium">Supporting Text / Subtitle</label>
            <textarea
              id="editor-sub"
              rows={3}
              value={String(draft.subheading || draft.subtitle || draft.intro || "")}
              onChange={(e) =>
                updateField(
                  selectedKey === "hero" ? "subheading" : selectedKey === "philosophy" ? "intro" : "subtitle",
                  e.target.value
                )
              }
              className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
            />
          </div>
          {selectedKey === "hero" && (
            <>
              <div>
                <label htmlFor="editor-cta1" className="block mb-1 font-medium">Primary CTA Label</label>
                <input id="editor-cta1" type="text" value={String(draft.primaryCtaLabel || "")} onChange={(e) => updateField("primaryCtaLabel", e.target.value)} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div>
                <label htmlFor="editor-cta2" className="block mb-1 font-medium">Secondary CTA Label</label>
                <input id="editor-cta2" type="text" value={String(draft.secondaryCtaLabel || "")} onChange={(e) => updateField("secondaryCtaLabel", e.target.value)} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div>
                <label htmlFor="editor-hero-img" className="block mb-1 font-medium">Hero Image URL</label>
                <input id="editor-hero-img" type="text" value={String(draft.imageUrl || "")} onChange={(e) => updateField("imageUrl", e.target.value)} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => currentSection && setDraft(currentSection.published_content ?? {})}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-[0.7rem] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Reset Draft to Published</span>
          </button>
        </div>
      </div>

      {/* Revision History Drawer */}
      {showHistory && (
        <div className="admin-card p-5 space-y-3 text-xs">
          <h3 className="font-serif text-lg">Revision History &amp; One-Click Rollback</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {revisions.filter((r) => r.entity_id === currentSection?.id).length === 0 ? (
              <p className="text-[var(--admin-text-muted)]">No previous revisions recorded for this section yet.</p>
            ) : (
              revisions
                .filter((r) => r.entity_id === currentSection?.id)
                .map((rev) => (
                  <div key={rev.id} className="admin-surface-alt p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">Revision #{rev.version_number} — {rev.change_summary}</p>
                      <p className="text-[0.66rem] text-[var(--admin-text-muted)]">
                        {new Date(rev.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
                      </p>
                    </div>
                    {canPublish && (
                      <button type="button" onClick={() => void restoreRevision(rev.id)} className="px-3 py-1 bg-burgundy text-ivory cursor-pointer">
                        Restore
                      </button>
                    )}
                  </div>
                ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
