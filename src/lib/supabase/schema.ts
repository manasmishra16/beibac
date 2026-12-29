/**
 * Future Supabase Integration Schema Contract
 *
 * Phase 2 continues running purely on typed static content modules via
 * `src/lib/repositories/content.ts`. When backend integration begins,
 * repository functions can query these tables directly with zero UI refactoring.
 */
export const SUPABASE_TABLES = {
  products: "beibac_products",
  collections: "beibac_collections",
  events: "beibac_events",
  projects: "beibac_projects",
  milestones: "beibac_journey_milestones",
  media: "beibac_media",
  albums: "beibac_media_albums",
  articles: "beibac_journal_articles",
  teamMembers: "beibac_team_members",
  partnerships: "beibac_partnerships",
  enquiries: "beibac_enquiries",
  impactMetrics: "beibac_impact_metrics",
  documents: "beibac_documents",
  newsletterSubscribers: "beibac_newsletter_subscribers",
} as const;

export const SUPABASE_STORAGE_BUCKETS = {
  editorialMedia: "editorial-media",
  eventPhotography: "event-photography",
  documentsArchive: "documents-archive",
} as const;

export type SupabaseTableName =
  (typeof SUPABASE_TABLES)[keyof typeof SUPABASE_TABLES];
