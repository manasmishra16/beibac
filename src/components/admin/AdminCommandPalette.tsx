"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  FileText,
  FolderKanban,
  Globe,
  History,
  ListChecks,
  Moon,
  Plus,
  Search,
  Sun,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import type { AdminCommandResult } from "@/app/api/admin/command-search/route";

const RECENT_SEARCHES_KEY = "beibac-admin-recent-searches";

export function AdminCommandPalette({
  open,
  onClose,
  theme,
  onToggleTheme,
}: {
  open: boolean;
  onClose: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AdminCommandResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      try {
        const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
        if (raw) setRecentSearches(JSON.parse(raw) as string[]);
      } catch {
        // ignore
      }
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/admin/command-search?q=${encodeURIComponent(query.trim())}`
        );
        const data = (await res.json()) as {
          ok?: boolean;
          results?: AdminCommandResult[];
        };
        if (res.ok && data.ok) {
          setResults(data.results ?? []);
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => window.clearTimeout(timer);
  }, [open, query]);

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((r) => r !== clean)].slice(0, 5);
    setRecentSearches(next);
    try {
      window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const navigate = (href: string) => {
    if (query.trim()) recordSearch(query);
    onClose();
    router.push(href);
  };

  if (!open) return null;

  const quickCommands = [
    { label: "Create Project", icon: FolderKanban, action: () => navigate("/admin/projects?new=1") },
    { label: "Add Previous Work", icon: History, action: () => navigate("/admin/previous-work?new=1") },
    { label: "Schedule Event", icon: Plus, action: () => navigate("/admin/events") },
    { label: "Create Task / Upcoming Work", icon: ListChecks, action: () => navigate("/admin/upcoming-work?new=1") },
    { label: "Record Transaction", icon: Wallet, action: () => navigate("/admin/finance?new=1") },
    { label: "New Branded Invoice", icon: FileText, action: () => navigate("/admin/invoices?new=1") },
    { label: "Product Studio & Passports", icon: Plus, action: () => navigate("/admin/products") },
    { label: "Exhibition Quick Sale (POS)", icon: Plus, action: () => navigate("/admin/orders?pos=1") },
    { label: "Business Analytics & Reports", icon: BarChart3, action: () => navigate("/admin/analytics") },
    { label: "Upload Document", icon: Upload, action: () => navigate("/admin/media") },
    { label: "Open Calendar", icon: Calendar, action: () => navigate("/admin/calendar") },
    { label: "View Public Website", icon: Globe, action: () => navigate("/") },
    {
      label: `Switch to ${theme === "light" ? "Dark" : "Light"} Theme`,
      icon: theme === "light" ? Moon : Sun,
      action: () => {
        onToggleTheme();
        onClose();
      },
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BEIBAC Admin Command Centre"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/55"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl admin-card shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--admin-border)]">
          <Search className="w-4 h-4 text-[var(--admin-accent)] shrink-0" aria-hidden="true" />
          <label htmlFor="admin-command-input" className="sr-only">
            Search admin records or run a quick command
          </label>
          <input
            ref={inputRef}
            id="admin-command-input"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && results.length > 0) {
                e.preventDefault();
                setActiveIdx((i) => (i + 1) % results.length);
              } else if (e.key === "ArrowUp" && results.length > 0) {
                e.preventDefault();
                setActiveIdx((i) => (i - 1 + results.length) % results.length);
              } else if (e.key === "Enter" && results[activeIdx]) {
                e.preventDefault();
                navigate(results[activeIdx].href);
              }
            }}
            placeholder="Search projects, tasks, events, documents, enquiries, or commands..."
            className="w-full bg-transparent text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command centre"
            className="p-1 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto divide-y divide-[var(--admin-border)]">
          {/* Recent Searches */}
          {!query.trim() && recentSearches.length > 0 && (
            <div className="p-3 space-y-2">
              <p className="px-2 text-[0.65rem] uppercase tracking-[0.18em] text-[var(--admin-text-muted)]">
                Recent Searches
              </p>
              <div className="flex flex-wrap gap-1.5 px-2">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="px-2.5 py-1 text-xs admin-surface-alt hover:border-[var(--admin-accent)] cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Commands */}
          {!query.trim() && (
            <div className="p-3 space-y-1">
              <p className="px-2 pb-1 text-[0.65rem] uppercase tracking-[0.18em] text-[var(--admin-text-muted)]">
                Quick Commands
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {quickCommands.map((cmd) => {
                  const Icon = cmd.icon;
                  return (
                    <button
                      key={cmd.label}
                      type="button"
                      onClick={cmd.action}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-left hover:bg-[var(--admin-accent-soft)] transition-colors cursor-pointer"
                    >
                      <Icon className="w-3.5 h-3.5 text-[var(--admin-accent)] shrink-0" aria-hidden="true" />
                      <span>{cmd.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Authorised Database Results */}
          <div className="p-3 space-y-1">
            <p className="px-2 pb-1 text-[0.65rem] uppercase tracking-[0.18em] text-[var(--admin-text-muted)]">
              {loading
                ? "Searching authorised records..."
                : query.trim()
                ? `Matching Records (${results.length})`
                : "Recently Updated Records"}
            </p>
            {results.length === 0 && !loading ? (
              <p className="px-2 py-4 text-xs text-[var(--admin-text-muted)]">
                No matching authorised records found.
              </p>
            ) : (
              results.map((item, idx) => (
                <button
                  key={`${item.entity}-${item.id}`}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    idx === activeIdx
                      ? "bg-[var(--admin-accent-soft)]"
                      : "hover:bg-[var(--admin-accent-soft)]"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-[0.62rem] uppercase tracking-[0.16em] text-[var(--admin-accent)] font-medium">
                      {item.entity}
                    </span>
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    <p className="text-xs text-[var(--admin-text-muted)] truncate">
                      {item.subtitle}
                    </p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" aria-hidden="true" />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
