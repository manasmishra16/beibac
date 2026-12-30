-- ============================================================================
-- PHASE 8: BEIBAC GROWTH STUDIO
-- Social Media Management, Digital Marketing, Creative Studio, First-Party
-- Analytics, QR Campaigns, Digital Business Card, Press Coverage, Mentions
-- & Partnership Opportunity Discovery
-- ============================================================================
-- Strictly non-destructive, idempotent, RLS-enforced, least-privilege grants.

-- 1. Official Social Media Accounts (Public metadata only; NO tokens stored here)
CREATE TABLE IF NOT EXISTS public.social_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL CHECK (platform IN ('INSTAGRAM', 'LINKEDIN', 'FACEBOOK', 'WHATSAPP', 'YOUTUBE', 'X')),
  handle text NOT NULL,
  display_name text NOT NULL,
  profile_url text NOT NULL,
  avatar_url text,
  connection_status text NOT NULL DEFAULT 'NOT_CONNECTED'
    CHECK (connection_status IN (
      'NOT_CONNECTED', 'CONNECTED', 'PERMISSION_REQUIRED',
      'UNSUPPORTED', 'AWAITING_APPROVAL', 'SYNC_FAILED', 'TOKEN_EXPIRED'
    )),
  granted_scopes text[] NOT NULL DEFAULT '{}',
  available_capabilities text[] NOT NULL DEFAULT '{}',
  provider_account_id text,
  token_expires_at timestamptz,
  last_synced_at timestamptz,
  last_error text,
  follower_count integer, -- NULL when unavailable; never fabricated
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (platform, handle)
);

