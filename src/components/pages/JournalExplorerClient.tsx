"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Bookmark, Clock, Search } from "lucide-react";
import { JOURNAL_CATEGORIES } from "@/data/journal";
import type { JournalArticle, JournalCategory } from "@/types";
import { useUserPreferences } from "@/components/providers/UserPreferencesProvider";
import { cn } from "@/lib/utils";

export function JournalExplorerClient({
  articles,
}: {
  articles: JournalArticle[];
}) {
  const { bookmarks, isBookmarked, toggleBookmark } = useUserPreferences();
  const [category, setCategory] = useState<"All" | JournalCategory>("All");
  const [query, setQuery] = useState("");
  const [onlySaved, setOnlySaved] = useState(false);

  const featured = articles.find((a) => a.featured) ?? articles[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (onlySaved && !bookmarks.includes(a.slug)) return false;
      if (category !== "All" && a.category !== category) return false;
      if (q) {
        const hay =
          `${a.title} ${a.excerpt} ${a.category} ${a.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, onlySaved, bookmarks, category, query]);

  return (
    <div className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 space-y-16">
        {/* Featured Editorial Story */}
        {featured && !onlySaved && category === "All" && !query.trim() && (
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-ivory-warm border border-[var(--beibac-border)] p-6 sm:p-10">
            <div className="lg:col-span-6 relative aspect-[16/10] w-full overflow-hidden bg-ivory">
              <Link href={`/journal/${featured.slug}`} className="block w-full h-full group">
                <Image
                  src={featured.coverImage?.src ?? "/images/hero-editorial.jpg"}
                  alt={featured.coverImage?.alt ?? featured.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </Link>
              <span className="absolute top-3 left-3 px-3 py-1 bg-burgundy text-ivory text-[0.65rem] uppercase tracking-[0.18em]">
                Featured Essay
              </span>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em]">
                <span className="text-burgundy font-medium">
                  {featured.category}
                </span>
                <span className="text-charcoal-soft">
                  · {featured.editorialLabel}
                </span>
                <span className="inline-flex items-center gap-1 text-charcoal-soft">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {featured.readingTimeMinutes} min read
                </span>
              </div>

              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-charcoal leading-[1.1]">
                <Link
                  href={`/journal/${featured.slug}`}
                  className="hover:text-burgundy transition-colors"
                >
                  {featured.title}
                </Link>
              </h2>

              <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
                {featured.excerpt}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href={`/journal/${featured.slug}`}
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep transition-colors"
                >
                  <span>Read Essay</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => toggleBookmark(featured.slug)}
                  aria-pressed={isBookmarked(featured.slug)}
                  className="inline-flex items-center gap-2 px-4 py-3.5 border border-[var(--beibac-border-strong)] bg-ivory text-xs uppercase tracking-[0.16em] text-charcoal hover:border-burgundy cursor-pointer"
                >
                  <Bookmark
                    className={cn(
                      "w-4 h-4",
                      isBookmarked(featured.slug) && "fill-burgundy text-burgundy"
                    )}
                    aria-hidden="true"
                  />
                  <span>
                    {isBookmarked(featured.slug) ? "Bookmarked" : "Bookmark"}
                  </span>
                </button>
              </div>
            </div>
          </article>
        )}

        {/* Search & Category Filters */}
        <div className="space-y-5 pb-8 hairline-b">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-charcoal-soft absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <label htmlFor="journal-search" className="sr-only">
                Search BEIBAC journal articles
              </label>
              <input
                id="journal-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search essays on adaptive denim, craftsmanship, sensory comfort..."
                className="w-full pl-10 pr-4 py-2.5 bg-ivory-warm border border-[var(--beibac-border-strong)] text-sm focus:border-burgundy focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlySaved((v) => !v)}
              aria-pressed={onlySaved}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2.5 text-xs uppercase tracking-[0.16em] border transition-colors cursor-pointer",
                onlySaved
                  ? "bg-burgundy text-ivory border-burgundy"
                  : "bg-ivory text-charcoal border-[var(--beibac-border-strong)] hover:border-burgundy"
              )}
            >
              <Bookmark
                className={cn("w-3.5 h-3.5", onlySaved && "fill-current")}
                aria-hidden="true"
              />
              <span>Bookmarked ({bookmarks.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategory("All")}
              aria-pressed={category === "All"}
              className={cn(
                "px-3.5 py-1.5 text-xs uppercase tracking-[0.14em] border transition-colors cursor-pointer",
                category === "All"
                  ? "bg-burgundy text-ivory border-burgundy"
                  : "bg-transparent text-charcoal border-[var(--beibac-border)] hover:border-burgundy"
              )}
            >
              All Topics
            </button>
            {JOURNAL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={category === cat}
                className={cn(
                  "px-3.5 py-1.5 text-xs tracking-wide border transition-colors cursor-pointer",
                  category === cat
                    ? "bg-burgundy text-ivory border-burgundy"
                    : "bg-ivory-warm text-charcoal-soft border-transparent hover:border-burgundy"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Articles Grid */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center bg-ivory-warm border border-[var(--beibac-border)] px-6 space-y-4">
            <h2 className="font-serif text-3xl text-charcoal">
              No Articles Published Under This Filter Yet
            </h2>
            <p className="text-sm text-charcoal-soft max-w-md mx-auto">
              BEIBAC publishes original editorial perspectives and never
              fabricates interviews or community stories. New essays will appear
              here as they are authored.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setQuery("");
                setOnlySaved(false);
              }}
              className="px-6 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] cursor-pointer"
            >
              View All Articles
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {filtered.map((article) => {
              const saved = isBookmarked(article.slug);
              return (
                <article
                  key={article.id}
                  className="group flex flex-col justify-between bg-ivory border border-[var(--beibac-border)]"
                >
                  <div>
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-ivory-warm">
                      <Link
                        href={`/journal/${article.slug}`}
                        className="block w-full h-full"
                      >
                        <Image
                          src={article.coverImage?.src ?? "/images/moment-textile.jpg"}
                          alt={article.coverImage?.alt ?? article.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 48vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                      </Link>
                      <span className="absolute top-3 left-3 px-2.5 py-1 bg-ivory/92 text-burgundy text-[0.65rem] uppercase tracking-[0.16em] font-medium">
                        {article.category}
                      </span>
                    </div>

                    <div className="p-6 sm:p-8 space-y-3">
                      <div className="flex items-center justify-between text-xs text-charcoal-soft">
                        <span>{article.editorialLabel}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {article.readingTimeMinutes} min read
                        </span>
                      </div>

                      <h2 className="font-serif text-3xl text-charcoal leading-snug">
                        <Link
                          href={`/journal/${article.slug}`}
                          className="hover:text-burgundy transition-colors"
                        >
                          {article.title}
                        </Link>
                      </h2>

                      <p className="text-sm text-charcoal-soft leading-relaxed">
                        {article.excerpt}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 sm:px-8 py-4 hairline-t flex items-center justify-between">
                    <Link
                      href={`/journal/${article.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] font-medium text-burgundy hover:text-charcoal"
                    >
                      <span>Read Article</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => toggleBookmark(article.slug)}
                      aria-pressed={saved}
                      aria-label={
                        saved
                          ? `Remove bookmark for ${article.title}`
                          : `Bookmark ${article.title}`
                      }
                      className="p-1.5 text-charcoal-soft hover:text-burgundy cursor-pointer"
                    >
                      <Bookmark
                        className={cn(
                          "w-4 h-4",
                          saved && "fill-burgundy text-burgundy"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
