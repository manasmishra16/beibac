"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, Sparkles, X } from "lucide-react";

interface PublicReply {
  role: "user" | "assistant";
  text: string;
  links?: Array<{ label: string; href: string }>;
}

export function AskBeibacWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<PublicReply[]>([
    {
      role: "assistant",
      text: "Namaste! Ask me about BEIBAC's adaptive clothing, Freedom Flex Denim, verified exhibitions, or collaboration opportunities.",
      links: [
        { label: "Explore Collections", href: "/collections" },
        { label: "Collaborations", href: "/collaborations" },
      ],
    },
  ]);

  const ask = async (override?: string) => {
    const q = (override ?? input).trim();
    if (!q || loading) return;
    setLoading(true);
    if (!override) setInput("");
    setHistory((prev) => [...prev, { role: "user", text: q }]);

    try {
      const res = await fetch("/api/public/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      setHistory((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.answer || data.message || "Please reach out via our Contact page for assistance.",
          links: data.links,
        },
      ]);
    } catch {
      setHistory((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "We could not reach Ask BEIBAC right now. Please visit our Contact page.",
          links: [{ label: "Contact Us", href: "/contact" }],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 left-5 z-40 no-print">
      {open ? (
        <div
          role="dialog"
          aria-label="Ask BEIBAC Public Assistant"
          className="w-[320px] sm:w-[360px] bg-white text-charcoal border border-charcoal/15 shadow-2xl flex flex-col max-h-[480px]"
        >
          <div className="px-4 py-3 bg-burgundy text-ivory flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-gold" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em]">Ask BEIBAC</p>
                <p className="text-[0.68rem] text-ivory/80">Public Brand Guide · EN / हिंदी</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Ask BEIBAC"
              className="p-1 text-ivory/80 hover:text-gold cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-3 overflow-y-auto overscroll-contain flex-1 text-xs">
            {history.map((item, idx) => (
              <div
                key={idx}
                className={`p-3 border ${
                  item.role === "user"
                    ? "bg-burgundy text-ivory border-burgundy ml-6"
                    : "bg-ivory border-charcoal/12 mr-3"
                }`}
              >
                <p className="whitespace-pre-wrap leading-relaxed">{item.text}</p>
                {item.links && item.links.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {item.links.map((l) => (
                      <Link
                        key={l.href}
                        href={l.href}
                        onClick={() => setOpen(false)}
                        className="px-2 py-1 border border-burgundy/35 text-burgundy font-semibold hover:bg-burgundy hover:text-ivory transition-colors"
                      >
                        {l.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); void ask(); }}
            className="p-2.5 border-t border-charcoal/12 flex gap-1.5 bg-white"
          >
            <input
              aria-label="Ask BEIBAC a question"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Freedom Flex Denim, events..."
              className="flex-1 px-2.5 py-1.5 text-xs border border-charcoal/20 bg-white text-charcoal"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question"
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
          aria-label="Open Ask BEIBAC Assistant"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.15em] shadow-lg hover:bg-burgundy-deep transition-colors cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 text-gold" aria-hidden="true" />
          <span>Ask BEIBAC</span>
        </button>
      )}
    </div>
  );
}