-- 2. Encrypted Server-Only OAuth Token Vault (NEVER accessible to browser roles)
CREATE TABLE IF NOT EXISTS public.social_account_tokens (
  account_id uuid PRIMARY KEY REFERENCES public.social_accounts(id) ON DELETE CASCADE,
  encrypted_access_token text NOT NULL,
  encrypted_refresh_token text,
  token_iv text NOT NULL,
  token_auth_tag text NOT NULL,
  token_type text DEFAULT 'Bearer',
  expires_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Digital Marketing Campaigns
CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  category text NOT NULL DEFAULT 'BRAND_AWARENESS'
    CHECK (category IN (
      'PRODUCT_LAUNCH', 'EXHIBITION_PROMOTION', 'BRAND_AWARENESS',
      'PARTNERSHIP_OUTREACH', 'SOCIAL_AWARENESS', 'SEASONAL_CAMPAIGN',
      'COMMUNITY_ENGAGEMENT', 'COLLECTION_PROMOTION'
    )),
  objective text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED')),
  start_date date,
  end_date date,
  target_audience text,
  budget_inr numeric(12,2), -- Restricted to SUPER_ADMIN / ADMIN in UI & API
  related_event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  related_product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  landing_url text,
  utm_campaign text,
  outcomes_summary text,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- Link Phase 5 expenses to marketing campaigns without double-counting
ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS campaign_id uuid REFERENCES public.marketing_campaigns(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_expenses_campaign_id ON public.expenses(campaign_id) WHERE campaign_id IS NOT NULL;

-- 4. Social Media Posts & Content Calendar
CREATE TABLE IF NOT EXISTS public.social_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  campaign_id uuid REFERENCES public.marketing_campaigns(id) ON DELETE SET NULL,
  source_entity_type text NOT NULL DEFAULT 'MANUAL'
    CHECK (source_entity_type IN ('MANUAL', 'EVENT', 'PROJECT', 'PRODUCT', 'MILESTONE', 'ARTICLE', 'COLLABORATION')),
  source_entity_id uuid,
  platforms text[] NOT NULL DEFAULT ARRAY['INSTAGRAM'],
  content_category text NOT NULL DEFAULT 'BRAND_STORY',
  status text NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN (
      'IDEA', 'DRAFT', 'IN_REVIEW', 'APPROVED', 'SCHEDULED',
      'PUBLISHING', 'PUBLISHED', 'FAILED', 'CANCELLED'
    )),
  scheduled_for timestamptz,
  approval_deadline timestamptz,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  caption_master text NOT NULL DEFAULT '',
  platform_variants jsonb NOT NULL DEFAULT '{}'::jsonb,
  hashtags text[] NOT NULL DEFAULT '{}',
  alt_text text NOT NULL DEFAULT '',
  cta_text text,
  destination_url text,
  utm_params jsonb NOT NULL DEFAULT '{}'::jsonb,
  media_urls text[] NOT NULL DEFAULT '{}',
  internal_notes text,
  published_urls jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_manual_publish boolean NOT NULL DEFAULT true,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  published_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_social_posts_scheduled ON public.social_posts(scheduled_for) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_social_posts_status ON public.social_posts(status) WHERE deleted_at IS NULL;

-- 5. Social Publication Jobs (Atomic Idempotent Queue)
CREATE TABLE IF NOT EXISTS public.social_publication_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.social_posts(id) ON DELETE CASCADE,
  account_id uuid REFERENCES public.social_accounts(id) ON DELETE SET NULL,
  platform text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'MANUAL_REMINDER'
    CHECK (status IN ('QUEUED', 'PROCESSING', 'PUBLISHED', 'FAILED', 'CANCELLED', 'MANUAL_REMINDER')),
  scheduled_for timestamptz,
  attempt_count integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 3,
  external_post_id text,
  external_post_url text,
  error_message text,
  executed_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Creative Design Studio Templates & Editable Projects
CREATE TABLE IF NOT EXISTS public.creative_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL,
  format_key text NOT NULL,
  width integer NOT NULL DEFAULT 1080,
  height integer NOT NULL DEFAULT 1080,
  canvas_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_system boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.creative_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  template_id uuid REFERENCES public.creative_templates(id) ON DELETE SET NULL,
  campaign_id uuid REFERENCES public.marketing_campaigns(id) ON DELETE SET NULL,
  format_key text NOT NULL DEFAULT 'IG_SQUARE',
  width integer NOT NULL DEFAULT 1080,
  height integer NOT NULL DEFAULT 1080,
  canvas_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  exported_url text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 7. Caption Templates & Hashtag Groups
CREATE TABLE IF NOT EXISTS public.caption_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  language text NOT NULL DEFAULT 'EN' CHECK (language IN ('EN', 'HI', 'HINGLISH')),
  tone text NOT NULL DEFAULT 'PROFESSIONAL',
  body text NOT NULL,
  is_system boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.hashtag_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  category text NOT NULL,
  platform text NOT NULL DEFAULT 'ALL',
  hashtags text[] NOT NULL DEFAULT '{}',
  source_label text NOT NULL DEFAULT 'CURATED_MANUAL',
  usage_count integer NOT NULL DEFAULT 0,
  campaign_id uuid REFERENCES public.marketing_campaigns(id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. QR Campaigns & Privacy-Safe Visit Events (/go/[code])
CREATE TABLE IF NOT EXISTS public.qr_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'EXHIBITION',
  destination_url text NOT NULL,
  campaign_id uuid REFERENCES public.marketing_campaigns(id) ON DELETE SET NULL,
  utm_source text DEFAULT 'qr',
  utm_medium text DEFAULT 'print',
  utm_campaign text,
  starts_at timestamptz,
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  visit_count integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.qr_visit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_campaign_id uuid NOT NULL REFERENCES public.qr_campaigns(id) ON DELETE CASCADE,
  visited_at timestamptz NOT NULL DEFAULT now(),
  device_category text NOT NULL DEFAULT 'UNKNOWN' CHECK (device_category IN ('MOBILE', 'TABLET', 'DESKTOP', 'UNKNOWN')),
  referrer_host text,
  is_test_traffic boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_qr_visit_events_campaign ON public.qr_visit_events(qr_campaign_id, visited_at DESC);

-- 9. Privacy-Conscious First-Party Website Analytics
CREATE TABLE IF NOT EXISTS public.website_analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL CHECK (event_type IN (
    'PAGE_VIEW', 'PRODUCT_VIEW', 'COLLECTION_VIEW', 'GALLERY_VIEW',
    'JOURNAL_READ', 'CONTACT_SUBMIT', 'COLLAB_SUBMIT', 'LINK_HUB_CLICK',
    'PORTFOLIO_DOWNLOAD', 'QR_VISIT', 'CTA_CLICK', 'CARD_VIEW', 'VCARD_DOWNLOAD'
  )),
  path text NOT NULL,
  entity_slug text,
  referrer_host text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  device_category text NOT NULL DEFAULT 'UNKNOWN' CHECK (device_category IN ('MOBILE', 'TABLET', 'DESKTOP', 'UNKNOWN')),
  session_hash text, -- Non-PII daily rotating hash for estimated unique visits
  is_test_traffic boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_web_analytics_created ON public.website_analytics_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_web_analytics_type_path ON public.website_analytics_events(event_type, path);

-- 10. Public Digital Business Cards (/card)
CREATE TABLE IF NOT EXISTS public.digital_business_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  display_name text NOT NULL,
  display_name_hi text,
  designation text NOT NULL,
  designation_hi text,
  brand_intro text NOT NULL,
  brand_intro_hi text,
  official_email text,
  official_phone text,
  whatsapp_number text,
  website_url text,
  instagram_url text,
  linkedin_url text,
  location_label text DEFAULT 'New Delhi, India',
  directions_url text,
  avatar_url text,
  is_primary boolean NOT NULL DEFAULT false,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 11. News & Media Coverage Archive (/press)
CREATE TABLE IF NOT EXISTS public.press_coverage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  publication_name text NOT NULL,
  headline text NOT NULL,
  slug text NOT NULL UNIQUE,
  publication_date date,
  source_url text NOT NULL,
  thumbnail_url text,
  summary text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'DIGITAL_NEWS'
    CHECK (category IN (
      'NEWSPAPER', 'DIGITAL_NEWS', 'INTERVIEW', 'PODCAST',
      'TELEVISION', 'AWARD', 'RECOGNITION', 'INSTITUTIONAL_MENTION', 'OTHER'
    )),
  related_event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  related_product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  verification_status text NOT NULL DEFAULT 'UNVERIFIED' CHECK (verification_status IN ('UNVERIFIED', 'VERIFIED')),
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  show_on_homepage boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 12. Brand Mention Tracker
CREATE TABLE IF NOT EXISTS public.brand_mentions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL,
  source_url text NOT NULL,
  mention_date date,
  organisation text,
  category text NOT NULL DEFAULT 'COMMUNITY',
  description text NOT NULL DEFAULT '',
  follow_up_status text NOT NULL DEFAULT 'NEW' CHECK (follow_up_status IN ('NEW', 'REVIEWED', 'RESPONDED', 'ARCHIVED')),
  related_campaign_id uuid REFERENCES public.marketing_campaigns(id) ON DELETE SET NULL,
  response_notes text,
  is_verified boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- 13. Partnership Opportunity Discovery
CREATE TABLE IF NOT EXISTS public.growth_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation text NOT NULL,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'NGO'
    CHECK (category IN (
      'NGO', 'HOSPITAL', 'REHAB_CENTRE', 'CORPORATE_CSR', 'EXHIBITION',
      'FASHION_INSTITUTION', 'GOVERNMENT_INITIATIVE', 'STARTUP_COMPETITION',
      'SPONSORSHIP', 'MEDIA', 'GRANT'
    )),
  official_source_url text,
  location text,
  eligibility text,
  deadline date,
  application_requirements text,
  opportunity_value_inr numeric(12,2),
  internal_notes text,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  follow_up_date date,
  application_status text NOT NULL DEFAULT 'DISCOVERED'
    CHECK (application_status IN (
      'DISCOVERED', 'RESEARCHING', 'PREPARING', 'SUBMITTED',
      'SHORTLISTED', 'AWARDED', 'DECLINED', 'EXPIRED'
    )),
  converted_partner_id uuid REFERENCES public.partners(id) ON DELETE SET NULL,
  converted_project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY ON ALL NEW TABLES
-- ============================================================================
ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_account_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_publication_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creative_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creative_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.caption_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hashtag_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_visit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_business_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.press_coverage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_mentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_opportunities ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

-- social_account_tokens: ZERO access for anon & authenticated (service_role only!)
REVOKE ALL ON TABLE public.social_account_tokens FROM anon, authenticated;

-- Staff read policies & Admin/Editor write policies
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'social_accounts', 'marketing_campaigns', 'social_posts',
    'social_publication_jobs', 'creative_templates', 'creative_projects',
    'caption_templates', 'hashtag_groups', 'qr_campaigns',
    'qr_visit_events', 'website_analytics_events',
    'brand_mentions', 'growth_opportunities'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "staff_read_%s" ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "staff_read_%s" ON public.%I FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY[''SUPER_ADMIN'',''ADMIN'',''EDITOR'',''TEAM_MEMBER'',''VIEWER'']::public.app_role[]))',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Admin-only management for sensitive growth config, accounts, campaigns, jobs, opportunities
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'social_accounts', 'marketing_campaigns', 'social_publication_jobs',
    'qr_campaigns', 'brand_mentions', 'growth_opportunities'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "admin_manage_%s" ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "admin_manage_%s" ON public.%I FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY[''SUPER_ADMIN'',''ADMIN'']::public.app_role[])) WITH CHECK (public.has_any_role(auth.uid(), ARRAY[''SUPER_ADMIN'',''ADMIN'']::public.app_role[]))',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Editors + Admins can manage drafts, creatives, captions, hashtags
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'social_posts', 'creative_templates', 'creative_projects',
    'caption_templates', 'hashtag_groups'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "editor_manage_%s" ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "editor_manage_%s" ON public.%I FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY[''SUPER_ADMIN'',''ADMIN'',''EDITOR'']::public.app_role[])) WITH CHECK (public.has_any_role(auth.uid(), ARRAY[''SUPER_ADMIN'',''ADMIN'',''EDITOR'']::public.app_role[]))',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Public-readable published digital_business_cards & press_coverage
