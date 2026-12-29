import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { AboutStoryClient } from "@/components/pages/AboutStoryClient";

export const metadata = buildPageMetadata({
  title: "Our Story — Adaptive Fashion Philosophy & Origin",
  description:
    "Discover BEIBAC's origin in New Delhi (2025), why conventional clothing excludes millions, our adaptive fashion philosophy, and handmade Indian craftsmanship.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className="pt-28 sm:pt-32 bg-ivory text-charcoal">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pb-14 hairline-b">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Our Story", href: "/about" },
          ]}
        />
        <div className="mt-8 max-w-4xl">
          <p className="text-xs uppercase tracking-[0.26em] text-burgundy font-medium">
            Our Story · New Delhi, Est. 2025
          </p>
          <h1 className="mt-4 font-serif text-5xl sm:text-6xl lg:text-[4.25rem] font-normal leading-[1.06] text-charcoal">
            Crafted With Empathy. Stitched for Independence.
          </h1>
        </div>
      </div>

      <AboutStoryClient />
    </div>
  );
}
