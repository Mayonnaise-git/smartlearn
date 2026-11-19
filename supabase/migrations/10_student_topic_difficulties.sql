-- SmartLearn V5: optional student topic self-assessment
-- Supports the existing /student/topics page and subject progress-map
-- recommendations. Additive and limited to each student's own preferences.

CREATE TABLE IF NOT EXISTS public.student_topic_difficulties (
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL,
  subject_code TEXT NOT NULL CHECK (subject_code IN ('CP1', 'DS', 'DBM')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('confident', 'moderate', 'struggling')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, topic_id)
);

ALTER TABLE public.student_topic_difficulties ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students can read own topic difficulties"
  ON public.student_topic_difficulties;
CREATE POLICY "Students can read own topic difficulties"
  ON public.student_topic_difficulties
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students can insert own topic difficulties"
  ON public.student_topic_difficulties;
CREATE POLICY "Students can insert own topic difficulties"
  ON public.student_topic_difficulties
  FOR INSERT TO authenticated
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Students can update own topic difficulties"
  ON public.student_topic_difficulties;
CREATE POLICY "Students can update own topic difficulties"
  ON public.student_topic_difficulties
  FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Students can delete own topic difficulties"
  ON public.student_topic_difficulties;
CREATE POLICY "Students can delete own topic difficulties"
  ON public.student_topic_difficulties
  FOR DELETE TO authenticated
  USING (student_id = auth.uid());

REVOKE ALL ON TABLE public.student_topic_difficulties FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.student_topic_difficulties TO authenticated;
