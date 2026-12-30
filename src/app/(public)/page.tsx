import React from "react";
import Link from "next/link";
import { HeroSection, type HeroCmsOverride } from "@/components/sections/HeroSection";
import { PhilosophySection } from "@/components/sections/PhilosophySection";
import { CollectionsSection } from "@/components/sections/CollectionsSection";
import { JourneySection } from "@/components/sections/JourneySection";
import { EventsSection } from "@/components/sections/EventsSection";
import { ImpactSection } from "@/components/sections/ImpactSection";
import { MomentsSection } from "@/components/sections/MomentsSection";
import { CollaborationSection } from "@/components/sections/CollaborationSection";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const instant = false;

export default async function HomePage() {
  const supabase = await createSupabaseServerClient();
  let heroCms: HeroCmsOverride | undefined;
  let activeCampaign: { title: string; cta_label: string | null; target_url: string | null } | null = null;
  const enabledMap = new Map<string, boolean>();

  if (supabase) {
    const nowIso = new Date().toISOString();
    const [secRes, campRes] = await Promise.all([
      supabase
        .from("homepage_sections")
        .select("section_key, is_enabled, published_content")
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC"),
      supabase
        .from("cms_campaigns")
        .select("title, cta_label, target_url, start_at, end_at, priority")
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC")
        .is("deleted_at", null)
        .lte("start_at", nowIso)
        .order("priority", { ascending: true }),
    ]);

    for (const row of secRes.data ?? []) {
      enabledMap.set(row.section_key, row.is_enabled !== false);
      if (row.section_key === "hero" && row.published_content) {
        heroCms = row.published_content as HeroCmsOverride;
      }
    }

    const validCamp = (campRes.data ?? []).find(
      (c) => !c.end_at || c.end_at >= nowIso
    );
    if (validCamp) {
      activeCampaign = {
        title: validCamp.title,
        cta_label: validCamp.cta_label,
        target_url: validCamp.target_url,
      };
    }
  }

  const isVisible = (key: string) => enabledMap.get(key) !== false;

  return (
    <>
      {activeCampaign && (
        <div
          role="region"
          aria-label="BEIBAC Announcement"
          className="relative z-40 bg-burgundy text-ivory text-xs py-2.5 px-4 text-center border-b border-gold/25"
        >
          <span>{activeCampaign.title}</span>
          {activeCampaign.target_url && (
            <Link
              href={activeCampaign.target_url}
              className="ml-3 underline text-[#DFC48E] font-medium"
            >
              {activeCampaign.cta_label || "Learn More"}
            </Link>
          )}
        </div>
      )}
      {isVisible("hero") && <HeroSection cms={heroCms} />}
      {isVisible("philosophy") && <PhilosophySection />}
      {isVisible("collections") && <CollectionsSection />}
      {isVisible("journey") && <JourneySection />}
      {isVisible("events") && <EventsSection />}
      {isVisible("impact") && <ImpactSection />}
      {isVisible("gallery") && <MomentsSection />}
      {isVisible("collaboration") && <CollaborationSection />}
    </>
  );
}
