"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, ExternalLink, Send, Sparkles, X } from "lucide-react";

function getContextHints(pathname: string): { label: string; prompts: string[] } {
  if (pathname.startsWith("/admin/finance") || pathname.startsWith("/admin/invoices")) {
    return {
      label: "Finance Context",
      prompts: [
        "What was our income, expenses, and net cash flow this month?",
        "How many invoices are overdue right now?",
      ],
    };
  }
  if (pathname.startsWith("/admin/inventory") || pathname.startsWith("/admin/products")) {
    return {
      label: "Inventory & Product Context",
      prompts: [
        "Show our current inventory summary and low-stock SKUs",
        "How many published products are in our catalogue?",
      ],
    };
  }
  if (pathname.startsWith("/admin/events") || pathname.startsWith("/admin/previous-work")) {
    return {
      label: "Events & Archive Context",
      prompts: [
        "List BEIBAC's verified events and brand milestones",
        "Give me today's operational overview",
      ],
    };
  }
  if (pathname.startsWith("/admin/growth")) {
    return {
      label: "Growth Studio Context",
      prompts: [
        "Give me today's business overview and QR campaign visits",
        "List our verified exhibitions to repurpose into posts",
      ],
    };
  }
  return {
    label: "Admin HQ Context",
    prompts: [
      "Give me today's authorised BEIBAC morning briefing",
      "Show monthly financial summary",
      "Check inventory & low-stock alerts",
    ],
  };
}

export function AdminFloatingCopilot() {
  const pathname = usePathname() || "/admin/dashboard";
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<{ text: string; mode: string } | null>(null);

  // Don't float on the full-screen chat page itself
  if (pathname === "/admin/intelligence/chat") return null;

  const ctx = getContextHints(pathname);

  const ask = async (textOverride?: string) => {
    const q = (textOverride ?? prompt).trim();
    if (!q || loading) return;
    setLoading(true);
    if (!textOverride) setPrompt("");
    try {
      const res = await fetch("/api/admin/intelligence/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: q, contextRoute: pathname }),
      });
      const data = await res.json();
      if (res.ok && data.message) {
        setReply({
          text: data.message.content,
          mode: data.message.response_mode,
        });
      } else {
        setReply({ text: data.message || "Unable to complete request.", mode: "SYSTEM" });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-5 z-40 no-print">
      {open ? (
        <div
          role="dialog"
          aria-label="BEIBAC Intelligence Copilot"
          className="w-[340px] sm:w-[390px] admin-card shadow-2xl border border-[var(--admin-border-strong)] flex flex-col max-h-[500px]"
        >
          <div className="px-4 py-3 bg-burgundy text-ivory flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-gold shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] truncate">BEIBAC Copilot</p>
                <p className="text-[0.68rem] text-ivory/80 truncate">{ctx.label}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Link
                href="/admin/intelligence/chat"
                onClick={() => setOpen(false)}
                aria-label="Open full Intelligence Chat"
                className="p-1 text-ivory/80 hover:text-gold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close copilot"
                className="p-1 text-ivory/80 hover:text-gold cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-3.5 space-y-3 overflow-y-auto overscroll-contain flex-1 text-xs">
            <div className="space-y-1.5">
              <p className="text-[0.68rem] uppercase tracking-[0.12em] text-[var(--admin-text-muted)] font-semibold">
                Suggested For This Page
              </p>
              {ctx.prompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void ask(p)}
                  className="w-full text-left px-2.5 py-1.5 border border-[var(--admin-border)] hover:border-[var(--admin-accent)] cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>

            {reply && (
              <div className="p-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <p className="text-[0.66rem] uppercase font-semibold text-[var(--admin-accent)]">
                  {reply.mode === "EXTERNAL_LLM" ? "Verified AI" : "Grounded DB Engine"}
                </p>
                <p className="whitespace-pre-wrap leading-relaxed text-[var(--admin-text)]">{reply.text}</p>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); void ask(); }}
            className="p-2.5 border-t border-[var(--admin-border)] flex gap-1.5"
          >
            <input
              aria-label="Ask BEIBAC Copilot"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask in EN / हिंदी / Hinglish..."
              className="flex-1 px-2.5 py-1.5 text-xs border border-[var(--admin-border)] bg-[var(--admin-surface)]"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              aria-label="Send copilot question"
              className="px-3 py-1.5 bg-burgundy text-ivory cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open BEIBAC Intelligence Copilot"
          className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] shadow-lg hover:bg-burgundy-deep transition-colors cursor-pointer"
        >
          <Bot className="w-4 h-4 text-gold" aria-hidden="true" />
          <span className="hidden sm:inline">Copilot</span>
        </button>
      )}
    </div>
  );
}
