-- SmartLearn V8: overall Adventure Guilds (no subject ownership)
-- Apply AFTER Migration 20. Preserves existing guild IDs, memberships, invitations,
-- notifications, and student realm progress.

BEGIN;

-- Guilds are now global across CP1, DS, and DBM.
ALTER TABLE public.guilds ALTER COLUMN subject_id DROP NOT NULL;
UPDATE public.guilds SET subject_id = NULL WHERE subject_id IS NOT NULL;

-- One student can belong to only one guild globally. Abort safely if duplicates remain.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.guild_members
    GROUP BY student_id HAVING COUNT(DISTINCT guild_id) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate guild memberships exist. Resolve them before applying the overall-guild migration.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.guilds g
    JOIN public.guild_members gm ON gm.student_id = g.created_by
    WHERE gm.guild_id <> g.id
  ) THEN
    RAISE EXCEPTION 'A guild leader is already a member of another guild. Resolve this before applying the migration.';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS guild_members_one_guild_per_student
  ON public.guild_members(student_id);

-- Keep the legacy unique guild-name behavior globally.
CREATE UNIQUE INDEX IF NOT EXISTS guilds_name_unique_ci
  ON public.guilds (lower(btrim(name)));

-- Invite: no subject enrollment requirement; reject existing membership or leadership elsewhere.
CREATE OR REPLACE FUNCTION public.invite_guild_member(p_guild_id uuid, p_student_email text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
DECLARE
  v_guild public.guilds%rowtype;
  v_student public.profiles%rowtype;
  v_member_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'You must be signed in.');
  END IF;
  SELECT * INTO v_guild FROM public.guilds WHERE id = p_guild_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', 'Guild not found.'); END IF;
  IF v_guild.created_by IS DISTINCT FROM auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'message', 'Only the guild leader can send invitations.');
  END IF;
  SELECT * INTO v_student FROM public.profiles
  WHERE lower(email) = lower(trim(p_student_email)) AND role = 'student' LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('success', false, 'message', 'No student account was found for that email.'); END IF;
  IF v_student.id = auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'message', 'You are already the guild leader.');
  END IF;
  IF EXISTS (SELECT 1 FROM public.guild_members WHERE student_id = v_student.id)
     OR EXISTS (SELECT 1 FROM public.guilds WHERE created_by = v_student.id) THEN
    RETURN jsonb_build_object('success', false, 'message', 'That student is already part of a guild.');
  END IF;
  SELECT count(*) INTO v_member_count FROM public.guild_members WHERE guild_id = p_guild_id;
  IF v_member_count >= coalesce(v_guild.max_members, 5) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Guild is already full.');
  END IF;
  IF EXISTS (SELECT 1 FROM public.guild_invitations
    WHERE invitee_id = v_student.id AND status = 'pending') THEN
    RETURN jsonb_build_object('success', false, 'message', 'That student already has a pending guild invitation.');
  END IF;
  INSERT INTO public.guild_invitations (guild_id, invitee_id, invited_by)
  VALUES (p_guild_id, v_student.id, auth.uid());
  INSERT INTO public.notifications (user_id, message, read)
  VALUES (v_student.id, 'You have been invited to join the guild "' || v_guild.name || '". Open Guild Hub to accept or decline.', false);
  RETURN jsonb_build_object('success', true, 'message', 'Invitation sent. The student must accept before joining.');
END;
$function$;

-- Accept: reject joining when already in any guild; keep existing notification behavior.
CREATE OR REPLACE FUNCTION public.accept_guild_invitation(p_invitation_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
DECLARE
  v_invitation public.guild_invitations%rowtype;
  v_guild public.guilds%rowtype;
  v_member_count integer;
BEGIN
  IF auth.uid() IS NULL THEN RETURN jsonb_build_object('success', false, 'message', 'You must be signed in.'); END IF;
  SELECT * INTO v_invitation FROM public.guild_invitations WHERE id = p_invitation_id FOR UPDATE;
  IF NOT FOUND OR v_invitation.invitee_id <> auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'message', 'Invitation not found.');
  END IF;
  IF v_invitation.status <> 'pending' THEN
    RETURN jsonb_build_object('success', false, 'message', 'This invitation has already been answered.');
  END IF;
  SELECT * INTO v_guild FROM public.guilds WHERE id = v_invitation.guild_id FOR UPDATE;
  IF NOT FOUND THEN
    UPDATE public.guild_invitations SET status = 'declined', responded_at = now() WHERE id = p_invitation_id;
    RETURN jsonb_build_object('success', false, 'message', 'This guild no longer exists.');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'student') THEN
    RETURN jsonb_build_object('success', false, 'message', 'Only student accounts can join guilds.');
  END IF;
  IF EXISTS (SELECT 1 FROM public.guild_members WHERE student_id = auth.uid())
     OR EXISTS (SELECT 1 FROM public.guilds WHERE created_by = auth.uid()) THEN
    UPDATE public.guild_invitations SET status = 'declined', responded_at = now() WHERE id = p_invitation_id;
    RETURN jsonb_build_object('success', false, 'message', 'You are already part of a guild. This invitation was declined.');
  END IF;
  SELECT count(*) INTO v_member_count FROM public.guild_members WHERE guild_id = v_guild.id;
  IF v_member_count >= coalesce(v_guild.max_members, 5) THEN
    RETURN jsonb_build_object('success', false, 'message', 'This guild is full. The invitation remains pending.');
  END IF;
  INSERT INTO public.guild_members (guild_id, student_id) VALUES (v_guild.id, auth.uid());
  UPDATE public.guild_invitations SET status = 'accepted', responded_at = now() WHERE id = p_invitation_id;
  INSERT INTO public.notifications (user_id, message, read)
  VALUES (v_guild.created_by, 'Your invitation to join "' || v_guild.name || '" was accepted.', false);
  RETURN jsonb_build_object('success', true, 'message', 'Invitation accepted. You are now a guild member.');
