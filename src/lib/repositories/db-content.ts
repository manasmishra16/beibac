import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  getPublicArticles,
  getPublicEvents,
  getPublicMilestones,
  getPublicProducts,
  getImpactDimensions,
} from "@/lib/repositories/content";
import type {
  BrandEvent,
  ImpactDimension,
  JournalArticle,
  JourneyMilestone,
  ProductRecord,
} from "@/types";
import type { DbEventRow } from "@/lib/supabase/database.types";

/**
 * Async Database-First Content Repository (Phase 7.6)
 *
 * Strictly enforces:
 * - When Supabase IS CONFIGURED: queries live PostgreSQL with
 *   `workflow_status = 'PUBLISHED' AND visibility = 'PUBLIC' AND deleted_at IS NULL`.
 * - NEVER resurrects unpublished, archived, or soft-deleted DB records through static fallbacks.
 * - Static fallbacks are used ONLY when Supabase is completely unconfigured.
 */

function mapDbEventToBrandEvent(row: DbEventRow): BrandEvent {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category as BrandEvent["category"],
    lifecycle: row.lifecycle,
    status: "published",
    visibility: "public",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at ?? undefined,
    featured: row.featured,
    dateISO: row.event_date,
    endDateISO: row.end_date ?? undefined,
    displayDate: row.display_date,
    displayTime: row.display_time ?? undefined,
    location: row.location,
    city: row.city,
    imageSrc: row.cover_image_url || "/images/moment-exhibition.jpg",
    imageAlt: row.cover_image_alt || row.title,
    isEditorialPreview: row.is_editorial_preview,
    registrationUrl: row.registration_url ?? undefined,
    isVerified: row.is_verified,
    participation: row.participation,
    objectives: row.objectives ?? [],
    outcomes: [],
    collaborators: [],
    relatedEventSlugs: [],
    tags: row.tags ?? [],
    sourceUrl: row.source_url ?? undefined,
  };
}

function mapDbProductRow(row: Record<string, unknown>): ProductRecord {
  const staticMatch = getPublicProducts().find((p) => p.slug === row.slug);
  const dbImages = (row.product_images as Array<{ image_url: string; alt_text: string; caption?: string | null; is_editorial_preview?: boolean; is_cover?: boolean }> | undefined) ?? [];
  const dbFeatures = (row.product_features as Array<{ label: string; is_verified_highlight?: boolean }> | undefined) ?? [];
  const col = row.collections as { slug?: string; title?: string } | null;

  const gallery =
    dbImages.length > 0
      ? dbImages.map((img) => ({
          src: img.image_url,
          alt: img.alt_text || String(row.title),
          caption: img.caption || undefined,
          isEditorialPreview: img.is_editorial_preview ?? true,
        }))
      : staticMatch?.gallery ?? [
          {
            src: "/images/collection-adaptive.jpg",
            alt: String(row.title),
            isEditorialPreview: true,
          },
        ];

  const adaptiveAttr = (row.adaptive_attributes as string[] | undefined) ?? [];
  const combinedFeatures =
    adaptiveAttr.length > 0
      ? adaptiveAttr
      : dbFeatures.length > 0
      ? dbFeatures.map((f) => f.label)
      : staticMatch?.adaptiveFeatures ?? [];

  const priceAmt = row.price_amount !== null && row.price_amount !== undefined ? Number(row.price_amount) : null;
  const showPrice = Boolean(row.show_price_publicly) && priceAmt !== null;

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description || staticMatch?.description || ""),
    tagline: String(row.tagline || staticMatch?.tagline || row.description || ""),
    overview: String(row.overview || row.description || staticMatch?.overview || ""),
    category: String(row.category || "Adaptive Clothing"),
    collectionSlug: col?.slug || staticMatch?.collectionSlug || "adaptive-clothing",
    collectionTitle: col?.title || staticMatch?.collectionTitle || String(row.category || "Adaptive Clothing"),
    status: "published",
    visibility: "public",
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
    publishedAt: row.published_at ? String(row.published_at) : undefined,
    featured: Boolean(row.featured),
    coverImage: gallery[0],
    gallery,
    verificationStatus: (row.verification_status as ProductRecord["verificationStatus"]) || "conceptual",
    verificationLabel: String(row.verification_label || "BEIBAC Studio"),
    adaptiveFeatures: combinedFeatures,
    verifiedHighlights:
      dbFeatures.filter((f) => f.is_verified_highlight).map((f) => f.label).length > 0
        ? dbFeatures.filter((f) => f.is_verified_highlight).map((f) => f.label)
        : staticMatch?.verifiedHighlights,
    materialInfo: String(row.material_info || row.fabric_composition || staticMatch?.materialInfo || "Details confirmed on enquiry."),
    designInspiration: String(row.design_inspiration || staticMatch?.designInspiration || ""),
    careInstructions:
      Array.isArray(row.care_instructions) && (row.care_instructions as string[]).length > 0
        ? (row.care_instructions as string[])
        : staticMatch?.careInstructions ?? ["Gentle cold wash recommended."],
    sizeGuideNote: String(row.size_guide_note || staticMatch?.sizeGuideNote || "Custom and standard sizing available upon enquiry."),
    pricingNote: showPrice
      ? `Indicative Studio Price: ₹${priceAmt.toLocaleString("en-IN")}`
      : String(row.pricing_note || "Pricing available on enquiry."),
    availabilityNote: String(row.availability_note || "Showcase / studio preview."),
    relatedSlugs: staticMatch?.relatedSlugs ?? [],
    tags: (row.tags as string[]) ?? [],
  };
}

