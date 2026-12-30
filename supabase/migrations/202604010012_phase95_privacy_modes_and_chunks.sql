-- ============================================================================
-- PHASE 9.5: AI PRIVACY MODES, QUOTAS & MULTI-DOCUMENT CHUNK RETRIEVAL
-- ============================================================================
-- Non-destructive, idempotent, RLS-enforced, least-privilege grants.

ALTER TABLE public.ai_preferences
  ADD COLUMN IF NOT EXISTS privacy_mode text NOT NULL DEFAULT 'RESTRICTED_AI'
    CHECK (privacy_mode IN ('LOCAL_ONLY', 'RESTRICTED_AI', 'FULL_AUTHORISED_AI')),
  ADD COLUMN IF NOT EXISTS per_user_daily_limit integer NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS monthly_spend_limit_inr numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS public_hourly_rate_limit integer NOT NULL DEFAULT 30;

CREATE TABLE IF NOT EXISTS public.ai_document_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_index_id uuid NOT NULL REFERENCES public.ai_document_indexes(id) ON DELETE CASCADE,
  page_number integer NOT NULL DEFAULT 1,
  chunk_index integer NOT NULL DEFAULT 0,
  content text NOT NULL,
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_doc_chunks_doc ON public.ai_document_chunks(document_index_id, page_number, chunk_index);

ALTER TABLE public.ai_document_chunks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "read_ai_doc_chunks" ON public.ai_document_chunks;
CREATE POLICY "read_ai_doc_chunks" ON public.ai_document_chunks
  FOR SELECT TO authenticated
  USING (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
    OR (visibility <> 'PRIVATE' AND public.has_any_role(auth.uid(), ARRAY['EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[]))
  );

DROP POLICY IF EXISTS "admin_manage_ai_doc_chunks" ON public.ai_document_chunks;
CREATE POLICY "admin_manage_ai_doc_chunks" ON public.ai_document_chunks
  FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_document_chunks TO authenticated;
GRANT ALL ON public.ai_document_chunks TO service_role;
