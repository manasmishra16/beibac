"use client";

import React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-ivory text-charcoal flex flex-col items-center justify-center px-6 text-center">
      <div className="max-w-lg space-y-5">
        <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
          Unexpected Interruption
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-charcoal">
          Something Went Gently Off Course.
        </h1>
        <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
          We encountered an unexpected error while rendering this view. You can
          try reloading this section or return to the homepage.
        </p>
        <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 px-6 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] hover:bg-burgundy-deep transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Try Again
          </button>
          <Link
            href="/"
            className="px-6 py-3 border border-[var(--beibac-border-strong)] text-charcoal text-xs uppercase tracking-[0.18em] hover:border-burgundy hover:text-burgundy transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
