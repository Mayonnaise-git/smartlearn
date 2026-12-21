/**
 * CP1 Entrance Pass (30-Question C++ Syllabus Diagnostic Pre-Test)
 * - Multiple-choice ONLY (no live coding)
 * - 6 questions per CP1 syllabus topic (30 total across CP1-CLO1 to CP1-CLO5)
 * - Determines AI Capability Band (High / Medium / Low)
 * - Unlocks realm difficulty bypasses across all CP1 realms
 * - Notifies Professors & Admins of each student's initial skill capabilities
 */

import { createClient } from '@/lib/supabase/client';
import { broadcastRealtimeEvent } from '@/lib/realtime';
import type { RealmAccessMode } from '@/lib/ai/syllabus';
import type { GameDifficultyTier } from './types';

export type EntranceCapabilityBand = 'high' | 'medium' | 'low';

export interface EntrancePassQuestion {
  id: string;
  topicId: 'cp1_variables' | 'cp1_conditionals' | 'cp1_loops' | 'cp1_functions' | 'cp1_arrays';
  cloCode: 'CP1-CLO1' | 'CP1-CLO2' | 'CP1-CLO3' | 'CP1-CLO4' | 'CP1-CLO5';
  topicLabel: string;
  prompt: string;
  code?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface GeneratedEntranceQuestion {
  questionNumber: number;
  question: EntrancePassQuestion;
  shuffledOptions: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
  }>;
}

