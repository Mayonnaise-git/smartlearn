-- Migration 23: Keep professor grading references out of student-readable quest data.
BEGIN;

CREATE TABLE IF NOT EXISTS public.quest_grading_references (
  quest_id UUID PRIMARY KEY REFERENCES public.quests(id) ON DELETE CASCADE,
  expected_output TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.quest_grading_references ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Professors manage grading references for own subjects" ON public.quest_grading_references;
CREATE POLICY "Professors manage grading references for own subjects"
ON public.quest_grading_references
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.quests q
    JOIN public.subjects s ON s.id = q.subject_id
    WHERE q.id = quest_grading_references.quest_id
      AND s.professor_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.quests q
    JOIN public.subjects s ON s.id = q.subject_id
    WHERE q.id = quest_grading_references.quest_id
      AND s.professor_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Admins manage grading references" ON public.quest_grading_references;
CREATE POLICY "Admins manage grading references"
ON public.quest_grading_references
FOR ALL
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
);

REVOKE ALL ON public.quest_grading_references FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quest_grading_references TO authenticated;

COMMIT;