DROP POLICY IF EXISTS "public_read_cards" ON public.digital_business_cards;
CREATE POLICY "public_read_cards" ON public.digital_business_cards
  FOR SELECT TO anon, authenticated
  USING (
    (workflow_status = 'PUBLISHED' AND visibility = 'PUBLIC' AND deleted_at IS NULL)
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );

DROP POLICY IF EXISTS "admin_manage_cards" ON public.digital_business_cards;
CREATE POLICY "admin_manage_cards" ON public.digital_business_cards
  FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

DROP POLICY IF EXISTS "public_read_press" ON public.press_coverage;
CREATE POLICY "public_read_press" ON public.press_coverage
  FOR SELECT TO anon, authenticated
  USING (
    (workflow_status = 'PUBLISHED' AND visibility = 'PUBLIC' AND deleted_at IS NULL)
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[])
  );

DROP POLICY IF EXISTS "admin_manage_press" ON public.press_coverage;
CREATE POLICY "admin_manage_press" ON public.press_coverage
  FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR']::public.app_role[]));

-- Explicit Least-Privilege Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.social_accounts,
  public.marketing_campaigns,
  public.social_posts,
  public.social_publication_jobs,
  public.creative_templates,
  public.creative_projects,
  public.caption_templates,
  public.hashtag_groups,
  public.qr_campaigns,
  public.qr_visit_events,
  public.website_analytics_events,
  public.digital_business_cards,
  public.press_coverage,
  public.brand_mentions,
  public.growth_opportunities
