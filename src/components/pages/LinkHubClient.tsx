"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Globe, Sparkles } from "lucide-react";
import { BeibacWordmark } from "@/components/brand/BeibacWordmark";

export interface PublicLinkHubItem {
  id: string;
  title: string;
  title_hi: string | null;
  subtitle: string | null;
  url: string;
  category: string;
  is_featured: boolean;
}

export function LinkHubClient({ items }: { items: PublicLinkHubItem[] }) {
  const [lang, setLang] = useState<"en" | "hi">("en");

  const trackClick = (id: string) => {
    void fetch("/api/public/link-click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ linkId: id }),
      keepalive: true,
    });
  };

  return (
    <div lang={lang} className="min-h-screen bg-[#FAF7F2] text-[#242424] py-16 px-4">
      <div className="max-w-lg mx-auto space-y-8">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BeibacWordmark tone="dark" />
          </div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#682D40] font-medium">
            {lang === "hi"
              ? "एडाप्टिव और समावेशी भारतीय फैशन · नई दिल्ली"
              : "Adaptive & Inclusive Indian Fashion · New Delhi"}
          </p>
          <p className="text-sm text-[#4A4744] max-w-sm mx-auto">
            {lang === "hi"
              ? "स्वतंत्रता के लिए डिज़ाइन किया गया। संवेदनशीलता से निर्मित। सभी के लिए।"
              : "Designed for independence. Crafted with empathy. Made for everyone."}
          </p>
          <div className="inline-flex border border-[#682D40]/25 bg-white">
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-3 py-1 text-xs cursor-pointer ${lang === "en" ? "bg-[#682D40] text-[#FAF7F2]" : ""}`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang("hi")}
              className={`px-3 py-1 text-xs cursor-pointer ${lang === "hi" ? "bg-[#682D40] text-[#FAF7F2]" : ""}`}
            >
              हिंदी
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item) => {
            const label = lang === "hi" && item.title_hi ? item.title_hi : item.title;
            const isExt = item.url.startsWith("http");
            const cardClass = `block w-full p-4 border transition-all ${
              item.is_featured
                ? "bg-[#682D40] text-[#FAF7F2] border-[#682D40] hover:bg-[#4A202E]"
                : "bg-white text-[#242424] border-[#682D40]/20 hover:border-[#682D40]"
            }`;

            const inner = (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {item.is_featured && <Sparkles className="w-3.5 h-3.5 text-[#DFC48E] shrink-0" aria-hidden="true" />}
                    <p className="font-medium text-sm truncate">{label}</p>
                  </div>
                  {item.subtitle && (
                    <p className={`text-xs mt-0.5 truncate ${item.is_featured ? "text-[#FAF7F2]/80" : "text-[#5C5855]"}`}>
                      {item.subtitle}
                    </p>
                  )}
                </div>
                <ArrowUpRight className="w-4 h-4 shrink-0 opacity-75" aria-hidden="true" />
              </div>
            );

            return isExt ? (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackClick(item.id)}
                className={cardClass}
              >
                {inner}
              </a>
            ) : (
              <Link
                key={item.id}
                href={item.url}
                onClick={() => trackClick(item.id)}
                className={cardClass}
              >
                {inner}
              </Link>
            );
          })}
        </div>

        <div className="text-center pt-4 border-t border-[#682D40]/15">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#682D40] hover:underline">
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            Visit BEIBAC Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
