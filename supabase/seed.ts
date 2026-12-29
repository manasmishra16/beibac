/**
 * Idempotent Seed Script for BEIBAC Supabase Database
 *
 * Usage:
 *   npx tsx supabase/seed.ts
 *
 * Rules:
 * - Uses SUPABASE_SECRET_KEY (server-only).
 * - Uses `ignoreDuplicates: true` on unique slugs/keys so re-running NEVER
 *   duplicates records or overwrites manually edited production content.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { FEATURED_COLLECTIONS } from "../src/data/collections";
import { PRODUCTS_DATA } from "../src/data/products";
import { JOURNEY_MILESTONES } from "../src/data/journey";
import { ALL_EVENTS } from "../src/data/events";
import { IMPACT_DIMENSIONS } from "../src/data/impact";
import { JOURNAL_ARTICLES } from "../src/data/journal";
import { MEDIA_ALBUMS } from "../src/data/gallery";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].trim();
    }
  }
}

async function seed() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in environment."
    );
    process.exit(1);
  }

  const supabase = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log("Seeding BEIBAC verified Phase 1 & Phase 2 data (idempotent)...");

  // 1. Collections
  const collectionRows = FEATURED_COLLECTIONS.map((c, idx) => ({
    slug: c.slug,
    title: c.title,
    category: c.category,
    tagline: c.tagline,
    description: c.description,
    verification_status: c.status,
    status_label: c.statusLabel,
    craft_origin: c.craftOrigin,
    cover_image_url: c.image.src,
    cover_image_alt: c.image.alt,
    is_editorial_placeholder: c.image.isEditorialPlaceholder,
    workflow_status: "PUBLISHED",
    visibility: "PUBLIC",
    featured: true,
    sort_order: idx,
    published_at: "2026-01-15T00:00:00.000Z",
  }));

  const { error: colErr } = await supabase
    .from("collections")
    .upsert(collectionRows, { onConflict: "slug", ignoreDuplicates: true });
  if (colErr) throw colErr;

  const { data: dbCollections } = await supabase
    .from("collections")
    .select("id, slug");
  const colMap = new Map(
    (dbCollections ?? []).map((c: { id: string; slug: string }) => [c.slug, c.id])
  );

  // 2. Products
  for (const p of PRODUCTS_DATA) {
    const { error: prodErr } = await supabase.from("products").upsert(
      {
        slug: p.slug,
        collection_id: colMap.get(p.collectionSlug) ?? null,
        title: p.title,
        description: p.description,
        tagline: p.tagline,
        overview: p.overview,
        category: p.category,
        verification_status: p.verificationStatus,
        verification_label: p.verificationLabel,
        material_info: p.materialInfo,
        design_inspiration: p.designInspiration,
        care_instructions: p.careInstructions,
        size_guide_note: p.sizeGuideNote,
        pricing_note: p.pricingNote,
        availability_note: p.availabilityNote,
        workflow_status: "PUBLISHED",
        visibility: "PUBLIC",
        featured: p.featured,
        tags: p.tags,
        published_at: p.publishedAt ?? p.createdAt,
      },
      { onConflict: "slug", ignoreDuplicates: true }
    );
    if (prodErr) throw prodErr;

    const { data: prodRow } = await supabase
      .from("products")
      .select("id")
      .eq("slug", p.slug)
      .single();

    if (prodRow?.id) {
      const { count } = await supabase
        .from("product_features")
        .select("*", { count: "exact", head: true })
        .eq("product_id", prodRow.id);

      if (!count || count === 0) {
        const featureRows = [
          ...(p.verifiedHighlights ?? []).map((label, i) => ({
            product_id: prodRow.id,
            label,
            is_verified_highlight: true,
            sort_order: i,
          })),
          ...p.adaptiveFeatures.map((label, i) => ({
            product_id: prodRow.id,
            label,
            is_verified_highlight: false,
            sort_order: 20 + i,
          })),
        ];
        await supabase.from("product_features").insert(featureRows);
      }
    }
  }

  // 3. Events
  for (const e of ALL_EVENTS) {
    const { error: evtErr } = await supabase.from("events").upsert(
      {
        slug: e.slug,
        title: e.title,
        description: e.description,
        category: e.category,
        lifecycle: e.lifecycle,
        workflow_status: "PUBLISHED",
        visibility: "PUBLIC",
        featured: e.featured,
        show_in_journey: true,
        event_date: e.dateISO,
        end_date: e.endDateISO ?? null,
        display_date: e.displayDate,
        display_time: e.displayTime ?? null,
        location: e.location,
        city: e.city,
        cover_image_url: e.imageSrc,
        cover_image_alt: e.imageAlt,
        is_editorial_preview: e.isEditorialPreview,
        is_verified: e.isVerified,
        participation: e.participation,
        objectives: e.objectives,
        tags: e.tags,
        published_at: e.publishedAt ?? e.createdAt,
      },
      { onConflict: "slug", ignoreDuplicates: true }
    );
    if (evtErr) throw evtErr;
  }

  // 4. Milestones
  const milestoneRows = JOURNEY_MILESTONES.map((m) => ({
    slug: m.slug,
    year: m.year,
    period: m.period,
    title: m.title,
    description: m.description,
    summary: m.summary,
    significance: m.significance,
    location: m.location,
    category: m.category,
    details: m.details,
    social_links: m.socialLinks ?? [],
    cover_image_url: m.coverImage?.src ?? null,
    cover_image_alt: m.coverImage?.alt ?? null,
    cover_image_caption: m.coverImage?.caption ?? null,
    is_editorial_preview: m.coverImage?.isEditorialPreview ?? true,
    workflow_status: "PUBLISHED",
    visibility: "PUBLIC",
    featured: m.featured,
    tags: m.tags,
    published_at: m.publishedAt ?? m.createdAt,
  }));
  const { error: msErr } = await supabase
    .from("milestones")
    .upsert(milestoneRows, { onConflict: "slug", ignoreDuplicates: true });
  if (msErr) throw msErr;

  // 5. Impact Metrics (verified_value remains NULL — zero fabricated stats)
  const impactRows = IMPACT_DIMENSIONS.map((d, idx) => ({
    metric_key: d.key,
    label: d.label,
    verified_value: d.verifiedValue,
    mission_headline: d.missionHeadline,
    mission_statement: d.missionStatement,
    sort_order: idx,
    workflow_status: "PUBLISHED",
    visibility: "PUBLIC",
  }));
  const { error: impErr } = await supabase
    .from("impact_metrics")
    .upsert(impactRows, { onConflict: "metric_key", ignoreDuplicates: true });
  if (impErr) throw impErr;

  // 6. Articles
  const articleRows = JOURNAL_ARTICLES.map((a) => ({
    slug: a.slug,
    title: a.title,
    description: a.description,
    excerpt: a.excerpt,
    category_name: a.category,
    reading_time_minutes: a.readingTimeMinutes,
    author_label: a.authorLabel,
    editorial_label: a.editorialLabel,
    cover_image_url: a.coverImage?.src ?? null,
    cover_image_alt: a.coverImage?.alt ?? null,
    cover_image_caption: a.coverImage?.caption ?? null,
    sections: a.sections,
    workflow_status: "PUBLISHED",
    visibility: "PUBLIC",
    featured: a.featured,
    tags: a.tags,
    published_at: a.publishedAt ?? a.createdAt,
  }));
  const { error: artErr } = await supabase
    .from("articles")
    .upsert(articleRows, { onConflict: "slug", ignoreDuplicates: true });
  if (artErr) throw artErr;

  // 7. Albums
  const albumRows = MEDIA_ALBUMS.map((al) => ({
    slug: al.slug,
    title: al.title,
    description: al.description,
    category: al.category,
    year: al.year,
    workflow_status: "PUBLISHED",
    visibility: "PUBLIC",
    featured: al.featured,
    published_at: al.publishedAt ?? al.createdAt,
  }));
  const { error: albErr } = await supabase
    .from("albums")
    .upsert(albumRows, { onConflict: "slug", ignoreDuplicates: true });
  if (albErr) throw albErr;

  console.log("BEIBAC idempotent seed completed cleanly.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