TO authenticated;

GRANT SELECT ON public.digital_business_cards, public.press_coverage TO anon;

-- ============================================================================
-- IDEMPOTENT SEEDING: VERIFIED BEIBAC ACCOUNTS, PRIMARY CARD, 12 TEMPLATES,
-- CURATED CAPTION TEMPLATES & HASHTAG GROUPS (ZERO FABRICATED METRICS)
-- ============================================================================

INSERT INTO public.social_accounts (
  platform, handle, display_name, profile_url, connection_status,
  available_capabilities, metadata
) VALUES
(
  'INSTAGRAM', 'beibac.in', 'BEIBAC Official', 'https://www.instagram.com/beibac.in/',
  'NOT_CONNECTED',
  ARRAY['MANUAL_PUBLISH', 'CONTENT_PLANNING', 'MEDIA_EXPORT'],
  '{"requires_meta_app_review": true, "account_type_required": "Instagram Business or Creator linked to Facebook Page", "official_docs": "https://developers.facebook.com/docs/instagram-platform"}'::jsonb
),
(
  'LINKEDIN', 'beibac', 'BEIBAC', 'https://www.linkedin.com/company/beibac/',
  'NOT_CONNECTED',
  ARRAY['MANUAL_PUBLISH', 'CONTENT_PLANNING', 'MEDIA_EXPORT'],
  '{"requires_linkedin_app": true, "scopes_required": ["w_organization_social", "r_organization_social", "rw_organization_admin"], "official_docs": "https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api"}'::jsonb
)
ON CONFLICT (platform, handle) DO NOTHING;

