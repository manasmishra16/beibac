"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Search, X } from "lucide-react";
import { searchAllPublicContent } from "@/lib/repositories/content";
import { useUserPreferences } from "@/components/providers/UserPreferencesProvider";

export function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useUserPreferences();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(() => searchAllPublicContent(query), [query]);

  useEffect(() => {
    if (!searchOpen) return;

    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [searchOpen, setSearchOpen]);

  return (
    <AnimatePresence>
      {searchOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 z-50 bg-charcoal/65 no-print"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Global BEIBAC Search"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-6 sm:top-16 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 z-50 w-auto sm:w-full max-w-2xl bg-ivory text-charcoal border border-[var(--beibac-border-strong)] shadow-2xl no-print"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 px-5 sm:px-6 py-4 hairline-b">
              <Search
                className="w-5 h-5 text-burgundy shrink-0"
                aria-hidden="true"
              />
              <label htmlFor="global-search-input" className="sr-only">
                Search BEIBAC collections, events, journey, and journal
              </label>
              <input
                ref={inputRef}
                id="global-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Freedom Flex Denim, events, milestones, articles..."
                className="w-full bg-transparent text-base text-charcoal placeholder:text-charcoal-soft/60 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-xs uppercase tracking-[0.14em] text-charcoal-soft hover:text-burgundy cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search overlay"
                className="p-1.5 text-charcoal hover:text-burgundy transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Results List */}
            <div className="max-h-[65vh] overflow-y-auto divide-y divide-[var(--beibac-border)]">
              <div className="px-5 sm:px-6 py-2.5 bg-ivory-warm flex items-center justify-between text-[0.7rem] uppercase tracking-[0.18em] text-charcoal-soft">
                <span>
                  {query.trim()
                    ? `${results.length} matching result${results.length === 1 ? "" : "s"}`
                    : "Quick Explore"}
                </span>
                <span className="hidden sm:inline">ESC to close</span>
              </div>

              {results.length === 0 ? (
                <div className="px-6 py-12 text-center space-y-2">
                  <p className="font-serif text-2xl text-charcoal">
                    No published matches found
                  </p>
                  <p className="text-sm text-charcoal-soft">
                    Try searching for &ldquo;Freedom Flex Denim&rdquo;,
                    &ldquo;Thrive&rdquo;, &ldquo;Adaptive&rdquo;, or
                    &ldquo;Craftsmanship&rdquo;.
                  </p>
                </div>
              ) : (
                <ul>
                  {results.map((item) => (
                    <li key={`${item.type}-${item.id}`}>
                      <Link
                        href={item.href}
                        onClick={() => {
                          setSearchOpen(false);
                          setQuery("");
                        }}
                        className="group flex items-center justify-between gap-4 px-5 sm:px-6 py-4 hover:bg-ivory-warm transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2.5">
                            <span className="text-[0.65rem] uppercase tracking-[0.18em] font-medium text-burgundy">
                              {item.type}
                            </span>
                            {item.badge && (
                              <span className="text-[0.65rem] uppercase tracking-[0.14em] text-charcoal-soft">
                                · {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 font-serif text-xl text-charcoal group-hover:text-burgundy transition-colors truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-charcoal-soft truncate">
                            {item.subtitle}
                          </p>
                        </div>
                        <ArrowUpRight
                          className="w-4 h-4 text-charcoal-soft group-hover:text-burgundy shrink-0 transition-colors"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
