"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import { PHILOSOPHY_PRINCIPLES } from "@/data/philosophy";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";

gsap.registerPlugin(ScrollTrigger);

const STORY_VALUES = [
  {
    title: "Dignity First",
    copy: "Accessibility is never framed as charity. Every silhouette honours self-respect, elegance, and personal agency.",
  },
  {
    title: "Human Craft",
    copy: "Handmade Indian finishing and breathable textiles bring warmth and tactile ease to every seam.",
  },
  {
    title: "Radical Honesty",
    copy: "We distinguish studio concepts from verified releases and measure progress only through authentic milestones.",
  },
  {
    title: "Shared Belonging",
    copy: "Inclusive fashion is not a separate category — it is a broader, kinder vision of contemporary Indian dress.",
  },
];

export function AboutStoryClient() {
  const { reducedMotion } = useAccessibility();
  const threadContainerRef = useRef<HTMLDivElement | null>(null);
  const threadLineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!threadContainerRef.current || !threadLineRef.current) return;
    if (reducedMotion) {
      threadLineRef.current.style.transform = "scaleY(1)";
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        threadLineRef.current,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: threadContainerRef.current,
            start: "top 65%",
            end: "bottom 75%",
            scrub: 0.4,
          },
        }
      );
    }, threadContainerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div ref={threadContainerRef} className="relative">
      {/* Continuous Vertical Champagne-Gold Thread Spine (Desktop) */}
      <div
        aria-hidden="true"
        className="hidden xl:block pointer-events-none absolute left-12 top-0 bottom-24 w-[1px] bg-[var(--beibac-border)]"
      />
      <div
        ref={threadLineRef}
        aria-hidden="true"
        className="hidden xl:block pointer-events-none absolute left-12 top-0 bottom-24 w-[2px] bg-gold origin-top will-change-transform"
        style={{ transform: reducedMotion ? "scaleY(1)" : "scaleY(0)" }}
      />

      {/* Chapter 1: Origin & Meaning */}
      <section className="py-20 sm:py-28 bg-ivory">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 xl:pl-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
              01 · Origin &amp; Meaning
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-normal leading-[1.1] text-charcoal">
              Brand Embraces Inner Beauty &amp; Confidence.
            </h2>
            <p className="text-base text-charcoal-soft leading-relaxed">
              Established in New Delhi in 2025, BEIBAC was born from a quiet
              conviction: clothing should serve the human body with grace,
              empathy, and independence. Our name —{" "}
              <strong className="font-medium text-charcoal">
                Brand Embraces Inner Beauty &amp; Confidence
              </strong>{" "}
              — reflects our belief that true style begins when a garment
              removes barriers rather than creating them.
            </p>
            <p className="text-base text-charcoal-soft leading-relaxed">
              Rooted in India&apos;s rich traditions of handloom textiles and
              artisanal tailoring, BEIBAC brings adaptive engineering and
              inclusive fashion into everyday wardrobes without ever looking
              clinical or utilitarian.
            </p>
          </div>

          <figure className="lg:col-span-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-ivory-warm">
              <Image
                src="/images/hero-editorial.jpg"
                alt="Editorial preview of BEIBAC adaptive Indian tailoring in a sunlit New Delhi courtyard."
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <figcaption className="mt-3 text-xs text-charcoal-soft flex justify-between">
              <span>New Delhi Editorial Direction · Preview</span>
              <span className="uppercase tracking-[0.16em] text-burgundy">
                Est. 2025
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Chapter 2: The Problem Behind Conventional Clothing */}
      <section className="py-20 sm:py-28 bg-ivory-warm hairline-t">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 xl:pl-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
              02 · Why We Exist
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-normal leading-[1.1] text-charcoal">
              The Silent Barriers Inside Everyday Fashion.
            </h2>
          </div>

          <div className="lg:col-span-7 space-y-6 text-base text-charcoal-soft leading-relaxed">
            <p>
              Mainstream apparel is almost exclusively patterned for a single
              standing posture and full bilateral dexterity. Tiny buttons, stiff
              denim waistbands, narrow sleeve openings, and abrasive interior
              seams turn something as intimate as getting dressed into a daily
              source of frustration or dependence.
            </p>
            <p>
              People with disabilities, wheelchair users, older adults, and
              individuals with sensory sensitivities are too often forced to
              choose between ill-fitting standard clothes and clinical garments
              that erase personal identity.
            </p>
            <blockquote className="border-l-2 border-burgundy pl-6 py-1 font-serif italic text-2xl text-charcoal">
              &ldquo;When clothing refuses to adapt to the wearer, it is not the
              body that is out of proportion — it is the design.&rdquo;
            </blockquote>
          </div>
        </div>
      </section>

      {/* Chapter 3: Mission & Vision */}
      <section
        data-surface="dark"
        className="py-20 sm:py-28 bg-burgundy text-ivory"
      >
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 xl:pl-24 grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-[0.24em] text-gold font-medium">
              03 · Our Mission
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal leading-snug">
              To craft accessible, handmade adaptive clothing that restores
              everyday independence with quiet elegance.
            </h2>
            <p className="text-sm sm:text-base text-ivory/85 leading-relaxed">
              We pair empathetic functional design — like dual-side access
              zippers, assistive pull loops, flexible waistbands, and concealed
              fastenings — with breathable Indian weaves and dignified
              silhouettes.
            </p>
          </div>

          <div className="space-y-4 md:border-l md:border-ivory/20 md:pl-12">
            <p className="text-xs uppercase tracking-[0.24em] text-gold font-medium">
              04 · Our Vision
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal leading-snug">
              An India where inclusive fashion is mainstream, celebrated, and
              effortlessly available to every body.
            </h2>
            <p className="text-sm sm:text-base text-ivory/85 leading-relaxed">
              Through garments, community dialogues, educational outreach, and
              artisan partnerships, BEIBAC aspires to help shift Indian fashion
              toward universal dignity and representation.
            </p>
          </div>
        </div>
      </section>

      {/* Chapter 4: Adaptive Philosophy & Handmade Craftsmanship */}
      <section className="py-20 sm:py-28 bg-ivory hairline-t">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 xl:pl-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-6">
              <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
                05 · Handmade Craftsmanship
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl font-normal leading-[1.1] text-charcoal">
                Unhurried Tailoring. Tactile Care.
              </h2>
              <p className="text-base text-charcoal-soft leading-relaxed">
                Adaptive clothing demands precision that mass-assembly lines
                overlook. From smooth flat-felled seams to thoughtfully placed
                pull loops and hand-finished accessories, Indian craftsmanship
                gives BEIBAC its unmistakable human warmth.
              </p>
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-ivory-warm">
                <Image
                  src="/images/philosophy-atelier.jpg"
                  alt="Editorial preview of an artisan stitching champagne-gold thread onto deep burgundy handwoven cotton."
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-10">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
                  06 · Adaptive Fashion Philosophy
                </p>
                <h3 className="mt-3 font-serif text-3xl sm:text-4xl text-charcoal">
                  Four Principles Guiding Every Stitch
                </h3>
              </div>

              <div className="divide-y divide-[var(--beibac-border)]">
                {PHILOSOPHY_PRINCIPLES.map((p) => (
                  <div key={p.id} className="py-7 space-y-2">
                    <div className="flex items-baseline gap-4">
                      <span className="font-serif text-2xl text-gold-muted">
                        {p.number}
                      </span>
                      <h4 className="font-serif text-2xl sm:text-3xl text-charcoal">
                        {p.title}
                      </h4>
                    </div>
                    <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed pl-10">
                      {p.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Chapter 5: Values, Team & Future Aspirations */}
      <section className="py-20 sm:py-28 bg-ivory-warm hairline-t">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 xl:pl-24 space-y-20">
          {/* Brand Values */}
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
              07 · Brand Values
            </p>
            <h2 className="mt-4 font-serif text-4xl sm:text-5xl text-charcoal">
              What Guides Our Studio
            </h2>
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-8 hairline-t">
              {STORY_VALUES.map((v) => (
                <div key={v.title} className="space-y-2.5">
                  <h3 className="font-serif text-2xl text-charcoal">
                    {v.title}
                  </h3>
                  <p className="text-sm text-charcoal-soft leading-relaxed">
                    {v.copy}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Honest Team Introduction & Future Aspirations */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-14 hairline-t">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
                08 · The People Behind BEIBAC
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-charcoal">
                A New Delhi Collective Driven by Empathy
              </h2>
              <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
                BEIBAC is shaped by a dedicated team in New Delhi collaborating
                closely with patternmakers, artisans, educators, and community
                voices who bring lived experience into every garment study.
              </p>
              <p className="text-xs text-charcoal-soft bg-ivory p-4 border-l-2 border-gold">
                Individual leadership and team profiles will be published here
                once verified biographies and portraits are provided by the
                brand.
              </p>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
                09 · Looking Ahead
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-charcoal">
                Future Aspirations
              </h2>
              <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
                Building upon our 2025 founding, UDAAN Alumni Meet, Thrive
                Inclusion Summit, Shiksha Samvad 2026, and the Freedom Flex
                Denim showcase, BEIBAC is expanding its adaptive capsule
                development, accessible sizing research, and national
                institutional partnerships.
              </p>
              <div className="pt-3 flex flex-wrap gap-4">
                <Link
                  href="/collaborations"
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep transition-colors"
                >
                  <span>Partner With BEIBAC</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/journey"
                  className="inline-flex items-center gap-2 px-7 py-3.5 border border-[var(--beibac-border-strong)] text-charcoal text-xs uppercase tracking-[0.18em] hover:border-burgundy hover:text-burgundy transition-colors"
                >
                  Explore Our Journey
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
