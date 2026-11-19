-- SmartLearn V6: persistent independent Adventure Mode progress.
-- Additive and data-preserving. Safe to run when the table does not yet exist.
BEGIN;

CREATE TABLE IF NOT EXISTS public.student_realm_progress (
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scenario_id TEXT NOT NULL,
  progress JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT student_realm_progress_pk PRIMARY KEY (student_id, scenario_id),
  CONSTRAINT student_realm_progress_scenario_id_nonempty CHECK (length(trim(scenario_id)) > 0),
  CONSTRAINT student_realm_progress_progress_object CHECK (jsonb_typeof(progress) = 'object')
);

ALTER TABLE public.student_realm_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students can read own realm progress" ON public.student_realm_progress;
CREATE POLICY "Students can read own realm progress"
  ON public.student_realm_progress FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students can insert own realm progress" ON public.student_realm_progress;
CREATE POLICY "Students can insert own realm progress"
  ON public.student_realm_progress FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'student')
  );

DROP POLICY IF EXISTS "Students can update own realm progress" ON public.student_realm_progress;
CREATE POLICY "Students can update own realm progress"
  ON public.student_realm_progress FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'student')
  );

REVOKE ALL ON TABLE public.student_realm_progress FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.student_realm_progress TO authenticated;

COMMIT;
