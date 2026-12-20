-- ==============================================================================
-- SMARTLEARN — Migration 27: AI Program Competencies, Syllabus Alignment & Mastery
-- Additive & data-preserving migration for Capstone Defense Revisions:
--   1. Program Competencies (PLMun CITCS PO1-PO5)
--   2. Syllabus Topic Alignments (CLOs, Weeks, Term Periods, Target Mastery)
--   3. Active Syllabus Schedule Settings (Prelim / Midterm / Finals + Active Week)
--   4. Optional Syllabus/Competency alignment metadata on Academic Quests
-- Apply once in Supabase SQL Editor after Migration 26.
-- ==============================================================================

BEGIN;

-- 1. Program Competencies Table
CREATE TABLE IF NOT EXISTS public.program_competencies (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  program TEXT NOT NULL DEFAULT 'BSCS / BSIT (CITCS)',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Syllabus Topic Alignments Table
CREATE TABLE IF NOT EXISTS public.syllabus_topics (
  topic_id TEXT PRIMARY KEY,
  subject_code TEXT NOT NULL CHECK (subject_code IN ('CP1', 'DS', 'DBM')),
  clo_code TEXT NOT NULL,
  clo_statement TEXT NOT NULL,
  competency_ids TEXT[] NOT NULL DEFAULT '{}',
  term_period TEXT NOT NULL CHECK (term_period IN ('prelim', 'midterm', 'finals')),
  week_start INTEGER NOT NULL CHECK (week_start BETWEEN 1 AND 18),
  week_end INTEGER NOT NULL CHECK (week_end BETWEEN 1 AND 18 AND week_end >= week_start),
  target_mastery_score INTEGER NOT NULL DEFAULT 75 CHECK (target_mastery_score BETWEEN 50 AND 100),
  prerequisite_topic_ids TEXT[] NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Active Syllabus Window Settings (allows professors/admins to advance Prelim -> Midterm -> Finals)
CREATE TABLE IF NOT EXISTS public.syllabus_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  active_term TEXT NOT NULL DEFAULT 'prelim' CHECK (active_term IN ('prelim', 'midterm', 'finals')),
  active_week INTEGER NOT NULL DEFAULT 4 CHECK (active_week BETWEEN 1 AND 18),
  academic_year TEXT NOT NULL DEFAULT '2026-2027',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Optional Syllabus/Competency Alignment Columns on Academic Quests
ALTER TABLE public.quests
  ADD COLUMN IF NOT EXISTS topic_id TEXT,
  ADD COLUMN IF NOT EXISTS competency_code TEXT,
  ADD COLUMN IF NOT EXISTS term_period TEXT CHECK (term_period IS NULL OR term_period IN ('prelim', 'midterm', 'finals')),
  ADD COLUMN IF NOT EXISTS difficulty_tier TEXT CHECK (difficulty_tier IS NULL OR difficulty_tier IN ('foundational', 'intermediate', 'advanced'));

-- 5. Enable RLS & Policies
ALTER TABLE public.program_competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can view program competencies" ON public.program_competencies;
CREATE POLICY "Authenticated users can view program competencies"
  ON public.program_competencies FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Professors and admins can manage program competencies" ON public.program_competencies;
CREATE POLICY "Professors and admins can manage program competencies"
  ON public.program_competencies FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  );

DROP POLICY IF EXISTS "Authenticated users can view syllabus topics" ON public.syllabus_topics;
CREATE POLICY "Authenticated users can view syllabus topics"
  ON public.syllabus_topics FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Professors and admins can manage syllabus topics" ON public.syllabus_topics;
CREATE POLICY "Professors and admins can manage syllabus topics"
  ON public.syllabus_topics FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  );

DROP POLICY IF EXISTS "Authenticated users can view syllabus settings" ON public.syllabus_settings;
CREATE POLICY "Authenticated users can view syllabus settings"
  ON public.syllabus_settings FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Professors and admins can manage syllabus settings" ON public.syllabus_settings;
CREATE POLICY "Professors and admins can manage syllabus settings"
  ON public.syllabus_settings FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  );

-- 6. Seed PLMun CITCS Program Competencies (PO1-PO5)
INSERT INTO public.program_competencies (id, code, title, description, program)
VALUES
  ('PO1', 'PO1', 'Computing Fundamentals & Logic', 'Apply foundational programming logic, data types, control flow, and computational reasoning to solve structured computing problems.', 'BSCS / BSIT (CITCS)'),
  ('PO2', 'PO2', 'Modular Software Construction', 'Design, implement, and verify modular, reusable code components using functions, scope discipline, and structured memory collections.', 'BSCS / BSIT (CITCS)'),
  ('PO3', 'PO3', 'Algorithmic & Data Structure Analysis', 'Select, implement, and evaluate linear and hierarchical data structures and algorithms with sound time-space complexity analysis.', 'BSCS / BSIT (CITCS)'),
  ('PO4', 'PO4', 'Relational Data Modeling & Querying', 'Model normalized relational database schemas and formulate accurate DDL/DML and multi-table SQL queries for information retrieval.', 'BSCS / BSIT (CITCS)'),
  ('PO5', 'PO5', 'Data Integrity, Reliability & Optimization', 'Ensure transactional integrity (ACID), safe memory/pointer operations, and optimized query/algorithmic performance in computing systems.', 'BSCS / BSIT (CITCS)')
