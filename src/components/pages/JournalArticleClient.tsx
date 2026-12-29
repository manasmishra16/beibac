"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Check, Printer, Share2 } from "lucide-react";
import type { JournalArticle } from "@/types";
import { useUserPreferences } from "@/components/providers/UserPreferencesProvider";
import { cn, shareOrCopyLink } from "@/lib/utils";

export function JournalArticleClient({
  article,
}: {
  article: JournalArticle;
}) {
  const { isBookmarked, toggleBookmark } = useUserPreferences();
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  const saved = isBookmarked(article.slug);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY;
      const scrollHeight = doc.scrollHeight - window.innerHeight;
      if (scrollHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleShare = async () => {
    await shareOrCopyLink({
      title: `${article.title} | BEIBAC Journal`,
      text: article.excerpt,
    });
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      {/* Reading Progress Bar */}
      <div
        role="progressbar"
        aria-label="Article reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        className="fixed top-0 left-0 right-0 z-50 h-[3px] bg-transparent pointer-events-none no-print"
      >
        <div
          className="h-full bg-gold transition-[width] duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Action Controls */}
      <div className="flex flex-wrap items-center gap-3 no-print">
        <button
          type="button"
          onClick={() => toggleBookmark(article.slug)}
          aria-pressed={saved}
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2.5 border text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer",
            saved
              ? "bg-burgundy text-ivory border-burgundy"
              : "bg-ivory text-charcoal border-[var(--beibac-border-strong)] hover:border-burgundy"
          )}
        >
          <Bookmark
            className={cn("w-3.5 h-3.5", saved && "fill-current")}
            aria-hidden="true"
          />
          <span>{saved ? "Bookmarked" : "Bookmark"}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-[var(--beibac-border-strong)] text-xs uppercase tracking-[0.16em] text-charcoal hover:border-burgundy cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-sage-deep" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Share</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-[var(--beibac-border-strong)] text-xs uppercase tracking-[0.16em] text-charcoal hover:border-burgundy cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Print</span>
        </button>
      </div>
    </>
  );
}
