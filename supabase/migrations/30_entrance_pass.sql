-- Migration 30: CP1 Entrance Pass (30-Question Pre-Test) + Syllabus Access Control
-- Safe, idempotent migration for SmartLearn CITCS

CREATE TABLE IF NOT EXISTS public.entrance_pass_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_name text NOT NULL DEFAULT 'Student',
  score integer NOT NULL DEFAULT 0,
  total integer NOT NULL DEFAULT 30,
  percentage integer NOT NULL DEFAULT 0,
  capability_band text NOT NULL CHECK (capability_band IN ('high', 'medium', 'low')),
  unlocked_tiers jsonb NOT NULL DEFAULT '["easy"]'::jsonb,
  topic_breakdown jsonb NOT NULL DEFAULT '[]'::jsonb,
  ai_summary text NOT NULL DEFAULT '',
  completed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.entrance_pass_results ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'entrance_pass_results' AND policyname = 'Students can read own entrance pass'
  ) THEN
    CREATE POLICY "Students can read own entrance pass"
      ON public.entrance_pass_results FOR SELECT
      USING (auth.uid() = student_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'entrance_pass_results' AND policyname = 'Students can insert own entrance pass'
  ) THEN
    CREATE POLICY "Students can insert own entrance pass"
      ON public.entrance_pass_results FOR INSERT
      WITH CHECK (auth.uid() = student_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'entrance_pass_results' AND policyname = 'Students can update own entrance pass'
  ) THEN
    CREATE POLICY "Students can update own entrance pass"
      ON public.entrance_pass_results FOR UPDATE
      USING (auth.uid() = student_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'entrance_pass_results' AND policyname = 'Faculty can view all entrance pass results'
  ) THEN
    CREATE POLICY "Faculty can view all entrance pass results"
      ON public.entrance_pass_results FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
        )
      );
  END IF;
END $$;

ALTER TABLE public.syllabus_settings
  ADD COLUMN IF NOT EXISTS entrance_pass_access_mode text NOT NULL DEFAULT 'auto';
