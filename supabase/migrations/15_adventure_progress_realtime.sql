-- SmartLearn V8: publish Adventure progress changes for live Adventure-only rankings.
-- Safe to re-run; does not alter any saved student progress.
BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1
       FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'student_realm_progress'
     ) THEN
    ALTER PUBLICATION supabase_realtime
      ADD TABLE public.student_realm_progress;
  END IF;
END
$$;

COMMIT;
