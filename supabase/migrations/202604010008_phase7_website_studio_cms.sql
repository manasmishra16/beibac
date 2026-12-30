-- ============================================================================
-- PHASE 7 — BEIBAC WEBSITE STUDIO (NO-CODE CMS, VISUAL EDITOR, BILINGUAL EN/HI,
-- CAMPAIGNS, PUBLIC TEAM, LINK HUB, SEO REDIRECTS & DIGITAL PRESS KIT)
-- Non-destructive migration reusing existing tables and RBAC helpers.
-- ============================================================================

-- 1. Extend homepage_sections for Draft/Published separation & Optimistic Concurrency
ALTER TABLE public.homepage_sections
  ADD COLUMN IF NOT EXISTS draft_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS published_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS is_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

-- Seed default homepage sections idempotently if missing
INSERT INTO public.homepage_sections (section_key, title, sort_order, workflow_status, visibility, is_enabled, draft_content, published_content)
VALUES
  ('hero', 'Hero Editorial', 1, 'PUBLISHED', 'PUBLIC', true,
   '{"heading":"Fashion That Adapts To You.","subheading":"Designed for independence. Crafted with empathy. Made for everyone.","primaryCtaLabel":"Explore Collections","primaryCtaHref":"/collections","secondaryCtaLabel":"Discover Our Story","secondaryCtaHref":"/about","imageUrl":"/images/hero-editorial.jpg","focalPoint":"50% 30%","overlayOpacity":45,"alignment":"left"}'::jsonb,
   '{"heading":"Fashion That Adapts To You.","subheading":"Designed for independence. Crafted with empathy. Made for everyone.","primaryCtaLabel":"Explore Collections","primaryCtaHref":"/collections","secondaryCtaLabel":"Discover Our Story","secondaryCtaHref":"/about","imageUrl":"/images/hero-editorial.jpg","focalPoint":"50% 30%","overlayOpacity":45,"alignment":"left"}'::jsonb),
  ('philosophy', 'Brand Philosophy', 2, 'PUBLISHED', 'PUBLIC', true,
   '{"heading":"Four Pillars of Dignified Dressing","values":["Inclusivity","Independence","Comfort","Confidence"],"intro":"BEIBAC — Brand Embraces Inner Beauty & Confidence — crafts adaptive Indian fashion from New Delhi."}'::jsonb,
   '{"heading":"Four Pillars of Dignified Dressing","values":["Inclusivity","Independence","Comfort","Confidence"],"intro":"BEIBAC — Brand Embraces Inner Beauty & Confidence — crafts adaptive Indian fashion from New Delhi."}'::jsonb),
  ('collections', 'Featured Collections', 3, 'PUBLISHED', 'PUBLIC', true,
   '{"heading":"Curated Adaptive Capsules","mode":"auto","subtitle":"Adaptive Clothing, Freedom Flex Denim, Handmade Accessories, and Inclusive Everyday Fashion."}'::jsonb,
   '{"heading":"Curated Adaptive Capsules","mode":"auto","subtitle":"Adaptive Clothing, Freedom Flex Denim, Handmade Accessories, and Inclusive Everyday Fashion."}'::jsonb),
  ('journey', 'Our Journey', 4, 'PUBLISHED', 'PUBLIC', true,
   '{"heading":"The Golden Thread","subtitle":"Verified milestones from BEIBAC New Delhi since 2025."}'::jsonb,
   '{"heading":"The Golden Thread","subtitle":"Verified milestones from BEIBAC New Delhi since 2025."}'::jsonb),
  ('events', 'Upcoming Events', 5, 'PUBLISHED', 'PUBLIC', true,
   '{"heading":"Exhibitions & Gatherings","emptyMessage":"New exhibitions and workshops are announced here once confirmed."}'::jsonb,
   '{"heading":"Exhibitions & Gatherings","emptyMessage":"New exhibitions and workshops are announced here once confirmed."}'::jsonb),
  ('impact', 'Social Impact', 6, 'PUBLISHED', 'PUBLIC', true,
   '{"heading":"Measured With Honesty","subtitle":"Verified impact dimensions across India."}'::jsonb,
   '{"heading":"Measured With Honesty","subtitle":"Verified impact dimensions across India."}'::jsonb),
  ('gallery', 'BEIBAC Moments', 7, 'PUBLISHED', 'PUBLIC', true,
   '{"heading":"Atelier & Exhibition Moments"}'::jsonb,
   '{"heading":"Atelier & Exhibition Moments"}'::jsonb),
  ('collaboration', 'Collaboration Invitation', 8, 'PUBLISHED', 'PUBLIC', true,
   '{"heading":"Let''s Make Fashion More Inclusive, Together.","ctaLabel":"Partner With BEIBAC","ctaHref":"/collaborations"}'::jsonb,
   '{"heading":"Let''s Make Fashion More Inclusive, Together.","ctaLabel":"Partner With BEIBAC","ctaHref":"/collaborations"}'::jsonb)
