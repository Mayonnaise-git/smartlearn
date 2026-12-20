-- ==============================================================================
-- SMARTLEARN — Migration 28: Professor/Admin Realm Open/Lock/Close Controls
-- Adds `access_mode` ('auto' | 'open' | 'locked' | 'closed') to `syllabus_topics`:
--   - 'auto': Automatically opens when active_week >= week_start, locks future weeks
--   - 'open': Manually opened by professor/admin regardless of active week
--   - 'locked': Manually locked/held back (not yet opened — chained gate)
--   - 'closed': Manually closed/ended after coverage (ruined overgrown realm)
-- Safe to re-run even if Migration 28 was already applied earlier.
-- ==============================================================================

BEGIN;

ALTER TABLE public.syllabus_topics
  ADD COLUMN IF NOT EXISTS access_mode TEXT NOT NULL DEFAULT 'auto';

ALTER TABLE public.syllabus_topics
  DROP CONSTRAINT IF EXISTS syllabus_topics_access_mode_check;

ALTER TABLE public.syllabus_topics
  ADD CONSTRAINT syllabus_topics_access_mode_check
  CHECK (access_mode IN ('auto', 'open', 'locked', 'closed'));

COMMIT;
