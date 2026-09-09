import { XpLevel, Badge } from '@/types';

export const XP_LEVELS: XpLevel[] = [
  { level: 1, min_xp: 0, title: 'Freshman Coder' },
  { level: 2, min_xp: 100, title: 'Script Apprentice' },
  { level: 3, min_xp: 300, title: 'Bug Hunter' },
  { level: 4, min_xp: 600, title: 'Logic Weaver' },
  { level: 5, min_xp: 1000, title: 'Algorithm Adept' },
  { level: 6, min_xp: 1500, title: 'Data Artisan' },
  { level: 7, min_xp: 2100, title: 'System Architect' },
  { level: 8, min_xp: 2800, title: 'Code Sage' },
  { level: 9, min_xp: 3600, title: 'Tech Virtuoso' },
  { level: 10, min_xp: 4500, title: 'CITCS Legend' },
];

export const PILOT_SUBJECTS = [
  {
    code: 'CP1',
    name: 'Computer Programming 1',
    description: 'Foundations of logic, syntax, control structures, and modular programming in C++/Java.',
    icon: 'Terminal',
  },
  {
    code: 'DS',
    name: 'Data Structures & Algorithms',
    description: 'Mastery of arrays, linked lists, stacks, queues, trees, sorting, and algorithmic complexity.',
    icon: 'Binary',
  },
  {
    code: 'DBM',
    name: 'Database Management Systems',
    description: 'Relational database design, 3NF normalization, SQL queries, indexing, and data modeling.',
    icon: 'Database',
  },
];

export const INITIAL_BADGES: Partial<Badge>[] = [
  {
    name: 'First Commit',
    description: 'Submit your very first quest in any CITCS subject',
    badge_type: 'milestone',
    rule_json: { type: 'quest_count', count: 1 },
  },
  {
    name: 'Syntax Slayer',
    description: 'Complete 10 quests in Computer Programming 1',
    badge_type: 'quest',
    rule_json: { type: 'quest_count', subject_code: 'CP1', count: 10 },
  },
  {
    name: 'Linked List Legend',
    description: 'Complete all mission chains in Data Structures',
    badge_type: 'quest',
    rule_json: { type: 'quest_count', subject_code: 'DS', count: 8 },
  },
  {
    name: 'Query Master',
    description: 'Earn 500 XP in Database Management Systems',
    badge_type: 'milestone',
    rule_json: { type: 'total_xp', subject_code: 'DBM', min_xp: 500 },
  },
  {
    name: 'Streak Warrior',
    description: 'Maintain a 7-day continuous learning streak',
    badge_type: 'streak',
    rule_json: { type: 'streak', days: 7 },
  },
  {
    name: 'Flawless Code',
    description: 'Achieve an average score of 95%+ across 5 graded quests',
    badge_type: 'score',
    rule_json: { type: 'avg_score', min_avg: 95, min_quests: 5 },
  },
];

export const AT_RISK_THRESHOLDS = {
  INACTIVITY_DAYS: 7,
  MIN_COMPLETION_RATE: 0.30, // 30%
  SEMESTER_PROGRESS_CHECK: 0.50, // 50%
  FAILING_SCORE_AVERAGE: 60, // below 60%
  MIN_GRADED_FOR_FAIL_CHECK: 3,
};
