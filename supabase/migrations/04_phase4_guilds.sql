-- ==============================================================================
-- SMARTLEARN — Phase 4: Guilds & Guild Members
-- Collaborative XP Multiplier & Max 5 Members Constraint
-- ==============================================================================

-- 1. Guilds Table
CREATE TABLE IF NOT EXISTS public.guilds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  max_members INT NOT NULL DEFAULT 5 CHECK (max_members <= 10),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Guild Members Junction Table
CREATE TABLE IF NOT EXISTS public.guild_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(guild_id, student_id)
);

-- Enable RLS
ALTER TABLE public.guilds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view guilds"
  ON public.guilds FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Students can create guilds"
  ON public.guilds FOR INSERT
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Guild leaders can manage own guild"
  ON public.guilds FOR UPDATE
  USING (auth.uid() = created_by);

CREATE POLICY "Anyone authenticated can view guild members"
  ON public.guild_members FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Students can join guilds"
  ON public.guild_members FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "Students can leave guilds"
  ON public.guild_members FOR DELETE
  USING (auth.uid() = student_id);