ON CONFLICT (id) DO NOTHING;

-- 7. Seed 15 Canonical Syllabus Topic Alignments (CP1, DS, DBM)
INSERT INTO public.syllabus_topics (topic_id, subject_code, clo_code, clo_statement, competency_ids, term_period, week_start, week_end, target_mastery_score, prerequisite_topic_ids)
VALUES
  ('cp1_variables', 'CP1', 'CP1-CLO1', 'Declare appropriate primitive data types and evaluate arithmetic/logical expressions accurately.', ARRAY['PO1'], 'prelim', 1, 3, 75, ARRAY[]::TEXT[]),
  ('cp1_conditionals', 'CP1', 'CP1-CLO2', 'Construct branching decision structures (if-else, nested conditionals, switch) to control program flow.', ARRAY['PO1'], 'prelim', 4, 6, 75, ARRAY['cp1_variables']),
  ('cp1_loops', 'CP1', 'CP1-CLO3', 'Implement definite and indefinite iteration constructs while preventing off-by-one and infinite loop defects.', ARRAY['PO1','PO2'], 'midterm', 7, 10, 75, ARRAY['cp1_conditionals']),
  ('cp1_functions', 'CP1', 'CP1-CLO4', 'Decompose problems into modular functions using proper parameter passing, scope rules, and return values.', ARRAY['PO2'], 'midterm', 11, 12, 75, ARRAY['cp1_loops']),
  ('cp1_arrays', 'CP1', 'CP1-CLO5', 'Manipulate single- and multi-dimensional arrays safely within memory bounds for structured data storage.', ARRAY['PO2','PO3'], 'finals', 13, 18, 75, ARRAY['cp1_functions']),

  ('ds_pointers', 'DS', 'DS-CLO1', 'Manage memory addresses, dereferencing, and dynamic heap allocation safely without memory leaks.', ARRAY['PO3','PO5'], 'prelim', 1, 3, 75, ARRAY[]::TEXT[]),
  ('ds_linked_lists', 'DS', 'DS-CLO2', 'Construct and traverse singly and doubly linked lists using pointer manipulation.', ARRAY['PO3'], 'prelim', 4, 6, 75, ARRAY['ds_pointers']),
  ('ds_stacks_queues', 'DS', 'DS-CLO3', 'Apply LIFO stack and FIFO queue abstract data types to real-world buffering and evaluation tasks.', ARRAY['PO2','PO3'], 'midterm', 7, 10, 75, ARRAY['ds_linked_lists']),
  ('ds_trees', 'DS', 'DS-CLO4', 'Implement Binary Search Trees and perform In-order, Pre-order, and Post-order recursive traversals.', ARRAY['PO3'], 'midterm', 11, 12, 75, ARRAY['ds_stacks_queues']),
  ('ds_sorting_complexity', 'DS', 'DS-CLO5', 'Analyze algorithm efficiency using Big-O notation and select appropriate sorting strategies.', ARRAY['PO3','PO5'], 'finals', 13, 18, 75, ARRAY['ds_trees']),

  ('dbm_relational', 'DBM', 'DBM-CLO1', 'Design relational schemas with valid primary keys, foreign keys, and referential cardinality constraints.', ARRAY['PO4'], 'prelim', 1, 3, 75, ARRAY[]::TEXT[]),
  ('dbm_normalization', 'DBM', 'DBM-CLO2', 'Normalize relational tables through 1NF, 2NF, and 3NF to eliminate data redundancy and update anomalies.', ARRAY['PO4','PO5'], 'prelim', 4, 6, 75, ARRAY['dbm_relational']),
  ('dbm_sql_basics', 'DBM', 'DBM-CLO3', 'Write accurate SQL DDL and DML statements to define schemas and manipulate relational records.', ARRAY['PO4'], 'midterm', 7, 10, 75, ARRAY['dbm_normalization']),
  ('dbm_sql_joins', 'DBM', 'DBM-CLO4', 'Combine multi-table datasets using INNER/OUTER JOINs, GROUP BY aggregations, and HAVING filters.', ARRAY['PO4'], 'midterm', 11, 12, 75, ARRAY['dbm_sql_basics']),
  ('dbm_transactions', 'DBM', 'DBM-CLO5', 'Enforce ACID transactional guarantees and apply indexing strategies for reliable database performance.', ARRAY['PO4','PO5'], 'finals', 13, 18, 75, ARRAY['dbm_sql_joins'])
ON CONFLICT (topic_id) DO NOTHING;

-- 8. Seed Default Active Syllabus Window
INSERT INTO public.syllabus_settings (id, active_term, active_week, academic_year)
VALUES ('default', 'prelim', 4, '2026-2027')
ON CONFLICT (id) DO NOTHING;

COMMIT;
