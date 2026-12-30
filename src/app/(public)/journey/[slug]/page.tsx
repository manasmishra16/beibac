import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicMilestones } from "@/lib/repositories/content";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const instant = false;

export default async function PublicJourneyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();

  let milestone: {
    title: string;
    year: string;
    location: string;
    category: string;
    description: string;
    outcomes?: string | null;
  } | null = null;

  if (supabase) {
    const { data } = await supabase
      .from("milestones")
      .select("title, year, location, category, description, outcomes")
      .eq("slug", slug)
      .eq("workflow_status", "PUBLISHED")
      .eq("visibility", "PUBLIC")
      .is("deleted_at", null)
      .maybeSingle();
    if (data) milestone = data;
  }

  if (!milestone) {
    const fallback = getPublicMilestones().find((m) => m.slug === slug);
    if (fallback) {
      milestone = {
        title: fallback.title,
        year: fallback.year,
        location: fallback.location,
        category: fallback.category,
        description: fallback.description,
        outcomes: fallback.significance,
      };
    }
  }

  if (!milestone) notFound();

  return (
    <div className="pt-28 sm:pt-32 pb-24 bg-ivory text-charcoal">
      <div className="mx-auto max-w-4xl px-5 sm:px-8 space-y-8">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Our Journey", href: "/journey" },
            { name: milestone.title, href: `/journey/${slug}` },
          ]}
        />
        <div className="space-y-4">
          <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
            {milestone.year} · {milestone.category} · {milestone.location}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl leading-tight">{milestone.title}</h1>
          <p className="text-base text-charcoal-soft leading-relaxed">{milestone.description}</p>
          {milestone.outcomes && (
            <div className="p-6 bg-ivory-warm border-l-2 border-gold space-y-1">
              <p className="text-xs uppercase tracking-[0.18em] text-burgundy font-medium">Verified Outcome &amp; Significance</p>
              <p className="text-sm text-charcoal-soft">{milestone.outcomes}</p>
            </div>
          )}
        </div>
        <Link href="/journey" className="inline-block text-xs uppercase tracking-[0.18em] text-burgundy underline">
          ← Back to Full BEIBAC Journey
        </Link>
      </div>
    </div>
  );
}
