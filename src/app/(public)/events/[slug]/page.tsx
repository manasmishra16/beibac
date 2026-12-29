import React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowUpRight, Calendar, Clock, MapPin } from "lucide-react";
import {
  getEventBySlug,
  getPublicEvents,
  getRelatedEvents,
} from "@/lib/repositories/content";
import { buildPageMetadata, getEventJsonLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EventDetailActions } from "@/components/pages/EventDetailActions";

export function generateStaticParams() {
  return getPublicEvents().map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = getEventBySlug(slug);
  if (!event) {
    return buildPageMetadata({
      title: "Event Not Found",
      description: "Requested BEIBAC event record could not be found.",
      path: `/events/${slug}`,
    });
  }
  return buildPageMetadata({
    title: `${event.title} — BEIBAC Events`,
    description: event.description,
    path: `/events/${event.slug}`,
    keywords: event.tags,
    ogImage: event.imageSrc,
  });
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = getEventBySlug(slug);
  if (!event) notFound();

  const related = getRelatedEvents(event);
  const eventJsonLd = event.isVerified ? getEventJsonLd(event) : null;

  return (
    <div className="pt-28 sm:pt-32 pb-24 bg-ivory text-charcoal">
      {eventJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(eventJsonLd) }}
        />
      )}

      <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12 space-y-12">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Events", href: "/events" },
            { name: event.title, href: `/events/${event.slug}` },
          ]}
        />

        {/* Editorial Header */}
        <header className="space-y-6 pb-10 hairline-b">
          <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em]">
            <span className="px-3 py-1 bg-burgundy text-ivory font-medium">
              {event.category}
            </span>
            <span className="px-3 py-1 bg-ivory-warm border border-[var(--beibac-border)] text-charcoal">
              {event.lifecycle === "previous"
                ? "Verified Past Event"
                : event.lifecycle}
            </span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-charcoal leading-[1.06]">
            {event.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-charcoal-soft">
            <span className="inline-flex items-center gap-2">
              <Calendar className="w-4 h-4 text-burgundy" aria-hidden="true" />
              {event.displayDate}
            </span>
            {event.displayTime && (
              <span className="inline-flex items-center gap-2">
                <Clock className="w-4 h-4 text-gold-muted" aria-hidden="true" />
                {event.displayTime}
              </span>
            )}
            <span className="inline-flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sage-deep" aria-hidden="true" />
              {event.location}, {event.city}
            </span>
          </div>

          <EventDetailActions event={event} />
        </header>

        {/* Cover Image */}
        <figure className="space-y-2">
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-ivory-warm border border-[var(--beibac-border)]">
            <Image
              src={event.imageSrc}
              alt={event.imageAlt}
              fill
              priority
              sizes="(max-width: 1200px) 100vw, 1100px"
              className="object-cover"
            />
          </div>
          {event.isEditorialPreview && (
            <figcaption className="text-xs text-charcoal-soft">
              Editorial preview image — authentic archival event photography
              will be added once uploaded by BEIBAC.
            </figcaption>
          )}
        </figure>

        {/* Event Story & Participation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-4">
          <div className="lg:col-span-8 space-y-10">
            <section className="space-y-3">
              <h2 className="font-serif text-3xl text-charcoal">
                Event Overview
              </h2>
              <p className="text-base text-charcoal-soft leading-relaxed">
                {event.description}
              </p>
            </section>

            <section className="space-y-3 pt-8 hairline-t">
              <h2 className="font-serif text-3xl text-charcoal">
                BEIBAC&apos;s Participation
              </h2>
              <p className="text-base text-charcoal-soft leading-relaxed">
                {event.participation}
              </p>
            </section>

            <section className="space-y-4 pt-8 hairline-t">
              <h2 className="font-serif text-3xl text-charcoal">Objectives</h2>
              <ul className="space-y-2.5 text-sm sm:text-base text-charcoal-soft">
                {event.objectives.map((obj) => (
                  <li key={obj} className="flex items-start gap-3">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-gold mt-2.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-4 pt-8 hairline-t">
              <h2 className="font-serif text-3xl text-charcoal">Outcomes</h2>
              <ul className="space-y-2.5 text-sm sm:text-base text-charcoal-soft">
                {event.outcomes.map((out) => (
                  <li key={out} className="flex items-start gap-3">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-sage mt-2.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{out}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Right Sidebar: Collaborators & Social Links */}
          <aside className="lg:col-span-4 space-y-8">
            <div className="bg-ivory-warm border border-[var(--beibac-border)] p-6 space-y-4">
              <h2 className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                Collaborators &amp; Notes
              </h2>
              <ul className="space-y-2 text-sm text-charcoal-soft">
                {event.collaborators.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>

            {event.relatedSocialLinks && event.relatedSocialLinks.length > 0 && (
              <div className="bg-ivory-warm border border-[var(--beibac-border)] p-6 space-y-4 no-print">
                <h2 className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                  Related Channels
                </h2>
                <ul className="space-y-2.5">
                  {event.relatedSocialLinks.map((s) => (
                    <li key={s.label}>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-charcoal hover:text-burgundy transition-colors"
                      >
                        <span>{s.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>

        {/* Related Events */}
        {related.length > 0 && (
          <section className="pt-14 hairline-t space-y-6 no-print">
            <h2 className="font-serif text-3xl text-charcoal">
              Related Activities
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {related.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/events/${rel.slug}`}
                  className="group p-6 bg-ivory-warm border border-[var(--beibac-border)] hover:border-burgundy transition-colors space-y-2"
                >
                  <p className="text-xs uppercase tracking-[0.18em] text-burgundy">
                    {rel.displayDate} · {rel.category}
                  </p>
                  <h3 className="font-serif text-2xl text-charcoal group-hover:text-burgundy transition-colors">
                    {rel.title}
                  </h3>
                  <p className="text-sm text-charcoal-soft line-clamp-2">
                    {rel.description}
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
