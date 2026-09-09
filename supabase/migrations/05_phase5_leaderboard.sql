-- ==============================================================================
-- SMARTLEARN — Phase 5: Realtime Leaderboard Cache
-- Materialized rank cache for high-frequency queries respecting connection limits
-- ==============================================================================

-- 1. Leaderboard Cache Table
CREATE TABLE IF NOT EXISTS public.leaderboard_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  total_xp INT NOT NULL DEFAULT 0,
  rank INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(student_id, subject_id)
);

-- Enable RLS
ALTER TABLE public.leaderboard_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view leaderboard"
  ON public.leaderboard_cache FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- 2. Stored Procedure to Refresh Ranks for a Subject
CREATE OR REPLACE FUNCTION public.refresh_leaderboard_ranks(p_subject_id UUID)
RETURNS VOID AS $$
BEGIN
  -- Insert or update aggregated XP for all enrolled students
  INSERT INTO public.leaderboard_cache (student_id, subject_id, total_xp, rank, updated_at)
  SELECT 
    e.student_id,
    e.subject_id,
    COALESCE(SUM(xt.xp_amount), 0) AS total_xp,
    RANK() OVER (ORDER BY COALESCE(SUM(xt.xp_amount), 0) DESC) AS rank,
    now()
  FROM public.enrollments e
  LEFT JOIN public.xp_transactions xt 
    ON xt.student_id = e.student_id AND xt.subject_id = e.subject_id
  WHERE e.subject_id = p_subject_id
  GROUP BY e.student_id, e.subject_id
  ON CONFLICT (student_id, subject_id)
  DO UPDATE SET
    total_xp = EXCLUDED.total_xp,
    rank = EXCLUDED.rank,
    updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
