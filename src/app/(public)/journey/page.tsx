import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { getPublicMilestones } from "@/lib/repositories/content";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { JourneyArchiveClient } from "@/components/pages/JourneyArchiveClient";
import { JOURNEY_HEADER } from "@/data/journey";

export const metadata = buildPageMetadata({
  title: "Our Journey — Historical Brand Archive",
  description:
    "Explore BEIBAC's chronological brand archive from our 2025 founding in New Delhi through UDAAN 2025, Thrive Inclusion Summit 2025, Shiksha Samvad 2026, and Freedom Flex Denim.",
  path: "/journey",
});

export default function JourneyPage() {
  const milestones = getPublicMilestones();

  return (
    <div className="pt-28 sm:pt-32 bg-ivory text-charcoal">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pb-12 hairline-b">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Our Journey", href: "/journey" },
          ]}
        />
        <div className="mt-8 max-w-4xl space-y-4">
          <p className="text-xs uppercase tracking-[0.26em] text-burgundy font-medium">
            {JOURNEY_HEADER.eyebrow} · Verified Archive
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-normal leading-[1.06] text-charcoal">
            {JOURNEY_HEADER.headline}
          </h1>
          <p className="text-base text-charcoal-soft leading-relaxed max-w-2xl">
            {JOURNEY_HEADER.description}
          </p>
        </div>
      </div>

      <JourneyArchiveClient milestones={milestones} />
    </div>
  );
}
