export type UserRole = 'student' | 'professor' | 'admin';

export type QuestType = 'assignment' | 'quiz' | 'activity' | 'exam';

export type SubmissionStatus = 'pending' | 'graded' | 'returned';

export type BadgeType = 'quest' | 'streak' | 'score' | 'milestone' | 'guild';

export type NotificationType = 'badge' | 'xp' | 'at_risk' | 'system' | 'guild';

export type RiskLevel = 'low' | 'medium' | 'high';

// Phase 1: Profiles
export interface Profile {
  id: string; // matches auth.users.id
  email: string;
  role: UserRole;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  equipped_reward_type?: string | null;
  equipped_reward_id?: string | null;
}

// Phase 2: Subjects & Quests
export interface Subject {
  id: string;
  name: string;
  code: string; // e.g. "CP1", "DS", "DBM"
  created_by: string | null;
  description: string | null;
  is_active?: boolean;
  created_at: string;
}

export interface Enrollment {
  id: string;
  student_id: string;
  subject_id: string;
  enrolled_at: string;
  subject?: Subject;
  student?: Profile;
}

export interface Quest {
  id: string;
  subject_id: string;
  title: string;
  description: string | null;
  quest_type: QuestType;
  xp_reward: number;
  max_score: number;
  due_date: string | null;
  order_index: number;
  is_published: boolean;
  created_at: string;
  prerequisites?: string[]; // array of prerequisite quest IDs
  subject?: Subject;
  canonical_key?: string | null;
  topic_id?: string | null;
  topic_name?: string | null;
  difficulty_tier?: 'foundational' | 'intermediate' | 'advanced' | null;
  interactive_data?: InteractiveQuestData | null;
}

export interface QuestPrerequisite {
  id: string;
  quest_id: string;
  prerequisite_quest_id: string;
}

// Phase 3: Reward Engine & Gamification
export interface Submission {
  id: string;
  quest_id: string;
  student_id: string;
  file_url: string | null;
  answer_text: string | null;
  score: number | null;
  status: SubmissionStatus;
  graded_by: string | null;
  graded_at: string | null;
  submitted_at: string;
  quest?: Quest;
  student?: Profile;
  grader?: Profile;
}

export interface XpTransaction {
  id: string;
  student_id: string;
  subject_id: string | null;
  quest_id: string | null;
  xp_amount: number;
  reason: string;
  created_at: string;
}

export interface XpLevel {
  level: number;
  min_xp: number;
  title: string;
}

export interface BadgeRule {
  type: 'quest_count' | 'streak' | 'avg_score' | 'total_xp' | 'guild_quests';
  subject_code?: string;
  count?: number;
  days?: number;
  min_avg?: number;
  min_quests?: number;
  min_xp?: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon_url: string | null;
  badge_type: BadgeType;
  rule_json: BadgeRule;
  created_at: string;
}

export interface UserBadge {
  id: string;
  student_id: string;
  badge_id: string;
  awarded_at: string;
  badge?: Badge;
}

export interface Streak {
  id: string;
  student_id: string;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
}

// Phase 4: Guilds
export interface Guild {
  id: string;
  name: string;
  description: string | null;
  subject_id: string | null;
  created_by: string;
  max_members: number;
  created_at: string;
  member_count?: number;
  total_xp?: number;
  subject?: Subject;
  leader?: Profile;
}

export interface GuildMember {
  id: string;
  guild_id: string;
  student_id: string;
  joined_at: string;
  student?: Profile;
}

// Phase 5: Leaderboard
export interface LeaderboardCache {
  id: string;
  student_id: string;
  subject_id: string;
  total_xp: number;
  rank: number;
  updated_at: string;
  student?: Profile;
  subject?: Subject;
}

// Phase 6: Admin & At-Risk
export interface AtRiskFlag {
  id: string;
  student_id: string;
  subject_id: string;
  risk_reason: string;
  risk_score: number;
  is_resolved: boolean;
  flagged_at: string;
  resolved_at: string | null;
  student?: Profile;
  subject?: Subject;
}

export interface Notification {
  id: string;
  recipient_id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  created_at: string;
}

// UI State & Helper Types
export type QuestProgressStatus = 'locked' | 'unlocked' | 'submitted' | 'completed' | 'returned';

export interface QuestNode {
  quest: Quest;
  status: QuestProgressStatus;
  submission?: Submission;
  prerequisites: Quest[];
}

// ==============================================================================
// Phase 2: Topics, Difficulty Assessments & Self-Evaluating Quests
// Unified Gamified Learning Intervention for CP1, DS, DBM
// ==============================================================================

export type TopicDifficultyRating = 'confident' | 'moderate' | 'struggling';

export interface Topic {
  id: string;
  subject_code: 'CP1' | 'DS' | 'DBM' | string;
  name: string;
  description: string;
  order_index: number;
  realm_title: string;
  icon_name?: string;
}

export interface StudentTopicDifficulty {
  student_id: string;
  topic_id: string;
  subject_code: string;
  difficulty: TopicDifficultyRating;
  updated_at: string;
}

export type InteractiveExerciseType = 'quiz' | 'code_analysis' | 'syntax_puzzle';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_option_index: number;
  explanation: string;
}

export interface CodeVerificationRule {
  language: 'cpp' | 'java' | 'c' | 'sql' | 'pseudocode' | 'text';
  starter_code: string;
  required_keywords: string[];
  forbidden_keywords?: string[];
  solution_hint?: string;
  sample_solution?: string;
  task_context?: string;
  instructions?: string;
  requirements?: string[];
  expected_output?: string;
  example_input?: string;
  example_output?: string;
}

export interface InteractiveQuestData {
  exercise_type: InteractiveExerciseType;
  concept_summary: string;
  key_takeaways: string[];
  quiz_questions?: QuizQuestion[];
  code_verification?: CodeVerificationRule;
}

export interface UnifiedQuest extends Quest {
  topic_id?: string;
  topic_name?: string;
  difficulty_tier?: 'foundational' | 'intermediate' | 'advanced';
  interactive_data?: InteractiveQuestData;
}
