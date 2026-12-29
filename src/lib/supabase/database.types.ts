export type AppRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "EDITOR"
  | "TEAM_MEMBER"
  | "VIEWER";

export type WorkflowStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "APPROVED"
  | "SCHEDULED"
  | "PUBLISHED"
  | "ARCHIVED";

export type DbRecordVisibility = "PRIVATE" | "TEAM_ONLY" | "PUBLIC";

export type ProjectProgress =
  | "IDEA"
  | "PLANNED"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "COMPLETED"
  | "CANCELLED";

export interface DbEventRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  lifecycle: "upcoming" | "ongoing" | "previous";
  workflow_status: WorkflowStatus;
  visibility: DbRecordVisibility;
  featured: boolean;
  show_in_journey: boolean;
  show_in_gallery: boolean;
  event_date: string;
  end_date: string | null;
  display_date: string;
  display_time: string | null;
  location: string;
  city: string;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  is_editorial_preview: boolean;
  is_verified: boolean;
  registration_url: string | null;
  participation: string;
  objectives: string[];
  tags: string[];
  source_url: string | null;
  published_at: string | null;
  deleted_at: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbEventPrivateDetailsRow {
  event_id: string;
  private_notes: string;
  internal_budget: number | null;
  actual_expense: number | null;
  currency: string;
  debrief_summary: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface DbMediaAssetRow {
  id: string;
  title: string;
  bucket_id: "beibac-public-media" | "beibac-private-vault";
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  media_type: "image" | "video" | "document";
  alt_text: string;
  caption: string | null;
  location: string | null;
  year: string | null;
  category: string;
  is_editorial_preview: boolean;
  event_id: string | null;
  project_id: string | null;
  workflow_status: WorkflowStatus;
  visibility: DbRecordVisibility;
  tags: string[];
  deleted_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}
