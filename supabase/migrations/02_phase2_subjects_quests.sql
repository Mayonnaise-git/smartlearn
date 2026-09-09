-- ==============================================================================
-- SMARTLEARN — Phase 2: Subjects, Enrollments, Quests & Prerequisites
-- 3NF Compliant with Unique Constraints & RLS Policies
-- ==============================================================================

-- 1. Subjects Table
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE, -- e.g. 'CP1', 'DS', 'DBM'
  professor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Enrollments Junction Table
CREATE TABLE IF NOT EXISTS public.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(student_id, subject_id)
);

-- 3. Quests Table
CREATE TABLE IF NOT EXISTS public.quests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  quest_type TEXT NOT NULL DEFAULT 'assignment' CHECK (quest_type IN ('assignment', 'quiz', 'activity', 'exam')),
  xp_reward INT NOT NULL DEFAULT 100 CHECK (xp_reward >= 0),
  max_score INT NOT NULL DEFAULT 100 CHECK (max_score > 0),
  due_date TIMESTAMPTZ,
  order_index INT NOT NULL DEFAULT 1,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Quest Prerequisites Junction Table (Skill Tree / Progress Map)
CREATE TABLE IF NOT EXISTS public.quest_prerequisites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quest_id UUID NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
  prerequisite_quest_id UUID NOT NULL REFERENCES public.quests(id) ON DELETE CASCADE,
  UNIQUE(quest_id, prerequisite_quest_id),
  CHECK (quest_id != prerequisite_quest_id)
);

-- Enable RLS
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_prerequisites ENABLE ROW LEVEL SECURITY;

-- Subjects Policies
CREATE POLICY "Anyone authenticated can view subjects"
  ON public.subjects FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Professors can manage own subjects"
  ON public.subjects FOR ALL
  USING (auth.uid() = professor_id);

CREATE POLICY "Admins have full access to subjects"
  ON public.subjects FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Enrollments Policies
CREATE POLICY "Students can view own enrollments"
  ON public.enrollments FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Professors can view and manage enrollments in their subjects"
  ON public.enrollments FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.subjects WHERE id = enrollments.subject_id AND professor_id = auth.uid())
  );

CREATE POLICY "Admins have full access to enrollments"
  ON public.enrollments FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Quests Policies
CREATE POLICY "Students can view published quests for enrolled subjects"
  ON public.quests FOR SELECT
  USING (
    is_published = true AND
    EXISTS (SELECT 1 FROM public.enrollments WHERE student_id = auth.uid() AND subject_id = quests.subject_id)
  );

CREATE POLICY "Professors can manage quests in their subjects"
  ON public.quests FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.subjects WHERE id = quests.subject_id AND professor_id = auth.uid())
  );

CREATE POLICY "Admins have full access to quests"
  ON public.quests FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Prerequisites Policies
CREATE POLICY "Anyone enrolled or teaching can view prerequisites"
  ON public.quest_prerequisites FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Professors can manage prerequisites"
  ON public.quest_prerequisites FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.quests q
      JOIN public.subjects s ON q.subject_id = s.id
      WHERE q.id = quest_prerequisites.quest_id AND s.professor_id = auth.uid()
    )
  );
