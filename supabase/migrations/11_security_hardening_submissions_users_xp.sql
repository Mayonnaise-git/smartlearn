-- ============================================================================
-- SMARTLEARN — Migration 11: Harden submissions, users, XP, and grading
-- Based on the live schema audited on 2026-11-11.
-- Does not delete or rewrite existing student records.
-- ============================================================================

BEGIN;

-- 1) Align the subject ownership helper with the live subjects policy.
CREATE OR REPLACE FUNCTION public.smartlearn_owns_subject(p_subject_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subjects s
    WHERE s.id = p_subject_id
      AND (s.professor_id = auth.uid() OR s.created_by = auth.uid())
  );
$$;

-- Helper functions are only needed by signed-in application users/RLS policies.
REVOKE ALL ON FUNCTION public.smartlearn_is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.smartlearn_is_professor() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.smartlearn_owns_subject(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.smartlearn_is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.smartlearn_is_professor() TO authenticated;
GRANT EXECUTE ON FUNCTION public.smartlearn_owns_subject(uuid) TO authenticated;

-- 2) Enable RLS on the three live tables currently reported as unprotected.
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;

-- 3) Submissions: students see/insert their own; professors see owned-subject
--    submissions; admins can administer. No direct UPDATE/DELETE policy exists.
DROP POLICY IF EXISTS "SmartLearn submissions read access" ON public.submissions;
CREATE POLICY "SmartLearn submissions read access"
ON public.submissions FOR SELECT TO authenticated
USING (
  student_id = auth.uid()
  OR public.smartlearn_is_admin()
  OR (
    public.smartlearn_is_professor()
    AND EXISTS (
      SELECT 1
      FROM public.quests q
      WHERE q.id = submissions.quest_id
        AND public.smartlearn_owns_subject(q.subject_id)
    )
  )
);

DROP POLICY IF EXISTS "SmartLearn students submit own work" ON public.submissions;
CREATE POLICY "SmartLearn students submit own work"
ON public.submissions FOR INSERT TO authenticated
WITH CHECK (
  student_id = auth.uid()
  AND status = 'pending'
  AND score IS NULL
  AND graded_by IS NULL
  AND graded_at IS NULL
  AND COALESCE(xp_awarded, 0) = 0
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'student'
  )
  AND EXISTS (
    SELECT 1
    FROM public.quests q
    JOIN public.enrollments e
      ON e.subject_id = q.subject_id
     AND e.user_id = auth.uid()
    WHERE q.id = submissions.quest_id
      AND q.is_published = true
      AND COALESCE(submissions.max_score, q.max_score) = q.max_score
      AND COALESCE(submissions.xp_reward, q.xp_reward) = q.xp_reward
  )
);

-- Prevent direct edits/deletes to academic submissions. Grading is performed
-- only through the protected RPC below. Keep SELECT and INSERT available.
REVOKE UPDATE, DELETE ON TABLE public.submissions FROM anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.submissions TO authenticated;

-- 4) Users: read own row; admins read all; professors read students who have
--    submissions in a subject they own. No client-side writes to XP/role fields.
DROP POLICY IF EXISTS "SmartLearn users read access" ON public.users;
CREATE POLICY "SmartLearn users read access"
ON public.users FOR SELECT TO authenticated
USING (
  id = auth.uid()
  OR public.smartlearn_is_admin()
  OR (
    public.smartlearn_is_professor()
    AND EXISTS (
      SELECT 1
      FROM public.submissions sub
      JOIN public.quests q ON q.id = sub.quest_id
      WHERE sub.student_id = users.id
        AND public.smartlearn_owns_subject(q.subject_id)
    )
  )
);

REVOKE INSERT, UPDATE, DELETE ON TABLE public.users FROM anon, authenticated;
GRANT SELECT ON TABLE public.users TO authenticated;

-- 5) XP transaction history: students see their own; admins see all;
--    professors see transactions tied to submissions in their own subjects.
DROP POLICY IF EXISTS "SmartLearn XP history read access" ON public.xp_transactions;
CREATE POLICY "SmartLearn XP history read access"
ON public.xp_transactions FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR public.smartlearn_is_admin()
  OR (
    public.smartlearn_is_professor()
    AND source_type = 'quest_completion'
    AND EXISTS (
      SELECT 1
      FROM public.submissions sub
      JOIN public.quests q ON q.id = sub.quest_id
      WHERE sub.id = xp_transactions.source_id
        AND sub.student_id = xp_transactions.user_id
        AND public.smartlearn_owns_subject(q.subject_id)
    )
  )
);

REVOKE INSERT, UPDATE, DELETE ON TABLE public.xp_transactions FROM anon, authenticated;
GRANT SELECT ON TABLE public.xp_transactions TO authenticated;

