-- ============================================================================
-- BEIBAC Migration 0005: Phase 4 Premium Admin HQ Enhancements
-- ============================================================================
-- Non-destructive extensions reusing existing projects, project_tasks,
-- events, event_private_details, and user_preferences tables.

-- 1. Extend `projects` for complete project management
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS project_ref TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS category_name TEXT NOT NULL DEFAULT 'Adaptive Design',
  ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'MEDIUM'
    CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  ADD COLUMN IF NOT EXISTS client_partner TEXT,
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS objectives TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS deliverables TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS progress_percent INTEGER NOT NULL DEFAULT 0
    CHECK (progress_percent >= 0 AND progress_percent <= 100),
  ADD COLUMN IF NOT EXISTS outcomes TEXT[] NOT NULL DEFAULT '{}';

-- 2. Strictly separated confidential project financial & internal notes table
CREATE TABLE IF NOT EXISTS public.project_private_details (
  project_id UUID PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  estimated_budget NUMERIC(12,2),
  actual_expenditure NUMERIC(12,2),
  currency TEXT NOT NULL DEFAULT 'INR',
  internal_notes TEXT NOT NULL DEFAULT '',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_project_private_updated_at ON public.project_private_details;
CREATE TRIGGER trg_project_private_updated_at BEFORE UPDATE ON public.project_private_details
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.project_private_details ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "project_private_details_admin_only" ON public.project_private_details;
CREATE POLICY "project_private_details_admin_only" ON public.project_private_details
  FOR ALL USING (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  )
  WITH CHECK (
    public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[])
  );

REVOKE ALL ON TABLE public.project_private_details FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.project_private_details TO authenticated;
GRANT ALL ON TABLE public.project_private_details TO service_role;

-- 3. Extend `project_tasks` to power Upcoming Work, Planning & Standalone Tasks
ALTER TABLE public.project_tasks
  ALTER COLUMN project_id DROP NOT NULL;

ALTER TABLE public.project_tasks
  ADD COLUMN IF NOT EXISTS work_type TEXT NOT NULL DEFAULT 'TASK'
    CHECK (work_type IN ('TASK', 'EXHIBITION', 'COLLABORATION', 'MEETING', 'LAUNCH', 'CONTENT_DEADLINE', 'FOLLOW_UP')),
  ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'MEDIUM'
    CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS dependencies UUID[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS progress_percent INTEGER NOT NULL DEFAULT 0
    CHECK (progress_percent >= 0 AND progress_percent <= 100),
  ADD COLUMN IF NOT EXISTS reminder_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS recurrence_rule TEXT,
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS visibility public.record_visibility NOT NULL DEFAULT 'TEAM_ONLY';

DROP TRIGGER IF EXISTS trg_project_tasks_updated_at ON public.project_tasks;
CREATE TRIGGER trg_project_tasks_updated_at BEFORE UPDATE ON public.project_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Extend `events` & `event_private_details` for Previous Work Digital History
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS organiser TEXT,
  ADD COLUMN IF NOT EXISTS achievements TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS social_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS public_description TEXT;

ALTER TABLE public.event_private_details
  ADD COLUMN IF NOT EXISTS actual_revenue NUMERIC(12,2);

-- 5. Extend `user_preferences` for persistent Light / Dark Admin Theme
ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS theme TEXT NOT NULL DEFAULT 'light'
    CHECK (theme IN ('light', 'dark'));

-- 6. Useful indexes for Phase 4 queries
CREATE INDEX IF NOT EXISTS idx_projects_progress ON public.projects(progress, deleted_at, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_tasks_due ON public.project_tasks(status, due_date, deleted_at);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_id, is_read, created_at DESC);
