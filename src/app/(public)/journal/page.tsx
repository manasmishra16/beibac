import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { fetchPublicArticlesFromDb } from "@/lib/repositories/db-content";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { JournalExplorerClient } from "@/components/pages/JournalExplorerClient";
import { JOURNAL_HEADER } from "@/data/journal";

export const instant = false;

export const metadata = buildPageMetadata({
  title: "Journal & Knowledge Hub — Adaptive Fashion Essays",
  description:
    "Read original BEIBAC editorial essays on adaptive clothing in India, Freedom Flex Denim design thinking, handmade craftsmanship, and sensory accessibility.",
  path: "/journal",
});

export default async function JournalPage() {
  const { articles } = await fetchPublicArticlesFromDb();

  return (
    <div className="pt-28 sm:pt-32 bg-ivory text-charcoal">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pb-12 hairline-b">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Journal", href: "/journal" },
          ]}
        />
        <div className="mt-8 max-w-4xl space-y-4">
          <p className="text-xs uppercase tracking-[0.26em] text-burgundy font-medium">
            {JOURNAL_HEADER.eyebrow}
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-normal leading-[1.06] text-charcoal">
            {JOURNAL_HEADER.headline}
          </h1>
          <p className="text-base text-charcoal-soft leading-relaxed max-w-2xl">
            {JOURNAL_HEADER.description}
          </p>
        </div>
      </div>

      <JournalExplorerClient articles={articles} />
    </div>
  );
}
