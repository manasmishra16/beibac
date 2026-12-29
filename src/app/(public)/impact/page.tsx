import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ImpactClient } from "@/components/pages/ImpactClient";
import { IMPACT_HEADER } from "@/data/impact";

export const metadata = buildPageMetadata({
  title: "Social Impact — Dignity, Independence & Reach",
  description:
    "Explore BEIBAC's social impact framework across India, our New Delhi studio headquarters, future sustainability goals, and transparent impact reporting.",
  path: "/impact",
});

export default function ImpactPage() {
  return (
    <div className="pt-28 sm:pt-32 bg-ivory text-charcoal">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pb-14">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Social Impact", href: "/impact" },
          ]}
        />
        <div className="mt-8 max-w-4xl space-y-5">
          <p className="text-xs uppercase tracking-[0.26em] text-burgundy font-medium">
            {IMPACT_HEADER.eyebrow}
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-normal leading-[1.06] text-charcoal">
            {IMPACT_HEADER.headline}
          </h1>
          <p className="text-base sm:text-lg text-charcoal-soft leading-relaxed max-w-2xl">
            {IMPACT_HEADER.description}
          </p>
        </div>
      </div>

      <ImpactClient />
    </div>
  );
}