export interface EntrancePassTopicBreakdown {
  topicId: string;
  cloCode: string;
  topicLabel: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface EntrancePassResult {
  id?: string;
  studentId: string;
  studentName: string;
  score: number;
  total: number;
  percentage: number;
  capabilityBand: EntranceCapabilityBand;
  unlockedTiers: GameDifficultyTier[];
  unlockedTiersByTopic?: Record<string, GameDifficultyTier[]>;
  topicBreakdown: EntrancePassTopicBreakdown[];
  tabSwitches?: number;
  aiSummary: string;
  completedAt: string;
}

export const ENTRANCE_PASS_QUESTIONS: EntrancePassQuestion[] = [
  // ── CP1-CLO1: Variables, Data Types & Expressions (6 Questions) ────────────
  {
    id: 'ep_01',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'What value is stored in `x` after executing this C++ line?',
    code: 'int x = 11 / 2;',
    options: ['5', '5.5', '6', 'Compilation error'],
    correctIndex: 0,
    explanation: 'Dividing two integers in C++ performs integer division, truncating the decimal to 5.',
  },
  {
    id: 'ep_02',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'Which C++ data type is best suited to store a single character like \'A\'?',
    options: ['char', 'int', 'bool', 'double'],
    correctIndex: 0,
    explanation: 'The `char` type stores a single ASCII character enclosed in single quotes.',
  },
  {
    id: 'ep_03',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'What is the result of `17 % 5` in C++?',
    options: ['2', '3', '3.4', '5'],
    correctIndex: 0,
    explanation: 'The modulo operator `%` returns the remainder of integer division: 17 = 5*3 + 2.',
  },
  {
    id: 'ep_04',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'Which keyword prevents a C++ variable from being modified after initialization?',
    options: ['const', 'fixed', 'final', 'static'],
    correctIndex: 0,
    explanation: '`const` declares a read-only constant whose value cannot be reassigned.',
  },
  {
    id: 'ep_05',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'What does `2 + 3 * 4` evaluate to in C++?',
    options: ['14', '20', '24', '9'],
    correctIndex: 0,
    explanation: 'Multiplication has higher operator precedence than addition: 3 * 4 = 12, then 2 + 12 = 14.',
  },
  {
    id: 'ep_06',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'Which of the following is a VALID C++ variable identifier?',
    options: ['student_score1', '1student_score', 'int', 'student-score'],
    correctIndex: 0,
    explanation: 'Identifiers cannot start with a digit, contain hyphens, or be reserved keywords like `int`.',
  },

  // ── CP1-CLO2: Control Structures & Branching (6 Questions) ─────────────────
  {
    id: 'ep_07',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'Which operator checks whether two values are EQUAL in a C++ `if` condition?',
    options: ['==', '=', ':=', '!='],
    correctIndex: 0,
    explanation: '`==` compares equality, whereas `=` performs assignment.',
  },
  {
    id: 'ep_08',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'What will this C++ code output?',
    code: 'int score = 78;\nif (score >= 90) cout << "A";\nelse if (score >= 75) cout << "B";\nelse cout << "C";',
    options: ['B', 'A', 'C', 'AB'],
    correctIndex: 0,
    explanation: '78 is not >= 90, so it checks `score >= 75` which is true and outputs "B".',
  },
  {
    id: 'ep_09',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'In a C++ `switch` statement, what happens if you omit `break;` at the end of a `case`?',
    options: [
      'Execution falls through into the next case',
      'The program immediately crashes',
      'It jumps automatically to default',
      'Nothing; break is never needed',
    ],
    correctIndex: 0,
    explanation: 'Without `break;`, C++ continues executing subsequent cases (fall-through behavior).',
  },
  {
    id: 'ep_10',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'When does `(a > 5 && b < 10)` evaluate to `true`?',
    options: [
      'Only when BOTH conditions are true',
      'When at least one condition is true',
      'Only when both conditions are false',
      'When `a` equals `b`',
    ],
    correctIndex: 0,
    explanation: 'Logical AND (`&&`) requires both operands to evaluate to true.',
  },
  {
    id: 'ep_11',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'What does `!(5 == 5)` evaluate to in C++?',
    options: ['false', 'true', '5', '0.5'],
    correctIndex: 0,
    explanation: '`5 == 5` is `true`, and logical NOT (`!`) negates it to `false`.',
  },
  {
    id: 'ep_12',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'What value does `res` receive from this ternary expression?',
    code: 'int x = 4;\nstring res = (x % 2 == 0) ? "Even" : "Odd";',
    options: ['"Even"', '"Odd"', '"0"', 'Compilation error'],
    correctIndex: 0,
    explanation: '4 % 2 == 0 is true, so the ternary operator selects the first branch ("Even").',
  },

  // ── CP1-CLO3: Iteration & Loops (6 Questions) ──────────────────────────────
  {
    id: 'ep_13',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'How many times does this `for` loop execute?',
    code: 'for (int i = 0; i < 5; i++) {\n  cout << i;\n}',
    options: ['5 times', '4 times', '6 times', 'Infinite times'],
    correctIndex: 0,
    explanation: '`i` runs for 0, 1, 2, 3, and 4 — a total of 5 iterations.',
  },
  {
    id: 'ep_14',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'Which C++ loop is GUARANTEED to execute its body at least once even if the condition is false?',
    options: ['do-while loop', 'while loop', 'for loop', 'range-based for loop'],
    correctIndex: 0,
    explanation: 'A `do-while` loop tests its condition after executing the loop body.',
  },
  {
    id: 'ep_15',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'What does the `continue;` statement do inside a loop?',
    options: [
      'Skips the rest of the current iteration and moves to the next',
      'Exits the loop immediately',
      'Restarts the entire program',
      'Pauses execution for 1 second',
    ],
    correctIndex: 0,
    explanation: '`continue` jumps directly to the next loop iteration without terminating the loop.',
  },
  {
    id: 'ep_16',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'What is the final value of `sum` after this loop finishes?',
    code: 'int sum = 0;\nfor (int i = 1; i <= 4; i++) sum += i;',
    options: ['10', '6', '4', '15'],
    correctIndex: 0,
    explanation: 'sum accumulates 1 + 2 + 3 + 4 = 10.',
  },
  {
    id: 'ep_17',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'What causes an infinite loop in a `while` loop?',
    options: [
      'The loop condition never becomes false',
      'Using an integer counter variable',
      'Placing `break;` inside the loop',
      'Initializing the counter to 0',
    ],
    correctIndex: 0,
    explanation: 'If the controlling condition always remains true, the `while` loop never terminates.',
  },
  {
    id: 'ep_18',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'How many asterisks `*` are printed by this nested loop?',
    code: 'for (int r = 0; r < 3; r++)\n  for (int c = 0; c < 4; c++)\n    cout << "*";',
    options: ['12', '7', '3', '16'],
    correctIndex: 0,
    explanation: 'The outer loop runs 3 times and the inner loop runs 4 times each: 3 × 4 = 12.',
  },

  // ── CP1-CLO4: Functions, Parameters & Scope (6 Questions) ──────────────────
  {
    id: 'ep_19',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'Which return type indicates that a C++ function does NOT return any value?',
    options: ['void', 'null', 'empty', 'none'],
    correctIndex: 0,
    explanation: '`void` specifies that a function performs an action without returning a value.',
  },
  {
    id: 'ep_20',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'What symbol is placed after a parameter type in C++ to pass a variable BY REFERENCE?',
    options: ['&', '*', '%', '#'],
    correctIndex: 0,
    explanation: 'Using `&` (e.g., `int& x`) passes the original variable by reference so changes persist.',
  },
  {
    id: 'ep_21',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'What does `add(3, 4)` return given this function?',
    code: 'int add(int a, int b) {\n  return a + b;\n}',
    options: ['7', '34', '12', 'void'],
    correctIndex: 0,
    explanation: 'The function adds parameters `a` (3) and `b` (4) and returns 7.',
  },
  {
    id: 'ep_22',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'Where can a LOCAL variable declared inside a function be accessed?',
    options: [
      'Only inside that function (its block scope)',
      'Anywhere in the entire program',
      'Inside `main()` automatically',
      'In every header file',
    ],
    correctIndex: 0,
    explanation: 'Local variables exist only within the function or block where they are declared.',
  },
  {
    id: 'ep_23',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'What is the purpose of a function prototype placed above `main()` in C++?',
    options: [
      'Declares the function signature so `main()` can call it before its definition',
      'Executes the function automatically before `main()`',
      'Deletes unused variables from memory',
      'Converts a void function into an int function',
    ],
    correctIndex: 0,
    explanation: 'A prototype informs the compiler of a function’s name, return type, and parameters before it is called.',
  },
  {
    id: 'ep_24',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'If `int x = 10;` is passed BY VALUE to a function that sets `x = 99;`, what is `x` back in `main()`?',
    options: ['10', '99', '0', '109'],
    correctIndex: 0,
    explanation: 'Pass-by-value sends a copy, so the original variable in `main()` remains 10.',
  },

  // ── CP1-CLO5: Arrays & Strings (6 Questions) ───────────────────────────────
  {
    id: 'ep_25',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'What is the index of the FIRST element of any C++ array?',
    options: ['0', '1', '-1', 'Depends on the array size'],
    correctIndex: 0,
    explanation: 'C++ arrays are zero-indexed, so the first element is always at index `0`.',
  },
  {
    id: 'ep_26',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'What value does `nums[2]` access in this array?',
    code: 'int nums[4] = {10, 20, 30, 40};',
    options: ['30', '20', '40', '10'],
    correctIndex: 0,
    explanation: 'Index 0 is 10, index 1 is 20, and index 2 is 30.',
  },
  {
    id: 'ep_27',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'What is the LAST valid index of `int scores[8];`?',
    options: ['7', '8', '9', '6'],
    correctIndex: 0,
    explanation: 'An array of size `N` has valid indices `0` through `N - 1` (0 to 7).',
  },
  {
    id: 'ep_28',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'Which method returns the number of characters in a C++ `std::string s`?',
    options: ['s.length()', 's.count()', 'len(s)', 's.chars()'],
    correctIndex: 0,
    explanation: 'Both `s.length()` and `s.size()` return the character count of a `std::string`.',
  },
  {
    id: 'ep_29',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'What is the risk of accessing `arr[5]` on `int arr[5];`?',
    options: [
      'Out-of-bounds undefined behavior / memory corruption',
      'It automatically resizes the array to 6 elements',
      'It safely returns 0 every time',
      'It wraps around to `arr[0]`',
    ],
    correctIndex: 0,
    explanation: 'Valid indices are 0–4; accessing index 5 reads past the allocated array memory.',
  },
  {
    id: 'ep_30',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'How do you access row 1, column 2 of a 2D array `int grid[3][4];`?',
    options: ['grid[1][2]', 'grid[1, 2]', 'grid(1)(2)', 'grid[2][1]'],
    correctIndex: 0,
    explanation: 'C++ 2D arrays use two bracket pairs: `array[row][col]`.',
  },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateEntrancePassExam(): GeneratedEntranceQuestion[] {
  const randomized = shuffle(ENTRANCE_PASS_QUESTIONS);
  return randomized.map((question, idx) => ({
    questionNumber: idx + 1,
    question,
    shuffledOptions: shuffle(
      question.options.map((label, optIdx) => ({
        id: `${question.id}_o${optIdx}`,
        label,
        isCorrect: optIdx === question.correctIndex,
      }))
    ),
  }));
}

export function evaluateEntrancePassCapability(
  score: number,
  total: number
): {
  percentage: number;
  capabilityBand: EntranceCapabilityBand;
  unlockedTiers: GameDifficultyTier[];
  badgeLabel: string;
  aiSummary: string;
} {
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  if (percentage >= 80) {
    return {
      percentage,
      capabilityBand: 'high',
      unlockedTiers: ['easy', 'intermediate', 'advanced'],
      badgeLabel: 'HIGH CAPABILITY · ARCHMAGE PLACEMENT',
      aiSummary: `Scored ${score}/${total} (${percentage}%). Strong C++ foundation across CP1 CLOs — AI unlocked Easy, Intermediate, and Advanced tiers across all realms.`,
    };
  }
  if (percentage >= 50) {
    return {
      percentage,
      capabilityBand: 'medium',
      unlockedTiers: ['easy', 'intermediate'],
      badgeLabel: 'MEDIUM CAPABILITY · ADEPT PLACEMENT',
      aiSummary: `Scored ${score}/${total} (${percentage}%). Solid core understanding with targeted gaps — AI unlocked Easy and Intermediate tiers across all realms.`,
    };
  }
  return {
    percentage,
    capabilityBand: 'low',
    unlockedTiers: ['easy'],
    badgeLabel: 'LOW CAPABILITY · FOUNDATIONAL TRACK',
    aiSummary: `Scored ${score}/${total} (${percentage}%). Needs structured C++ fundamentals support — AI placed student on Foundational (Easy) track and alerted faculty.`,
  };
}

// ── Persistence & Syllabus Access Sync (Supabase + localStorage fallback) ────
const LOCAL_RESULT_PREFIX = 'smartlearn_entrance_pass_v1_';
const LOCAL_ALL_RESULTS_KEY = 'smartlearn_entrance_pass_all_v1';
const LOCAL_ACCESS_MODE_KEY = 'smartlearn_entrance_pass_access_mode_v1';

export async function getEntrancePassAccessMode(): Promise<RealmAccessMode> {
  try {
    const supabase = createClient();
    const { data } = await supabase
      .from('syllabus_settings')
      .select('entrance_pass_access_mode')
      .limit(1)
      .maybeSingle();
    const dbMode = (data as { entrance_pass_access_mode?: string } | null)?.entrance_pass_access_mode;
    if (dbMode === 'auto' || dbMode === 'open' || dbMode === 'locked' || dbMode === 'closed') {
      return dbMode;
    }
  } catch {
    // Graceful fallback to localStorage if column not yet migrated
  }
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(LOCAL_ACCESS_MODE_KEY);
    if (saved === 'auto' || saved === 'open' || saved === 'locked' || saved === 'closed') {
      return saved;
    }
  }
  return 'auto';
}

export async function saveEntrancePassAccessMode(mode: RealmAccessMode): Promise<void> {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_ACCESS_MODE_KEY, mode);
  }
  try {
    const supabase = createClient();
    const { data: existing } = await supabase.from('syllabus_settings').select('id').limit(1).maybeSingle();
    if (existing?.id) {
      await supabase
        .from('syllabus_settings')
        .update({ entrance_pass_access_mode: mode })
        .eq('id', existing.id);
    }
  } catch {
    // Column optional if Migration 30 hasn't been executed yet
  }
  broadcastRealtimeEvent('SYLLABUS_UPDATED', { entrancePassAccessMode: mode });
}

