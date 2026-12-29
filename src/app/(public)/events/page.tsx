import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { fetchPublicEventsFromDb } from "@/lib/repositories/db-content";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { EventsExplorerClient } from "@/components/pages/EventsExplorerClient";
import { EVENTS_HEADER } from "@/data/events";

export const instant = false;

export const metadata = buildPageMetadata({
  title: "Events & Activities — Exhibitions & Inclusion Summits",
  description:
    "Explore BEIBAC's upcoming schedule, interactive monthly calendar, and verified past activities including UDAAN 2025, Thrive Inclusion Summit 2025, and Shiksha Samvad 2026.",
  path: "/events",
});

export default async function EventsPage() {
  const { events } = await fetchPublicEventsFromDb();

  return (
    <div className="pt-28 sm:pt-32 bg-ivory text-charcoal">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pb-12 hairline-b">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Events", href: "/events" },
          ]}
        />
        <div className="mt-8 max-w-4xl space-y-4">
          <p className="text-xs uppercase tracking-[0.26em] text-burgundy font-medium">
            {EVENTS_HEADER.eyebrow}
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-normal leading-[1.06] text-charcoal">
            {EVENTS_HEADER.headline}
          </h1>
          <p className="text-base text-charcoal-soft leading-relaxed max-w-2xl">
            {EVENTS_HEADER.description}
          </p>
        </div>
      </div>

      <EventsExplorerClient events={events} />
    </div>
  );
}
