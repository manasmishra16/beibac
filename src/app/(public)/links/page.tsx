import React from "react";
import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildPageMetadata } from "@/lib/seo";
import { LinkHubClient, type PublicLinkHubItem } from "@/components/pages/LinkHubClient";

export const instant = false;

export const metadata: Metadata = buildPageMetadata({
  title: "Official Links — BEIBAC",
  description:
    "Official BEIBAC digital link hub — Adaptive Collections, Freedom Flex Denim, Exhibitions, Partnerships, Instagram, and LinkedIn.",
  path: "/links",
});

export default async function PublicLinkHubPage() {
  const supabase = await createSupabaseServerClient();
  let items: PublicLinkHubItem[] = [];

  if (supabase) {
    const nowIso = new Date().toISOString();
    const { data } = await supabase
      .from("cms_link_hub_items")
      .select("id, title, title_hi, subtitle, url, category, is_featured, start_at, end_at")
      .eq("is_enabled", true)
      .order("sort_order", { ascending: true });

    items = (data ?? []).filter(
      (row) =>
        (!row.start_at || row.start_at <= nowIso) &&
        (!row.end_at || row.end_at >= nowIso)
    );
  }

  return <LinkHubClient items={items} />;
}
