-- ============================================================================
-- BEIBAC Migration 0004: Explicit Least-Privilege Grants & Audit Triggers
-- ============================================================================
-- Ensures PostgREST works reliably even when automatic default API grants
-- are disabled, while enforcing strict least-privilege separation between
-- `anon`, `authenticated`, and `service_role`.

-- 1. Schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 2. Function execution grants
GRANT EXECUTE ON FUNCTION public.is_publicly_visible(
  public.workflow_status,
  public.record_visibility,
  TIMESTAMPTZ,
  TIMESTAMPTZ
) TO anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role)
  TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.has_any_role(UUID, public.app_role[])
  TO authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.publish_scheduled_content()
  TO service_role;

-- 3. Revoke any default table grants from anon/PUBLIC on sensitive tables
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;

-- 4. Least-privilege grants for `anon` (Public visitors)
--    A. Read-only on publicly publishable tables (further enforced by RLS)
GRANT SELECT ON TABLE
  public.events,
  public.event_outcomes,
  public.event_collaborators,
  public.milestones,
  public.collections,
  public.products,
  public.product_features,
  public.product_images,
  public.articles,
  public.article_categories,
  public.albums,
  public.album_media,
  public.media_assets,
  public.impact_metrics,
  public.website_settings,
  public.homepage_sections,
  public.testimonials,
  public.team_members
TO anon;

--    B. Write-only (INSERT ONLY, NEVER SELECT/UPDATE/DELETE) on public form tables
GRANT INSERT ON TABLE
  public.enquiries,
  public.collaboration_requests,
  public.newsletter_subscribers,
  public.feedback
TO anon;

--    NOTE: `anon` intentionally has ZERO privileges on:
--    event_private_details, documents, document_folders, expenses, revenue_entries,
--    partners, contacts, suppliers, projects, project_members, project_tasks,
--    project_updates, profiles, user_roles, user_preferences, audit_logs,
--    activity_logs, content_revisions, notifications, event_participants, product_variants.

-- 5. Authenticated staff grants (strictly bounded by RLS policies per role)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Restrict authenticated from mutating audit_logs or content_revisions history
REVOKE UPDATE, DELETE ON TABLE public.audit_logs FROM authenticated;
REVOKE UPDATE, DELETE ON TABLE public.content_revisions FROM authenticated;

-- 6. Service role full operational access
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- 7. Attach updated_at triggers to core domain tables
DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_event_private_updated_at ON public.event_private_details;
CREATE TRIGGER trg_event_private_updated_at BEFORE UPDATE ON public.event_private_details
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_articles_updated_at ON public.articles;
CREATE TRIGGER trg_articles_updated_at BEFORE UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_enquiries_updated_at ON public.enquiries;
CREATE TRIGGER trg_enquiries_updated_at BEFORE UPDATE ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_collab_updated_at ON public.collaboration_requests;
CREATE TRIGGER trg_collab_updated_at BEFORE UPDATE ON public.collaboration_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_documents_updated_at ON public.documents;
CREATE TRIGGER trg_documents_updated_at BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_media_assets_updated_at ON public.media_assets;
CREATE TRIGGER trg_media_assets_updated_at BEFORE UPDATE ON public.media_assets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
