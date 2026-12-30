"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, Sparkles, X } from "lucide-react";

interface ProductCard {
  title: string;
  slug: string;
  category: string;
  tagline: string;
  href: string;
  image: string;
}

interface PublicReply {
  role: "user" | "assistant";
  text: string;
  products?: ProductCard[];
  links?: Array<{ label: string; href: string }>;
}

const SUGGESTED_EN = [
  "Tell me about Freedom Flex Denim",
  "How can NGOs or CSR teams collaborate?",
  "Show BEIBAC exhibitions & milestones",
];

const SUGGESTED_HI = [
  "Freedom Flex Denim के बारे में बताइए",
  "साझेदारी कैसे करें?",
  "बीबैक की प्रमुख प्रदर्शनियाँ दिखाएँ",
];

export function AskBeibacWidget() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<"en" | "hi">("en");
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
        body: JSON.stringify({ question: q, language: lang }),
      });
      const data = await res.json();
      setHistory((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.answer || data.message || "Please reach out via our Contact page for assistance.",
          products: data.products,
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

  const quickQuestions = lang === "hi" ? SUGGESTED_HI : SUGGESTED_EN;

  return (
    <div className="fixed bottom-5 left-5 z-40 no-print">
      {open ? (
        <div
          role="dialog"
          aria-label="Ask BEIBAC Public Assistant"
          className="w-[330px] sm:w-[380px] bg-white text-charcoal border border-charcoal/15 shadow-2xl flex flex-col max-h-[540px]"
        >
          <div className="px-4 py-3 bg-burgundy text-ivory flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-gold" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em]">Ask BEIBAC</p>
                <p className="text-[0.68rem] text-ivory/80">Public Guide · Published Info Only</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLang((l) => (l === "en" ? "hi" : "en"))}
                className="px-2 py-0.5 text-[0.68rem] border border-ivory/35 hover:border-gold cursor-pointer"
              >
                {lang === "en" ? "हिंदी" : "EN"}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Ask BEIBAC"
                className="p-1 text-ivory/80 hover:text-gold cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-3.5 space-y-3 overflow-y-auto overscroll-contain flex-1 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {quickQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void ask(q)}
                  className="px-2.5 py-1 border border-charcoal/15 bg-ivory hover:border-burgundy text-left cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            {history.map((item, idx) => (
              <div
                key={idx}
                className={`p-3 border space-y-2 ${
                  item.role === "user"
                    ? "bg-burgundy text-ivory border-burgundy ml-6"
                    : "bg-ivory border-charcoal/12 mr-2"
                }`}
              >
                <p className="whitespace-pre-wrap leading-relaxed">{item.text}</p>

                {item.products && item.products.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {item.products.map((p) => (
                      <Link
                        key={p.slug}
                        href={p.href}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-2.5 p-2 bg-white border border-charcoal/12 hover:border-burgundy transition-colors"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.image} alt={p.title} className="w-12 h-12 object-cover shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-charcoal truncate">{p.title}</p>
                          <p className="text-[0.68rem] text-charcoal/70 line-clamp-2">{p.tagline}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {item.links && item.links.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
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
              placeholder={lang === "hi" ? "कलेक्शन या साझेदारी के बारे में पूछें..." : "Ask about Freedom Flex Denim, events..."}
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
