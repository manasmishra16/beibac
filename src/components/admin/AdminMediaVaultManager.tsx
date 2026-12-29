"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Lock, Search, Upload } from "lucide-react";
import type { AppRole } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

interface StorageItem {
  id: string;
  title: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  signedUrl?: string | null;
}

export function AdminMediaVaultManager({ roles }: { roles: AppRole[] }) {
  const canPrivateVault = roles.includes("SUPER_ADMIN") || roles.includes("ADMIN");
  const [bucket, setBucket] = useState<"public" | "private">("public");
  const [items, setItems] = useState<StorageItem[]>([]);
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    setError(null);
    const res = await fetch(`/api/admin/storage?bucket=${bucket}`);
    const data = (await res.json()) as {
      ok?: boolean;
      items?: StorageItem[];
      message?: string;
    };
    if (res.ok && data.ok) {
      setItems(data.items ?? []);
    } else if (data.message) {
      setError(data.message);
    }
  }, [bucket]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadItems();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadItems]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError(null);
    setStatusMsg(null);

    try {
      for (const file of Array.from(fileList)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("bucket", bucket);
        fd.append("title", file.name);
        fd.append("folder", bucket === "private" ? "vault" : "editorial");

        const res = await fetch("/api/admin/storage", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json()) as { ok?: boolean; message?: string };
        if (!res.ok || !data.ok) {
          setError(data.message || `Upload failed for ${file.name}`);
          return;
        }
      }
      setStatusMsg(`Uploaded ${fileList.length} file(s) successfully.`);
      await loadItems();
    } finally {
      setUploading(false);
    }
  };

  const filtered = items.filter((i) =>
    `${i.title} ${i.storage_path}`.toLowerCase().includes(query.toLowerCase())
  );

  const totalMb = (
    items.reduce((sum, i) => sum + Number(i.size_bytes || 0), 0) /
    (1024 * 1024)
  ).toFixed(2);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 hairline-b">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
            Cloud Storage &amp; Digital Vault
          </p>
          <h1 className="mt-2 font-serif text-4xl text-charcoal">
            Media Library &amp; Private Vault
          </h1>
        </div>
        <div className="inline-flex border border-[var(--beibac-border-strong)]">
          <button
            type="button"
            onClick={() => setBucket("public")}
            className={cn(
              "px-4 py-2 text-xs uppercase tracking-[0.16em] cursor-pointer",
              bucket === "public" ? "bg-burgundy text-ivory" : "bg-ivory text-charcoal"
            )}
          >
            Public Media
          </button>
          {canPrivateVault && (
            <button
              type="button"
              onClick={() => setBucket("private")}
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-[0.16em] cursor-pointer",
                bucket === "private" ? "bg-burgundy text-ivory" : "bg-ivory text-charcoal"
              )}
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Private Vault</span>
            </button>
          )}
        </div>
      </div>

      {/* Drag & Drop Upload Zone */}
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        className="block border-2 border-dashed border-[var(--beibac-border-strong)] bg-ivory-warm p-10 text-center cursor-pointer hover:border-burgundy transition-colors"
      >
        <Upload className="w-6 h-6 text-burgundy mx-auto mb-3" aria-hidden="true" />
        <p className="font-serif text-2xl text-charcoal">
          {uploading
            ? "Uploading to Supabase Storage..."
            : `Drop files here or click to upload (${bucket === "private" ? "Private Vault · Signed URLs Only" : "Public Media Bucket"})`}
        </p>
        <p className="text-xs text-charcoal-soft mt-1">
          {bucket === "private"
            ? "PDF, DOCX, XLSX, CSV, JPG, PNG, WEBP · Max 25 MB"
            : "JPG, PNG, WEBP, AVIF, MP4 · Max 10 MB"}
        </p>
        <input
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </label>

      {error && <p role="alert" className="text-xs text-burgundy font-medium">{error}</p>}
      {statusMsg && <p role="status" className="text-xs text-sage-deep font-medium">{statusMsg}</p>}

      {/* Search & Usage Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-charcoal-soft absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search uploaded files..."
            className="w-full pl-10 pr-4 py-2 bg-ivory-warm border border-[var(--beibac-border-strong)] text-sm"
          />
        </div>
        <p className="text-xs uppercase tracking-[0.16em] text-charcoal-soft">
          {items.length} file(s) · {totalMb} MB used
        </p>
      </div>

      {/* File List */}
      <div className="divide-y divide-[var(--beibac-border)] bg-ivory-warm border border-[var(--beibac-border)]">
        {filtered.length === 0 ? (
          <p className="p-6 text-sm text-charcoal-soft">
            No files in this bucket yet.
          </p>
        ) : (
          filtered.map((item) => (
            <div key={item.id} className="p-4 flex items-center justify-between gap-4 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-charcoal truncate">{item.title}</p>
                <p className="text-xs text-charcoal-soft truncate">
                  {item.mime_type} · {(item.size_bytes / 1024).toFixed(1)} KB · {item.storage_path}
                </p>
              </div>
              {item.signedUrl && (
                <a
                  href={item.signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-burgundy text-burgundy text-xs uppercase tracking-[0.14em] shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Signed Download</span>
                </a>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
