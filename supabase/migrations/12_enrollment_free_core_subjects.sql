-- SmartLearn V6: enrollment-free core subject access and optional professor activities.
-- Apply this migration once in Supabase SQL Editor after migrations 01-11.
BEGIN;

-- 1) Ensure the three predefined core subjects exist for both student access
--    and professor-created optional activities. Preserve existing IDs/ownership.
INSERT INTO public.subjects (name, code, description)
VALUES
  ('Computer Programming 1', 'CP1', 'Foundations of logic, syntax, control structures, and modular programming in C++/Java.'),
  ('Data Structures & Algorithms', 'DS', 'Mastery of arrays, linked lists, stacks, queues, trees, sorting, and algorithmic complexity.'),
  ('Database Management Systems', 'DBM', 'Relational database design, 3NF normalization, SQL queries, indexing, and data modeling.')
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    description = EXCLUDED.description;

-- 2) Students may read published quests under the three core subjects without
--    creating an academic enrollment record.
DROP POLICY IF EXISTS "Students can view published quests for enrolled subjects" ON public.quests;
DROP POLICY IF EXISTS "Students can view published core subject activities" ON public.quests;
CREATE POLICY "Students can view published core subject activities"
ON public.quests FOR SELECT TO authenticated
USING (
  is_published = true
  AND EXISTS (
    SELECT 1 FROM public.subjects s
    WHERE s.id = quests.subject_id
      AND s.code IN ('CP1', 'DS', 'DBM')
  )
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'student'
  )
);

-- 3) Any authenticated professor may create/manage optional activities within
--    the predefined core subjects. Subject creation/deletion is not required.
DROP POLICY IF EXISTS "Professors can manage optional core subject activities" ON public.quests;
CREATE POLICY "Professors can manage optional core subject activities"
ON public.quests FOR ALL TO authenticated
USING (
  public.smartlearn_is_professor()
  AND EXISTS (
    SELECT 1 FROM public.subjects s
    WHERE s.id = quests.subject_id AND s.code IN ('CP1', 'DS', 'DBM')
  )
)
WITH CHECK (
  public.smartlearn_is_professor()
  AND EXISTS (
    SELECT 1 FROM public.subjects s
    WHERE s.id = quests.subject_id AND s.code IN ('CP1', 'DS', 'DBM')
  )
);

-- 4) Professors can review submissions for optional activities in the shared
--    core catalog without owning a separately created subject.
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
      JOIN public.subjects s ON s.id = q.subject_id
      WHERE q.id = submissions.quest_id
        AND s.code IN ('CP1', 'DS', 'DBM')
    )
  )
);

-- 5) Students may submit optional activities in core subjects without enrollment.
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
    JOIN public.subjects s ON s.id = q.subject_id
    WHERE q.id = submissions.quest_id
      AND q.is_published = true
      AND s.code IN ('CP1', 'DS', 'DBM')
      AND COALESCE(submissions.max_score, q.max_score) = q.max_score
      AND COALESCE(submissions.xp_reward, q.xp_reward) = q.xp_reward
  )
);

-- 6) Grading remains professor-only and validates the core subject, but no
--    longer rejects a voluntary student submission for lacking enrollment.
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
          AND s.code IN ('CP1', 'DS', 'DBM')
    ) THEN
        RAISE EXCEPTION 'This activity is not linked to a supported SmartLearn core subject.';
    END IF;

    IF v_max_score IS NULL OR v_max_score <= 0 THEN
        RAISE EXCEPTION 'The quest maximum score must be greater than zero.';
    END IF;
    IF v_quest_xp IS NULL OR v_quest_xp < 0 THEN
        RAISE EXCEPTION 'The quest XP reward is invalid.';
    END IF;
    -- Core-subject activities are optional and do not require enrollment.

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