export function computePerTopicUnlockedTiers(
  topicBreakdown: EntrancePassTopicBreakdown[]
): Record<string, GameDifficultyTier[]> {
  const map: Record<string, GameDifficultyTier[]> = {};
  topicBreakdown.forEach((tb) => {
    if (tb.percentage >= 80) {
      map[tb.topicId] = ['easy', 'intermediate', 'advanced'];
    } else if (tb.percentage >= 50) {
      map[tb.topicId] = ['easy', 'intermediate'];
    } else {
      map[tb.topicId] = ['easy'];
    }
  });
  return map;
}

export async function resetStudentEntrancePass(studentId: string): Promise<void> {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(`${LOCAL_RESULT_PREFIX}${studentId}`);
    try {
      const raw = window.localStorage.getItem(LOCAL_ALL_RESULTS_KEY);
      if (raw) {
        const list: EntrancePassResult[] = JSON.parse(raw);
        window.localStorage.setItem(
          LOCAL_ALL_RESULTS_KEY,
          JSON.stringify(list.filter((r) => r.studentId !== studentId))
        );
      }
    } catch {
      // ignore storage error
    }
  }
  try {
    const supabase = createClient();
    await supabase.from('entrance_pass_results').delete().eq('student_id', studentId);
  } catch {
    // Graceful fallback if table/policy not migrated
  }
  broadcastRealtimeEvent('ENTRANCE_PASS_COMPLETED', { studentId, reset: true });
}