-- Primary BEIBAC Official Digital Business Card (Verified public links only; no fabricated phone/email)
INSERT INTO public.digital_business_cards (
  slug, display_name, display_name_hi, designation, designation_hi,
  brand_intro, brand_intro_hi, website_url, instagram_url, linkedin_url,
  location_label, is_primary, workflow_status, visibility
) VALUES (
  'beibac-official',
  'BEIBAC',
  'बीबैक (BEIBAC)',
  'Brand Embraces Inner Beauty & Confidence',
  'आंतरिक सौंदर्य और आत्मविश्वास को समर्पित ब्रांड',
  'Indian adaptive clothing and inclusive fashion brand established in 2025 in New Delhi — crafted with empathy for accessibility, independence, and dignity.',
  '2025 में नई दिल्ली में स्थापित भारतीय एडेप्टिव क्लोदिंग और समावेशी फैशन ब्रांड — सुगमता, स्वतंत्रता और गरिमा के लिए संवेदनशीलता से निर्मित।',
  'https://beibac.in',
  'https://www.instagram.com/beibac.in/',
  'https://www.linkedin.com/company/beibac/',
  'New Delhi, India',
  true,
  'PUBLISHED',
  'PUBLIC'
)
ON CONFLICT (slug) DO NOTHING;

-- 12 Original Editable BEIBAC Creative Templates
INSERT INTO public.creative_templates (slug, name, category, format_key, width, height, is_system, canvas_data) VALUES
('ig-square-editorial', 'Editorial Collection Square', 'PRODUCT_LAUNCH', 'IG_SQUARE', 1080, 1080, true, '{"bg":"#FAF7F2","accent":"#682D40","gold":"#C6A66B","kicker":"BEIBAC · ADAPTIVE FASHION","headline":"Fashion That Adapts To You.","subtext":"Designed for independence. Crafted with empathy in New Delhi.","footer":"beibac.in · @beibac.in"}'::jsonb),
('ig-portrait-product', 'Freedom Flex Denim Portrait', 'PRODUCT_LAUNCH', 'IG_PORTRAIT', 1080, 1350, true, '{"bg":"#682D40","accent":"#FAF7F2","gold":"#C6A66B","kicker":"SIGNATURE SHOWCASE","headline":"Freedom Flex Denim","subtext":"Dual-side access zippers · Assistive pull loops · Flexible waistband","footer":"BEIBAC · New Delhi"}'::jsonb),
('ig-story-showcase', 'Vertical Story Spotlight', 'AWARENESS', 'IG_STORY', 1080, 1920, true, '{"bg":"#1B1719","accent":"#FAF7F2","gold":"#C6A66B","kicker":"INCLUSIVE DESIGN","headline":"Dignity In Every Stitch.","subtext":"Swipe up or visit our Link Hub to explore adaptive collections.","footer":"@beibac.in"}'::jsonb),
('reel-cover-atelier', 'Atelier Craft Reel Cover', 'BEHIND_THE_SCENES', 'REEL_COVER', 1080, 1920, true, '{"bg":"#682D40","accent":"#FAF7F2","gold":"#C6A66B","kicker":"ATELIER JOURNAL","headline":"Handcrafted For Independence","subtext":"Inside the BEIBAC New Delhi Studio","footer":"BEIBAC"}'::jsonb),
('linkedin-announcement', 'LinkedIn Brand Milestone', 'MILESTONE', 'LINKEDIN_POST', 1200, 627, true, '{"bg":"#FAF7F2","accent":"#682D40","gold":"#C6A66B","kicker":"OFFICIAL ANNOUNCEMENT","headline":"Advancing Inclusive Fashion In India","subtext":"Partnering with institutions, NGOs, and designers for accessible everyday wear.","footer":"linkedin.com/company/beibac"}'::jsonb),
('exhibition-invitation', 'Exhibition Official Invite', 'EXHIBITION', 'IG_PORTRAIT', 1080, 1350, true, '{"bg":"#FAF7F2","accent":"#682D40","gold":"#C6A66B","kicker":"YOU ARE INVITED","headline":"Experience BEIBAC Live","subtext":"Visit our showcase stall to feel adaptive fabrics and handmade craft firsthand.","footer":"New Delhi · Details in caption"}'::jsonb),
('partnership-announcement', 'Partnership Collaboration Card', 'PARTNERSHIP', 'LINKEDIN_POST', 1200, 627, true, '{"bg":"#242424","accent":"#FAF7F2","gold":"#C6A66B","kicker":"COLLABORATION","headline":"Making Fashion More Inclusive, Together.","subtext":"BEIBAC × Community & Institutional Partners","footer":"beibac.in/collaborations"}'::jsonb),
('achievement-card', 'Milestone & Recognition Card', 'ACHIEVEMENT', 'IG_SQUARE', 1080, 1080, true, '{"bg":"#682D40","accent":"#FAF7F2","gold":"#C6A66B","kicker":"BEIBAC JOURNEY","headline":"A Proud Milestone","subtext":"Celebrating community participation, awareness, and adaptive design.","footer":"Established 2025 · New Delhi"}'::jsonb),
('testimonial-card', 'Community Voice Card', 'TESTIMONIAL', 'IG_SQUARE', 1080, 1080, true, '{"bg":"#FAF7F2","accent":"#682D40","gold":"#81947D","kicker":"COMMUNITY REFLECTION","headline":"Comfort Meets Confidence","subtext":"Add an approved community quote before exporting.","footer":"BEIBAC · Brand Embraces Inner Beauty & Confidence"}'::jsonb),
('awareness-hindi', 'Hindi Inclusive Awareness Card', 'AWARENESS', 'IG_SQUARE', 1080, 1080, true, '{"bg":"#FAF7F2","accent":"#682D40","gold":"#C6A66B","kicker":"बीबैक · समावेशी फैशन","headline":"फैशन जो आपके अनुकूल हो।","subtext":"स्वतंत्रता के लिए डिज़ाइन। संवेदनशीलता से निर्मित। सबके लिए।","footer":"beibac.in · नई दिल्ली"}'::jsonb),
('thank-you-post', 'Exhibition Thank-You Card', 'THANK_YOU', 'IG_SQUARE', 1080, 1080, true, '{"bg":"#3B5538","accent":"#FAF7F2","gold":"#C6A66B","kicker":"WITH GRATITUDE","headline":"Thank You For Joining Us.","subtext":"Every conversation strengthens India''s inclusive fashion movement.","footer":"BEIBAC · @beibac.in"}'::jsonb),
('event-recap-poster', 'Event Recap Digital Poster', 'EVENT_RECAP', 'IG_PORTRAIT', 1080, 1350, true, '{"bg":"#FAF7F2","accent":"#682D40","gold":"#C6A66B","kicker":"EVENT RECAP","headline":"Highlights From Our Showcase","subtext":"Adaptive silhouettes, meaningful dialogues, and handmade craftsmanship.","footer":"Explore full journey at beibac.in/journey"}'::jsonb)
ON CONFLICT (slug) DO NOTHING;

