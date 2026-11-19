-- ==============================================================================
-- SMARTLEARN V4 — Student self-enrollment + safer Guild Management
-- Run this once in Supabase SQL Editor after migrations 01-07.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1) STUDENT SELF-ENROLLMENT
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Students can enroll themselves" ON public.enrollments;
CREATE POLICY "Students can enroll themselves"
  ON public.enrollments FOR INSERT
  WITH CHECK (
    auth.uid() = student_id
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'student'
    )
  );

DROP POLICY IF EXISTS "Students can drop own enrollment" ON public.enrollments;
CREATE POLICY "Students can drop own enrollment"
  ON public.enrollments FOR DELETE
  USING (auth.uid() = student_id);

-- ------------------------------------------------------------------------------
-- 2) GUILD NAME MUST BE UNIQUE (case-insensitive + ignores outer spaces)
-- ------------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS guilds_name_unique_ci
  ON public.guilds (lower(btrim(name)));

-- ------------------------------------------------------------------------------
-- 3) GUILD LEADER CAN DELETE OWN GUILD AND KICK MEMBERS
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "Guild leaders can delete own guild" ON public.guilds;
CREATE POLICY "Guild leaders can delete own guild"
  ON public.guilds FOR DELETE
  USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "Guild leaders can remove members" ON public.guild_members;
CREATE POLICY "Guild leaders can remove members"
  ON public.guild_members FOR DELETE
  USING (
    auth.uid() = student_id
    OR EXISTS (
      SELECT 1 FROM public.guilds g
      WHERE g.id = guild_members.guild_id
        AND g.created_by = auth.uid()
    )
  );

-- ------------------------------------------------------------------------------
-- 4) AUTO-ADD THE CREATOR AS GUILD LEADER MEMBER
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.add_guild_creator_as_member()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.guild_members (guild_id, student_id)
  VALUES (NEW.id, NEW.created_by)
  ON CONFLICT (guild_id, student_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_add_guild_creator_as_member ON public.guilds;
CREATE TRIGGER trg_add_guild_creator_as_member
  AFTER INSERT ON public.guilds
  FOR EACH ROW
  EXECUTE FUNCTION public.add_guild_creator_as_member();

-- Backfill leaders for guilds created before this migration.
INSERT INTO public.guild_members (guild_id, student_id)
SELECT g.id, g.created_by
FROM public.guilds g
ON CONFLICT (guild_id, student_id) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 5) HARD MEMBER LIMIT AT DATABASE LEVEL
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_guild_member_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_max_members INT;
  v_member_count INT;
BEGIN
  SELECT max_members INTO v_max_members
  FROM public.guilds
  WHERE id = NEW.guild_id;

  SELECT count(*) INTO v_member_count
  FROM public.guild_members
  WHERE guild_id = NEW.guild_id;

  IF v_max_members IS NULL THEN
    RAISE EXCEPTION 'Guild not found';
  END IF;

  IF v_member_count >= v_max_members THEN
    RAISE EXCEPTION 'Guild is already full';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_guild_member_limit ON public.guild_members;
CREATE TRIGGER trg_enforce_guild_member_limit
  BEFORE INSERT ON public.guild_members
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_guild_member_limit();

-- ------------------------------------------------------------------------------
-- 6) LEADER INVITES A STUDENT BY PLMUN EMAIL
--    The invited student must be enrolled in the guild's subject.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.invite_guild_member(
  p_guild_id UUID,
  p_student_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_guild public.guilds%ROWTYPE;
  v_student public.profiles%ROWTYPE;
  v_member_count INT;
BEGIN
  SELECT * INTO v_guild
  FROM public.guilds
  WHERE id = p_guild_id;

  IF v_guild.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Guild not found.');
  END IF;

  IF v_guild.created_by <> auth.uid() THEN
    RETURN jsonb_build_object('success', false, 'message', 'Only the guild leader can invite members.');
  END IF;

  SELECT * INTO v_student
  FROM public.profiles
  WHERE lower(email) = lower(btrim(p_student_email))
    AND role = 'student'
  LIMIT 1;

  IF v_student.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'No student account found with that email.');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.enrollments e
    WHERE e.student_id = v_student.id
      AND e.subject_id = v_guild.subject_id
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'That student is not enrolled in this guild subject.');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.guild_members gm
    WHERE gm.guild_id = p_guild_id
      AND gm.student_id = v_student.id
  ) THEN
    RETURN jsonb_build_object('success', false, 'message', 'That student is already in this guild.');
  END IF;

  SELECT count(*) INTO v_member_count
  FROM public.guild_members
  WHERE guild_id = p_guild_id;

  IF v_member_count >= v_guild.max_members THEN
    RETURN jsonb_build_object('success', false, 'message', 'Guild is already full.');
  END IF;

  INSERT INTO public.guild_members (guild_id, student_id)
  VALUES (p_guild_id, v_student.id);

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Member added successfully.',
    'student_id', v_student.id,
    'display_name', COALESCE(v_student.display_name, split_part(v_student.email, '@', 1)),
    'email', v_student.email
  );
END;
$$;

REVOKE ALL ON FUNCTION public.invite_guild_member(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.invite_guild_member(UUID, TEXT) TO authenticated;

-- ------------------------------------------------------------------------------
-- 7) SAFE MEMBER DIRECTORY FOR GUILD CARDS
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_guild_members(p_guild_id UUID)
RETURNS TABLE (
  student_id UUID,
  display_name TEXT,
  email TEXT,
  joined_at TIMESTAMPTZ,
  is_leader BOOLEAN
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id AS student_id,
    COALESCE(p.display_name, split_part(p.email, '@', 1)) AS display_name,
    p.email,
    gm.joined_at,
    (g.created_by = p.id) AS is_leader
  FROM public.guild_members gm
  JOIN public.profiles p ON p.id = gm.student_id
  JOIN public.guilds g ON g.id = gm.guild_id
  WHERE gm.guild_id = p_guild_id
    AND auth.uid() IS NOT NULL
  ORDER BY (g.created_by = p.id) DESC, gm.joined_at ASC;
$$;

REVOKE ALL ON FUNCTION public.get_guild_members(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_guild_members(UUID) TO authenticated;
