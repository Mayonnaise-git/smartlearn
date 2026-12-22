-- Migration 33: Weekly Study Scroll Scheduling & Per-Student Read Tracking
-- Adds dedicated release_week, is_advance_study, and is_held columns to study_scroll_materials
-- and creates student_scroll_reads so students can track Read / Completed status across devices.

ALTER TABLE public.study_scroll_materials
  ADD COLUMN IF NOT EXISTS release_week INTEGER CHECK (release_week IS NULL OR (release_week >= 1 AND release_week <= 18)),
  ADD COLUMN IF NOT EXISTS is_advance_study BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_held BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_study_scroll_week
  ON public.study_scroll_materials (release_week, is_published, is_held);

CREATE TABLE IF NOT EXISTS public.student_scroll_reads (
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scroll_id TEXT NOT NULL,
  read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, scroll_id)
);

ALTER TABLE public.student_scroll_reads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students manage their own scroll read status" ON public.student_scroll_reads;
CREATE POLICY "Students manage their own scroll read status"
  ON public.student_scroll_reads
  FOR ALL
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());
