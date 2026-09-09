-- ==============================================================================
-- SMARTLEARN — Phase 3: Reward Engine & Gamification Tables
-- Submissions, XP Transactions, Levels, Badges, Streaks
-- ==============================================================================

-- 1. Submissions Table
CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quest_id UUID NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_url TEXT,
  answer_text TEXT,
  score INT CHECK (score >= 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'graded', 'returned')),
  graded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  graded_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(quest_id, student_id)
);

-- 2. XP Transactions Table
CREATE TABLE IF NOT EXISTS public.xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  quest_id UUID REFERENCES public.quests(id) ON DELETE SET NULL,
  xp_amount INT NOT NULL CHECK (xp_amount > 0),
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. XP Levels Reference Table
CREATE TABLE IF NOT EXISTS public.xp_levels (
  level INT PRIMARY KEY,
  min_xp INT NOT NULL UNIQUE,
  title TEXT NOT NULL
);

-- Populate standard XP Level references
INSERT INTO public.xp_levels (level, min_xp, title) VALUES
  (1, 0, 'Freshman Coder'),
  (2, 100, 'Script Apprentice'),
  (3, 300, 'Bug Hunter'),
  (4, 600, 'Logic Weaver'),
  (5, 1000, 'Algorithm Adept'),
  (6, 1500, 'Data Artisan'),
  (7, 2100, 'System Architect'),
  (8, 2800, 'Code Sage'),
  (9, 3600, 'Tech Virtuoso'),
  (10, 4500, 'CITCS Legend')
ON CONFLICT (level) DO NOTHING;

-- 4. Badges Table
CREATE TABLE IF NOT EXISTS public.badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  icon_url TEXT,
  badge_type TEXT NOT NULL DEFAULT 'quest' CHECK (badge_type IN ('quest', 'streak', 'score', 'milestone', 'guild')),
  rule_json JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. User Badges Junction Table
CREATE TABLE IF NOT EXISTS public.user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  awarded_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(student_id, badge_id)
);

-- 6. Streaks Table
CREATE TABLE IF NOT EXISTS public.streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_streak INT NOT NULL DEFAULT 1,
  longest_streak INT NOT NULL DEFAULT 1,
  last_activity_date DATE DEFAULT CURRENT_DATE
);

-- Enable RLS
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;

-- Submissions Policies
CREATE POLICY "Students can view and manage own submissions"
  ON public.submissions FOR ALL
  USING (auth.uid() = student_id);

CREATE POLICY "Professors can grade submissions for their subjects"
  ON public.submissions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.quests q
      JOIN public.subjects s ON q.subject_id = s.id
      WHERE q.id = submissions.quest_id AND s.professor_id = auth.uid()
    )
  );

-- XP Transactions Policies
CREATE POLICY "Students can view own XP history"
  ON public.xp_transactions FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Professors and Admins can view XP transactions"
  ON public.xp_transactions FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('professor', 'admin'))
  );

-- Levels & Badges are readable by all authenticated users
CREATE POLICY "Levels readable by everyone" ON public.xp_levels FOR SELECT USING (true);
CREATE POLICY "Badges readable by everyone" ON public.badges FOR SELECT USING (true);
CREATE POLICY "User badges readable by everyone" ON public.user_badges FOR SELECT USING (true);
CREATE POLICY "Streaks readable by everyone" ON public.streaks FOR SELECT USING (true);
