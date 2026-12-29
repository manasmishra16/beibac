"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Globe, Lock, Plus, X } from "lucide-react";

interface CollectionRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  season: string | null;
  tagline: string;
  description: string;
  workflow_status: string;
  visibility: string;
  sort_order: number;
  featured: boolean;
  scheduled_publish_at: string | null;
}

export function CollectionsAdminClient() {
  const [collections, setCollections] = useState<CollectionRow[]>([]);
  const [products, setProducts] = useState<{ id: string; title: string; collection_id: string | null }[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: "Seasonal Capsule",
    season: "Autumn / Winter 2026",
    tagline: "",
    description: "",
    scheduledPublishAt: "",
    featured: false,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/collections");
      const data = (await res.json()) as {
        ok?: boolean;
        collections?: CollectionRow[];
        products?: { id: string; title: string; collection_id: string | null }[];
      };
      if (res.ok && data.ok) {
        setCollections(data.collections ?? []);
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
    const res = await fetch("/api/admin/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setModalOpen(false);
      setForm({ title: "", category: "Seasonal Capsule", season: "Autumn / Winter 2026", tagline: "", description: "", scheduledPublishAt: "", featured: false });
      setFeedback("Collection created.");
      await load();
    }
  };

  const moveOrder = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= collections.length) return;
    const copy = [...collections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setCollections(copy);
    await fetch("/api/admin/collections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reorder", orderedIds: copy.map((c) => c.id) }),
    });
    setFeedback("Collection display order updated.");
  };

  const togglePublish = async (c: CollectionRow) => {
    const publish = c.visibility !== "PUBLIC";
    await fetch("/api/admin/collections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_publish", id: c.id, publish }),
    });
    setFeedback(publish ? `Published "${c.title}" to public collections.` : `Set "${c.title}" to private draft.`);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Seasonal Capsules &amp; Public Merchandising
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Collections Management</h1>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer self-start"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Collection</span>
        </button>
      </div>

      {feedback && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#3B5538] dark:text-[#A5BDA1]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="admin-card p-8 text-center text-xs text-[var(--admin-text-muted)]">Loading collections...</div>
        ) : (
          collections.map((c, idx) => {
            const count = products.filter((p) => p.collection_id === c.id).length;
            return (
              <div key={c.id} className="admin-card p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[0.64rem] uppercase tracking-[0.14em] text-[var(--admin-accent)]">
                      {c.category} {c.season ? `· ${c.season}` : ""}
                    </span>
                    {c.visibility === "PUBLIC" ? (
                      <Globe className="w-3.5 h-3.5 text-[#3B5538] dark:text-[#A5BDA1]" aria-label="Public" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" aria-label="Private" />
                    )}
                  </div>
                  <h2 className="font-serif text-lg mt-0.5">{c.title}</h2>
                  <p className="text-[var(--admin-text-muted)]">{count} assigned product(s)</p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => void moveOrder(idx, -1)} disabled={idx === 0} aria-label="Move collection up" className="p-1.5 border border-[var(--admin-border-strong)] disabled:opacity-30 cursor-pointer">
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => void moveOrder(idx, 1)} disabled={idx === collections.length - 1} aria-label="Move collection down" className="p-1.5 border border-[var(--admin-border-strong)] disabled:opacity-30 cursor-pointer">
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => void togglePublish(c)} className="px-3 py-1.5 bg-burgundy text-ivory cursor-pointer">
                    {c.visibility === "PUBLIC" ? "Unpublish" : "Publish"}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-label="New Collection" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-lg admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">Create Collection</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input type="text" required placeholder="Collection Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <div className="grid grid-cols-2 gap-3">
                <input type="text" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" placeholder="Season" value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <textarea rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
