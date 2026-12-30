import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { fetchPublicImpactFromDb } from "@/lib/repositories/db-content";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ImpactClient } from "@/components/pages/ImpactClient";
import { IMPACT_HEADER } from "@/data/impact";

export const instant = false;

export const metadata = buildPageMetadata({
  title: "Social Impact — Dignity, Independence & Reach",
  description:
    "Explore BEIBAC's social impact framework across India, our New Delhi studio headquarters, future sustainability goals, and transparent impact reporting.",
  path: "/impact",
});

export default async function ImpactPage() {
  const { metrics, testimonials } = await fetchPublicImpactFromDb();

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

        {metrics.length > 0 && (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {metrics.map((m) => (
              <div key={m.id} className="p-6 bg-ivory-warm border border-[var(--beibac-border)] space-y-2">
                <p className="text-xs uppercase tracking-[0.18em] text-burgundy font-medium">{m.label}</p>
                <p className="font-serif text-3xl text-charcoal">
                  {m.verifiedValue !== undefined && m.verifiedValue !== null
                    ? m.verifiedValue.toLocaleString("en-IN")
                    : m.missionHeadline}
                </p>
                <p className="text-sm text-charcoal-soft">{m.missionStatement}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <ImpactClient />

      {testimonials.length > 0 && (
        <section className="py-20 bg-ivory-warm hairline-t">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 space-y-8">
            <h2 className="font-serif text-3xl sm:text-4xl">Approved Community Voices</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {testimonials.map((t) => (
                <blockquote key={t.id} className="p-6 bg-ivory border border-[var(--beibac-border)] space-y-3">
                  <p className="font-serif italic text-xl text-charcoal">&ldquo;{t.quote}&rdquo;</p>
                  <footer className="text-xs uppercase tracking-[0.16em] text-burgundy">
                    — {t.author_name}{t.author_role ? ` · ${t.author_role}` : ""}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
