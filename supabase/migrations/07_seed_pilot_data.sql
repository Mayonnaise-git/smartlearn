-- ==============================================================================
-- SMARTLEARN — Phase 7: Seed Initial Pilot Subjects & Badges
-- ==============================================================================

-- Seed Initial Badges
INSERT INTO public.badges (name, description, badge_type, rule_json) VALUES
  ('First Commit', 'Submit your very first quest in any CITCS subject', 'milestone', '{"type": "quest_count", "count": 1}'::jsonb),
  ('Syntax Slayer', 'Complete 10 quests in Computer Programming 1', 'quest', '{"type": "quest_count", "subject_code": "CP1", "count": 10}'::jsonb),
  ('Linked List Legend', 'Complete all mission chains in Data Structures', 'quest', '{"type": "quest_count", "subject_code": "DS", "count": 8}'::jsonb),
  ('Query Master', 'Earn 500 XP in Database Management Systems', 'milestone', '{"type": "total_xp", "subject_code": "DBM", "min_xp": 500}'::jsonb),
  ('Streak Warrior', 'Maintain a 7-day continuous learning streak', 'streak', '{"type": "streak", "days": 7}'::jsonb),
  ('Flawless Code', 'Achieve an average score of 95%+ across 5 graded quests', 'score', '{"type": "avg_score", "min_avg": 95, "min_quests": 5}'::jsonb)
ON CONFLICT (name) DO NOTHING;
