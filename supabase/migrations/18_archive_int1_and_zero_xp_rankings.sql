-- SmartLearn V8: archive test-only INT1 and include students with zero Adventure XP.
-- Apply once after migration 17. This is a soft archive: no subject, guild,
-- quest, submission, enrollment, or student progress rows are deleted.
BEGIN;

ALTER TABLE public.subjects
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

-- INT1 was used only for testing. Keep its historical records intact but
-- mark it inactive so it is no longer offered to students or used by rankings.
UPDATE public.subjects
SET is_active = false
WHERE upper(trim(code)) = 'INT1';

CREATE OR REPLACE FUNCTION public.get_student_leaderboard(p_subject_code text DEFAULT NULL)
RETURNS TABLE (
  student_id uuid,
  display_name text,
  total_xp bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_subject_filter text := upper(NULLIF(trim(p_subject_code), ''));
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = v_user_id AND p.role = 'student'
  ) THEN
    RAISE EXCEPTION 'Only student accounts can access this leaderboard';
  END IF;

  IF v_subject_filter IS NOT NULL
     AND v_subject_filter NOT IN ('CP1', 'DS', 'DBM') THEN
    RAISE EXCEPTION 'Unsupported SmartLearn subject code.';
  END IF;

  RETURN QUERY
  WITH student_roster AS (
    SELECT p.id, p.display_name, p.email
    FROM public.profiles p
    WHERE p.role = 'student'
  ),
  adventure_xp AS (
    SELECT
      rp.student_id,
      CASE
        WHEN left(lower(rp.scenario_id), 4) = 'cp1_' THEN 'CP1'
        WHEN left(lower(rp.scenario_id), 3) = 'ds_' THEN 'DS'
        WHEN left(lower(rp.scenario_id), 4) = 'dbm_' THEN 'DBM'
        ELSE NULL
      END AS subject_code,
      SUM(
        GREATEST(
          CASE
            WHEN COALESCE(rp.progress ->> 'xp', '') ~ '^-?[0-9]+([.][0-9]+)?$'
              THEN (rp.progress ->> 'xp')::numeric
            ELSE 0
          END,
          0
        )
      ) AS total_xp
    FROM public.student_realm_progress rp
    WHERE left(lower(rp.scenario_id), 4) IN ('cp1_', 'dbm_')
       OR left(lower(rp.scenario_id), 3) = 'ds_'
    GROUP BY rp.student_id, 2
  )
  SELECT
    sr.id,
    COALESCE(
      NULLIF(trim(sr.display_name), ''),
      NULLIF(split_part(sr.email, '@', 1), ''),
      'Student'
    )::text,
    COALESCE(SUM(ax.total_xp), 0)::bigint
  FROM student_roster sr
  LEFT JOIN adventure_xp ax
    ON ax.student_id = sr.id
   AND (v_subject_filter IS NULL OR ax.subject_code = v_subject_filter)
  GROUP BY sr.id, sr.display_name, sr.email
  ORDER BY 3 DESC, 2 ASC;
END;
$function$;

-- Guild standings intentionally remain limited to active CP1, DS, and DBM
-- guilds. The existing function from migration 17 already includes creators,
-- zero-XP guilds, and excludes INT1.

REVOKE ALL ON FUNCTION public.get_student_leaderboard(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_student_leaderboard(text) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
