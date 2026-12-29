import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BeibacWordmark } from "@/components/brand/BeibacWordmark";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-ivory text-charcoal flex flex-col justify-between px-6 sm:px-10 py-10">
      <header className="max-w-[1400px] mx-auto w-full pb-6 hairline-b">
        <Link href="/" aria-label="BEIBAC Home">
          <BeibacWordmark tone="dark" showSubtext />
        </Link>
      </header>

      <main className="max-w-2xl mx-auto text-center py-20 space-y-6">
        <p className="text-xs uppercase tracking-[0.26em] text-burgundy font-medium">
          404 · Page Not Found
        </p>
        <h1 className="font-serif text-5xl sm:text-6xl font-normal text-charcoal leading-[1.08]">
          This Thread Leads Elsewhere.
        </h1>
        <p className="text-base text-charcoal-soft leading-relaxed">
          The page you are looking for may have moved or has not been published
          yet. Explore our adaptive collections, brand journey, or return to the
          BEIBAC homepage.
        </p>
        <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-7 py-3.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Return Home
          </Link>
          <Link
            href="/collections"
            className="inline-flex items-center px-7 py-3.5 border border-[var(--beibac-border-strong)] text-charcoal text-xs uppercase tracking-[0.18em] hover:border-burgundy hover:text-burgundy transition-colors"
          >
            Explore Collections
          </Link>
        </div>
      </main>

      <footer className="max-w-[1400px] mx-auto w-full pt-6 hairline-t text-xs text-charcoal-soft text-center">
        BEIBAC — Brand Embraces Inner Beauty &amp; Confidence · New Delhi, India
      </footer>
    </div>
  );
}
