import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { fetchPublicStoryFromDb } from "@/lib/repositories/db-content";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { AboutStoryClient } from "@/components/pages/AboutStoryClient";

export const instant = false;

export const metadata = buildPageMetadata({
  title: "Our Story — Adaptive Fashion Philosophy & Origin",
  description:
    "Discover BEIBAC's origin in New Delhi (2025), why conventional clothing excludes millions, our adaptive fashion philosophy, and handmade Indian craftsmanship.",
  path: "/about",
});

export default async function AboutPage() {
  const storyCms = await fetchPublicStoryFromDb();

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
            {storyCms.originHeadline || "Crafted With Empathy. Stitched for Independence."}
          </h1>
          {storyCms.mission && (
            <p className="mt-5 text-base sm:text-lg text-charcoal-soft leading-relaxed max-w-2xl">
              {storyCms.mission}
            </p>
          )}
        </div>
      </div>

      <AboutStoryClient />

      {storyCms.team.length > 0 && (
        <section className="py-20 bg-ivory-warm hairline-t">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 space-y-8">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                Published Team &amp; Contributors
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl mt-2">People Behind BEIBAC</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {storyCms.team.map((member) => (
                <div key={member.id} className="p-6 bg-ivory border border-[var(--beibac-border)] space-y-2">
                  <p className="text-xs uppercase tracking-[0.16em] text-burgundy font-medium">
                    {member.designation}
                  </p>
                  <h3 className="font-serif text-2xl">{member.display_name}</h3>
                  {member.biography && (
                    <p className="text-sm text-charcoal-soft leading-relaxed">{member.biography}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