-- 6) Secure grading RPC. SECURITY DEFINER is required because clients must
--    not receive direct write access to users, submissions, guilds, or XP logs.
--    Every authorization and business-rule check is performed inside the RPC.
CREATE OR REPLACE FUNCTION public.grade_submission_and_award_xp_once(
    p_submission_id uuid,
    p_user_id uuid,
    p_score numeric,
    p_max_score integer,
    p_xp_reward integer,
    p_feedback text,
    p_graded_at timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    v_actor uuid;
    v_actor_role text;
    v_student_role text;
    v_student_id uuid;
    v_quest_id uuid;
    v_subject_id uuid;
    v_max_score integer;
    v_quest_xp integer;
    v_score numeric;
    v_xp_awarded integer;
    v_existing_amount integer;
    v_new_xp integer;
    v_new_level integer;
    v_guild_id uuid;
BEGIN
    v_actor := auth.uid();
    IF v_actor IS NULL THEN
        RAISE EXCEPTION 'Authentication is required.';
    END IF;

    SELECT role INTO v_actor_role
    FROM public.profiles
    WHERE id = v_actor;
    IF v_actor_role IS DISTINCT FROM 'professor' THEN
        RAISE EXCEPTION 'Only professors can grade submissions.';
    END IF;

    IF p_submission_id IS NULL OR p_user_id IS NULL THEN
        RAISE EXCEPTION 'Submission ID and student ID are required.';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtext('smartlearn:quest-grade'),
        hashtext(p_submission_id::text)
    );

    SELECT student_id, quest_id
    INTO v_student_id, v_quest_id
    FROM public.submissions
    WHERE id = p_submission_id
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No matching submission was found.';
    END IF;

    IF v_student_id IS DISTINCT FROM p_user_id THEN
        RAISE EXCEPTION 'The supplied student does not own this submission.';
    END IF;

    SELECT role INTO v_student_role
    FROM public.profiles
    WHERE id = v_student_id;
    IF v_student_role IS DISTINCT FROM 'student' THEN
        RAISE EXCEPTION 'The submission owner is not an active student account.';
    END IF;

    SELECT subject_id, max_score, xp_reward
    INTO v_subject_id, v_max_score, v_quest_xp
    FROM public.quests
    WHERE id = v_quest_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'The quest was not found.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.subjects s
        WHERE s.id = v_subject_id
          AND (s.professor_id = v_actor OR s.created_by = v_actor)
    ) THEN
        RAISE EXCEPTION 'You are not authorized to grade this subject.';
    END IF;

    IF v_max_score IS NULL OR v_max_score <= 0 THEN
        RAISE EXCEPTION 'The quest maximum score must be greater than zero.';
    END IF;
    IF v_quest_xp IS NULL OR v_quest_xp < 0 THEN
        RAISE EXCEPTION 'The quest XP reward is invalid.';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM public.enrollments e
        WHERE e.user_id = v_student_id
          AND e.subject_id = v_subject_id
    ) THEN
        RAISE EXCEPTION 'The student is not enrolled in this subject.';
    END IF;

    SELECT amount INTO v_existing_amount
    FROM public.xp_transactions
    WHERE source_type = 'quest_completion'
      AND source_id = p_submission_id
    LIMIT 1;
    IF FOUND THEN
        RETURN jsonb_build_object(
            'awarded', false,
            'amount', v_existing_amount,
            'alreadyProcessed', true,
            'warning', 'This submission has already received XP.'
        );
    END IF;

    v_score := GREATEST(0, LEAST(COALESCE(p_score, 0), v_max_score));
    v_xp_awarded := ROUND((v_score / v_max_score::numeric) * v_quest_xp)::integer;

    UPDATE public.users
    SET xp = COALESCE(xp, 0) + v_xp_awarded,
        level = 1 + FLOOR((COALESCE(xp, 0) + v_xp_awarded) / 100.0)::integer,
        streak = COALESCE(streak, 0) + 1
    WHERE id = v_student_id
    RETURNING xp, level, guild_id INTO v_new_xp, v_new_level, v_guild_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Student record was not found.';
    END IF;

    INSERT INTO public.xp_transactions (user_id, amount, source_type, source_id)
    VALUES (v_student_id, v_xp_awarded, 'quest_completion', p_submission_id);

    UPDATE public.submissions
    SET status = 'approved',
        score = ROUND(v_score)::integer,
        max_score = v_max_score,
        xp_reward = v_quest_xp,
        grade_notes = COALESCE(p_feedback, ''),
        xp_awarded = v_xp_awarded,
        graded_by = v_actor,
        graded_at = COALESCE(p_graded_at, now())
    WHERE id = p_submission_id;

    IF v_guild_id IS NOT NULL THEN
        UPDATE public.guilds
        SET xp = COALESCE(xp, 0) + v_xp_awarded
        WHERE id = v_guild_id;
    END IF;

    RETURN jsonb_build_object(
        'awarded', true,
        'amount', v_xp_awarded,
        'alreadyProcessed', false,
        'level', v_new_level
    );
END;
$function$;

REVOKE ALL ON FUNCTION public.grade_submission_and_award_xp_once(
    uuid, uuid, numeric, integer, integer, text, timestamptz
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grade_submission_and_award_xp_once(
    uuid, uuid, numeric, integer, integer, text, timestamptz
) TO authenticated;

COMMIT;

-- Post-migration verification (run separately after applying):
-- SELECT relname, relrowsecurity FROM pg_class
-- JOIN pg_namespace n ON n.oid = pg_class.relnamespace
-- WHERE n.nspname = 'public' AND relname IN ('submissions','users','xp_transactions');