-- Curated Caption Templates (English, Hindi, Hinglish)
INSERT INTO public.caption_templates (title, category, language, tone, body, is_system) VALUES
('Adaptive Fashion Philosophy (EN)', 'ADAPTIVE_FASHION', 'EN', 'INSPIRATIONAL', 'Clothing should adapt to the wearer — never the other way around. At BEIBAC, every silhouette is thoughtfully crafted in New Delhi for dignity, comfort, and independent dressing.\n\nExplore our collections at beibac.in/collections.', true),
('समावेशी फैशन परिचय (HI)', 'ADAPTIVE_FASHION', 'HI', 'EMOTIONAL', 'फैशन वही है जो आपको स्वतंत्रता और आत्मविश्वास दे। बीबैक (BEIBAC) में हम संवेदनशीलता और हस्तशिल्प के साथ ऐसे परिधान बनाते हैं जो हर व्यक्ति के लिए सुगम और सम्मानजनक हों।\n\nअधिक जानें: beibac.in', true),
('Exhibition Announcement (Hinglish)', 'EXHIBITIONS', 'HINGLISH', 'COMMUNITY_FOCUSED', 'Namaste New Delhi! Hum aapke saath apna adaptive fashion showcase share karne ke liye excited hain. Aaiye, BEIBAC ke Freedom Flex Denim aur handmade accessories ko kareeb se dekhiye.\n\nMilte hain exhibition par!', true),
('Freedom Flex Denim Highlight (EN)', 'PRODUCT_LAUNCH', 'EN', 'INFORMATIVE', 'Introducing Freedom Flex Denim — engineered with dual-side access zippers, assistive pull loops, and a flexible waistband for effortless everyday dressing without compromising timeless style.', true),
('Institutional Partnership Outreach (EN)', 'PARTNERSHIPS', 'EN', 'CORPORATE', 'Let''s make fashion more inclusive, together. BEIBAC collaborates with NGOs, rehabilitation centres, hospitals, educational institutions, and CSR teams to expand accessible clothing awareness across India.', true)
ON CONFLICT DO NOTHING;

