-- SmartLearn V8: fair guild leaderboard using average Adventure XP per current member.
-- Apply after migration 18 in Supabase SQL Editor.
-- Preserves all student progress and existing guild/member records.
BEGIN;

DROP FUNCTION IF EXISTS public.get_guild_leaderboard(text);

CREATE FUNCTION public.get_guild_leaderboard(p_subject_code text DEFAULT NULL)
RETURNS TABLE (
  guild_id uuid,
  guild_name text,
  subject_code text,
  member_count integer,
  total_xp bigint,
  average_xp numeric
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
    RAISE EXCEPTION 'Only student accounts can access guild standings';
  END IF;

  IF v_subject_filter IS NOT NULL
     AND v_subject_filter NOT IN ('CP1', 'DS', 'DBM') THEN
    RAISE EXCEPTION 'Unsupported SmartLearn subject code.';
  END IF;

  RETURN QUERY
  WITH guild_roster AS (
    -- Include creator even when the historical creator-membership trigger was absent.
    SELECT g.id AS guild_id, g.created_by AS student_id
    FROM public.guilds g
    UNION
    SELECT gm.guild_id, gm.student_id
    FROM public.guild_members gm
  ),
  member_xp AS (
    -- All Subjects: sum each member's CP1 + DS + DBM XP.
    -- Subject filter: sum only XP from the selected Adventure subject.
    SELECT
      rp.student_id,
      SUM(
        GREATEST(
          CASE
            WHEN COALESCE(rp.progress ->> 'xp', '') ~ '^-?[0-9]+([.][0-9]+)?$'
              THEN (rp.progress ->> 'xp')::numeric
            ELSE 0
          END,
          0
        )
      ) AS xp
    FROM public.student_realm_progress rp
    WHERE (
      left(lower(rp.scenario_id), 4) IN ('cp1_', 'dbm_')
      OR left(lower(rp.scenario_id), 3) = 'ds_'
    )
      AND (
        v_subject_filter IS NULL
        OR CASE
          WHEN left(lower(rp.scenario_id), 4) = 'cp1_' THEN 'CP1'
          WHEN left(lower(rp.scenario_id), 3) = 'ds_' THEN 'DS'
          WHEN left(lower(rp.scenario_id), 4) = 'dbm_' THEN 'DBM'
          ELSE NULL
        END = v_subject_filter
      )
    GROUP BY rp.student_id
  ),
  guild_totals AS (
    SELECT
      g.id AS guild_id,
      g.name::text AS guild_name,
      upper(trim(s.code))::text AS subject_code,
      COUNT(DISTINCT p.id)::integer AS member_count,
      COALESCE(SUM(COALESCE(mx.xp, 0)), 0)::numeric AS total_xp
    FROM public.guilds g
    JOIN public.subjects s ON s.id = g.subject_id
    LEFT JOIN guild_roster gr ON gr.guild_id = g.id
    LEFT JOIN public.profiles p ON p.id = gr.student_id AND p.role = 'student'
    LEFT JOIN member_xp mx ON mx.student_id = p.id
    WHERE upper(trim(s.code)) IN ('CP1', 'DS', 'DBM')
      AND (v_subject_filter IS NULL OR upper(trim(s.code)) = v_subject_filter)
    GROUP BY g.id, g.name, s.code
  )
  SELECT
    gt.guild_id,
    gt.guild_name,
    gt.subject_code,
    gt.member_count,
    gt.total_xp::bigint,
    CASE
      WHEN gt.member_count > 0 THEN ROUND(gt.total_xp / gt.member_count, 2)
      ELSE 0::numeric
    END AS average_xp
  FROM guild_totals gt
  ORDER BY
    CASE WHEN gt.member_count > 0 THEN gt.total_xp / gt.member_count ELSE 0 END DESC,
    gt.guild_name ASC;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_guild_leaderboard(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_guild_leaderboard(text) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
