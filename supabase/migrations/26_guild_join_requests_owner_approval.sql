-- SmartLearn V9: student-initiated guild join requests with owner approval.
-- Apply after migration 25. Existing invitation workflow remains available.

BEGIN;

CREATE TABLE IF NOT EXISTS public.guild_join_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ,
  responded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS guild_join_requests_one_pending_per_student
  ON public.guild_join_requests(student_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS guild_join_requests_guild_pending_idx
  ON public.guild_join_requests(guild_id, created_at DESC)
  WHERE status = 'pending';

ALTER TABLE public.guild_join_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students and guild owners can view relevant join requests"
  ON public.guild_join_requests;
CREATE POLICY "Students and guild owners can view relevant join requests"
  ON public.guild_join_requests FOR SELECT TO authenticated
  USING (
    auth.uid() = student_id
    OR EXISTS (
      SELECT 1 FROM public.guilds g
      WHERE g.id = guild_join_requests.guild_id
        AND g.created_by = auth.uid()
    )
  );

-- Writes are performed only through the SECURITY DEFINER RPCs below.
REVOKE INSERT, UPDATE, DELETE ON public.guild_join_requests FROM anon, authenticated;
GRANT SELECT ON public.guild_join_requests TO authenticated;

CREATE OR REPLACE FUNCTION public.request_to_join_guild(p_guild_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_guild public.guilds%ROWTYPE;
  v_student_role TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Please sign in first.');
  END IF;

  SELECT role INTO v_student_role
  FROM public.profiles WHERE id = auth.uid();

  IF v_student_role IS DISTINCT FROM 'student' THEN
    RETURN jsonb_build_object('success', false, 'message', 'Only student accounts can request to join a guild.');
  END IF;

  SELECT * INTO v_guild
  FROM public.guilds WHERE id = p_guild_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'message', 'Guild not found.');
  END IF;

  IF v_guild.created_by = auth.uid()
     OR EXISTS (SELECT 1 FROM public.guild_members WHERE student_id = auth.uid())
     OR EXISTS (SELECT 1 FROM public.guilds WHERE created_by = auth.uid()) THEN
    RETURN jsonb_build_object('success', false, 'message', 'You are already part of a guild.');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.guild_join_requests
    WHERE student_id = auth.uid() AND status = 'pending'
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'You already have a pending guild join request.');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.guild_invitations
    WHERE invitee_id = auth.uid() AND status = 'pending'
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'You already have a pending guild invitation. Respond to it first.');
  END IF;

  IF (
    SELECT count(*) FROM public.guild_members WHERE guild_id = p_guild_id
  ) >= coalesce(v_guild.max_members, 5) THEN
    RETURN jsonb_build_object('success', false, 'message', 'This guild is already full.');
  END IF;

  INSERT INTO public.guild_join_requests (guild_id, student_id)
  VALUES (p_guild_id, auth.uid());

  INSERT INTO public.notifications (user_id, message, read)
  VALUES (
    v_guild.created_by,
    'A student requested to join your guild "' || v_guild.name || '". Open Guild Hub to review the request.',
    false
  );

  RETURN jsonb_build_object('success', true, 'message', 'Join request sent. Wait for the guild owner to approve it.');
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('success', false, 'message', 'You already have a pending guild join request or belong to a guild.');
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_guild_join_requests()
RETURNS TABLE (
  request_id UUID,
  guild_id UUID,
  guild_name TEXT,
  student_id UUID,
  student_name TEXT,
  student_email TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  RETURN QUERY
  SELECT r.id, r.guild_id, g.name,
         p.id,
         coalesce(p.display_name, split_part(p.email, '@', 1)),
         p.email,
         r.created_at
  FROM public.guild_join_requests r
  JOIN public.guilds g ON g.id = r.guild_id
  JOIN public.profiles p ON p.id = r.student_id
  WHERE g.created_by = auth.uid()
    AND r.status = 'pending'
  ORDER BY r.created_at ASC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_pending_guild_join_request()
RETURNS TABLE (guild_id UUID, status TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT r.guild_id, r.status
  FROM public.guild_join_requests r
  WHERE r.student_id = auth.uid()
    AND r.status = 'pending';
$function$;

CREATE OR REPLACE FUNCTION public.respond_to_guild_join_request(
  p_request_id UUID,
  p_approve BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
  v_request public.guild_join_requests%ROWTYPE;
  v_guild public.guilds%ROWTYPE;
  v_member_count INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Please sign in first.');
  END IF;

  SELECT * INTO v_request
  FROM public.guild_join_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND OR v_request.status <> 'pending' THEN
    RETURN jsonb_build_object('success', false, 'message', 'This join request is no longer pending.');
  END IF;

  SELECT * INTO v_guild
  FROM public.guilds
  WHERE id = v_request.guild_id
  FOR UPDATE;

  IF NOT FOUND OR v_guild.created_by IS DISTINCT FROM auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'message', 'Only this guild owner can respond to the request.');
  END IF;

  IF NOT p_approve THEN
    UPDATE public.guild_join_requests
    SET status = 'rejected', responded_at = now(), responded_by = auth.uid()
    WHERE id = p_request_id;

    INSERT INTO public.notifications (user_id, message, read)
    VALUES (v_request.student_id, 'Your request to join "' || v_guild.name || '" was declined by the guild owner.', false);

    RETURN jsonb_build_object('success', true, 'message', 'Join request rejected.');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_request.student_id AND role = 'student'
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'Only student accounts can join guilds.');
  END IF;

  IF EXISTS (SELECT 1 FROM public.guild_members WHERE student_id = v_request.student_id)
     OR EXISTS (SELECT 1 FROM public.guilds WHERE created_by = v_request.student_id) THEN
    UPDATE public.guild_join_requests
    SET status = 'rejected', responded_at = now(), responded_by = auth.uid()
    WHERE id = p_request_id;
    RETURN jsonb_build_object('success', false, 'message', 'This student has already joined another guild. The request was closed.');
  END IF;

  SELECT count(*) INTO v_member_count
  FROM public.guild_members WHERE guild_id = v_guild.id;

  IF v_member_count >= coalesce(v_guild.max_members, 5) THEN
    RETURN jsonb_build_object('success', false, 'message', 'This guild is full. The request remains pending.');
  END IF;

  INSERT INTO public.guild_members (guild_id, student_id)
  VALUES (v_guild.id, v_request.student_id);

  UPDATE public.guild_join_requests
  SET status = 'approved', responded_at = now(), responded_by = auth.uid()
  WHERE id = p_request_id;

  INSERT INTO public.notifications (user_id, message, read)
  VALUES (v_request.student_id, 'Your request to join "' || v_guild.name || '" was approved. You are now a guild member.', false);

  RETURN jsonb_build_object('success', true, 'message', 'Request approved. The student has joined your guild.');
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('success', false, 'message', 'The student already belongs to a guild.');
END;
$function$;

REVOKE ALL ON FUNCTION public.request_to_join_guild(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_guild_join_requests() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_pending_guild_join_request() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.respond_to_guild_join_request(UUID, BOOLEAN) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.request_to_join_guild(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_guild_join_requests() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_pending_guild_join_request() TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_guild_join_request(UUID, BOOLEAN) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
