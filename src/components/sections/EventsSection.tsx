"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Calendar, Clock, MapPin } from "lucide-react";
import { EVENTS_HEADER, UPCOMING_EVENTS } from "@/data/events";
import { VERIFIED_SOCIAL_LINKS } from "@/data/brand";
import type { BrandEvent } from "@/types";
import { getCountdownParts } from "@/lib/utils";

function EventCountdown({ targetISO }: { targetISO: string }) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const initialId = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(initialId);
      window.clearInterval(interval);
    };
  }, []);

  if (nowMs === null) {
    return (
      <div className="text-xs uppercase tracking-[0.18em] text-charcoal-soft">
        Calculating countdown…
      </div>
    );
  }

  const parts = getCountdownParts(targetISO, nowMs);
  if (parts.isPast) {
    return (
      <div className="text-xs uppercase tracking-[0.18em] text-burgundy font-medium">
        Event in progress or concluded
      </div>
    );
  }

  const units = [
    { label: "Days", value: parts.days },
    { label: "Hrs", value: parts.hours },
    { label: "Min", value: parts.minutes },
    { label: "Sec", value: parts.seconds },
  ];

  return (
    <div
      aria-label={`Starts in ${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes`}
      className="inline-flex items-center gap-4 pt-2"
    >
      {units.map((u) => (
        <div key={u.label} className="text-center">
          <span className="block font-serif text-2xl text-burgundy leading-none">
            {String(u.value).padStart(2, "0")}
          </span>
          <span className="block text-[0.65rem] uppercase tracking-[0.16em] text-charcoal-soft mt-1">
            {u.label}
          </span>
        </div>
      ))}
    </div>
  );
}

function EventFeatureCard({ event }: { event: BrandEvent }) {
  return (
    <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-ivory border border-[var(--beibac-border)] p-6 sm:p-8 lg:p-10">
      <div className="relative lg:col-span-5 aspect-[4/3] w-full overflow-hidden bg-ivory-warm">
        <Image
          src={event.imageSrc}
          alt={event.imageAlt}
          fill
          sizes="(max-width: 1024px) 100vw, 40vw"
          className="object-cover"
        />
      </div>

      <div className="lg:col-span-7 space-y-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs uppercase tracking-[0.18em] text-burgundy font-medium">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            {event.displayDate}
          </span>
          <span className="inline-flex items-center gap-1.5 text-charcoal-soft">
            <MapPin className="w-3.5 h-3.5 text-sage-deep" aria-hidden="true" />
            {event.location}, {event.city}
          </span>
        </div>

        <h3 className="font-serif text-3xl sm:text-4xl text-charcoal leading-tight">
          {event.title}
        </h3>

        <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
          {event.description}
        </p>

        <div className="pt-2 pb-4 hairline-b">
          <p className="inline-flex items-center gap-1.5 text-[0.7rem] uppercase tracking-[0.18em] text-charcoal-soft mb-2">
            <Clock className="w-3.5 h-3.5 text-gold-muted" aria-hidden="true" />
            Countdown
          </p>
          <div>
            <EventCountdown targetISO={event.dateISO} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          {event.registrationUrl ? (
            <a
              href={event.registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep transition-colors"
            >
              <span>Register to Attend</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          ) : (
            <a
              href="#contact"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep transition-colors"
            >
              <span>Request Invitation</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function EventsSection() {
  const hasUpcoming = UPCOMING_EVENTS.length > 0;
  const instagram = VERIFIED_SOCIAL_LINKS.find((s) => s.name === "Instagram");

  return (
    <section
      id="events"
      aria-labelledby="events-heading"
      className="py-24 sm:py-32 lg:py-36 bg-ivory-warm text-charcoal hairline-t"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-12 hairline-b">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-3 text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
              <span className="h-[1px] w-7 bg-burgundy" aria-hidden="true" />
              {EVENTS_HEADER.eyebrow}
            </p>
            <h2
              id="events-heading"
              className="mt-5 font-serif text-4xl sm:text-5xl font-normal leading-[1.1] text-charcoal"
            >
              {EVENTS_HEADER.headline}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <p className="text-sm text-charcoal-soft max-w-md">
              {EVENTS_HEADER.description}
            </p>
            {hasUpcoming && (
              <a
                href="#our-journey"
                className="shrink-0 inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-burgundy hover:text-charcoal transition-colors border-b border-burgundy pb-0.5"
              >
                View All Events
              </a>
            )}
          </div>
        </div>

        {/* Dynamic Events List OR Refined Editorial Empty State */}
        <div className="mt-14">
          {hasUpcoming ? (
            <div className="space-y-10">
              {UPCOMING_EVENTS.map((event) => (
                <EventFeatureCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center bg-ivory border border-[var(--beibac-border)] p-6 sm:p-10 lg:p-14">
              <div className="relative lg:col-span-5 aspect-[4/3] w-full overflow-hidden bg-ivory-warm">
                <Image
                  src="/images/moment-exhibition.jpg"
                  alt="Curated sunlit New Delhi fashion exhibition gallery featuring deep burgundy, ivory, and indigo adaptive garments on linen dress forms."
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
                <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-charcoal/80 text-ivory text-[0.65rem] uppercase tracking-[0.16em]">
                  Exhibition Atmosphere · Preview
                </span>
              </div>

              <div className="lg:col-span-7 space-y-6">
                <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-sage-deep font-medium">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Upcoming Calendar · Updating Soon</span>
                </span>

                <h3 className="font-serif text-3xl sm:text-4xl font-normal text-charcoal leading-tight">
                  Our Next Showcase Is Being Curated.
                </h3>

                <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed max-w-xl">
                  No new public exhibition dates are currently confirmed. Following
                  our participation in UDAAN 2025, Thrive Inclusion Summit 2025,
                  and Shiksha Samvad 2026, upcoming showcases and registration
                  details will appear here as soon as they are verified.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <Link
                    href="/events"
                    className="inline-flex items-center gap-2 px-7 py-3.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep transition-colors"
                  >
                    Explore Events &amp; Archive
                  </Link>

                  <Link
                    href="/collaborations"
                    className="inline-flex items-center gap-2 px-6 py-3.5 border border-[var(--beibac-border-strong)] text-charcoal text-xs uppercase tracking-[0.18em] font-medium hover:border-burgundy hover:text-burgundy transition-colors"
                  >
                    Invite BEIBAC
                  </Link>

                  {instagram && (
                    <a
                      href={instagram.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-medium text-burgundy hover:text-charcoal transition-colors"
                    >
                      <span>{instagram.handle}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
