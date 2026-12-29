"use client";

import React from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { PHILOSOPHY_INTRO, PHILOSOPHY_PRINCIPLES } from "@/data/philosophy";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";

export function PhilosophySection() {
  const { reducedMotion } = useAccessibility();

  return (
    <section
      id="our-story"
      aria-labelledby="philosophy-heading"
      className="py-24 sm:py-32 lg:py-40 bg-ivory text-charcoal"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Asymmetric Magazine Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-start">
          {/* Left Sticky Editorial Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-8">
            <div>
              <p className="inline-flex items-center gap-3 text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
                <span className="h-[1px] w-7 bg-burgundy" aria-hidden="true" />
                {PHILOSOPHY_INTRO.eyebrow}
              </p>

              <h2
                id="philosophy-heading"
                className="mt-5 font-serif text-4xl sm:text-5xl font-normal leading-[1.12] text-charcoal"
              >
                {PHILOSOPHY_INTRO.headline}
              </h2>

              <p className="mt-6 text-base text-charcoal-soft leading-relaxed">
                {PHILOSOPHY_INTRO.lead}
              </p>
            </div>

            {/* Tactile Atelier Craft Photograph */}
            <motion.figure
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="pt-2"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-ivory-warm">
                <Image
                  src={PHILOSOPHY_INTRO.editorialImage.src}
                  alt={PHILOSOPHY_INTRO.editorialImage.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-3 flex items-center justify-between text-xs text-charcoal-soft tracking-wide">
                <span>{PHILOSOPHY_INTRO.editorialImage.caption}</span>
                <span className="text-burgundy uppercase tracking-[0.16em] text-[0.68rem]">
                  New Delhi
                </span>
              </figcaption>
            </motion.figure>
          </div>

          {/* Right Editorial Principles Column */}
          <div className="lg:col-span-6 lg:col-start-7">
            <div className="pb-6 hairline-b flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.22em] text-charcoal-soft">
                Four Guiding Principles
              </span>
              <span className="font-serif italic text-base text-burgundy">
                Crafted with empathy
              </span>
            </div>

            <ol className="divide-y divide-[var(--beibac-border)]">
              {PHILOSOPHY_PRINCIPLES.map((principle, index) => (
                <motion.li
                  key={principle.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    delay: reducedMotion ? 0 : index * 0.06,
                    duration: 0.7,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="py-10 sm:py-12 grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-6 items-start"
                >
                  <div className="sm:col-span-2">
                    <span className="font-serif text-3xl sm:text-4xl text-gold-muted font-light">
                      {principle.number}
                    </span>
                  </div>

                  <div className="sm:col-span-10 space-y-3">
                    <div>
                      <h3 className="font-serif text-3xl sm:text-[2.1rem] font-normal text-charcoal leading-tight">
                        {principle.title}
                      </h3>
                      <p className="mt-1 text-xs uppercase tracking-[0.18em] text-burgundy font-medium">
                        {principle.subtitle}
                      </p>
                    </div>

                    <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
                      {principle.description}
                    </p>

                    <p className="pt-2 inline-flex items-center gap-2 text-xs text-sage-deep font-medium tracking-wide">
                      <span
                        className="inline-block w-1.5 h-1.5 bg-sage rounded-full"
                        aria-hidden="true"
                      />
                      <span>{principle.craftNote}</span>
                    </p>
                  </div>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
