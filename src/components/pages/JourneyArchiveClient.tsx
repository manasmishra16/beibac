"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  LayoutGrid,
  ListTree,
  MapPin,
  Search,
  Share2,
} from "lucide-react";
import { JOURNEY_CATEGORIES } from "@/data/journey";
import type { JourneyCategory, JourneyMilestone } from "@/types";
import { cn, shareOrCopyLink } from "@/lib/utils";

export function JourneyArchiveClient({
  milestones,
}: {
  milestones: JourneyMilestone[];
}) {
  const years = useMemo(() => {
    const unique = Array.from(new Set(milestones.map((m) => m.year))).sort(
      (a, b) => Number(b) - Number(a)
    );
    return ["All Years", ...unique];
  }, [milestones]);

  const [selectedYear, setSelectedYear] = useState("All Years");
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | JourneyCategory
  >("All");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"timeline" | "grid">("timeline");
  const [expandedId, setExpandedId] = useState<string | null>(
    milestones[0]?.id ?? null
  );
  const [sharedId, setSharedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return milestones.filter((m) => {
      if (selectedYear !== "All Years" && m.year !== selectedYear) return false;
      if (selectedCategory !== "All" && m.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay =
          `${m.title} ${m.summary} ${m.location} ${m.category} ${m.year} ${m.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [milestones, selectedYear, selectedCategory, query]);

  const handleShareMilestone = async (m: JourneyMilestone) => {
    const url = `${window.location.origin}/journey#${m.slug}`;
    await shareOrCopyLink({
      title: `${m.title} (${m.year}) | BEIBAC Journey`,
      text: m.summary,
      url,
    });
    setSharedId(m.id);
    window.setTimeout(() => setSharedId(null), 2000);
  };

  return (
    <div className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 space-y-12">
        {/* Archive Controls */}
        <div className="space-y-6 pb-8 hairline-b">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-charcoal-soft absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <label htmlFor="journey-search" className="sr-only">
                Search brand milestones and historical activities
              </label>
              <input
                id="journey-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search milestones, UDAAN, Thrive, Shiksha Samvad..."
                className="w-full pl-10 pr-4 py-2.5 bg-ivory-warm border border-[var(--beibac-border-strong)] text-sm text-charcoal focus:border-burgundy focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Year Pills */}
              <div className="flex items-center gap-1.5">
                {years.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedYear(yr)}
                    aria-pressed={selectedYear === yr}
                    className={cn(
                      "px-3.5 py-2 text-xs uppercase tracking-[0.16em] border transition-colors cursor-pointer",
                      selectedYear === yr
                        ? "bg-burgundy text-ivory border-burgundy"
                        : "bg-ivory text-charcoal border-[var(--beibac-border-strong)] hover:border-burgundy"
                    )}
                  >
                    {yr}
                  </button>
                ))}
              </div>

              {/* View Toggle */}
              <div className="inline-flex border border-[var(--beibac-border-strong)]">
                <button
                  type="button"
                  onClick={() => setViewMode("timeline")}
                  aria-pressed={viewMode === "timeline"}
                  className={cn(
                    "px-3 py-2 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer",
                    viewMode === "timeline"
                      ? "bg-charcoal text-ivory"
                      : "bg-ivory text-charcoal"
                  )}
                >
                  <ListTree className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Timeline</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  className={cn(
                    "px-3 py-2 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer",
                    viewMode === "grid"
                      ? "bg-charcoal text-ivory"
                      : "bg-ivory text-charcoal"
                  )}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Grid</span>
                </button>
              </div>
            </div>
          </div>

          {/* All 8 Archive Categories */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("All")}
              aria-pressed={selectedCategory === "All"}
              className={cn(
                "px-3.5 py-1.5 text-xs uppercase tracking-[0.14em] border transition-colors cursor-pointer",
                selectedCategory === "All"
                  ? "bg-burgundy text-ivory border-burgundy"
                  : "bg-transparent text-charcoal border-[var(--beibac-border)] hover:border-burgundy"
              )}
            >
              All Categories ({milestones.length})
            </button>
            {JOURNEY_CATEGORIES.map((cat) => {
              const count = milestones.filter((m) => m.category === cat).length;
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  aria-pressed={active}
                  className={cn(
                    "px-3.5 py-1.5 text-xs tracking-wide border transition-colors cursor-pointer",
                    active
                      ? "bg-burgundy text-ivory border-burgundy"
                      : "bg-ivory-warm text-charcoal-soft border-transparent hover:border-burgundy"
                  )}
                >
                  {cat} {count > 0 ? `(${count})` : ""}
                </button>
              );
            })}
          </div>
        </div>

        {/* Empty State for Categories awaiting future records */}
        {filtered.length === 0 ? (
          <div className="py-20 text-center bg-ivory-warm border border-[var(--beibac-border)] px-6 space-y-4">
            <h2 className="font-serif text-3xl text-charcoal">
              No Verified Records in This Filter Yet
            </h2>
            <p className="text-sm text-charcoal-soft max-w-lg mx-auto">
              BEIBAC&apos;s historical archive is built to scale across hundreds
              of future milestones. Verified entries for this category will
              appear here as they are documented.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedYear("All Years");
                setSelectedCategory("All");
                setQuery("");
              }}
              className="px-6 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] cursor-pointer"
            >
              Show All Verified Milestones
            </button>
          </div>
        ) : viewMode === "timeline" ? (
          <div className="relative pl-6 sm:pl-10 border-l-2 border-gold/60 space-y-12">
            {filtered.map((m) => {
              const expanded = expandedId === m.id;
              return (
                <article
                  key={m.id}
                  id={m.slug}
                  className="relative bg-ivory-warm border border-[var(--beibac-border)] p-6 sm:p-8 scroll-mt-28"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[33px] sm:-left-[49px] top-8 w-3.5 h-3.5 rounded-full bg-burgundy border-2 border-gold"
                  />

                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em]">
                        <span className="font-serif text-2xl text-burgundy font-medium leading-none">
                          {m.year}
                        </span>
                        <span className="px-2.5 py-0.5 bg-ivory text-burgundy border border-[var(--beibac-border)]">
                          {m.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-charcoal-soft">
                          <MapPin className="w-3 h-3 text-sage-deep" aria-hidden="true" />
                          {m.location}
                        </span>
                      </div>

                      <h2 className="font-serif text-3xl sm:text-4xl text-charcoal leading-tight">
                        {m.title}
                      </h2>
                      <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
                        {m.summary}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleShareMilestone(m)}
                        aria-label={`Copy shareable link for ${m.title}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--beibac-border-strong)] bg-ivory text-xs uppercase tracking-[0.14em] text-charcoal hover:border-burgundy cursor-pointer"
                      >
                        {sharedId === m.id ? (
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
                        aria-expanded={expanded}
                        onClick={() => setExpandedId(expanded ? null : m.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep cursor-pointer"
                      >
                        <span>{expanded ? "Hide Details" : "Expand"}</span>
                        <ChevronDown
                          className={cn(
                            "w-3.5 h-3.5 transition-transform",
                            expanded && "rotate-180"
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-8 pt-6 hairline-t grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                      {m.coverImage && (
                        <figure className="lg:col-span-5 space-y-2">
                          <div className="relative aspect-[4/3] w-full overflow-hidden bg-ivory">
                            <Image
                              src={m.coverImage.src}
                              alt={m.coverImage.alt}
                              fill
                              sizes="(max-width: 1024px) 100vw, 40vw"
                              className="object-cover"
                            />
                          </div>
                          {m.coverImage.caption && (
                            <figcaption className="text-[0.7rem] text-charcoal-soft">
                              {m.coverImage.caption}
                            </figcaption>
                          )}
                        </figure>
                      )}

                      <div className="lg:col-span-7 space-y-5">
                        <p className="font-serif italic text-xl text-burgundy">
                          {m.significance}
                        </p>

                        <ul className="space-y-2 text-sm text-charcoal-soft">
                          {m.details.map((d) => (
                            <li key={d} className="flex items-start gap-2.5">
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-gold mt-2 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>

                        {m.socialLinks && m.socialLinks.length > 0 && (
                          <div className="pt-3 flex flex-wrap gap-4">
                            {m.socialLinks.map((link) =>
                              link.url.startsWith("/") ? (
                                <Link
                                  key={link.label}
                                  href={link.url}
                                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] font-medium text-burgundy hover:text-charcoal"
                                >
                                  <span>{link.label}</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </Link>
                              ) : (
                                <a
                                  key={link.label}
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] font-medium text-burgundy hover:text-charcoal"
                                >
                                  <span>{link.label}</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((m) => (
              <article
                key={m.id}
                id={m.slug}
                className="bg-ivory-warm border border-[var(--beibac-border)] flex flex-col justify-between scroll-mt-28"
              >
                {m.coverImage && (
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-ivory">
                    <Image
                      src={m.coverImage.src}
                      alt={m.coverImage.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-burgundy text-ivory text-[0.65rem] uppercase tracking-[0.16em]">
                      {m.year} · {m.category}
                    </span>
                  </div>
                )}

                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <h2 className="font-serif text-2xl text-charcoal leading-snug">
                      {m.title}
                    </h2>
                    <p className="text-xs text-charcoal-soft flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-sage-deep" aria-hidden="true" />
                      {m.location}
                    </p>
                    <p className="text-sm text-charcoal-soft leading-relaxed">
                      {m.summary}
                    </p>
                  </div>

                  <div className="pt-4 hairline-t flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleShareMilestone(m)}
                      className="text-xs uppercase tracking-[0.16em] text-burgundy hover:text-charcoal cursor-pointer"
                    >
                      {sharedId === m.id ? "Link Copied" : "Share Milestone"}
                    </button>
                    <span className="text-[0.68rem] uppercase tracking-[0.14em] text-charcoal-soft">
                      {m.period}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
