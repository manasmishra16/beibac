"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, Info, X } from "lucide-react";
import {
  COLLECTIONS_HEADER,
  FEATURED_COLLECTIONS,
} from "@/data/collections";
import type { CollectionItem } from "@/types";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";
import { cn } from "@/lib/utils";

export function CollectionsSection() {
  const { reducedMotion } = useAccessibility();
  const [selected, setSelected] = useState<CollectionItem | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  return (
    <section
      id="collections"
      aria-labelledby="collections-heading"
      className="py-24 sm:py-32 lg:py-40 bg-ivory-warm text-charcoal hairline-t"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Editorial Section Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-14 sm:pb-20 hairline-b">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-3 text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
              <span className="h-[1px] w-7 bg-burgundy" aria-hidden="true" />
              {COLLECTIONS_HEADER.eyebrow}
            </p>
            <h2
              id="collections-heading"
              className="mt-5 font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] text-charcoal"
            >
              {COLLECTIONS_HEADER.headline}
            </h2>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <p className="text-base text-charcoal-soft leading-relaxed">
              {COLLECTIONS_HEADER.description}
            </p>
            <p className="inline-flex items-start gap-2 text-xs text-charcoal-soft/90 leading-relaxed">
              <Info
                className="w-3.5 h-3.5 text-burgundy shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{COLLECTIONS_HEADER.transparencyNote}</span>
            </p>
          </div>
        </div>

        {/* Asymmetric Magazine-Style Editorial Showcase (Alternating Staggered Layout) */}
        <div className="mt-16 sm:mt-20 grid grid-cols-1 md:grid-cols-12 gap-y-20 md:gap-x-10 lg:gap-x-14">
          {FEATURED_COLLECTIONS.map((item, idx) => {
            const isOffset = idx % 2 === 1;
            const colSpan =
              idx === 0 || idx === 3
                ? "md:col-span-6 lg:col-span-6"
                : "md:col-span-6 lg:col-span-5 lg:col-start-8";
            const adjustedSpan =
              idx === 2
                ? "md:col-span-6 lg:col-span-5"
                : idx === 3
                ? "md:col-span-6 lg:col-span-6 lg:col-start-7"
                : colSpan;

            return (
              <motion.article
                key={item.id}
                initial={reducedMotion ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.75,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={cn(
                  "group flex flex-col",
                  adjustedSpan,
                  isOffset && "md:mt-16 lg:mt-24"
                )}
              >
                {/* Image Frame */}
                <div className="relative w-full aspect-[3/4] overflow-hidden bg-ivory">
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    aria-label={`Inspect ${item.title} collection notes`}
                    className="relative block w-full h-full text-left cursor-pointer focus-visible:outline-offset-4"
                  >
                    <Image
                      src={item.image.src}
                      alt={item.image.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 48vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                    />
                  </button>

                  {/* Status Pill (Clear Conceptual vs Brand Showcase transparency) */}
                  <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "px-3 py-1 text-[0.68rem] uppercase tracking-[0.18em] font-medium",
                        item.status === "showcase"
                          ? "bg-burgundy text-ivory"
                          : "bg-ivory/95 text-charcoal border border-[var(--beibac-border)]"
                      )}
                    >
                      {item.statusLabel}
                    </span>
                    {item.image.isEditorialPlaceholder && (
                      <span className="px-2.5 py-1 bg-charcoal/75 text-ivory text-[0.65rem] uppercase tracking-[0.16em]">
                        Editorial Preview
                      </span>
                    )}
                  </div>
                </div>

                {/* Editorial Caption & Details */}
                <div className="mt-6 space-y-3">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-burgundy font-medium">
                      0{idx + 1} · {item.category}
                    </p>
                    <span className="text-xs text-charcoal-soft">
                      {item.craftOrigin}
                    </span>
                  </div>

                  <h3 className="font-serif text-3xl sm:text-4xl font-normal text-charcoal leading-tight">
                    {item.title}
                  </h3>

                  <p className="font-serif italic text-lg text-charcoal-soft">
                    {item.tagline}
                  </p>

                  <p className="text-sm text-charcoal-soft leading-relaxed">
                    {item.description}
                  </p>

                  <div className="pt-3 flex items-center justify-between hairline-t">
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-medium text-burgundy hover:text-charcoal transition-colors cursor-pointer py-1"
                    >
                      <span>View Design Notes</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <Link
                      href="/collections"
                      className="text-xs uppercase tracking-[0.16em] text-charcoal-soft hover:text-burgundy transition-colors"
                    >
                      Explore All →
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      {/* Collection Design Notes Modal */}
      <AnimatePresence>
        {selected && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelected(null)}
              className="fixed inset-0 z-50 bg-charcoal/60"
              aria-hidden="true"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="collection-modal-title"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-4 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 z-50 w-auto sm:w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-ivory text-charcoal border border-[var(--beibac-border-strong)] grid grid-cols-1 md:grid-cols-12"
            >
              <div className="relative md:col-span-5 min-h-[260px] md:min-h-full bg-ivory-warm">
                <Image
                  src={selected.image.src}
                  alt={selected.image.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>

              <div className="md:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="inline-block px-2.5 py-1 bg-burgundy text-ivory text-[0.65rem] uppercase tracking-[0.18em]">
                        {selected.statusLabel}
                      </span>
                      <h3
                        id="collection-modal-title"
                        className="mt-3 font-serif text-3xl sm:text-4xl text-charcoal"
                      >
                        {selected.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      aria-label="Close design notes"
                      className="p-2 text-charcoal hover:text-burgundy transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="mt-4 text-sm sm:text-base text-charcoal-soft leading-relaxed">
                    {selected.description}
                  </p>

                  <div className="mt-6 pt-6 hairline-t">
                    <h4 className="text-xs uppercase tracking-[0.2em] text-burgundy font-medium mb-4">
                      Adaptive Design Considerations
                    </h4>
                    <ul className="space-y-2.5">
                      {selected.adaptiveFeatures.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-2.5 text-sm text-charcoal"
                        >
                          <Check
                            className="w-4 h-4 text-sage-deep shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {selected.image.isEditorialPlaceholder && (
                    <p className="mt-6 text-xs text-charcoal-soft bg-ivory-warm p-3 border-l-2 border-gold">
                      Editorial preview imagery — detailed garment sizing,
                      fabric specs, and studio photography will be published as
                      the BEIBAC catalog launches.
                    </p>
                  )}
                </div>

                <div className="pt-4 hairline-t flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs uppercase tracking-[0.16em] text-charcoal-soft">
                    {selected.craftOrigin}
                  </span>
                  <a
                    href="#contact"
                    onClick={() => setSelected(null)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] hover:bg-burgundy-deep transition-colors"
                  >
                    Inquire About This Line
                  </a>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </section>
  );
}