export async function loadStudentEntrancePassResult(studentId: string): Promise<EntrancePassResult | null> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('entrance_pass_results')
      .select('*')
      .eq('student_id', studentId)
      .maybeSingle();
    if (!error && data) {
      const breakdown = (data.topic_breakdown || []) as EntrancePassTopicBreakdown[];
      return {
        id: data.id,
        studentId: data.student_id,
        studentName: data.student_name || 'Student',
        score: data.score,
        total: data.total,
        percentage: data.percentage,
        capabilityBand: data.capability_band as EntranceCapabilityBand,
        unlockedTiers: (data.unlocked_tiers || ['easy']) as GameDifficultyTier[],
        unlockedTiersByTopic: computePerTopicUnlockedTiers(breakdown),
        topicBreakdown: breakdown,
        aiSummary: data.ai_summary || '',
        completedAt: data.completed_at,
      };
    }
  } catch {
    // Fallback to localStorage below
  }

  if (typeof window !== 'undefined') {
    const raw = window.localStorage.getItem(`${LOCAL_RESULT_PREFIX}${studentId}`);
    if (raw) {
      try {
        return JSON.parse(raw) as EntrancePassResult;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function loadAllEntrancePassResults(): Promise<EntrancePassResult[]> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('entrance_pass_results')
      .select('*')
      .order('completed_at', { ascending: false })
      .limit(50);
    if (!error && data && data.length > 0) {
      return data.map((row) => {
        const breakdown = (row.topic_breakdown || []) as EntrancePassTopicBreakdown[];
        return {
          id: row.id,
          studentId: row.student_id,
          studentName: row.student_name || 'Student',
          score: row.score,
          total: row.total,
          percentage: row.percentage,
          capabilityBand: row.capability_band as EntranceCapabilityBand,
          unlockedTiers: (row.unlocked_tiers || ['easy']) as GameDifficultyTier[],
          unlockedTiersByTopic: computePerTopicUnlockedTiers(breakdown),
          topicBreakdown: breakdown,
          aiSummary: row.ai_summary || '',
          completedAt: row.completed_at,
        };
      });
    }
  } catch {
    // Fallback to localStorage below
  }

  if (typeof window !== 'undefined') {
    const raw = window.localStorage.getItem(LOCAL_ALL_RESULTS_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as EntrancePassResult[];
      } catch {
        return [];
      }
    }
  }
  return [];
}

