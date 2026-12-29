"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MapPin } from "lucide-react";
import { JOURNEY_HEADER, JOURNEY_MILESTONES } from "@/data/journey";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

export function JourneySection() {
  const { reducedMotion } = useAccessibility();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const threadFillRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!containerRef.current || !threadFillRef.current) return;

    if (reducedMotion) {
      threadFillRef.current.style.transform = "scaleY(1)";
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        threadFillRef.current,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 68%",
            end: "bottom 72%",
            scrub: 0.4,
          },
        }
      );

      const items = gsap.utils.toArray<HTMLElement>("[data-milestone-node]");
      items.forEach((node, idx) => {
        ScrollTrigger.create({
          trigger: node,
          start: "top 62%",
          end: "bottom 42%",
          onEnter: () => setActiveIndex(idx),
          onEnterBack: () => setActiveIndex(idx),
        });
      });
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="our-journey"
      aria-labelledby="journey-heading"
      className="py-24 sm:py-32 lg:py-40 bg-ivory text-charcoal hairline-t"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-3 text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
            <span className="h-[1px] w-7 bg-burgundy" aria-hidden="true" />
            {JOURNEY_HEADER.eyebrow}
          </p>
          <h2
            id="journey-heading"
            className="mt-5 font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] text-charcoal"
          >
            {JOURNEY_HEADER.headline}
          </h2>
          <p className="mt-6 text-base text-charcoal-soft leading-relaxed max-w-2xl">
            {JOURNEY_HEADER.description}
          </p>
        </div>

        {/* Continuous Animated Golden Thread Timeline */}
        <div ref={containerRef} className="relative mt-20 sm:mt-24">
          {/* Background Thread Track */}
          <div
            aria-hidden="true"
            className="absolute left-4 sm:left-6 lg:left-1/2 top-2 bottom-2 w-[1px] bg-[var(--beibac-border-strong)] lg:-translate-x-1/2"
          />

          {/* Continuous Animated Champagne-Gold Thread */}
          <div
            ref={threadFillRef}
            aria-hidden="true"
            className="absolute left-4 sm:left-6 lg:left-1/2 top-2 bottom-2 w-[2px] bg-gold origin-top lg:-translate-x-1/2 will-change-transform"
            style={{ transform: reducedMotion ? "scaleY(1)" : "scaleY(0)" }}
          />

          <ol className="space-y-16 sm:space-y-20">
            {JOURNEY_MILESTONES.map((milestone, index) => {
              const isLeft = index % 2 === 0;
              const isActive = activeIndex >= index;

              return (
                <li
                  key={milestone.id}
                  data-milestone-node
                  onClick={() => setActiveIndex(index)}
                  className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start pl-12 sm:pl-16 lg:pl-0"
                >
                  {/* Stitched Thread Node Marker */}
                  <div
                    aria-hidden="true"
                    className={cn(
                      "absolute left-[11px] sm:left-[19px] lg:left-1/2 top-2 w-3 h-3 rounded-full border-2 transition-all duration-500 lg:-translate-x-1/2",
                      isActive
                        ? "bg-burgundy border-gold scale-125"
                        : "bg-ivory border-[var(--beibac-border-strong)]"
                    )}
                  />

                  {/* Year / Meta Column */}
                  <div
                    className={cn(
                      "lg:col-span-5",
                      isLeft
                        ? "lg:text-right lg:pr-10"
                        : "lg:col-start-8 lg:text-left lg:pl-10 lg:order-2"
                    )}
                  >
                    <div
                      className={cn(
                        "inline-flex flex-col",
                        isLeft ? "lg:items-end" : "lg:items-start"
                      )}
                    >
                      <span className="font-serif text-5xl sm:text-6xl font-light text-burgundy leading-none">
                        {milestone.year}
                      </span>
                      <span className="mt-2 text-xs uppercase tracking-[0.22em] text-gold-muted font-medium">
                        {milestone.period} · {milestone.category}
                      </span>
                      <span className="mt-2 inline-flex items-center gap-1.5 text-xs text-charcoal-soft">
                        <MapPin className="w-3 h-3 text-sage-deep" aria-hidden="true" />
                        {milestone.location}
                      </span>
                    </div>
                  </div>

                  {/* Story Content Column */}
                  <div
                    className={cn(
                      "lg:col-span-5 pb-8 hairline-b lg:border-b-0",
                      isLeft
                        ? "lg:col-start-8 lg:pl-10"
                        : "lg:col-start-1 lg:pr-10 lg:text-right lg:order-1"
                    )}
                  >
                    <h3 className="font-serif text-2xl sm:text-3xl font-normal text-charcoal leading-snug">
                      {milestone.title}
                    </h3>
                    <p className="mt-3 text-sm sm:text-base text-charcoal-soft leading-relaxed">
                      {milestone.summary}
                    </p>
                    <p className="mt-4 text-xs tracking-wide text-burgundy/90 italic font-serif text-base">
                      {milestone.significance}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
