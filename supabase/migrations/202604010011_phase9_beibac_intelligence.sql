-- ============================================================================
-- PHASE 9: BEIBAC INTELLIGENCE
-- AI Conversations, Messages, Tool Executions, Safe Action Proposals,
-- Usage Records, Document Indexes, Saved Prompts & Privacy Preferences
-- ============================================================================
-- Non-destructive, idempotent, user-isolated RLS + explicit least-privilege grants.

-- 1. User-Isolated AI Conversations
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New Conversation',
  context_route text DEFAULT '/admin/intelligence/chat',
  is_pinned boolean NOT NULL DEFAULT false,
  language_pref text NOT NULL DEFAULT 'EN' CHECK (language_pref IN ('EN', 'HI', 'HINGLISH')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON public.ai_conversations(user_id, updated_at DESC) WHERE deleted_at IS NULL;

-- 2. AI Messages (Grounded payloads, tables, chart specs, clickable sources)
CREATE TABLE IF NOT EXISTS public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL,
  response_mode text NOT NULL DEFAULT 'DETERMINISTIC_GROUNDED'
    CHECK (response_mode IN ('DETERMINISTIC_GROUNDED', 'EXTERNAL_LLM', 'SYSTEM')),
  provider_name text,
  model_name text,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  structured_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  follow_ups text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_messages_conv ON public.ai_messages(conversation_id, created_at ASC);

-- 3. Tool Execution Audit Trail
CREATE TABLE IF NOT EXISTS public.ai_tool_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES public.ai_conversations(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tool_name text NOT NULL,
  arguments_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'SUCCESS' CHECK (status IN ('SUCCESS', 'DENIED', 'ERROR')),
  row_count integer DEFAULT 0,
  duration_ms integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Safe Action Approval System (Read-only by default; explicit confirmation required)
CREATE TABLE IF NOT EXISTS public.ai_action_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES public.ai_conversations(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action_type text NOT NULL CHECK (action_type IN (
    'CREATE_TASK', 'CREATE_EVENT_DRAFT', 'CREATE_ARTICLE_DRAFT', 'CREATE_INTERNAL_REMINDER'
  )),
  title text NOT NULL,
  preview_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'PENDING_APPROVAL'
    CHECK (status IN ('PENDING_APPROVAL', 'APPROVED_EXECUTED', 'CANCELLED', 'FAILED')),
  executed_entity_id uuid,
  executed_entity_table text,
  error_message text,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_proposals_user ON public.ai_action_proposals(user_id, created_at DESC);

-- 5. Usage Monitoring & Configurable Rate / Spend Tracking
CREATE TABLE IF NOT EXISTS public.ai_usage_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  scope text NOT NULL DEFAULT 'ADMIN' CHECK (scope IN ('ADMIN', 'PUBLIC')),
  provider_name text NOT NULL DEFAULT 'DETERMINISTIC',
  model_name text NOT NULL DEFAULT 'beibac-grounded-engine',
  prompt_tokens integer NOT NULL DEFAULT 0,
  completion_tokens integer NOT NULL DEFAULT 0,
  estimated_cost_inr numeric(10,4) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_created ON public.ai_usage_records(created_at DESC);

-- 6. Authorised Document Knowledge Index (deleted automatically if underlying doc removed)
CREATE TABLE IF NOT EXISTS public.ai_document_indexes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  title text NOT NULL,
  source_module text NOT NULL DEFAULT 'DOCUMENT_VAULT',
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  extracted_text text NOT NULL DEFAULT '',
  extracted_summary text NOT NULL DEFAULT '',
  key_dates jsonb NOT NULL DEFAULT '[]'::jsonb,
  action_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  page_count integer DEFAULT 1,
  indexed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Saved Prompts & Frequently Asked Questions
CREATE TABLE IF NOT EXISTS public.ai_saved_prompts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'GENERAL',
  language text NOT NULL DEFAULT 'EN' CHECK (language IN ('EN', 'HI', 'HINGLISH')),
  prompt_text text NOT NULL,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Organisation AI Privacy, Limits & Provider Preferences (Singleton row)
CREATE TABLE IF NOT EXISTS public.ai_preferences (
  id text PRIMARY KEY DEFAULT 'default',
  ai_enabled boolean NOT NULL DEFAULT true,
  preferred_provider text NOT NULL DEFAULT 'AUTO' CHECK (preferred_provider IN ('AUTO', 'GEMINI', 'OPENAI', 'GROQ', 'DETERMINISTIC_ONLY')),
  preferred_model text DEFAULT 'gemini-2.5-flash',
  allow_external_doc_processing boolean NOT NULL DEFAULT false,
  daily_request_limit integer NOT NULL DEFAULT 100,
  monthly_request_limit integer NOT NULL DEFAULT 2000,
  conversation_retention_days integer NOT NULL DEFAULT 90,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.ai_preferences (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- ENABLE RLS & STRICT USER-ISOLATED POLICIES
-- ============================================================================
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_tool_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_action_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_document_indexes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_saved_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_preferences ENABLE ROW LEVEL SECURITY;

-- Strict cross-user conversation isolation: users can ONLY access their own conversations/messages/proposals
DROP POLICY IF EXISTS "own_ai_conversations" ON public.ai_conversations;
CREATE POLICY "own_ai_conversations" ON public.ai_conversations
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "own_ai_messages" ON public.ai_messages;
CREATE POLICY "own_ai_messages" ON public.ai_messages
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "own_ai_proposals" ON public.ai_action_proposals;
CREATE POLICY "own_ai_proposals" ON public.ai_action_proposals
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "own_or_admin_ai_tools" ON public.ai_tool_executions;
CREATE POLICY "own_or_admin_ai_tools" ON public.ai_tool_executions
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );

DROP POLICY IF EXISTS "insert_own_ai_tools" ON public.ai_tool_executions;
CREATE POLICY "insert_own_ai_tools" ON public.ai_tool_executions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "admin_read_ai_usage" ON public.ai_usage_records;
CREATE POLICY "admin_read_ai_usage" ON public.ai_usage_records
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );

DROP POLICY IF EXISTS "insert_ai_usage" ON public.ai_usage_records;
CREATE POLICY "insert_ai_usage" ON public.ai_usage_records
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Document indexes respect visibility + role level
DROP POLICY IF EXISTS "read_ai_doc_indexes" ON public.ai_document_indexes;
CREATE POLICY "read_ai_doc_indexes" ON public.ai_document_indexes
  FOR SELECT TO authenticated
  USING (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
    OR (visibility <> 'PRIVATE' AND public.has_any_role(auth.uid(), ARRAY['EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[]))
  );

DROP POLICY IF EXISTS "admin_manage_ai_doc_indexes" ON public.ai_document_indexes;
CREATE POLICY "admin_manage_ai_doc_indexes" ON public.ai_document_indexes
  FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

-- Saved prompts: system prompts visible to all staff; personal prompts isolated to owner
DROP POLICY IF EXISTS "read_saved_prompts" ON public.ai_saved_prompts;
CREATE POLICY "read_saved_prompts" ON public.ai_saved_prompts
  FOR SELECT TO authenticated
  USING (
    (is_system = true AND public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[]))
    OR user_id = auth.uid()
  );

DROP POLICY IF EXISTS "manage_own_saved_prompts" ON public.ai_saved_prompts;
CREATE POLICY "manage_own_saved_prompts" ON public.ai_saved_prompts
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Preferences: all staff can read settings; only SUPER_ADMIN/ADMIN can update
DROP POLICY IF EXISTS "read_ai_preferences" ON public.ai_preferences;
CREATE POLICY "read_ai_preferences" ON public.ai_preferences
  FOR SELECT TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN','EDITOR','TEAM_MEMBER','VIEWER']::public.app_role[]));

DROP POLICY IF EXISTS "admin_manage_ai_preferences" ON public.ai_preferences;
CREATE POLICY "admin_manage_ai_preferences" ON public.ai_preferences
  FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

-- Explicit least-privilege grants
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.ai_conversations,
  public.ai_messages,
  public.ai_tool_executions,
  public.ai_action_proposals,
  public.ai_usage_records,
  public.ai_document_indexes,
  public.ai_saved_prompts,
  public.ai_preferences
TO authenticated;

GRANT ALL ON
  public.ai_conversations,
  public.ai_messages,
  public.ai_tool_executions,
  public.ai_action_proposals,
  public.ai_usage_records,
  public.ai_document_indexes,
  public.ai_saved_prompts,
  public.ai_preferences
TO service_role;

-- Seed Curated System Saved Prompts (English, Hindi, Hinglish)
INSERT INTO public.ai_saved_prompts (title, category, language, prompt_text, is_system) VALUES
('Morning Business Briefing', 'OVERVIEW', 'EN', 'Give me today''s complete BEIBAC business overview, pending tasks, upcoming events, and priority alerts.', true),
('Monthly Financial Summary', 'FINANCE', 'EN', 'What was our recorded income, expenses, net cash flow, and overdue invoices this month?', true),
('Inventory & Low Stock Check', 'INVENTORY', 'EN', 'Show our current inventory summary, stock levels by SKU, and any low-stock alerts.', true),
('Historical Milestones & Events', 'EVENTS', 'EN', 'List BEIBAC''s verified historical achievements, exhibitions, and upcoming events.', true),
('Campaign & QR Performance', 'GROWTH', 'EN', 'How are our active marketing campaigns, QR redirects, and website views performing?', true),
('व्यापार सारांश (Hindi)', 'OVERVIEW', 'HI', 'आज का BEIBAC बिज़नेस ओवरव्यू, पेंडिंग टास्क और आगामी इवेंट्स का सारांश बताइए।', true),
('Finance aur Stock Check (Hinglish)', 'FINANCE', 'HINGLISH', 'Is mahine ki income, expenses aur low stock inventory ka status dikhao.', true)
ON CONFLICT DO NOTHING;
