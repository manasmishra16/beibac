-- ============================================================================
-- BEIBAC Migration 0002: Domain Modules (B through I)
-- ============================================================================

-- ============================================================================
-- MODULE B: PROJECT MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.project_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category_id UUID REFERENCES public.project_categories(id) ON DELETE SET NULL,
  progress public.project_progress NOT NULL DEFAULT 'IDEA',
  -- Independent workflow & visibility: COMPLETED never auto-publishes!
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  featured BOOLEAN NOT NULL DEFAULT false,
  start_date DATE,
  target_date DATE,
  completed_at TIMESTAMPTZ,
  cover_image_url TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  source_url TEXT,
  published_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_in_project TEXT NOT NULL DEFAULT 'Contributor',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.project_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'TODO' CHECK (status IN ('TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE')),
  due_date DATE,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.project_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  summary TEXT NOT NULL,
  visibility public.record_visibility NOT NULL DEFAULT 'TEAM_ONLY',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- MODULE C: EVENTS AND HISTORICAL ARCHIVE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Exhibition',
  lifecycle public.event_lifecycle NOT NULL DEFAULT 'upcoming',
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  featured BOOLEAN NOT NULL DEFAULT false,
  show_in_journey BOOLEAN NOT NULL DEFAULT false,
  show_in_gallery BOOLEAN NOT NULL DEFAULT false,
  event_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ,
  display_date TEXT NOT NULL DEFAULT '',
  display_time TEXT,
  location TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'New Delhi',
  cover_image_url TEXT,
  cover_image_alt TEXT,
  is_editorial_preview BOOLEAN NOT NULL DEFAULT false,
  is_verified BOOLEAN NOT NULL DEFAULT true,
  registration_url TEXT,
  participation TEXT NOT NULL DEFAULT '',
  objectives TEXT[] NOT NULL DEFAULT '{}',
  tags TEXT[] NOT NULL DEFAULT '{}',
  source_url TEXT,
  published_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Strictly separated confidential event notes & budget table (NEVER readable by public)