function mapDbArticleRow(row: Record<string, unknown>): JournalArticle {
  const staticMatch = getPublicArticles().find((a) => a.slug === row.slug);
  const rawSections = (row.sections as Array<{ id?: string; heading: string; paragraphs: string[] }> | undefined) ?? [];
  const sections =
    rawSections.length > 0
      ? rawSections.map((s, idx) => ({
          id: s.id || `sec-${idx + 1}`,
          heading: s.heading,
          paragraphs: s.paragraphs ?? [],
        }))
      : staticMatch?.sections ?? [{ id: "sec-1", heading: "Editorial Essay", paragraphs: [String(row.description || "")] }];

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description || ""),
    excerpt: String(row.excerpt || row.description || ""),
    category: (row.category_name as JournalArticle["category"]) || "Adaptive Fashion",
    status: "published",
    visibility: "public",
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
    publishedAt: row.published_at ? String(row.published_at) : undefined,
    featured: Boolean(row.featured),
    readingTimeMinutes: Number(row.reading_time_minutes || 4),
    authorLabel: String(row.author_label || "BEIBAC Editorial Desk"),
    editorialLabel: String(row.editorial_label || "Original Editorial Essay"),
    coverImage: row.cover_image_url
      ? {
          src: String(row.cover_image_url),
          alt: String(row.cover_image_alt || row.title),
          caption: row.cover_image_caption ? String(row.cover_image_caption) : undefined,
          isEditorialPreview: true,
        }
      : staticMatch?.coverImage,
    sections,
    relatedSlugs: staticMatch?.relatedSlugs ?? [],
    tags: (row.tags as string[]) ?? [],
  };
}

export async function fetchPublicEventsFromDb(): Promise<{
  source: "supabase" | "local_fallback";
  events: BrandEvent[];
}> {
  if (!isSupabaseConfigured()) {
    return { source: "local_fallback", events: getPublicEvents() };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase client initialization failed.");

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null)
    .order("event_date", { ascending: false });

  if (error) throw new Error(`Failed to fetch public events: ${error.message}`);
  return { source: "supabase", events: (data ?? []).map((row) => mapDbEventToBrandEvent(row as DbEventRow)) };
}

export async function fetchPublicProductsFromDb(): Promise<{
  source: "supabase" | "local_fallback";
  products: ProductRecord[];
}> {
  if (!isSupabaseConfigured()) {
    return { source: "local_fallback", products: getPublicProducts() };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase client initialization failed.");

  const { data, error } = await supabase
    .from("products")
    .select("*, product_features(*), product_images(*), collections(slug, title)")
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null)
    .order("featured", { ascending: false })
    .order("updated_at", { ascending: false });

  if (error) throw new Error(`Failed to fetch public products: ${error.message}`);
  return {
    source: "supabase",
    products: (data ?? []).map((row) => mapDbProductRow(row as Record<string, unknown>)),
  };
}

