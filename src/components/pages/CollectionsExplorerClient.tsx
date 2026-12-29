"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Heart,
  LayoutGrid,
  Rows3,
  Search,
  Share2,
} from "lucide-react";
import type { ProductRecord } from "@/types";
import { useUserPreferences } from "@/components/providers/UserPreferencesProvider";
import { cn, shareOrCopyLink } from "@/lib/utils";

const CATEGORIES = [
  "All",
  "Freedom Flex Denim",
  "Adaptive Clothing",
  "Handmade Accessories",
  "Inclusive Everyday Fashion",
];

const FEATURE_FILTERS = [
  "All Features",
  "Dual-side access zippers",
  "Assistive pull loops",
  "Flexible waistband",
  "Magnetic",
  "Ergonomic",
  "Breathable",
];

export function CollectionsExplorerClient({
  products,
}: {
  products: ProductRecord[];
}) {
  const { wishlist, recentlyViewed, toggleWishlist, isWishlisted } =
    useUserPreferences();

  const [category, setCategory] = useState("All");
  const [featureFilter, setFeatureFilter] = useState("All Features");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"editorial" | "grid">("editorial");
  const [onlySaved, setOnlySaved] = useState(false);
  const [sharedSlug, setSharedSlug] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (onlySaved && !wishlist.includes(p.slug)) return false;
      if (category !== "All" && p.category !== category) return false;
      if (featureFilter !== "All Features") {
        const needle = featureFilter.toLowerCase();
        const hasFeature = p.adaptiveFeatures.some((f) =>
          f.toLowerCase().includes(needle)
        );
        if (!hasFeature) return false;
      }
      if (q) {
        const haystack =
          `${p.title} ${p.tagline} ${p.description} ${p.category} ${p.adaptiveFeatures.join(" ")} ${p.tags.join(" ")}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [products, onlySaved, wishlist, category, featureFilter, query]);

  const recentlyViewedProducts = useMemo(
    () =>
      recentlyViewed
        .map((slug) => products.find((p) => p.slug === slug))
        .filter((p): p is ProductRecord => Boolean(p)),
    [recentlyViewed, products]
  );

  const handleShare = async (product: ProductRecord) => {
    const url = `${window.location.origin}/collections/${product.slug}`;
    await shareOrCopyLink({
      title: `${product.title} | BEIBAC`,
      text: product.tagline,
      url,
    });
    setSharedSlug(product.slug);
    window.setTimeout(() => setSharedSlug(null), 2000);
  };

  return (
    <div className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 space-y-12">
        {/* Filter & Controls Toolbar */}
        <div className="space-y-6 pb-8 hairline-b">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-charcoal-soft absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <label htmlFor="collections-search" className="sr-only">
                Search collections and adaptive features
              </label>
              <input
                id="collections-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search silhouettes, Freedom Flex Denim, closures..."
                className="w-full pl-10 pr-4 py-2.5 bg-ivory-warm border border-[var(--beibac-border-strong)] text-sm text-charcoal focus:border-burgundy focus:outline-none"
              />
            </div>

            {/* Right Controls: Wishlist Toggle + View Toggle */}
            <div className="flex flex-wrap items-center gap-3">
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
                <Heart
                  className={cn("w-3.5 h-3.5", onlySaved && "fill-current")}
                  aria-hidden="true"
                />
                <span>Saved ({wishlist.length})</span>
              </button>

              <div
                role="group"
                aria-label="Layout view"
                className="inline-flex border border-[var(--beibac-border-strong)]"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("editorial")}
                  aria-pressed={viewMode === "editorial"}
                  aria-label="Editorial view"
                  className={cn(
                    "px-3 py-2 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer",
                    viewMode === "editorial"
                      ? "bg-charcoal text-ivory"
                      : "bg-ivory text-charcoal hover:text-burgundy"
                  )}
                >
                  <Rows3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Editorial</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  aria-label="Grid view"
                  className={cn(
                    "px-3 py-2 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer",
                    viewMode === "grid"
                      ? "bg-charcoal text-ivory"
                      : "bg-ivory text-charcoal hover:text-burgundy"
                  )}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={active}
                  className={cn(
                    "px-4 py-2 text-xs uppercase tracking-[0.16em] border transition-colors cursor-pointer",
                    active
                      ? "bg-burgundy text-ivory border-burgundy"
                      : "bg-transparent text-charcoal border-[var(--beibac-border)] hover:border-burgundy"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Adaptive Feature Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[0.68rem] uppercase tracking-[0.2em] text-charcoal-soft mr-1">
              Adaptive Features:
            </span>
            {FEATURE_FILTERS.map((feat) => {
              const active = featureFilter === feat;
              return (
                <button
                  key={feat}
                  type="button"
                  onClick={() => setFeatureFilter(feat)}
                  aria-pressed={active}
                  className={cn(
                    "px-3 py-1 text-[0.7rem] tracking-wide border transition-colors cursor-pointer",
                    active
                      ? "bg-sage-deep text-ivory border-sage-deep"
                      : "bg-ivory-warm text-charcoal-soft border-transparent hover:border-sage"
                  )}
                >
                  {feat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Catalogue Results */}
        {filtered.length === 0 ? (
          <div className="py-20 text-center bg-ivory-warm border border-[var(--beibac-border)] px-6 space-y-4">
            <h2 className="font-serif text-3xl text-charcoal">
              No Matching Pieces Found
            </h2>
            <p className="text-sm text-charcoal-soft max-w-md mx-auto">
              {onlySaved
                ? "You have not saved any pieces to your wishlist yet. Tap the heart icon on any collection piece to save it locally."
                : "Try clearing one of your active filters or searching a broader adaptive feature."}
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setFeatureFilter("All Features");
                setQuery("");
                setOnlySaved(false);
              }}
              className="px-6 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] hover:bg-burgundy-deep transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === "editorial" ? (
          <div className="space-y-20">
            {filtered.map((product, idx) => {
              const saved = isWishlisted(product.slug);
              const reverse = idx % 2 === 1;
              return (
                <article
                  key={product.id}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center pb-16 hairline-b"
                >
                  <div
                    className={cn(
                      "lg:col-span-6 relative aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5] overflow-hidden bg-ivory-warm",
                      reverse && "lg:order-2"
                    )}
                  >
                    <Link
                      href={`/collections/${product.slug}`}
                      className="block w-full h-full group"
                    >
                      <Image
                        src={product.coverImage?.src ?? "/images/collection-denim.jpg"}
                        alt={product.coverImage?.alt ?? product.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 48vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    </Link>

                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none">
                      <span
                        className={cn(
                          "px-3 py-1 text-[0.66rem] uppercase tracking-[0.18em] font-medium",
                          product.verificationStatus === "showcase"
                            ? "bg-burgundy text-ivory"
                            : "bg-ivory/95 text-charcoal border border-[var(--beibac-border)]"
                        )}
                      >
                        {product.verificationLabel}
                      </span>
                      <span className="px-2.5 py-1 bg-charcoal/75 text-ivory text-[0.64rem] uppercase tracking-[0.14em]">
                        Editorial Preview
                      </span>
                    </div>
                  </div>

                  <div
                    className={cn(
                      "lg:col-span-6 space-y-5",
                      reverse && "lg:order-1"
                    )}
                  >
                    <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                      {product.category}
                    </p>
                    <h2 className="font-serif text-4xl sm:text-5xl font-normal text-charcoal leading-tight">
                      <Link
                        href={`/collections/${product.slug}`}
                        className="hover:text-burgundy transition-colors"
                      >
                        {product.title}
                      </Link>
                    </h2>
                    <p className="font-serif italic text-xl text-charcoal-soft">
                      {product.tagline}
                    </p>
                    <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
                      {product.description}
                    </p>

                    <ul className="flex flex-wrap gap-2 pt-2">
                      {product.adaptiveFeatures.map((feat) => (
                        <li
                          key={feat}
                          className="px-3 py-1 bg-ivory-warm text-xs text-charcoal border border-[var(--beibac-border)]"
                        >
                          {feat}
                        </li>
                      ))}
                    </ul>

                    <p className="text-xs text-charcoal-soft pt-1">
                      {product.pricingNote} · {product.availabilityNote}
                    </p>

                    <div className="pt-4 flex flex-wrap items-center gap-3">
                      <Link
                        href={`/collections/${product.slug}`}
                        className="inline-flex items-center gap-2 px-7 py-3.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep transition-colors"
                      >
                        <span>Explore Showcase</span>
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => toggleWishlist(product.slug)}
                        aria-pressed={saved}
                        aria-label={
                          saved
                            ? `Remove ${product.title} from wishlist`
                            : `Save ${product.title} to wishlist`
                        }
                        className={cn(
                          "inline-flex items-center gap-2 px-4 py-3.5 border text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer",
                          saved
                            ? "border-burgundy bg-burgundy/10 text-burgundy"
                            : "border-[var(--beibac-border-strong)] text-charcoal hover:border-burgundy"
                        )}
                      >
                        <Heart
                          className={cn("w-4 h-4", saved && "fill-current")}
                          aria-hidden="true"
                        />
                        <span>{saved ? "Saved" : "Save"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShare(product)}
                        aria-label={`Share ${product.title}`}
                        className="inline-flex items-center gap-2 px-4 py-3.5 border border-[var(--beibac-border-strong)] text-xs uppercase tracking-[0.16em] text-charcoal hover:border-burgundy transition-colors cursor-pointer"
                      >
                        {sharedSlug === product.slug ? (
                          <>
                            <Check className="w-4 h-4 text-sage-deep" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-4 h-4" aria-hidden="true" />
                            <span>Share</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((product) => {
              const saved = isWishlisted(product.slug);
              return (
                <article
                  key={product.id}
                  className="group flex flex-col bg-ivory border border-[var(--beibac-border)]"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-ivory-warm">
                    <Link
                      href={`/collections/${product.slug}`}
                      className="block w-full h-full"
                    >
                      <Image
                        src={product.coverImage?.src ?? "/images/collection-denim.jpg"}
                        alt={product.coverImage?.alt ?? product.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    </Link>
                    <span
                      className={cn(
                        "absolute top-3 left-3 px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.16em] font-medium",
                        product.verificationStatus === "showcase"
                          ? "bg-burgundy text-ivory"
                          : "bg-ivory/95 text-charcoal"
                      )}
                    >
                      {product.verificationLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.slug)}
                      aria-pressed={saved}
                      aria-label={
                        saved
                          ? `Remove ${product.title} from wishlist`
                          : `Save ${product.title} to wishlist`
                      }
                      className="absolute top-3 right-3 p-2 bg-ivory/90 text-charcoal hover:text-burgundy cursor-pointer"
                    >
                      <Heart
                        className={cn(
                          "w-4 h-4",
                          saved && "fill-burgundy text-burgundy"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <p className="text-[0.68rem] uppercase tracking-[0.18em] text-burgundy">
                        {product.category}
                      </p>
                      <h2 className="font-serif text-2xl text-charcoal">
                        <Link
                          href={`/collections/${product.slug}`}
                          className="hover:text-burgundy transition-colors"
                        >
                          {product.title}
                        </Link>
                      </h2>
                      <p className="text-xs text-charcoal-soft leading-relaxed">
                        {product.tagline}
                      </p>
                    </div>

                    <div className="pt-3 hairline-t flex items-center justify-between">
                      <Link
                        href={`/collections/${product.slug}`}
                        className="text-xs uppercase tracking-[0.16em] font-medium text-burgundy hover:text-charcoal"
                      >
                        View Details →
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleShare(product)}
                        aria-label={`Share ${product.title}`}
                        className="text-xs text-charcoal-soft hover:text-burgundy cursor-pointer"
                      >
                        {sharedSlug === product.slug ? "Copied" : "Share"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Recently Viewed Products Strip */}
        {recentlyViewedProducts.length > 0 && (
          <section
            aria-labelledby="recently-viewed-heading"
            className="pt-14 hairline-t space-y-6"
          >
            <h2
              id="recently-viewed-heading"
              className="font-serif text-2xl sm:text-3xl text-charcoal"
            >
              Recently Viewed
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
              {recentlyViewedProducts.map((item) => (
                <Link
                  key={item.id}
                  href={`/collections/${item.slug}`}
                  className="group space-y-2"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-ivory-warm">
                    <Image
                      src={item.coverImage?.src ?? "/images/collection-denim.jpg"}
                      alt={item.coverImage?.alt ?? item.title}
                      fill
                      sizes="(max-width: 640px) 50vw, 20vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <p className="font-serif text-lg text-charcoal group-hover:text-burgundy transition-colors truncate">
                    {item.title}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
