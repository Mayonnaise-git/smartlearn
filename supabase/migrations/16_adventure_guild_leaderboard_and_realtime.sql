-- SmartLearn V8: synchronized enrollment-independent Adventure leaderboard RPCs + Realtime.
BEGIN;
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
  WITH adventure_xp AS (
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
    p.id,
    COALESCE(
      NULLIF(trim(p.display_name), ''),
      NULLIF(split_part(p.email, '@', 1), ''),
      'Student'
    )::text,
    COALESCE(SUM(ax.total_xp), 0)::bigint
  FROM adventure_xp ax
  JOIN public.profiles p ON p.id = ax.student_id
  WHERE p.role = 'student'
    AND (v_subject_filter IS NULL OR ax.subject_code = v_subject_filter)
  GROUP BY p.id, p.display_name, p.email
  ORDER BY 3 DESC, 2 ASC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_guild_leaderboard(p_subject_code text DEFAULT NULL)
RETURNS TABLE (
  guild_id uuid,
  guild_name text,
  subject_code text,
  member_count integer,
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
    RAISE EXCEPTION 'Only student accounts can access guild standings';
  END IF;

  IF v_subject_filter IS NOT NULL
     AND v_subject_filter NOT IN ('CP1', 'DS', 'DBM') THEN
    RAISE EXCEPTION 'Unsupported SmartLearn subject code.';
  END IF;

  RETURN QUERY
  WITH guild_roster AS (
    -- Include the creator even if the older creator-membership trigger was
    -- missing when the guild was created. UNION removes duplicate membership.
    SELECT g.id AS guild_id, g.created_by AS student_id
    FROM public.guilds g
    UNION
    SELECT gm.guild_id, gm.student_id
    FROM public.guild_members gm
  ),
  member_xp AS (
    SELECT
      rp.student_id,
      CASE
        WHEN left(lower(rp.scenario_id), 4) = 'cp1_' THEN 'CP1'
        WHEN left(lower(rp.scenario_id), 3) = 'ds_' THEN 'DS'
        WHEN left(lower(rp.scenario_id), 4) = 'dbm_' THEN 'DBM'
        ELSE NULL
      END AS realm_subject_code,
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
    WHERE left(lower(rp.scenario_id), 4) IN ('cp1_', 'dbm_')
       OR left(lower(rp.scenario_id), 3) = 'ds_'
    GROUP BY rp.student_id, 2
  )
  SELECT
    g.id,
    g.name::text,
    upper(trim(s.code))::text,
    COUNT(DISTINCT gr.student_id)::integer,
    COALESCE(SUM(COALESCE(mx.xp, 0)), 0)::bigint
  FROM public.guilds g
  JOIN public.subjects s ON s.id = g.subject_id
  LEFT JOIN guild_roster gr ON gr.guild_id = g.id
  LEFT JOIN member_xp mx
    ON mx.student_id = gr.student_id
   AND mx.realm_subject_code = upper(trim(s.code))
  WHERE upper(trim(s.code)) IN ('CP1', 'DS', 'DBM')
    AND (v_subject_filter IS NULL OR upper(trim(s.code)) = v_subject_filter)
  GROUP BY g.id, g.name, s.code
  ORDER BY COALESCE(SUM(COALESCE(mx.xp, 0)), 0) DESC, g.name ASC;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_student_leaderboard(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_student_leaderboard(text) TO authenticated;
REVOKE ALL ON FUNCTION public.get_guild_leaderboard(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_guild_leaderboard(text) TO authenticated;

-- Enable database change events for Adventure XP and guild membership changes.
DO $$
DECLARE
  target_table text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH target_table IN ARRAY ARRAY[
      'student_realm_progress',
      'guilds',
      'guild_members'
    ]
    LOOP
      IF to_regclass(format('public.%I', target_table)) IS NOT NULL
         AND NOT EXISTS (
           SELECT 1
           FROM pg_publication_tables
           WHERE pubname = 'supabase_realtime'
             AND schemaname = 'public'
             AND tablename = target_table
         ) THEN
        EXECUTE format(
          'ALTER PUBLICATION supabase_realtime ADD TABLE public.%I',
          target_table
        );
      END IF;
    END LOOP;
  END IF;
END
$$;

NOTIFY pgrst, 'reload schema';
COMMIT;
