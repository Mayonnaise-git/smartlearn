-- Migration 22: Professor-created academic work is graded for academic score only.
-- Adventure Mode remains the only source of gamified XP, stars, relics, and progress.
BEGIN;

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
    v_score numeric;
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

    SELECT subject_id, max_score
    INTO v_subject_id, v_max_score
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

    v_score := GREATEST(0, LEAST(COALESCE(p_score, 0), v_max_score));

    UPDATE public.submissions
    SET status = 'approved',
        score = ROUND(v_score)::integer,
        max_score = v_max_score,
        grade_notes = COALESCE(p_feedback, ''),
        xp_awarded = 0,
        graded_by = v_actor,
        graded_at = COALESCE(p_graded_at, now())
    WHERE id = p_submission_id;

    RETURN jsonb_build_object(
        'awarded', false,
        'amount', 0,
        'alreadyProcessed', false,
        'academicGradeSaved', true,
        'message', 'Academic grade saved. Professor-created work does not award Adventure XP.'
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