export async function fetchPublicProductBySlugFromDb(slug: string): Promise<ProductRecord | null> {
  if (!isSupabaseConfigured()) {
    return getPublicProducts().find((p) => p.slug === slug) ?? null;
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("products")
    .select("*, product_features(*), product_images(*), collections(slug, title)")
    .eq("slug", slug)
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapDbProductRow(data as Record<string, unknown>);
}

export async function fetchPublicArticlesFromDb(): Promise<{
  source: "supabase" | "local_fallback";
  articles: JournalArticle[];
}> {
  if (!isSupabaseConfigured()) {
    return { source: "local_fallback", articles: getPublicArticles() };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase client initialization failed.");

  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null)
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to fetch public articles: ${error.message}`);
  return {
    source: "supabase",
    articles: (data ?? []).map((row) => mapDbArticleRow(row as Record<string, unknown>)),
  };
}

export async function fetchPublicArticleBySlugFromDb(slug: string): Promise<JournalArticle | null> {
  if (!isSupabaseConfigured()) {
    return getPublicArticles().find((a) => a.slug === slug) ?? null;
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("slug", slug)
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapDbArticleRow(data as Record<string, unknown>);
}

export async function fetchPublicMilestonesFromDb(): Promise<{
  source: "supabase" | "local_fallback";
  milestones: JourneyMilestone[];
}> {
  if (!isSupabaseConfigured()) {
    return { source: "local_fallback", milestones: getPublicMilestones() };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase client initialization failed.");

  const { data, error } = await supabase
    .from("milestones")
    .select("*")
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null)
    .order("year", { ascending: true });

  if (error) throw new Error(`Failed to fetch milestones: ${error.message}`);
  return {
    source: "supabase",
    milestones: (data ?? []).map((m) => ({
      id: m.id,
      slug: m.slug,
      year: m.year,
      period: m.period || m.year,
      title: m.title,
      description: m.description,
      summary: m.summary || m.description,
      significance: m.outcomes || m.significance || "",
      location: m.location || "New Delhi, India",
      category: (m.category as JourneyMilestone["category"]) || "Achievements",
      status: "published",
      visibility: "public",
      createdAt: m.created_at,
      updatedAt: m.updated_at,
      featured: Boolean(m.featured),
      details: m.details ?? [],
      socialLinks: [],
      tags: m.tags ?? [],
    })),
  };
}

export async function fetchPublicImpactFromDb(): Promise<{
  metrics: ImpactDimension[];
  testimonials: { id: string; author_name: string; author_role: string | null; quote: string }[];
}> {
  if (!isSupabaseConfigured()) {
    return { metrics: getImpactDimensions(), testimonials: [] };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { metrics: [], testimonials: [] };

  const [mRes, tRes] = await Promise.all([
    supabase
      .from("impact_metrics")
      .select("*")
      .eq("workflow_status", "PUBLISHED")
      .eq("visibility", "PUBLIC")
      .order("sort_order", { ascending: true }),
    supabase
      .from("testimonials")
      .select("id, author_name, author_role, quote")
      .eq("workflow_status", "PUBLISHED")
      .eq("visibility", "PUBLIC")
      .eq("consent_verified", true)
      .is("deleted_at", null),
  ]);

  return {
    metrics: (mRes.data ?? []).map((r) => ({
      id: r.id,
      key: r.metric_key,
      label: r.label,
      verifiedValue: r.verified_value ?? null,
      missionHeadline: r.mission_headline,
      missionStatement: r.mission_statement,
    })),
    testimonials: tRes.data ?? [],
  };
}

export async function fetchPublicStoryFromDb(): Promise<{
  originHeadline?: string;
  mission?: string;
  vision?: string;
  founderMessage?: string;
  team: { id: string; display_name: string; designation: string; category: string; biography: string }[];
}> {
  if (!isSupabaseConfigured()) return { team: [] };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { team: [] };

  const [setRes, teamRes] = await Promise.all([
    supabase.from("website_settings").select("setting_value").eq("setting_key", "our_story").maybeSingle(),
    supabase
      .from("public_team_profiles")
      .select("id, display_name, designation, category, biography")
      .eq("publication_consent", true)
      .eq("workflow_status", "PUBLISHED")
      .eq("visibility", "PUBLIC")
      .is("deleted_at", null)
      .order("display_order", { ascending: true }),
  ]);

  const val = (setRes.data?.setting_value as Record<string, string> | undefined) ?? {};
  return {
    originHeadline: val.originHeadline,
    mission: val.mission,
    vision: val.vision,
    founderMessage: val.founderMessage,
    team: teamRes.data ?? [],
  };
}
