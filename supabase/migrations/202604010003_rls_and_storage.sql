-- ============================================================================
-- BEIBAC Migration 0003: Row Level Security (RLS) & Cloud Storage Buckets
-- ============================================================================

-- Enable RLS across ALL tables (Default Deny)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_private_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_collaborators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.album_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.impact_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collaboration_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revenue_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_revisions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PROFILES & ROLES POLICIES
-- ============================================================================

CREATE POLICY "profiles_self_or_admin_read" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );

CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "user_roles_read_self_or_super_admin" ON public.user_roles
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'SUPER_ADMIN')
  );

-- Only SUPER_ADMIN can assign/revoke roles (trigger also blocks self-modification)
CREATE POLICY "user_roles_super_admin_manage" ON public.user_roles
  FOR ALL USING (public.has_role(auth.uid(), 'SUPER_ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'SUPER_ADMIN'));

CREATE POLICY "user_preferences_self_all" ON public.user_preferences
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- PUBLICLY PUBLISHABLE CONTENT POLICIES
-- ============================================================================

-- EVENTS (Public reads ONLY published+public+non-deleted; Staff reads all; Admin/SuperAdmin/Editor manage)
CREATE POLICY "events_public_read" ON public.events
  FOR SELECT USING (
    public.is_publicly_visible(workflow_status, visibility, published_at, deleted_at)
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );

CREATE POLICY "events_staff_write" ON public.events
  FOR INSERT WITH CHECK (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  );

CREATE POLICY "events_staff_update" ON public.events
  FOR UPDATE USING (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  )
  WITH CHECK (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  );

CREATE POLICY "events_admin_delete" ON public.events
  FOR DELETE USING (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );

-- EVENT PRIVATE DETAILS: Strictly confidential (SUPER_ADMIN & ADMIN only, NEVER public)
CREATE POLICY "event_private_details_admin_only" ON public.event_private_details
  FOR ALL USING (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  )
  WITH CHECK (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );

CREATE POLICY "event_outcomes_read" ON public.event_outcomes
  FOR SELECT USING (
    (is_public = true AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_outcomes.event_id
        AND public.is_publicly_visible(e.workflow_status, e.visibility, e.published_at, e.deleted_at)
    ))
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );

CREATE POLICY "event_outcomes_manage" ON public.event_outcomes
  FOR ALL USING (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  )
  WITH CHECK (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  );

CREATE POLICY "event_collaborators_read" ON public.event_collaborators
  FOR SELECT USING (
    (is_public = true AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_collaborators.event_id
        AND public.is_publicly_visible(e.workflow_status, e.visibility, e.published_at, e.deleted_at)
    ))
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );

CREATE POLICY "event_collaborators_manage" ON public.event_collaborators
  FOR ALL USING (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  )
  WITH CHECK (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  );

CREATE POLICY "event_participants_admin_read" ON public.event_participants
  FOR ALL USING (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  );

-- MILESTONES, COLLECTIONS, PRODUCTS, ARTICLES, ALBUMS, MEDIA
CREATE POLICY "milestones_read" ON public.milestones
  FOR SELECT USING (
    public.is_publicly_visible(workflow_status, visibility, published_at, deleted_at)
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );
CREATE POLICY "milestones_manage" ON public.milestones
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "collections_read" ON public.collections
  FOR SELECT USING (
    public.is_publicly_visible(workflow_status, visibility, published_at, deleted_at)
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );
CREATE POLICY "collections_manage" ON public.collections
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "products_read" ON public.products
  FOR SELECT USING (
    public.is_publicly_visible(workflow_status, visibility, published_at, deleted_at)
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );
CREATE POLICY "products_manage" ON public.products
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "product_features_read" ON public.product_features
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_features.product_id
        AND (
          public.is_publicly_visible(p.workflow_status, p.visibility, p.published_at, p.deleted_at)
          OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
        )
    )
  );
CREATE POLICY "product_features_manage" ON public.product_features
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "product_images_read" ON public.product_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id
        AND (
          public.is_publicly_visible(p.workflow_status, p.visibility, p.published_at, p.deleted_at)
          OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
        )
    )
  );
CREATE POLICY "product_images_manage" ON public.product_images
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "product_variants_manage" ON public.product_variants
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "articles_read" ON public.articles
  FOR SELECT USING (
    public.is_publicly_visible(workflow_status, visibility, published_at, deleted_at)
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );
CREATE POLICY "articles_manage" ON public.articles
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "article_categories_read" ON public.article_categories FOR SELECT USING (true);
CREATE POLICY "article_categories_manage" ON public.article_categories
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "albums_read" ON public.albums
  FOR SELECT USING (
    public.is_publicly_visible(workflow_status, visibility, published_at, deleted_at)
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );
CREATE POLICY "albums_manage" ON public.albums
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "media_assets_read" ON public.media_assets
  FOR SELECT USING (
    (bucket_id = 'beibac-public-media' AND public.is_publicly_visible(workflow_status, visibility, created_at, deleted_at))
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER']::public.app_role[])
  );
CREATE POLICY "media_assets_manage" ON public.media_assets
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "album_media_read" ON public.album_media FOR SELECT USING (true);
CREATE POLICY "album_media_manage" ON public.album_media
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

