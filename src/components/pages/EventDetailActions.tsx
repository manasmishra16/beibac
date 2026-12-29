"use client";

import React, { useState } from "react";
import { CalendarPlus, Check, Printer, Share2 } from "lucide-react";
import type { BrandEvent } from "@/types";
import { downloadEventIcs, shareOrCopyLink } from "@/lib/utils";

export function EventDetailActions({ event }: { event: BrandEvent }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    await shareOrCopyLink({
      title: `${event.title} | BEIBAC Events`,
      text: event.description,
    });
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-wrap items-center gap-3 no-print">
      <button
        type="button"
        onClick={() => downloadEventIcs(event)}
        className="inline-flex items-center gap-2 px-5 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.16em] hover:bg-burgundy-deep transition-colors cursor-pointer"
      >
        <CalendarPlus className="w-4 h-4" aria-hidden="true" />
        <span>Add to Calendar (.ics)</span>
      </button>

      <button
        type="button"
        onClick={handleShare}
        className="inline-flex items-center gap-2 px-5 py-3 border border-[var(--beibac-border-strong)] text-charcoal text-xs uppercase tracking-[0.16em] hover:border-burgundy transition-colors cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="w-4 h-4 text-sage-deep" aria-hidden="true" />
            <span>Link Copied</span>
          </>
        ) : (
          <>
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>Share Event</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 px-5 py-3 border border-[var(--beibac-border-strong)] text-charcoal text-xs uppercase tracking-[0.16em] hover:border-burgundy transition-colors cursor-pointer"
      >
        <Printer className="w-4 h-4" aria-hidden="true" />
        <span>Print</span>
      </button>
    </div>
  );
}