ON CONFLICT (section_key) DO NOTHING;

-- 2. Extend milestones, testimonials, impact_metrics, media_assets
ALTER TABLE public.milestones
  ADD COLUMN IF NOT EXISTS challenges TEXT,
  ADD COLUMN IF NOT EXISTS outcomes TEXT,
  ADD COLUMN IF NOT EXISTS participating_orgs TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS press_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS show_in_homepage BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_in_impact BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS show_in_press_kit BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_in_annual_report BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_in_partner_portfolio BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.testimonials
  ADD COLUMN IF NOT EXISTS author_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_anonymized BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.impact_metrics
  ADD COLUMN IF NOT EXISTS measurement_period TEXT,
  ADD COLUMN IF NOT EXISTS location TEXT DEFAULT 'New Delhi',
  ADD COLUMN IF NOT EXISTS data_source TEXT,
  ADD COLUMN IF NOT EXISTS supporting_evidence TEXT,
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.media_assets
  ADD COLUMN IF NOT EXISTS focal_x INTEGER NOT NULL DEFAULT 50 CHECK (focal_x BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS focal_y INTEGER NOT NULL DEFAULT 50 CHECK (focal_y BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS photographer_credit TEXT,
  ADD COLUMN IF NOT EXISTS copyright_info TEXT,
  ADD COLUMN IF NOT EXISTS consent_verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS mobile_variant_url TEXT,
  ADD COLUMN IF NOT EXISTS usage_refs TEXT[] NOT NULL DEFAULT '{}';

-- 3. CMS Pages (Drag-and-Drop Page Builder with Draft/Published + Concurrency Version)
CREATE TABLE IF NOT EXISTS public.cms_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Editorial',
  cover_image_url TEXT,
  draft_blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
  published_blocks JSONB NOT NULL DEFAULT '[]'::jsonb,
  version INTEGER NOT NULL DEFAULT 1,
  seo_title TEXT,
  seo_description TEXT,
  og_image_url TEXT,
  no_index BOOLEAN NOT NULL DEFAULT false,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  scheduled_publish_at TIMESTAMPTZ,
  published_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 4. Saved Section Templates
CREATE TABLE IF NOT EXISTS public.cms_section_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  block_type TEXT NOT NULL,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 5. Navigation & Footer Manager
CREATE TABLE IF NOT EXISTS public.cms_navigation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_location TEXT NOT NULL DEFAULT 'HEADER' CHECK (menu_location IN ('HEADER', 'FOOTER')),
  label TEXT NOT NULL,
  label_hi TEXT,
  href TEXT NOT NULL,
  parent_id UUID REFERENCES public.cms_navigation_items(id) ON DELETE CASCADE,
  is_external BOOLEAN NOT NULL DEFAULT false,
  show_on_mobile BOOLEAN NOT NULL DEFAULT true,
  is_cta BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Seed default navigation items idempotently
INSERT INTO public.cms_navigation_items (menu_location, label, label_hi, href, sort_order, is_enabled)
SELECT * FROM (VALUES
  ('HEADER', 'Home', 'होम', '/', 1, true),
  ('HEADER', 'Our Story', 'हमारी कहानी', '/about', 2, true),
  ('HEADER', 'Collections', 'संग्रह', '/collections', 3, true),
  ('HEADER', 'Our Journey', 'हमारी यात्रा', '/journey', 4, true),
  ('HEADER', 'Events', 'कार्यक्रम', '/events', 5, true),
  ('HEADER', 'Impact', 'प्रभाव', '/impact', 6, true),
  ('HEADER', 'Contact', 'संपर्क', '/contact', 7, true)
) AS v(loc, lbl, lbl_hi, href, ord, en)
WHERE NOT EXISTS (SELECT 1 FROM public.cms_navigation_items WHERE menu_location = 'HEADER');

-- 6. Announcements & Campaigns (Scheduled Start / Expiry)
CREATE TABLE IF NOT EXISTS public.cms_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  title_hi TEXT,
  description TEXT NOT NULL DEFAULT '',
  campaign_type TEXT NOT NULL DEFAULT 'IMPORTANT_NOTICE'
    CHECK (campaign_type IN (
      'UPCOMING_EXHIBITION', 'PRODUCT_LAUNCH', 'NEW_COLLECTION', 'WORKSHOP',
      'COLLABORATION', 'AWARENESS_CAMPAIGN', 'REGISTRATION', 'IMPORTANT_NOTICE'
    )),
  placement TEXT NOT NULL DEFAULT 'TOP_BAR'
    CHECK (placement IN ('TOP_BAR', 'HOMEPAGE_FEATURE', 'HOMEPAGE_BANNER', 'PAGE_BANNER', 'DISMISSIBLE_NOTICE', 'LANDING_PAGE')),
  cover_image_url TEXT,
  cta_label TEXT,
  target_url TEXT,
  start_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  end_at TIMESTAMPTZ,
  priority INTEGER NOT NULL DEFAULT 10,
  target_pages TEXT[] NOT NULL DEFAULT '{/}',
  show_countdown BOOLEAN NOT NULL DEFAULT false,
  dismissible BOOLEAN NOT NULL DEFAULT true,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 7. Public Team & Founder Profiles (Strictly isolated from private admin profiles)
CREATE TABLE IF NOT EXISTS public.public_team_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'CORE_TEAM' CHECK (category IN ('FOUNDER', 'CORE_TEAM', 'ADVISOR', 'CONTRIBUTOR')),
  photo_url TEXT,
  biography TEXT NOT NULL DEFAULT '',
  personal_message TEXT,
  role_in_beibac TEXT,
  experience TEXT,
  social_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  publication_consent BOOLEAN NOT NULL DEFAULT false,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 8. Bilingual Translations (English -> Hindi Devanagari)
CREATE TABLE IF NOT EXISTS public.cms_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL,
  entity_key TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'hi' CHECK (locale IN ('hi', 'en')),
  fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE(entity_type, entity_key, locale)
);

-- 9. Digital Link Hub (/links — Official Instagram Bio Page)
CREATE TABLE IF NOT EXISTS public.cms_link_hub_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  title_hi TEXT,
  subtitle TEXT,
  url TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Featured',
  thumbnail_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  sort_order INTEGER NOT NULL DEFAULT 0,
  click_count BIGINT NOT NULL DEFAULT 0 CHECK (click_count >= 0),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Seed default Link Hub links idempotently
INSERT INTO public.cms_link_hub_items (title, title_hi, subtitle, url, category, is_featured, sort_order)
SELECT * FROM (VALUES
  ('Explore Adaptive Collections', 'एडाप्टिव संग्रह देखें', 'Freedom Flex Denim & inclusive Indian craftsmanship', '/collections', 'Collections', true, 1),
  ('Our Story & Philosophy', 'हमारी कहानी', 'Brand Embraces Inner Beauty & Confidence — Est. 2025, New Delhi', '/about', 'Brand', false, 2),
  ('Upcoming & Past Exhibitions', 'प्रदर्शनियाँ और कार्यक्रम', 'UDAAN, Thrive Inclusion Summit, Shiksha Samvad & more', '/events', 'Events', false, 3),
  ('Collaborate With BEIBAC', 'BEIBAC के साथ जुड़ें', 'NGOs, hospitals, CSR teams, designers & institutions', '/collaborations', 'Partnerships', false, 4),
  ('Follow @beibac.in on Instagram', 'इंस्टाग्राम पर फॉलो करें', 'Official BEIBAC updates & atelier stories', 'https://www.instagram.com/beibac.in/', 'Social', false, 5),
  ('BEIBAC on LinkedIn', 'लिंक्डइन पर BEIBAC', 'Official brand milestones & partnerships', 'https://www.linkedin.com/company/beibac/', 'Social', false, 6),
  ('Contact BEIBAC', 'संपर्क करें', 'Product enquiries, media & feedback', '/contact', 'Contact', false, 7)
) AS v(t, th, sub, u, cat, feat, ord)
WHERE NOT EXISTS (SELECT 1 FROM public.cms_link_hub_items);

-- Privacy-conscious aggregated click counter (no PII, no IP storage)
CREATE OR REPLACE FUNCTION public.increment_link_hub_click(p_link_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.cms_link_hub_items
  SET click_count = click_count + 1
  WHERE id = p_link_id AND is_enabled = true;
END;
$$;

-- 10. Permanent Redirects (Protects distributed product QR URLs on slug changes)
CREATE TABLE IF NOT EXISTS public.cms_redirects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_path TEXT NOT NULL UNIQUE,
  destination_path TEXT NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 308 CHECK (status_code IN (301, 302, 307, 308)),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 11. Digital Press Kit & Brand Portfolio Presets
CREATE TABLE IF NOT EXISTS public.cms_press_kit_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  document_type TEXT NOT NULL DEFAULT 'BRAND_PORTFOLIO',
  style_preset TEXT NOT NULL DEFAULT 'LUXURY_EDITORIAL'
    CHECK (style_preset IN ('LUXURY_EDITORIAL', 'MINIMAL_CORPORATE', 'SOCIAL_IMPACT')),
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi', 'bilingual')),
  selected_sections TEXT[] NOT NULL DEFAULT '{}',
  cover_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Seed Brand Identity defaults inside website_settings idempotently
INSERT INTO public.website_settings (setting_key, setting_value, is_public)
VALUES
  ('brand_identity', '{
    "brandName": "BEIBAC",
    "brandMeaning": "Brand Embraces Inner Beauty & Confidence",
    "tagline": "Fashion That Adapts To You.",
    "city": "New Delhi, India",
    "establishedYear": "2025",
    "palette": {
      "burgundy": "#682D40",
      "ivory": "#FAF7F2",
      "gold": "#C6A66B",
      "sage": "#81947D",
      "charcoal": "#242424"
    },
    "typography": "Playfair Display + Inter",
    "instagramUrl": "https://www.instagram.com/beibac.in/",
    "linkedinUrl": "https://www.linkedin.com/company/beibac/"
  }'::jsonb, true),
  ('footer_config', '{
    "description": "Indian adaptive clothing and inclusive fashion studio based in New Delhi, crafted for independence, dignity, and comfort.",
    "copyright": "© 2025–2026 BEIBAC — Brand Embraces Inner Beauty & Confidence. All rights reserved.",
    "newsletterHeading": "Stay Connected With BEIBAC",
    "newsletterSubtext": "Receive updates on new adaptive capsules, exhibitions, and inclusive fashion initiatives."
  }'::jsonb, true)
ON CONFLICT (setting_key) DO NOTHING;

-- ============================================================================
-- STRICT ROW LEVEL SECURITY & LEAST-PRIVILEGE GRANTS
-- ============================================================================

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'cms_pages',
    'cms_section_templates',
    'cms_navigation_items',
    'cms_campaigns',
    'public_team_profiles',
    'cms_translations',
    'cms_link_hub_items',
    'cms_redirects',
    'cms_press_kit_configs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated', tbl);
    EXECUTE format('GRANT ALL ON TABLE public.%I TO service_role', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "phase7_admin_full_%s" ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "phase7_admin_full_%s" ON public.%I FOR ALL USING (public.has_any_role(auth.uid(), ARRAY[''SUPER_ADMIN'',''ADMIN'']::public.app_role[])) WITH CHECK (public.has_any_role(auth.uid(), ARRAY[''SUPER_ADMIN'',''ADMIN'']::public.app_role[]))',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Editors can read & draft pages/campaigns/translations (cannot publish directly; API also enforces!)
CREATE POLICY "phase7_editor_read_pages" ON public.cms_pages
  FOR SELECT USING (public.has_any_role(auth.uid(), ARRAY['EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[]));

CREATE POLICY "phase7_editor_draft_pages" ON public.cms_pages
  FOR UPDATE USING (public.has_any_role(auth.uid(), ARRAY['EDITOR']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['EDITOR']::public.app_role[]) AND workflow_status IN ('DRAFT', 'IN_REVIEW'));

-- Public anonymous read allowlists (ONLY published + public + active time window!)
GRANT SELECT ON TABLE
  public.cms_pages,
  public.cms_navigation_items,
  public.cms_campaigns,
  public.public_team_profiles,
  public.cms_translations,
  public.cms_link_hub_items,
  public.cms_redirects
TO anon;

CREATE POLICY "phase7_public_pages" ON public.cms_pages
  FOR SELECT TO anon USING (
    deleted_at IS NULL AND workflow_status = 'PUBLISHED' AND visibility = 'PUBLIC'
    AND (scheduled_publish_at IS NULL OR scheduled_publish_at <= timezone('utc', now()))
  );

CREATE POLICY "phase7_public_nav" ON public.cms_navigation_items
  FOR SELECT TO anon USING (is_enabled = true);

CREATE POLICY "phase7_public_campaigns" ON public.cms_campaigns
  FOR SELECT TO anon USING (
    deleted_at IS NULL AND workflow_status = 'PUBLISHED' AND visibility = 'PUBLIC'
    AND start_at <= timezone('utc', now())
    AND (end_at IS NULL OR end_at >= timezone('utc', now()))
  );

CREATE POLICY "phase7_public_team" ON public.public_team_profiles
  FOR SELECT TO anon USING (
    deleted_at IS NULL AND publication_consent = true AND workflow_status = 'PUBLISHED' AND visibility = 'PUBLIC'
  );

CREATE POLICY "phase7_public_translations" ON public.cms_translations
  FOR SELECT TO anon USING (workflow_status = 'PUBLISHED' AND visibility = 'PUBLIC');

CREATE POLICY "phase7_public_links" ON public.cms_link_hub_items
  FOR SELECT TO anon USING (
    is_enabled = true
    AND (start_at IS NULL OR start_at <= timezone('utc', now()))
    AND (end_at IS NULL OR end_at >= timezone('utc', now()))
  );

CREATE POLICY "phase7_public_redirects" ON public.cms_redirects
  FOR SELECT TO anon USING (is_active = true);

GRANT EXECUTE ON FUNCTION public.increment_link_hub_click(UUID) TO anon, authenticated, service_role;