-- PRIVATE VAULT DOCUMENTS (NEVER readable by public/anon)
CREATE POLICY "documents_staff_only" ON public.documents
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "document_folders_staff_only" ON public.document_folders
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "impact_metrics_read" ON public.impact_metrics
  FOR SELECT USING (
    (workflow_status = 'PUBLISHED' AND visibility = 'PUBLIC')
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );
CREATE POLICY "impact_metrics_manage" ON public.impact_metrics
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "website_settings_read" ON public.website_settings
  FOR SELECT USING (
    is_public = true
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );
CREATE POLICY "website_settings_manage" ON public.website_settings
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "homepage_sections_read" ON public.homepage_sections
  FOR SELECT USING (
    (workflow_status = 'PUBLISHED' AND visibility = 'PUBLIC')
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  );
CREATE POLICY "homepage_sections_manage" ON public.homepage_sections
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

CREATE POLICY "testimonials_read" ON public.testimonials
  FOR SELECT USING (
    (consent_verified = true AND public.is_publicly_visible(workflow_status, visibility, published_at, deleted_at))
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  );

CREATE POLICY "team_members_read" ON public.team_members
  FOR SELECT USING (
    public.is_publicly_visible(workflow_status, visibility, published_at, deleted_at)
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER']::public.app_role[])
  );
CREATE POLICY "team_members_manage" ON public.team_members
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

-- ============================================================================
-- PUBLIC COMMUNICATION FORMS: WRITE-ONLY FOR ANON, READ/MANAGE FOR ADMIN
-- ============================================================================

CREATE POLICY "enquiries_public_insert" ON public.enquiries FOR INSERT WITH CHECK (true);
CREATE POLICY "enquiries_admin_manage" ON public.enquiries
  FOR SELECT USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));
CREATE POLICY "enquiries_admin_update" ON public.enquiries
  FOR UPDATE USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "collab_public_insert" ON public.collaboration_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "collab_admin_select" ON public.collaboration_requests
  FOR SELECT USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));
CREATE POLICY "collab_admin_update" ON public.collaboration_requests
  FOR UPDATE USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "newsletter_public_insert" ON public.newsletter_subscribers FOR INSERT WITH CHECK (true);
CREATE POLICY "newsletter_admin_select" ON public.newsletter_subscribers
  FOR SELECT USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "feedback_public_insert" ON public.feedback FOR INSERT WITH CHECK (true);
CREATE POLICY "feedback_admin_select" ON public.feedback
  FOR SELECT USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "notifications_self" ON public.notifications
  FOR ALL USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

-- ============================================================================
-- PROJECTS, FINANCE & AUDIT LOGS (STRICT INTERNAL ACCESS)
-- ============================================================================

CREATE POLICY "projects_staff_read" ON public.projects
  FOR SELECT USING (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
    OR EXISTS (
      SELECT 1 FROM public.project_members pm
      WHERE pm.project_id = projects.id AND pm.user_id = auth.uid()
    )
  );
CREATE POLICY "projects_admin_manage" ON public.projects
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "project_categories_staff" ON public.project_categories
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER']::public.app_role[]));
CREATE POLICY "project_members_staff" ON public.project_members
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));
CREATE POLICY "project_tasks_staff" ON public.project_tasks
  FOR ALL USING (
    assigned_to = auth.uid()
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );
CREATE POLICY "project_updates_staff" ON public.project_updates
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER']::public.app_role[]));

-- Financial & Business tables: SUPER_ADMIN and ADMIN only
CREATE POLICY "partners_admin" ON public.partners
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));
CREATE POLICY "contacts_admin" ON public.contacts
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));
CREATE POLICY "suppliers_admin" ON public.suppliers
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));
CREATE POLICY "expenses_admin" ON public.expenses
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));
CREATE POLICY "revenue_admin" ON public.revenue_entries
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

-- Audit, Activity & Content Revisions
CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));
CREATE POLICY "audit_logs_staff_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER']::public.app_role[])
  );

CREATE POLICY "activity_logs_staff_read" ON public.activity_logs
  FOR SELECT USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER']::public.app_role[]));
CREATE POLICY "activity_logs_staff_insert" ON public.activity_logs
  FOR INSERT WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER']::public.app_role[]));

CREATE POLICY "content_revisions_staff_read" ON public.content_revisions
  FOR SELECT USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));
CREATE POLICY "content_revisions_staff_insert" ON public.content_revisions
  FOR INSERT WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

-- ============================================================================
-- SUPABASE CLOUD STORAGE BUCKETS & POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'beibac-public-media',
  'beibac-public-media',
  true,
  10485760, -- 10 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4']
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'beibac-private-vault',
  'beibac-private-vault',
  false,
  26214400, -- 25 MB
  ARRAY[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Public Bucket: anyone can read; authorised staff can upload/update/delete
DROP POLICY IF EXISTS "public_media_read" ON storage.objects;
CREATE POLICY "public_media_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'beibac-public-media');

DROP POLICY IF EXISTS "public_media_staff_write" ON storage.objects;
CREATE POLICY "public_media_staff_write" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'beibac-public-media'
    AND public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[])
  );

DROP POLICY IF EXISTS "public_media_staff_delete" ON storage.objects;
CREATE POLICY "public_media_staff_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'beibac-public-media'
    AND public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );

-- Private Vault Bucket: NEVER public; strictly SUPER_ADMIN / ADMIN via signed URLs
DROP POLICY IF EXISTS "private_vault_admin_read" ON storage.objects;
CREATE POLICY "private_vault_admin_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'beibac-private-vault'
    AND public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );

DROP POLICY IF EXISTS "private_vault_admin_write" ON storage.objects;
CREATE POLICY "private_vault_admin_write" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'beibac-private-vault'
    AND public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );

DROP POLICY IF EXISTS "private_vault_admin_delete" ON storage.objects;
CREATE POLICY "private_vault_admin_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'beibac-private-vault'
    AND public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );
