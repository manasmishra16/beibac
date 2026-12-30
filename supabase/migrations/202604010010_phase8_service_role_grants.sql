-- Explicit service_role grants for Phase 8 Growth Studio tables
-- (Required when automatic Supabase API grants are disabled)
GRANT ALL ON TABLE
  public.social_accounts,
  public.social_account_tokens,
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
TO service_role;