-- Curated Manual Hashtag Groups (Explicitly labelled CURATED_MANUAL)
INSERT INTO public.hashtag_groups (name, category, platform, hashtags, source_label) VALUES
('BEIBAC Core Brand', 'BRAND', 'ALL', ARRAY['#BEIBAC', '#AdaptiveFashionIndia', '#InclusiveFashionIndia', '#FashionForEveryone', '#AccessibleClothing'], 'CURATED_MANUAL'),
('Freedom Flex Denim', 'PRODUCT', 'INSTAGRAM', ARRAY['#FreedomFlexDenim', '#AdaptiveDenim', '#IndependentDressing', '#InclusiveDesign', '#MadeInIndia'], 'CURATED_MANUAL'),
('Exhibitions & Community', 'EXHIBITION', 'ALL', ARRAY['#InclusiveIndia', '#DisabilityInclusion', '#SocialImpactIndia', '#NewDelhiFashion', '#CraftedWithEmpathy'], 'CURATED_MANUAL'),
('LinkedIn CSR & Partnerships', 'PARTNERSHIP', 'LINKEDIN', ARRAY['#InclusiveDesign', '#SocialEnterpriseIndia', '#CSRIndia', '#AccessibilityMatters', '#AdaptiveApparel'], 'CURATED_MANUAL')
ON CONFLICT (name) DO NOTHING;
