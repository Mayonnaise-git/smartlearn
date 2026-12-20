-- ==============================================================================
-- SMARTLEARN — Migration 29: Optional Professor Whole-Realm Timer Overrides
-- Adds `timer_mode` ('auto' | 'custom' | 'off') and `custom_timer_minutes` to `syllabus_topics`.
-- Defaults to 'auto' (Easy = 8 min, Intermediate = 12 min, Advanced = 15 min).
-- ==============================================================================

BEGIN;

ALTER TABLE public.syllabus_topics
  ADD COLUMN IF NOT EXISTS timer_mode TEXT NOT NULL DEFAULT 'auto'
  CHECK (timer_mode IN ('auto', 'custom', 'off'));

ALTER TABLE public.syllabus_topics
  ADD COLUMN IF NOT EXISTS custom_timer_minutes INTEGER
  CHECK (custom_timer_minutes IS NULL OR custom_timer_minutes BETWEEN 1 AND 60);

COMMIT;
