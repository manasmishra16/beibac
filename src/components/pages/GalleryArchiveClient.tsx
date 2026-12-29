"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Info,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { MediaAlbum, MomentItem } from "@/types";
import { cn, shareOrCopyLink } from "@/lib/utils";

export function GalleryArchiveClient({
  albums,
  items,
}: {
  albums: MediaAlbum[];
  items: MomentItem[];
}) {
  const [selectedAlbum, setSelectedAlbum] = useState<string>("all");
  const [selectedYear, setSelectedYear] = useState<string>("All Years");
  const [selectedType, setSelectedType] = useState<"all" | "image" | "video">(
    "all"
  );
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  const years = useMemo(
    () => [
      "All Years",
      ...Array.from(
        new Set(items.map((i) => i.year).filter((y): y is string => Boolean(y)))
      ).sort((a, b) => Number(b) - Number(a)),
    ],
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (selectedAlbum !== "all" && item.albumSlug !== selectedAlbum) {
        return false;
      }
      if (selectedYear !== "All Years" && item.year !== selectedYear) {
        return false;
      }
      if (selectedType !== "all" && item.mediaType !== selectedType) {
        return false;
      }
      return true;
    });
  }, [items, selectedAlbum, selectedYear, selectedType]);

  const closeLightbox = useCallback(() => {
    setLightboxIdx(null);
    setZoomed(false);
  }, []);

  const showPrev = useCallback(() => {
    setZoomed(false);
    setLightboxIdx((curr) => {
      if (curr === null || filtered.length === 0) return null;
      return (curr - 1 + filtered.length) % filtered.length;
    });
  }, [filtered.length]);

  const showNext = useCallback(() => {
    setZoomed(false);
    setLightboxIdx((curr) => {
      if (curr === null || filtered.length === 0) return null;
      return (curr + 1) % filtered.length;
    });
  }, [filtered.length]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxIdx, closeLightbox, showPrev, showNext]);

  const handleShareMedia = async (item: MomentItem) => {
    const url = `${window.location.origin}/gallery#${item.id}`;
    await shareOrCopyLink({
      title: `${item.title} | BEIBAC Gallery`,
      text: item.caption,
      url,
    });
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const activeItem = lightboxIdx !== null ? filtered[lightboxIdx] : null;

  return (
    <div className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 space-y-12">
        {/* Transparency Banner */}
        <div className="p-4 sm:p-5 bg-ivory-warm border-l-2 border-burgundy flex items-start gap-3 text-sm text-charcoal-soft">
          <Info
            className="w-4 h-4 text-burgundy shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p>
            <strong className="text-charcoal font-medium">
              Editorial Preview Notice:
            </strong>{" "}
            Photographs below are art-directed editorial previews representing
            BEIBAC&apos;s aesthetic and craft direction. They are clearly
            labelled and are not represented as historical event documentation.
          </p>
        </div>

        {/* Album-Based Organisation */}
        <section aria-label="Media Albums" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
              Albums
            </h2>
            {selectedAlbum !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedAlbum("all")}
                className="text-xs uppercase tracking-[0.16em] text-charcoal-soft hover:text-burgundy cursor-pointer"
              >
                Show All Albums
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {albums.map((album) => {
              const active = selectedAlbum === album.slug;
              return (
                <button
                  key={album.id}
                  type="button"
                  onClick={() =>
                    setSelectedAlbum(active ? "all" : album.slug)
                  }
                  aria-pressed={active}
                  className={cn(
                    "p-6 text-left border transition-colors cursor-pointer space-y-2",
                    active
                      ? "bg-burgundy text-ivory border-burgundy"
                      : "bg-ivory-warm text-charcoal border-[var(--beibac-border)] hover:border-burgundy"
                  )}
                >
                  <div className="flex items-center justify-between text-[0.68rem] uppercase tracking-[0.18em]">
                    <span className={active ? "text-gold" : "text-burgundy"}>
                      {album.year} · {album.category}
                    </span>
                    <span className={active ? "text-ivory/80" : "text-charcoal-soft"}>
                      {album.itemCount} items
                    </span>
                  </div>
                  <h3 className="font-serif text-2xl">{album.title}</h3>
                  <p
                    className={cn(
                      "text-xs leading-relaxed",
                      active ? "text-ivory/85" : "text-charcoal-soft"
                    )}
                  >
                    {album.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Year & Media Type Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 hairline-b">
          <div className="flex flex-wrap items-center gap-2">
            {years.map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => setSelectedYear(y)}
                aria-pressed={selectedYear === y}
                className={cn(
                  "px-4 py-2 text-xs uppercase tracking-[0.16em] border transition-colors cursor-pointer",
                  selectedYear === y
                    ? "bg-burgundy text-ivory border-burgundy"
                    : "bg-ivory text-charcoal border-[var(--beibac-border-strong)] hover:border-burgundy"
                )}
              >
                {y}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {(["all", "image", "video"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedType(t)}
                aria-pressed={selectedType === t}
                className={cn(
                  "px-3.5 py-2 text-xs uppercase tracking-[0.16em] border transition-colors cursor-pointer",
                  selectedType === t
                    ? "bg-charcoal text-ivory border-charcoal"
                    : "bg-ivory text-charcoal border-[var(--beibac-border-strong)] hover:border-burgundy"
                )}
              >
                {t === "all" ? "All Media" : t === "image" ? "Photos" : "Videos"}
              </button>
            ))}
          </div>
        </div>

        {/* Masonry Gallery */}
        {filtered.length === 0 ? (
          <div className="py-20 text-center bg-ivory-warm border border-[var(--beibac-border)] px-6 space-y-3">
            <h2 className="font-serif text-3xl text-charcoal">
              {selectedType === "video"
                ? "Video Stories Coming Soon"
                : "No Media Matches This Filter"}
            </h2>
            <p className="text-sm text-charcoal-soft max-w-md mx-auto">
              {selectedType === "video"
                ? "BEIBAC's video gallery architecture is ready — verified studio reels and exhibition clips will be published here once uploaded."
                : "Try selecting another album or year filter."}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedAlbum("all");
                setSelectedYear("All Years");
                setSelectedType("all");
              }}
              className="mt-2 px-6 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] cursor-pointer"
            >
              Reset Gallery Filters
            </button>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 sm:gap-8 space-y-6 sm:space-y-8">
            {filtered.map((item, idx) => (
              <figure
                key={item.id}
                id={item.id}
                className="break-inside-avoid group bg-ivory-warm border border-[var(--beibac-border)]"
              >
                <button
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  aria-label={`Open fullscreen lightbox for ${item.title}`}
                  className={cn(
                    "relative block w-full overflow-hidden text-left cursor-pointer",
                    item.aspectClass
                  )}
                >
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    loading="lazy"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-charcoal/80 text-ivory text-[0.62rem] uppercase tracking-[0.14em]">
                    Generated Editorial Preview
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3 right-3 p-2 bg-ivory/90 text-charcoal opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Expand className="w-4 h-4" />
                  </span>
                </button>

                <figcaption className="p-4 flex items-start justify-between gap-3 bg-ivory">
                  <div className="min-w-0">
                    <p className="font-serif text-xl text-charcoal truncate">
                      {item.title}
                    </p>
                    <p className="text-[0.7rem] uppercase tracking-[0.14em] text-charcoal-soft mt-0.5">
                      {item.year ?? "2026"} · {item.category}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleShareMedia(item)}
                    aria-label={`Share ${item.title}`}
                    className="p-1.5 text-charcoal-soft hover:text-burgundy cursor-pointer shrink-0"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-4 h-4 text-sage-deep" aria-hidden="true" />
                    ) : (
                      <Share2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox with Swipe Gestures, Zoom, Keyboard & Share */}
      <AnimatePresence>
        {activeItem && lightboxIdx !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Gallery lightbox: ${activeItem.title}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            data-surface="dark"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const diff = endX - touchStartX.current;
              if (diff > 50) showPrev();
              if (diff < -50) showNext();
              touchStartX.current = null;
            }}
            className="fixed inset-0 z-50 bg-charcoal/96 text-ivory flex flex-col justify-between p-4 sm:p-8"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="text-xs uppercase tracking-[0.2em] text-ivory/75">
                {lightboxIdx + 1} / {filtered.length} ·{" "}
                <span className="text-gold">{activeItem.category}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  aria-label={zoomed ? "Zoom out" : "Zoom in"}
                  className="p-2 text-ivory hover:text-gold cursor-pointer"
                >
                  {zoomed ? (
                    <ZoomOut className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <ZoomIn className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleShareMedia(activeItem)}
                  aria-label="Share this media"
                  className="p-2 text-ivory hover:text-gold cursor-pointer"
                >
                  {copiedId === activeItem.id ? (
                    <Check className="w-5 h-5 text-gold" aria-hidden="true" />
                  ) : (
                    <Share2 className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close lightbox"
                  className="p-2 text-ivory hover:text-gold cursor-pointer"
                >
                  <X className="w-6 h-6" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="relative flex-1 my-4 flex items-center justify-center min-h-0 overflow-hidden">
              <button
                type="button"
                onClick={showPrev}
                aria-label="Previous media"
                className="absolute left-0 sm:left-2 z-10 p-3 bg-charcoal/75 text-ivory hover:text-gold border border-ivory/20 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>

              <div
                className={cn(
                  "relative w-full h-full max-w-4xl max-h-[70vh] transition-transform duration-300",
                  zoomed && "scale-150 cursor-zoom-out"
                )}
                onClick={() => setZoomed((z) => !z)}
              >
                <Image
                  src={activeItem.src}
                  alt={activeItem.alt}
                  fill
                  sizes="95vw"
                  className="object-contain"
                />
              </div>

              <button
                type="button"
                onClick={showNext}
                aria-label="Next media"
                className="absolute right-0 sm:right-2 z-10 p-3 bg-charcoal/75 text-ivory hover:text-gold border border-ivory/20 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mx-auto max-w-3xl text-center space-y-1">
              <h3 className="font-serif text-2xl text-ivory">
                {activeItem.title}
              </h3>
              <p className="text-sm text-ivory/80">{activeItem.caption}</p>
              <p className="text-[0.68rem] uppercase tracking-[0.18em] text-gold/90">
                {activeItem.location}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
