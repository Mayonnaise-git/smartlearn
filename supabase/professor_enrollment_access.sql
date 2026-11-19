-- SmartLearn: Professor access for the Enrollment Manager
-- Run this in Supabase SQL Editor.
--
-- Assumptions confirmed by the app code/current schema:
--   profiles.id = auth user id
--   profiles.role uses 'professor' and 'student'
--   subjects.created_by identifies the professor who owns the subject
--   enrollments.user_id identifies the enrolled student
--   enrollments.subject_id identifies the subject

CREATE OR REPLACE FUNCTION public.smartlearn_is_professor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = auth.uid()
      AND p.role = 'professor'
  );
$$;

REVOKE ALL ON FUNCTION public.smartlearn_is_professor() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.smartlearn_is_professor() TO authenticated;

-- Check subject ownership without depending on the professor's subjects SELECT policy.
CREATE OR REPLACE FUNCTION public.smartlearn_owns_subject(p_subject_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subjects AS s
    WHERE s.id = p_subject_id
      AND s.created_by = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.smartlearn_owns_subject(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.smartlearn_owns_subject(uuid) TO authenticated;

-- Professors can see student directory records, but not other professors' profiles.
DROP POLICY IF EXISTS "Professors can read student profiles" ON public.profiles;
CREATE POLICY "Professors can read student profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  role = 'student'
  AND public.smartlearn_is_professor()
);

-- Professors can read enrollments only for subjects they created.
DROP POLICY IF EXISTS "Professors can view enrollments for their subjects" ON public.enrollments;
CREATE POLICY "Professors can view enrollments for their subjects"
ON public.enrollments
FOR SELECT
TO authenticated
USING (
  public.smartlearn_is_admin()
  OR (
    public.smartlearn_is_professor()
    AND public.smartlearn_owns_subject(enrollments.subject_id)
  )
);

-- Professors can enroll students only in subjects they created.
DROP POLICY IF EXISTS "Professors can enroll students in their subjects" ON public.enrollments;
CREATE POLICY "Professors can enroll students in their subjects"
ON public.enrollments
FOR INSERT
TO authenticated
WITH CHECK (
  public.smartlearn_is_admin()
  OR (
    public.smartlearn_is_professor()
    AND public.smartlearn_owns_subject(enrollments.subject_id)
  )
);

-- Professors can drop enrollments only from subjects they created.
DROP POLICY IF EXISTS "Professors can drop students from their subjects" ON public.enrollments;
CREATE POLICY "Professors can drop students from their subjects"
ON public.enrollments
FOR DELETE
TO authenticated
USING (
  public.smartlearn_is_admin()
  OR (
    public.smartlearn_is_professor()
    AND public.smartlearn_owns_subject(enrollments.subject_id)
  )
);