export async function saveEntrancePassResultAndNotify(result: EntrancePassResult): Promise<void> {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(`${LOCAL_RESULT_PREFIX}${result.studentId}`, JSON.stringify(result));
    try {
      const existingRaw = window.localStorage.getItem(LOCAL_ALL_RESULTS_KEY);
      const existing: EntrancePassResult[] = existingRaw ? JSON.parse(existingRaw) : [];
      const filtered = existing.filter((r) => r.studentId !== result.studentId);
      window.localStorage.setItem(LOCAL_ALL_RESULTS_KEY, JSON.stringify([result, ...filtered]));
    } catch {
      // ignore storage error
    }
  }

  try {
    const supabase = createClient();
    await supabase.from('entrance_pass_results').upsert(
      {
        student_id: result.studentId,
        student_name: result.studentName,
        score: result.score,
        total: result.total,
        percentage: result.percentage,
        capability_band: result.capabilityBand,
        unlocked_tiers: result.unlockedTiers,
        topic_breakdown: result.topicBreakdown,
        ai_summary: result.aiSummary,
        completed_at: result.completedAt,
      },
      { onConflict: 'student_id' }
    );

    // Notify all professors & admins in Supabase notifications table (if present)
    const { data: faculty } = await supabase
      .from('profiles')
      .select('id')
      .in('role', ['professor', 'admin']);

    if (faculty && faculty.length > 0) {
      const bandLabel =
        result.capabilityBand === 'high'
          ? 'HIGH'
          : result.capabilityBand === 'medium'
            ? 'MEDIUM'
            : 'LOW';
      const notifRows = faculty.map((f: { id: string }) => ({
        user_id: f.id,
        title: `Entrance Pass (${bandLabel}): ${result.studentName}`,
        message: `${result.studentName} scored ${result.score}/${result.total} (${result.percentage}%). ${result.aiSummary}`,
        type: 'ai_diagnostic',
        read: false,
      }));
      await supabase.from('notifications').insert(notifRows);
    }
  } catch {
    // Graceful fallback if table/RLS isn't migrated yet
  }

  broadcastRealtimeEvent('ENTRANCE_PASS_COMPLETED', {
    studentId: result.studentId,
    studentName: result.studentName,
    capabilityBand: result.capabilityBand,
    percentage: result.percentage,
  });
}
