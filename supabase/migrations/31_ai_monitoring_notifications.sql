-- Migration 31: AI-Powered Professor & Administrator Notifications & Student Monitoring
-- Strictly role-scoped so professors and authorized admins receive real-time mastery alerts
-- and students can never view other students' private monitoring profiles or notifications.

CREATE TABLE IF NOT EXISTS public.ai_monitoring_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_role TEXT NOT NULL DEFAULT 'professor' CHECK (recipient_role IN ('professor', 'admin', 'all_faculty')),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  subject_code TEXT NOT NULL DEFAULT 'CP1',
  topic_id TEXT NOT NULL,
  topic_name TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'mastery_achieved',
      'difficulty_unlocked',
      'academic_assistance',
      'performance_decline',
      'learning_improvement',
      'entrance_pass_evaluated'
    )
  ),
  classification TEXT NOT NULL CHECK (
    classification IN (
      'high_mastery',
      'progressing_well',
      'needs_attention',
      'at_risk',
      'insufficient_data'
    )
  ),
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('positive', 'info', 'warning', 'critical')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  reason TEXT NOT NULL,
  recommended_action TEXT NOT NULL,
  dedupe_key TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_mon_notif_recipient ON public.ai_monitoring_notifications(recipient_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_mon_notif_student ON public.ai_monitoring_notifications(student_id, topic_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_mon_notif_dedupe ON public.ai_monitoring_notifications(dedupe_key, resolved);

CREATE TABLE IF NOT EXISTS public.ai_notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  frequency TEXT NOT NULL DEFAULT 'realtime' CHECK (frequency IN ('realtime', 'daily_digest', 'weekly_summary')),
  notify_mastery BOOLEAN NOT NULL DEFAULT TRUE,
  notify_unlock BOOLEAN NOT NULL DEFAULT TRUE,
  notify_struggle BOOLEAN NOT NULL DEFAULT TRUE,
  notify_decline BOOLEAN NOT NULL DEFAULT TRUE,
  notify_improvement BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ai_monitoring_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_notification_preferences ENABLE ROW LEVEL SECURITY;

-- Only professors and admins can read/update AI monitoring notifications; students cannot access them.
DROP POLICY IF EXISTS "Faculty and admins can read AI monitoring notifications" ON public.ai_monitoring_notifications;
CREATE POLICY "Faculty and admins can read AI monitoring notifications"
  ON public.ai_monitoring_notifications
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  );

DROP POLICY IF EXISTS "Authenticated users can insert AI monitoring alerts for faculty" ON public.ai_monitoring_notifications;
CREATE POLICY "Authenticated users can insert AI monitoring alerts for faculty"
  ON public.ai_monitoring_notifications
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Faculty and admins can update AI monitoring notifications" ON public.ai_monitoring_notifications;
CREATE POLICY "Faculty and admins can update AI monitoring notifications"
  ON public.ai_monitoring_notifications
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('professor', 'admin')
    )
  );

-- Users manage their own notification preferences
DROP POLICY IF EXISTS "Faculty manage own notification preferences" ON public.ai_notification_preferences;
CREATE POLICY "Faculty manage own notification preferences"
  ON public.ai_notification_preferences
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
