-- SmartLearn V5: optional professor-authored interactive quest content
-- Additive migration only. Does not modify existing quest rows, submissions,
-- grading, XP, guilds, notifications, or user records.
--
-- Run once in the intended Supabase project only after confirming a current
-- backup and verifying that public.quests is the application's quest table.

DO $$
BEGIN
  IF to_regclass('public.quests') IS NULL THEN
    RAISE EXCEPTION 'SmartLearn V5 migration stopped: public.quests does not exist.';
  END IF;
END
$$;

ALTER TABLE public.quests
  ADD COLUMN IF NOT EXISTS interactive_data JSONB;

COMMENT ON COLUMN public.quests.interactive_data IS
  'Optional professor-authored SmartLearn lesson, knowledge-check, and code-check content. Not an AI-generated or secure code-execution payload.';
