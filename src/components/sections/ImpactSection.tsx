"use client";

import React from "react";
import { motion } from "motion/react";
import { IMPACT_DIMENSIONS, IMPACT_HEADER } from "@/data/impact";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";

export function ImpactSection() {
  const { reducedMotion } = useAccessibility();

  return (
    <section
      id="impact"
      data-surface="dark"
      aria-labelledby="impact-heading"
      className="py-24 sm:py-32 lg:py-40 bg-burgundy text-ivory"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Editorial Intro */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end pb-14 sm:pb-20 border-b border-ivory/20">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-3 text-xs uppercase tracking-[0.24em] text-[#DFC48E] font-medium">
              <span className="h-[1px] w-7 bg-[#DFC48E]" aria-hidden="true" />
              {IMPACT_HEADER.eyebrow}
            </p>
            <h2
              id="impact-heading"
              className="mt-5 font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] text-ivory"
            >
              {IMPACT_HEADER.headline}
            </h2>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <p className="text-sm sm:text-base text-ivory/85 leading-relaxed">
              {IMPACT_HEADER.description}
            </p>
            <p className="inline-block px-3 py-1 border border-[#DFC48E]/50 text-[#DFC48E] text-[0.68rem] uppercase tracking-[0.2em]">
              {IMPACT_HEADER.transparencyBadge}
            </p>
          </div>
        </div>

        {/* Five Mission-Driven Impact Dimensions (Zero Fabricated Numbers) */}
        <div className="mt-12 divide-y divide-ivory/15">
          {IMPACT_DIMENSIONS.map((dimension, idx) => (
            <motion.div
              key={dimension.id}
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                delay: reducedMotion ? 0 : idx * 0.05,
                duration: 0.65,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="py-9 sm:py-11 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-baseline"
            >
              <div className="md:col-span-4 flex items-baseline gap-4">
                <span className="text-xs tracking-[0.22em] text-gold/80 font-mono">
                  0{idx + 1}
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl font-normal text-ivory">
                  {dimension.label}
                </h3>
              </div>

              <div className="md:col-span-3">
                {dimension.verifiedValue !== null ? (
                  <span className="font-serif text-4xl sm:text-5xl text-gold">
                    {dimension.verifiedValue.toLocaleString("en-IN")}
                  </span>
                ) : (
                  <span className="font-serif italic text-xl sm:text-2xl text-gold">
                    {dimension.missionHeadline}
                  </span>
                )}
              </div>

              <div className="md:col-span-5">
                <p className="text-sm sm:text-base text-ivory/80 leading-relaxed">
                  {dimension.missionStatement}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
