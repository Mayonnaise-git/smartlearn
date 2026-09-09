-- ==============================================================================
-- SMARTLEARN — Phase 6: At-Risk Intervention & Realtime Notifications
-- Early warning system and notification dispatch
-- ==============================================================================

-- 1. At-Risk Flags Table
CREATE TABLE IF NOT EXISTS public.at_risk_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  risk_reason TEXT NOT NULL,
  risk_score FLOAT NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
  is_resolved BOOLEAN NOT NULL DEFAULT false,
  flagged_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

-- 2. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT NOT NULL DEFAULT 'system' CHECK (notification_type IN ('badge', 'xp', 'at_risk', 'system', 'guild')),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.at_risk_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- At-risk flags policies
CREATE POLICY "Admins and professors can view at-risk flags"
  ON public.at_risk_flags FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'professor'))
  );

CREATE POLICY "Admins and professors can update at-risk flags"
  ON public.at_risk_flags FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'professor'))
  );

-- Notifications policies
CREATE POLICY "Users can view and manage own notifications"
  ON public.notifications FOR ALL
  USING (auth.uid() = recipient_id);
