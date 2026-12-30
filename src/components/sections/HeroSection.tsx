"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowDown, ArrowRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND_INFO } from "@/data/brand";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";

gsap.registerPlugin(ScrollTrigger);

export interface HeroCmsOverride {
  heading?: string;
  subheading?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
}

export function HeroSection({ cms }: { cms?: HeroCmsOverride }) {
  const { reducedMotion } = useAccessibility();
  const sectionRef = useRef<HTMLElement | null>(null);
  const imageWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !imageWrapRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to(imageWrapRef.current, {
        yPercent: 10,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="home"
      ref={sectionRef}
      data-surface="dark"
      aria-label="BEIBAC Editorial Hero"
      className="relative min-h-[100svh] w-full overflow-hidden bg-charcoal text-ivory flex items-end lg:items-center"
    >
      {/* Background Editorial Photography with Gentle Parallax */}
      <div
        ref={imageWrapRef}
        className="absolute inset-0 -top-6 -bottom-12 will-change-transform"
      >
        <Image
          src="/images/hero-editorial.jpg"
          alt="Poised Indian woman seated in a sleek minimalist matte-charcoal wheelchair wearing a tailored deep burgundy handloom jacket with subtle champagne-gold magnetic closures and flowing warm ivory linen trousers in a sunlit New Delhi heritage courtyard."
          fill
          priority
          sizes="100vw"
          className="object-cover object-[68%_center] sm:object-[62%_center] lg:object-center"
        />

        {/* Subtle organic fabric-light drift veil (not a heavy gradient) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_75%_30%,rgba(250,247,242,0.14),transparent_60%)] animate-fabric-drift"
        />

        {/* Controlled editorial contrast scrim on left & bottom for WCAG 2.2 AA legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-charcoal/85 via-charcoal/55 to-charcoal/15 lg:from-charcoal/80 lg:via-charcoal/42 lg:to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/80 via-transparent to-charcoal/30 lg:from-charcoal/55"
        />
      </div>

      {/* Editorial Foreground Content */}
      <div className="relative z-10 mx-auto max-w-[1400px] w-full px-5 sm:px-8 lg:px-12 pt-32 pb-16 sm:pb-24 lg:py-32">
        <div className="max-w-2xl">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-3 text-xs uppercase tracking-[0.26em] text-gold font-medium"
          >
            <span className="h-[1px] w-8 bg-gold" aria-hidden="true" />
            <span>New Delhi · Adaptive &amp; Inclusive Fashion</span>
          </motion.div>

          <motion.h1
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.12,
              duration: 0.85,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-6 font-serif text-5xl sm:text-6xl lg:text-[4.65rem] font-normal leading-[1.03] tracking-[-0.015em] text-ivory"
          >
            {cms?.heading || BRAND_INFO.heroHeadline}
          </motion.h1>

          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.25,
              duration: 0.8,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-6 text-base sm:text-lg lg:text-xl text-ivory/90 font-light leading-relaxed max-w-xl"
          >
            {cms?.subheading || BRAND_INFO.heroSupporting}
          </motion.p>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.38,
              duration: 0.75,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
          >
            <Link
              href={cms?.primaryCtaHref || "/collections"}
              className="group inline-flex items-center justify-center gap-3 px-8 py-4 bg-burgundy text-ivory text-xs uppercase tracking-[0.2em] font-medium border border-burgundy hover:bg-burgundy-deep transition-colors duration-300"
            >
              <span>{cms?.primaryCtaLabel || BRAND_INFO.heroPrimaryCta}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>

            <Link
              href={cms?.secondaryCtaHref || "/about"}
              className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-charcoal/30 text-ivory text-xs uppercase tracking-[0.2em] font-medium border border-ivory/50 hover:border-ivory hover:bg-ivory/10 transition-colors duration-300"
            >
              <span>{cms?.secondaryCtaLabel || BRAND_INFO.heroSecondaryCta}</span>
            </Link>
          </motion.div>

          {/* Subtle Editorial Transparency Caption */}
          <motion.p
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.8 }}
            className="mt-10 text-[0.7rem] tracking-[0.14em] uppercase text-ivory/85"
          >
            BEIBAC — {BRAND_INFO.fullName} · Est. {BRAND_INFO.establishedYear}
          </motion.p>
        </div>
      </div>

      {/* Quiet Editorial Scroll Anchor */}
      <a
        href="#our-story"
        aria-label="Scroll down to Our Philosophy"
        className="hidden md:inline-flex items-center gap-2.5 absolute bottom-8 right-8 lg:right-12 z-10 text-[0.7rem] uppercase tracking-[0.22em] text-ivory/80 hover:text-gold transition-colors"
      >
        <span>Scroll</span>
        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
      </a>
    </section>
  );
}