EXCEPTION WHEN unique_violation THEN
  RETURN jsonb_build_object('success', false, 'message', 'You are already part of a guild.');
END;
$function$;

-- Invitations are now for overall guilds.
CREATE OR REPLACE FUNCTION public.get_my_guild_invitations()
RETURNS TABLE(id uuid, guild_id uuid, guild_name text, subject_code text, inviter_name text, created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $function$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'You must be signed in.'; END IF;
  RETURN QUERY
  SELECT gi.id, gi.guild_id, g.name, 'OVERALL'::text,
    coalesce(p.display_name, p.email, 'Guild Leader'), gi.created_at
  FROM public.guild_invitations gi
  JOIN public.guilds g ON g.id = gi.guild_id
  LEFT JOIN public.profiles p ON p.id = gi.invited_by
  WHERE gi.invitee_id = auth.uid() AND gi.status = 'pending'
  ORDER BY gi.created_at DESC;
END;
$function$;

-- Guild leaderboard: same global guild roster in every subject filter; XP reflects
-- All Subjects or the selected subject. Guild subject_code is now OVERALL.
DROP FUNCTION IF EXISTS public.get_guild_leaderboard(text);
CREATE FUNCTION public.get_guild_leaderboard(p_subject_code text DEFAULT NULL)
RETURNS TABLE(guild_id uuid, guild_name text, subject_code text, member_count integer, total_xp bigint, average_xp numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_subject_filter text := upper(NULLIF(trim(p_subject_code), ''));
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_user_id AND p.role = 'student') THEN
    RAISE EXCEPTION 'Only student accounts can access guild standings';
  END IF;
  IF v_subject_filter IS NOT NULL AND v_subject_filter NOT IN ('CP1','DS','DBM') THEN
    RAISE EXCEPTION 'Unsupported SmartLearn subject code.';
  END IF;
  RETURN QUERY
  WITH roster AS (
    SELECT g.id AS guild_id, g.created_by AS student_id FROM public.guilds g
    UNION
    SELECT gm.guild_id, gm.student_id FROM public.guild_members gm
  ),
  xp AS (
    SELECT rp.student_id,
      SUM(GREATEST(CASE WHEN coalesce(rp.progress->>'xp','') ~ '^-?[0-9]+([.][0-9]+)?$'
        THEN (rp.progress->>'xp')::numeric ELSE 0 END, 0)) AS xp
    FROM public.student_realm_progress rp
    WHERE (left(lower(rp.scenario_id),4) IN ('cp1_','dbm_') OR left(lower(rp.scenario_id),3)='ds_')
      AND (v_subject_filter IS NULL OR CASE
        WHEN left(lower(rp.scenario_id),4)='cp1_' THEN 'CP1'
        WHEN left(lower(rp.scenario_id),3)='ds_' THEN 'DS'
        WHEN left(lower(rp.scenario_id),4)='dbm_' THEN 'DBM' END = v_subject_filter)
    GROUP BY rp.student_id
  ),
  totals AS (
    SELECT g.id AS guild_id, g.name::text AS guild_name,
      count(DISTINCT p.id)::integer AS member_count,
      coalesce(sum(coalesce(xp.xp,0)),0)::numeric AS total_xp
    FROM public.guilds g
    LEFT JOIN roster r ON r.guild_id=g.id
    LEFT JOIN public.profiles p ON p.id=r.student_id AND p.role='student'
    LEFT JOIN xp ON xp.student_id=p.id
    GROUP BY g.id,g.name
  )
  SELECT t.guild_id,t.guild_name,'OVERALL'::text,t.member_count,t.total_xp::bigint,
    CASE WHEN t.member_count>0 THEN round(t.total_xp/t.member_count,2) ELSE 0::numeric END
  FROM totals t
  ORDER BY CASE WHEN t.member_count>0 THEN t.total_xp/t.member_count ELSE 0 END DESC,t.guild_name ASC;
END;
$function$;

REVOKE ALL ON FUNCTION public.invite_guild_member(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.invite_guild_member(uuid,text) TO authenticated;
REVOKE ALL ON FUNCTION public.accept_guild_invitation(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_guild_invitation(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.get_my_guild_invitations() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_guild_invitations() TO authenticated;
REVOKE ALL ON FUNCTION public.get_guild_leaderboard(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_guild_leaderboard(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
