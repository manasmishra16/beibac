import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { CollaborationsClient } from "@/components/pages/CollaborationsClient";
import { BRAND_INFO } from "@/data/brand";

export const metadata = buildPageMetadata({
  title: "Collaborations & Partnerships",
  description:
    "Partner with BEIBAC across eight pathways — NGOs, hospitals and rehabilitation centres, corporate CSR, educational institutions, fashion designers, volunteers, retail, and media.",
  path: "/collaborations",
});

export default function CollaborationsPage() {
  return (
    <div className="pt-28 sm:pt-32 bg-ivory text-charcoal">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pb-12 hairline-b">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Collaborations", href: "/collaborations" },
          ]}
        />
        <div className="mt-8 max-w-4xl space-y-4">
          <p className="text-xs uppercase tracking-[0.26em] text-burgundy font-medium">
            Partnerships &amp; Alliances
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-normal leading-[1.06] text-charcoal">
            {BRAND_INFO.collaborationHeadline}
          </h1>
          <p className="text-base text-charcoal-soft leading-relaxed max-w-2xl">
            {BRAND_INFO.collaborationSubcopy}
          </p>
        </div>
      </div>

      <CollaborationsClient />
    </div>
  );
}
