-- Migration 32: Study Scroll (Professor-Posted Realm Modules & Study Materials)
-- Allows professors and admins to publish lecture notes, code snippets, slides,
-- handouts, and external links directly to each Realm's Study Scroll.

CREATE TABLE IF NOT EXISTS public.study_scroll_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_code TEXT NOT NULL DEFAULT 'CP1',
  topic_id TEXT NOT NULL,
  title TEXT NOT NULL,
  material_type TEXT NOT NULL DEFAULT 'notes' CHECK (
    material_type IN ('notes', 'slides', 'link', 'video', 'handout')
  ),
  content TEXT NOT NULL DEFAULT '',
  code_snippet TEXT,
  attachment_url TEXT,
  attachment_label TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL DEFAULT 'Professor',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_scroll_topic
  ON public.study_scroll_materials (topic_id, is_published, created_at DESC);

ALTER TABLE public.study_scroll_materials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students can read published study scrolls" ON public.study_scroll_materials;
CREATE POLICY "Students can read published study scrolls"
  ON public.study_scroll_materials
  FOR SELECT
  USING (
    is_published = true
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  );

DROP POLICY IF EXISTS "Faculty can manage study scrolls" ON public.study_scroll_materials;
CREATE POLICY "Faculty can manage study scrolls"
  ON public.study_scroll_materials
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  );
