-- ==============================================================================
-- SMARTLEARN — Migration 28: Professor/Admin Realm Open/Lock Controls
-- Adds `access_mode` ('auto' | 'open' | 'locked') to `syllabus_topics`:
--   - 'auto': Automatically opens when active_week >= week_start, locks future weeks
--   - 'open': Manually opened by professor/admin regardless of active week
--   - 'locked': Manually closed by professor/admin regardless of active week
-- Apply once in Supabase SQL Editor after Migration 27.
-- ==============================================================================

BEGIN;

ALTER TABLE public.syllabus_topics
  ADD COLUMN IF NOT EXISTS access_mode TEXT NOT NULL DEFAULT 'auto'
  CHECK (access_mode IN ('auto', 'open', 'locked'));

COMMIT;