CREATE TABLE IF NOT EXISTS public.event_private_details (
  event_id UUID PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
  private_notes TEXT NOT NULL DEFAULT '',
  internal_budget NUMERIC(12,2),
  actual_expense NUMERIC(12,2),
  currency TEXT NOT NULL DEFAULT 'INR',
  debrief_summary TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.event_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  participant_name TEXT NOT NULL,
  role TEXT,
  organisation TEXT,
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.event_outcomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  summary TEXT NOT NULL,
  is_public BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.event_collaborators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  collaborator_name TEXT NOT NULL,
  role TEXT,
  website_url TEXT,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  year TEXT NOT NULL,
  period TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  significance TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT 'New Delhi, India',
  category TEXT NOT NULL DEFAULT 'Achievements',
  details TEXT[] NOT NULL DEFAULT '{}',
  social_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  cover_image_url TEXT,
  cover_image_alt TEXT,
  cover_image_caption TEXT,
  is_editorial_preview BOOLEAN NOT NULL DEFAULT true,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  featured BOOLEAN NOT NULL DEFAULT false,
  tags TEXT[] NOT NULL DEFAULT '{}',
  source_url TEXT,
  published_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- MODULE D: PRODUCTS & COLLECTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Core Pillar',
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'conceptual' CHECK (verification_status IN ('verified', 'showcase', 'conceptual')),
  status_label TEXT NOT NULL DEFAULT 'Conceptual Capsule',
  craft_origin TEXT NOT NULL DEFAULT 'New Delhi',
  cover_image_url TEXT,
  cover_image_alt TEXT,
  is_editorial_placeholder BOOLEAN NOT NULL DEFAULT true,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  featured BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID REFERENCES public.collections(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  tagline TEXT NOT NULL DEFAULT '',
  overview TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Adaptive Clothing',
  verification_status TEXT NOT NULL DEFAULT 'conceptual' CHECK (verification_status IN ('verified', 'showcase', 'conceptual')),
  verification_label TEXT NOT NULL DEFAULT 'Conceptual Design',
  material_info TEXT NOT NULL DEFAULT '',
  design_inspiration TEXT NOT NULL DEFAULT '',
  care_instructions TEXT[] NOT NULL DEFAULT '{}',
  size_guide_note TEXT NOT NULL DEFAULT '',
  pricing_note TEXT NOT NULL DEFAULT 'Pricing not announced.',
  availability_note TEXT NOT NULL DEFAULT 'Showcase / studio preview.',
  price_amount NUMERIC(12,2),
  currency TEXT NOT NULL DEFAULT 'INR',
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  featured BOOLEAN NOT NULL DEFAULT false,
  tags TEXT[] NOT NULL DEFAULT '{}',
  source_url TEXT,
  published_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.product_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  is_verified_highlight BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE,
  variant_name TEXT NOT NULL,
  size_label TEXT,
  color_label TEXT,
  is_available BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  caption TEXT,
  is_editorial_preview BOOLEAN NOT NULL DEFAULT true,
  is_cover BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- ============================================================================
-- MODULE E: DIGITAL ASSET MANAGEMENT & VAULT
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.document_folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  parent_id UUID REFERENCES public.document_folders(id) ON DELETE SET NULL,
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  bucket_id TEXT NOT NULL CHECK (bucket_id IN ('beibac-public-media', 'beibac-private-vault')),
  storage_path TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
  media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video', 'document')),
  alt_text TEXT NOT NULL DEFAULT '',
  caption TEXT,
  location TEXT,
  year TEXT,
  category TEXT NOT NULL DEFAULT 'Editorial',
  is_editorial_preview BOOLEAN NOT NULL DEFAULT true,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  tags TEXT[] NOT NULL DEFAULT '{}',
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Editorial',
  year TEXT NOT NULL DEFAULT '2026',
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  featured BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.album_media (
  album_id UUID NOT NULL REFERENCES public.albums(id) ON DELETE CASCADE,
  media_id UUID NOT NULL REFERENCES public.media_assets(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (album_id, media_id)
);

CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id UUID REFERENCES public.document_folders(id) ON DELETE SET NULL,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  bucket_id TEXT NOT NULL DEFAULT 'beibac-private-vault' CHECK (bucket_id IN ('beibac-public-media', 'beibac-private-vault')),
  storage_path TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
  document_type TEXT NOT NULL DEFAULT 'internal',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  tags TEXT[] NOT NULL DEFAULT '{}',
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- MODULE F: WEBSITE CONTENT MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.article_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  excerpt TEXT NOT NULL DEFAULT '',
  category_id UUID REFERENCES public.article_categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL DEFAULT 'Adaptive Fashion',
  reading_time_minutes INTEGER NOT NULL DEFAULT 4,
  author_label TEXT NOT NULL DEFAULT 'BEIBAC Editorial Desk',
  editorial_label TEXT NOT NULL DEFAULT 'Original Editorial Essay',
  cover_image_url TEXT,
  cover_image_alt TEXT,
  cover_image_caption TEXT,
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  featured BOOLEAN NOT NULL DEFAULT false,
  tags TEXT[] NOT NULL DEFAULT '{}',
  source_url TEXT,
  published_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_name TEXT NOT NULL,
  author_role TEXT,
  quote TEXT NOT NULL,
  consent_verified BOOLEAN NOT NULL DEFAULT false,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  published_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.impact_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  verified_value INTEGER,
  mission_headline TEXT NOT NULL,
  mission_statement TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  workflow_status public.workflow_status NOT NULL DEFAULT 'PUBLISHED',
  visibility public.record_visibility NOT NULL DEFAULT 'PUBLIC',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.website_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_public BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.homepage_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  workflow_status public.workflow_status NOT NULL DEFAULT 'PUBLISHED',
  visibility public.record_visibility NOT NULL DEFAULT 'PUBLIC',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- MODULE G: COMMUNICATION (Public Write-Only, Admin Read/Manage)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type public.enquiry_type NOT NULL DEFAULT 'general',
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  organisation TEXT,
  subject TEXT,
  product_slug TEXT,
  message TEXT NOT NULL,
  consent_given BOOLEAN NOT NULL DEFAULT true,
  status public.enquiry_status NOT NULL DEFAULT 'NEW',
  source_ip_hash TEXT,
  internal_notes TEXT,
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.collaboration_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partnership_type TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  organisation TEXT,
  city TEXT,
  proposal_title TEXT NOT NULL,
  proposal_details TEXT NOT NULL,
  timeline TEXT,
  consent_given BOOLEAN NOT NULL DEFAULT true,
  status public.enquiry_status NOT NULL DEFAULT 'NEW',
  source_ip_hash TEXT,
  internal_notes TEXT,
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  consent_given BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'UNSUBSCRIBED')),
  source_page TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  topic TEXT,
  message TEXT NOT NULL,
  consent_given BOOLEAN NOT NULL DEFAULT true,
  status public.enquiry_status NOT NULL DEFAULT 'NEW',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  href TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- MODULE H: BUSINESS MANAGEMENT FOUNDATION (Strictly Confidential)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  partner_type TEXT NOT NULL,
  city TEXT,
  website_url TEXT,
  status TEXT NOT NULL DEFAULT 'PROSPECT',
  notes TEXT,
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id UUID REFERENCES public.partners(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  role_title TEXT,
  email TEXT,
  phone TEXT,
  notes TEXT,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  craft_specialty TEXT,
  city TEXT,
  contact_name TEXT,
  contact_email TEXT,
  notes TEXT,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  incurred_on DATE NOT NULL,
  receipt_document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  notes TEXT,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.revenue_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  source TEXT NOT NULL,
  category TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  received_on DATE NOT NULL,
  notes TEXT,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- MODULE I: SYSTEM MANAGEMENT, AUDIT LOGS & CONTENT REVISIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  summary TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.content_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  version_number INTEGER NOT NULL DEFAULT 1,
  snapshot JSONB NOT NULL,
  change_summary TEXT,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- INDEXES & UPDATED_AT TRIGGERS
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_events_public_query ON public.events(workflow_status, visibility, deleted_at, event_date DESC);
CREATE INDEX IF NOT EXISTS idx_products_public_query ON public.products(workflow_status, visibility, deleted_at);
CREATE INDEX IF NOT EXISTS idx_articles_public_query ON public.articles(workflow_status, visibility, deleted_at, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_milestones_public_query ON public.milestones(workflow_status, visibility, deleted_at, year DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON public.enquiries(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_collab_status ON public.collaboration_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_revisions_entity ON public.content_revisions(entity_type, entity_id, version_number DESC);

-- Scheduled Publication Helper (can be invoked via Supabase pg_cron or scheduled Edge Function)
CREATE OR REPLACE FUNCTION public.publish_scheduled_content()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_count INTEGER := 0;
  row_count INTEGER := 0;
BEGIN
  UPDATE public.events
    SET workflow_status = 'PUBLISHED', updated_at = timezone('utc', now())
    WHERE workflow_status = 'SCHEDULED' AND deleted_at IS NULL AND published_at <= timezone('utc', now());
  GET DIAGNOSTICS row_count = ROW_COUNT;
  updated_count := updated_count + row_count;

  UPDATE public.articles
    SET workflow_status = 'PUBLISHED', updated_at = timezone('utc', now())
    WHERE workflow_status = 'SCHEDULED' AND deleted_at IS NULL AND published_at <= timezone('utc', now());
  GET DIAGNOSTICS row_count = ROW_COUNT;
  updated_count := updated_count + row_count;

  UPDATE public.products
    SET workflow_status = 'PUBLISHED', updated_at = timezone('utc', now())
    WHERE workflow_status = 'SCHEDULED' AND deleted_at IS NULL AND published_at <= timezone('utc', now());
  GET DIAGNOSTICS row_count = ROW_COUNT;
  updated_count := updated_count + row_count;

  RETURN updated_count;
END;
$$;
