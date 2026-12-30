"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, CheckCircle2, Copy, Eye, Plus, Trash2, X } from "lucide-react";
import { WebsiteStudioSubnav } from "./WebsiteStudioSubnav";

interface CmsBlock {
  id: string;
  type: string;
  heading: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
  imageUrl?: string;
  hidden?: boolean;
}

interface CmsPageRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  version: number;
  workflow_status: string;
  visibility: string;
  seo_description: string | null;
  draft_blocks: CmsBlock[];
}

const BLOCK_TYPES = [
  "Editorial Hero",
  "Image and Text",
  "Rich Text",
  "Split-Screen Content",
  "Multi-Column Content",
  "Masonry Photo Gallery",
  "Before and After Comparison",
  "Product Showcase",
  "Timeline",
  "Impact Statistics",
  "Team Profiles",
  "Testimonials",
  "Frequently Asked Questions",
  "Call to Action",
  "Decorative Divider",
];

export function PageBuilderClient() {
  const [pages, setPages] = useState<CmsPageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    id: "",
    title: "",
    slug: "",
    category: "Editorial",
    seoDescription: "",
    expectedVersion: undefined as number | undefined,
  });
  const [blocks, setBlocks] = useState<CmsBlock[]>([
    { id: "b1", type: "Editorial Hero", heading: "New BEIBAC Page", body: "Crafted for independence and dignity." },
  ]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/website/pages");
      const data = (await res.json()) as { ok?: boolean; pages?: CmsPageRow[] };
      if (res.ok && data.ok) setPages(data.pages ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/website/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: form.id || undefined,
        title: form.title,
        slug: form.slug || form.title,
        category: form.category,
        seoDescription: form.seoDescription,
        draftBlocks: blocks,
        expectedVersion: form.expectedVersion,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string };
    if (!res.ok || !data.ok) {
      setError(data.message || "Could not save page.");
      return;
    }
    setModalOpen(false);
    setFeedback("Saved page draft.");
    await load();
  };

  const handleLifecycle = async (id: string, action: "publish" | "unpublish" | "archive") => {
    setError(null);
    const res = await fetch("/api/admin/website/pages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string };
    if (!res.ok || !data.ok) {
      setError(data.message || "Action failed.");
      return;
    }
    setFeedback(`Page updated (${action}).`);
    await load();
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= blocks.length) return;
    const copy = [...blocks];
    const [b] = copy.splice(idx, 1);
    copy.splice(next, 0, b);
    setBlocks(copy);
  };

  return (
    <div className="space-y-5">
      <WebsiteStudioSubnav />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Structured No-Code Page Builder · Protected Reserved Routes
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Custom Public Pages</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({ id: "", title: "", slug: "", category: "Editorial", seoDescription: "", expectedVersion: undefined });
            setBlocks([{ id: `b-${Date.now()}`, type: "Editorial Hero", heading: "", body: "" }]);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer self-start"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Create Page</span>
        </button>
      </div>

      {error && <div role="alert" className="p-3.5 border border-red-400/50 bg-red-500/10 text-xs text-red-700 dark:text-red-300">{error}</div>}
      {feedback && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#3B5538] dark:text-[#A5BDA1]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {loading ? (
          <div className="col-span-full admin-card p-8 text-center text-[var(--admin-text-muted)]">Loading custom pages...</div>
        ) : pages.length === 0 ? (
          <div className="col-span-full admin-card p-10 text-center text-[var(--admin-text-muted)]">
            No custom pages created yet. Create a structured page and publish it to <code>/p/[slug]</code>.
          </div>
        ) : (
          pages.map((p) => (
            <div key={p.id} className="admin-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[0.66rem] text-[var(--admin-accent)]">/p/{p.slug}</span>
                  <h2 className="font-serif text-xl mt-0.5">{p.title}</h2>
                  <p className="text-[var(--admin-text-muted)]">{p.category} · {(p.draft_blocks ?? []).length} block(s) · v{p.version}</p>
                </div>
                <span className="px-2 py-0.5 text-[0.62rem] uppercase bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]">
                  {p.workflow_status}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      id: p.id,
                      title: p.title,
                      slug: p.slug,
                      category: p.category,
                      seoDescription: p.seo_description || "",
                      expectedVersion: p.version,
                    });
                    setBlocks(p.draft_blocks?.length ? p.draft_blocks : []);
                    setModalOpen(true);
                  }}
                  className="px-3 py-1.5 border border-[var(--admin-border-strong)] cursor-pointer"
                >
                  Edit Blocks
                </button>
                {p.workflow_status === "PUBLISHED" && (
                  <Link href={`/p/${p.slug}`} target="_blank" className="inline-flex items-center gap-1 px-3 py-1.5 border border-[var(--admin-border-strong)]">
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    View Live
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => void handleLifecycle(p.id, p.workflow_status === "PUBLISHED" ? "unpublish" : "publish")}
                  className="px-3 py-1.5 bg-burgundy text-ivory cursor-pointer"
                >
                  {p.workflow_status === "PUBLISHED" ? "Unpublish" : "Publish"}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-label="Page Builder Editor" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-3xl admin-card p-6 max-h-[92vh] overflow-y-auto space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">{form.id ? "Edit Custom Page" : "Create Custom Page"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input type="text" required placeholder="Page Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" required placeholder="URL Slug (e.g. delhi-expo)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <input type="text" placeholder="SEO Meta Description" value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />

              <div className="space-y-3 border-t border-[var(--admin-border)] pt-3">
                <div className="flex items-center justify-between">
                  <span className="uppercase tracking-[0.14em] text-[0.65rem] font-semibold">Content Blocks ({blocks.length})</span>
                  <button
                    type="button"
                    onClick={() => setBlocks([...blocks, { id: `b-${Date.now()}`, type: "Rich Text", heading: "", body: "" }])}
                    className="text-[var(--admin-accent)] underline cursor-pointer"
                  >
                    + Add Content Block
                  </button>
                </div>
                {blocks.map((blk, idx) => (
                  <div key={blk.id} className="admin-surface-alt p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={blk.type}
                        onChange={(e) => {
                          const next = [...blocks];
                          next[idx] = { ...next[idx], type: e.target.value };
                          setBlocks(next);
                        }}
                        className="px-2 py-1 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                      >
                        {BLOCK_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => moveBlock(idx, -1)} aria-label="Move block up" className="p-1 cursor-pointer"><ArrowUp className="w-3 h-3" aria-hidden="true" /></button>
                        <button type="button" onClick={() => moveBlock(idx, 1)} aria-label="Move block down" className="p-1 cursor-pointer"><ArrowDown className="w-3 h-3" aria-hidden="true" /></button>
                        <button type="button" onClick={() => setBlocks([...blocks, { ...blk, id: `b-${Date.now()}` }])} aria-label="Duplicate block" className="p-1 cursor-pointer"><Copy className="w-3 h-3" aria-hidden="true" /></button>
                        <button type="button" onClick={() => setBlocks(blocks.filter((_, i) => i !== idx))} aria-label="Remove block" className="p-1 text-red-600 cursor-pointer"><Trash2 className="w-3 h-3" aria-hidden="true" /></button>
                      </div>
                    </div>
                    <input
                      type="text"
                      placeholder="Block Heading"
                      value={blk.heading}
                      onChange={(e) => {
                        const next = [...blocks];
                        next[idx] = { ...next[idx], heading: e.target.value };
                        setBlocks(next);
                      }}
                      className="w-full px-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                    />
                    <textarea
                      rows={2}
                      placeholder="Block Content"
                      value={blk.body}
                      onChange={(e) => {
                        const next = [...blocks];
                        next[idx] = { ...next[idx], body: e.target.value };
                        setBlocks(next);
                      }}
                      className="w-full px-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Save Draft</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
