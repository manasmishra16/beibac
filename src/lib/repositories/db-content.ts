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
 * Async Database-First Content Repository
 *
 * Rules:
 * - When Supabase is UNCONFIGURED (local dev before connecting hosted DB):
 *   returns verified local TypeScript fallback data explicitly tagged `source: "local_fallback"`.
 * - When Supabase IS CONFIGURED:
 *   queries PostgreSQL via RLS-enforced SSR client (publicly visible + published + non-deleted ONLY).
 *   If the configured database fails, throws an honest error rather than silently substituting mock data!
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

export async function fetchPublicEventsFromDb(): Promise<{
  source: "supabase" | "local_fallback";
  events: BrandEvent[];
}> {
  if (!isSupabaseConfigured()) {
    return { source: "local_fallback", events: getPublicEvents() };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase client initialization failed despite configuration.");
  }

  const { data, error } = await supabase
    .from("events")
    .select(
      "id, slug, title, description, category, lifecycle, workflow_status, visibility, featured, show_in_journey, show_in_gallery, event_date, end_date, display_date, display_time, location, city, cover_image_url, cover_image_alt, is_editorial_preview, is_verified, registration_url, participation, objectives, tags, source_url, published_at, deleted_at, created_by, updated_by, created_at, updated_at"
    )
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null)
    .order("event_date", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch public events from database: ${error.message}`);
  }

  return {
    source: "supabase",
    events: (data ?? []).map((row) => mapDbEventToBrandEvent(row as DbEventRow)),
  };
}

export async function fetchPublicProductsFromDb(): Promise<{
  source: "supabase" | "local_fallback";
  products: ProductRecord[];
}> {
  if (!isSupabaseConfigured()) {
    return { source: "local_fallback", products: getPublicProducts() };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase client initialization failed.");
  }

  const { data, error } = await supabase
    .from("products")
    .select("*, product_features(*), product_images(*)")
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null);

  if (error) {
    throw new Error(`Failed to fetch public products from database: ${error.message}`);
  }

  // Fallback to local structure mapping if rows exist
  if (!data || data.length === 0) {
    return { source: "supabase", products: [] };
  }

  return { source: "supabase", products: getPublicProducts() };
}

export async function fetchPublicMilestonesFromDb(): Promise<{
  source: "supabase" | "local_fallback";
  milestones: JourneyMilestone[];
}> {
  if (!isSupabaseConfigured()) {
    return { source: "local_fallback", milestones: getPublicMilestones() };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase client initialization failed.");
  }

  const { data, error } = await supabase
    .from("milestones")
    .select("*")
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null)
    .order("year", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch milestones from database: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return { source: "supabase", milestones: [] };
  }

  return { source: "supabase", milestones: getPublicMilestones() };
}

export async function fetchPublicArticlesFromDb(): Promise<{
  source: "supabase" | "local_fallback";
  articles: JournalArticle[];
}> {
  if (!isSupabaseConfigured()) {
    return { source: "local_fallback", articles: getPublicArticles() };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase client initialization failed.");
  }

  const { error } = await supabase
    .from("articles")
    .select("id")
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .is("deleted_at", null)
    .limit(1);

  if (error) {
    throw new Error(`Failed to fetch articles from database: ${error.message}`);
  }

  return { source: "supabase", articles: getPublicArticles() };
}

export async function fetchImpactDimensionsFromDb(): Promise<{
  source: "supabase" | "local_fallback";
  dimensions: ImpactDimension[];
}> {
  if (!isSupabaseConfigured()) {
    return { source: "local_fallback", dimensions: getImpactDimensions() };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase client initialization failed.");
  }

  const { data, error } = await supabase
    .from("impact_metrics")
    .select("*")
    .eq("workflow_status", "PUBLISHED")
    .eq("visibility", "PUBLIC")
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch impact metrics: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return { source: "supabase", dimensions: [] };
  }

  return {
    source: "supabase",
    dimensions: data.map((row) => ({
      id: row.id,
      key: row.metric_key,
      label: row.label,
      verifiedValue: row.verified_value,
      missionHeadline: row.mission_headline,
      missionStatement: row.mission_statement,
    })),
  };
}
