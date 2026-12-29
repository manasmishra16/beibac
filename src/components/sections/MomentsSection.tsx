"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  X,
} from "lucide-react";
import { InstagramIcon } from "@/components/brand/SocialIcons";
import { BEIBAC_MOMENTS, MOMENTS_HEADER } from "@/data/moments";
import { VERIFIED_SOCIAL_LINKS } from "@/data/brand";
import type { MomentCategory } from "@/types";
import { cn } from "@/lib/utils";

const CATEGORIES: MomentCategory[] = [
  "All",
  "Editorial",
  "Craftsmanship",
  "Exhibition",
];

export function MomentsSection() {
  const [activeCategory, setActiveCategory] = useState<MomentCategory>("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredMoments =
    activeCategory === "All"
      ? BEIBAC_MOMENTS
      : BEIBAC_MOMENTS.filter((m) => m.category === activeCategory);

  const instagram = VERIFIED_SOCIAL_LINKS.find((s) => s.name === "Instagram");

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const showPrev = useCallback(() => {
    setLightboxIndex((curr) => {
      if (curr === null) return null;
      return (curr - 1 + filteredMoments.length) % filteredMoments.length;
    });
  }, [filteredMoments.length]);

  const showNext = useCallback(() => {
    setLightboxIndex((curr) => {
      if (curr === null) return null;
      return (curr + 1) % filteredMoments.length;
    });
  }, [filteredMoments.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, closeLightbox, showPrev, showNext]);

  const activeMoment =
    lightboxIndex !== null ? filteredMoments[lightboxIndex] : null;

  return (
    <section
      id="moments"
      aria-labelledby="moments-heading"
      className="py-24 sm:py-32 lg:py-40 bg-ivory text-charcoal"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Editorial Header & Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-12 hairline-b">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-3 text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
              <span className="h-[1px] w-7 bg-burgundy" aria-hidden="true" />
              {MOMENTS_HEADER.eyebrow}
            </p>
            <h2
              id="moments-heading"
              className="mt-5 font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] text-charcoal"
            >
              {MOMENTS_HEADER.headline}
            </h2>
            <p className="mt-4 text-sm sm:text-base text-charcoal-soft leading-relaxed">
              {MOMENTS_HEADER.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat);
                    setLightboxIndex(null);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "px-4 py-2 text-xs uppercase tracking-[0.18em] border transition-colors cursor-pointer",
                    active
                      ? "bg-burgundy text-ivory border-burgundy"
                      : "bg-transparent text-charcoal border-[var(--beibac-border-strong)] hover:border-burgundy hover:text-burgundy"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Masonry-Style Editorial Gallery */}
        <div className="mt-14 columns-1 sm:columns-2 lg:columns-3 gap-6 sm:gap-8 space-y-6 sm:space-y-8">
          {filteredMoments.map((item, idx) => (
            <figure
              key={item.id}
              className="break-inside-avoid group relative overflow-hidden bg-ivory-warm"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                aria-label={`Open fullscreen view of ${item.title}`}
                className={cn(
                  "relative block w-full overflow-hidden text-left cursor-pointer focus-visible:outline-offset-[-3px]",
                  item.aspectClass
                )}
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />

                <div className="absolute inset-0 bg-charcoal/0 group-hover:bg-charcoal/35 transition-colors duration-300 flex items-end justify-between p-5">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-ivory">
                    <span className="block text-[0.65rem] uppercase tracking-[0.2em] text-gold">
                      {item.category}
                    </span>
                    <span className="block font-serif text-xl mt-0.5">
                      {item.title}
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="p-2 bg-ivory/90 text-charcoal opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  >
                    <Expand className="w-4 h-4" />
                  </span>
                </div>
              </button>

              <figcaption className="px-4 py-3.5 bg-ivory border-x border-b border-[var(--beibac-border)] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-serif text-lg text-charcoal truncate">
                    {item.title}
                  </p>
                  <p className="text-[0.7rem] uppercase tracking-[0.14em] text-charcoal-soft truncate">
                    {item.location}
                  </p>
                </div>
                <span className="shrink-0 text-[0.65rem] uppercase tracking-[0.16em] text-burgundy">
                  {item.category}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>

        {/* Instagram Continuity Link */}
        {instagram && (
          <div className="mt-14 pt-8 hairline-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-sm text-charcoal-soft">
              Follow behind-the-scenes craft, exhibitions, and live community
              moments on Instagram.
            </p>
            <div className="flex flex-wrap items-center gap-6">
              <Link
                href="/gallery"
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-medium text-charcoal hover:text-burgundy transition-colors border-b border-charcoal/40 pb-0.5"
              >
                <span>Open Full Media Archive</span>
              </Link>
              <a
                href={instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.2em] font-medium text-burgundy hover:text-charcoal transition-colors"
              >
                <InstagramIcon className="w-4 h-4" />
                <span>Follow {instagram.handle}</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Accessible Lightbox */}
      <AnimatePresence>
        {activeMoment && lightboxIndex !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Fullscreen gallery view: ${activeMoment.title}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            data-surface="dark"
            className="fixed inset-0 z-50 bg-charcoal/96 text-ivory flex flex-col justify-between p-4 sm:p-8"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-4">
              <div className="text-xs uppercase tracking-[0.2em] text-ivory/75">
                {lightboxIndex + 1} / {filteredMoments.length} ·{" "}
                <span className="text-gold">{activeMoment.category}</span>
              </div>
              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Close fullscreen gallery"
                className="p-2 text-ivory hover:text-gold transition-colors cursor-pointer"
              >
                <X className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>

            {/* Center Image + Prev/Next */}
            <div className="relative flex-1 my-4 sm:my-6 flex items-center justify-center min-h-0">
              <button
                type="button"
                onClick={showPrev}
                aria-label="Previous image"
                className="absolute left-0 sm:left-2 z-10 p-3 bg-charcoal/70 text-ivory hover:text-gold border border-ivory/20 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>

              <div className="relative w-full h-full max-w-4xl max-h-[70vh]">
                <Image
                  src={activeMoment.src}
                  alt={activeMoment.alt}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              </div>

              <button
                type="button"
                onClick={showNext}
                aria-label="Next image"
                className="absolute right-0 sm:right-2 z-10 p-3 bg-charcoal/70 text-ivory hover:text-gold border border-ivory/20 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Bottom Caption */}
            <div className="mx-auto max-w-3xl text-center space-y-1.5">
              <h3 className="font-serif text-2xl sm:text-3xl text-ivory">
                {activeMoment.title}
              </h3>
              <p className="text-sm text-ivory/80 leading-relaxed">
                {activeMoment.caption}
              </p>
              <p className="text-[0.7rem] uppercase tracking-[0.18em] text-gold/90 pt-1">
                {activeMoment.location}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
