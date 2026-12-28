/**
 * Per-Realm CP1 Entrance Pass (10-Question Syllabus Diagnostic Pre-Test per Realm)
 * - Multiple-choice ONLY (no live coding)
 * - 50 unique C++ questions total (10 per CP1 realm: CP1-CLO1 through CP1-CLO5)
 * - Each realm has its OWN Entrance Pass so students only get tested on the topic they're entering (e.g., Week 1 students only take Syntax Valley's pre-test, never Week 18 Arrays!)
 * - Determines AI Capability Band (High / Medium / Low) for that specific realm
 * - Unlocks realm difficulty tiers for that realm & notifies Professors/Admins
 */

import { createClient } from '@/lib/supabase/client';
import { broadcastRealtimeEvent } from '@/lib/realtime';
import type { RealmAccessMode } from '@/lib/ai/syllabus';
import type { GameDifficultyTier } from './types';
import { EXTRA_ENTRANCE_PASS_QUESTIONS } from './entrance-pass-extra-questions';

export type EntranceCapabilityBand = 'high' | 'medium' | 'low';
export type Cp1TopicId =
  | 'cp1_variables'
  | 'cp1_conditionals'
  | 'cp1_loops'
  | 'cp1_functions'
  | 'cp1_arrays';

export interface RealmProfessorProfile {
  name: string;
  title: string;
  iconImage: string;
  cardImage: string;
  hallImage: string;
  animationFrames?: {
    stamping: string;
    happy: string;
    drowsy: string;
    looking: string;
    casting: string;
  };
  stampPos?: { left: string; top: string };
  stampStyleLabel: string;
  accentColor: 'purple' | 'rose' | 'sky' | 'amber' | 'indigo';
  idleGlyphs: string[];
  correctLines: string[];
  wrongLines: string[];
}

export const REALM_PROFESSORS: Record<Cp1TopicId, RealmProfessorProfile> = {
  cp1_variables: {
    name: 'Archmage Wizard',
    title: 'Syntax Valley Examiner',
    iconImage: '/images/prof-wizard-icon.png',
    cardImage: '/images/prof-wizard-card.webp',
    hallImage: '/images/entrance-exam-exact-scene.jpg',
    animationFrames: {
      stamping: '/images/entrance-exam-stamping-frame.jpg',
      happy: '/images/entrance-exam-wizard-happy.jpg',
      drowsy: '/images/entrance-exam-wizard-drowsy.jpg',
      looking: '/images/entrance-exam-wizard-looking.jpg',
      casting: '/images/entrance-exam-wizard-casting.jpg',
    },
    stampStyleLabel: 'Brass Wax Seal',
    accentColor: 'purple',
    idleGlyphs: ['᚛', '✦', 'ᛟ', '◈'],
    correctLines: [
      'Splendid! Thy C++ knowledge shines true — stamped CORRECT!',
      'Wise answer, young scholar! Thou knowest thy craft well!',
      'Magnificent logic! Few apprentices grasp that so swiftly!',
      'Indeed! Thou hast earned the emerald archmage seal!',
    ],
    wrongLines: [
      'Ooh! Caught off guard by that one? No worries—this is just a pre-test to map thy journey!',
      'Aha! A surprise twist! We shall master that exact concept together in Syntax Valley!',
      'Ho-ho! Didn’t expect that yet? Every mage begins by discovering what to learn!',
      'Interesting choice! No harm done—now thou knowest a new C++ secret!',
    ],
  },
  cp1_conditionals: {
    name: 'Grand Citadel Judge',
    title: 'Logic Gate Keep Arbiter',
    iconImage: '/images/prof-judge-icon.png',
    cardImage: '/images/prof-judge-card.webp',
    hallImage: '/images/entrance-exam-judge.jpg',
    animationFrames: {
      stamping: '/images/entrance-exam-judge-stamping.jpg',
      happy: '/images/entrance-exam-judge-happy.jpg',
      drowsy: '/images/entrance-exam-judge-drowsy.jpg',
      looking: '/images/entrance-exam-judge-looking.jpg',
      casting: '/images/entrance-exam-judge-casting.jpg',
    },
    stampPos: { left: '69.5%', top: '64.5%' },
    stampStyleLabel: 'Iron Gavel Seal',
    accentColor: 'rose',
    idleGlyphs: ['⚖', '✦', '❖', '⚔'],
    correctLines: [
      'Order in the court! Thy boolean logic stands unchallenged — APPROVED!',
      'By royal decree, that branch evaluates TRUE! Well judged!',
      'A decisive verdict, scholar! The Citadel gates recognize thy wisdom!',
      'Sustained! Clean conditional reasoning!',
    ],
    wrongLines: [
      'Aha! A tricky branch caught thee off guard—no penalty, this trial simply maps thy path!',
      'Objection overruled with kindness! We shall sharpen that conditional logic inside the Keep!',
      'An unexpected twist in the court! Take note of the verdict and march onward!',
      'Not to worry, candidate—even seasoned knights review their `if/else` paths!',
    ],
  },
  cp1_loops: {
    name: 'Master Chronomancer',
    title: 'Looping Labyrinth Timekeeper',
    iconImage: '/images/prof-chrono-icon.png',
    cardImage: '/images/prof-chrono-card.webp',
    hallImage: '/images/entrance-exam-chrono.jpg',
    animationFrames: {
      stamping: '/images/entrance-exam-chrono-stamping.jpg',
      happy: '/images/entrance-exam-chrono-happy.jpg',
      drowsy: '/images/entrance-exam-chrono-drowsy.jpg',
      looking: '/images/entrance-exam-chrono-looking.jpg',
      casting: '/images/entrance-exam-chrono-casting.jpg',
    },
    stampPos: { left: '62%', top: '60.5%' },
    stampStyleLabel: 'Brass Sundial Seal',
    accentColor: 'sky',
    idleGlyphs: ['⏳', '⚙', '✦', '✺'],
    correctLines: [
      'Tick-tock, right on the beat! Thy loop terminates with perfect precision!',
      'Marvelous rhythm, scholar! Not a single off-by-one slip in time!',
      'The gears align! Thou hast mastered this cycle!',
      'Timeless logic! Marked with the Chronomancer’s approval!',
    ],
    wrongLines: [
      'Ooh, a tiny ripple in the timeline! No worries—the Labyrinth will help thee master every cycle!',
      'Time loops can be sneaky on a first glance! Remember this tick for the realm ahead!',
      'Aha! Caught between iterations? That’s why we test the clockwork first!',
      'No harm in a brief time-slip—now thou seest how the loop truly turns!',
    ],
  },
  cp1_functions: {
    name: 'Master Runesmith',
    title: 'Function Forge Master',
    iconImage: '/images/prof-smith-icon.png',
    cardImage: '/images/prof-smith-card.webp',
    hallImage: '/images/entrance-exam-smith.jpg',
    animationFrames: {
      stamping: '/images/entrance-exam-smith-stamping.jpg',
      happy: '/images/entrance-exam-smith-happy.jpg',
      drowsy: '/images/entrance-exam-smith-drowsy.jpg',
      looking: '/images/entrance-exam-smith-looking.jpg',
      casting: '/images/entrance-exam-smith-casting.jpg',
    },
    stampPos: { left: '70.5%', top: '61.5%' },
    stampStyleLabel: 'Runic Branding Seal',
    accentColor: 'amber',
    idleGlyphs: ['⚒', '✦', '🔥', 'ᛉ'],
    correctLines: [
      'CLANG! Forged clean and true! That function returns pure gold!',
      'Hah! Solid steel modular thinking, apprentice!',
      'Clean parameters, zero slag—branded with the Forge’s approval!',
      'By my anvil, thou hast the makings of a master smith!',
    ],
    wrongLines: [
      'Whoa, a few sparks flew wide! Don’t sweat it—we’ll temper that skill at the anvil!',
      'Hah! Tricky parameter craft, eh? Good thing this pre-test spots it early!',
      'Almost had the heat right! Keep that note handy when we step into Function Forge!',
      'Every blade needs a few hammer strikes—onward to the next scroll!',
    ],
  },
  cp1_arrays: {
    name: 'Grand Astral Archivist',
    title: 'Array Apothecary Maestro',
    iconImage: '/images/prof-archivist-icon.png',
    cardImage: '/images/prof-archivist-card.webp',
    hallImage: '/images/entrance-exam-archivist.jpg',
    animationFrames: {
      stamping: '/images/entrance-exam-archivist-stamping.jpg',
      happy: '/images/entrance-exam-archivist-happy.jpg',
      drowsy: '/images/entrance-exam-archivist-drowsy.jpg',
      looking: '/images/entrance-exam-archivist-looking.jpg',
      casting: '/images/entrance-exam-archivist-casting.jpg',
    },
    stampPos: { left: '65.5%', top: '61.5%' },
    stampStyleLabel: 'Obsidian Crystal Seal',
    accentColor: 'indigo',
    idleGlyphs: ['✧', '★', '◈', '☾'],
    correctLines: [
      'Exquisite indexing! Every constellation in the array aligns!',
      'The astral archives confirm thy answer—zero-indexed perfection!',
      'Wonderful precision, young scholar! Not a single bound crossed!',
      'Illuminated! Thy grasp of structured memory shines bright!',
    ],
    wrongLines: [
      'Oh! A sneaky index slipped past? Worry not—this diagnostic merely lights our study map!',
      'Arrays hold many hidden notes—we shall explore that exact concept in the Apothecary!',
      'A curious guess! Take this little archive note with thee to the next scroll!',
      'No discouragement here, dear scholar—discovering gaps is how mastery begins!',
    ],
  },
};

export interface EntrancePassQuestion {
  id: string;
  topicId: Cp1TopicId;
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
  topicId: Cp1TopicId;
  realmTitle: string;
  cloCode: string;
  score: number;
  total: number;
  percentage: number;
  capabilityBand: EntranceCapabilityBand;
  unlockedTiers: GameDifficultyTier[];
  topicBreakdown: EntrancePassTopicBreakdown[];
  tabSwitches?: number;
  aiSummary: string;
  completedAt: string;
}

export const ENTRANCE_PASS_QUESTIONS: EntrancePassQuestion[] = [
  // ── CP1-CLO1: Syntax Valley — Variables, Data Types & Expressions (10 Questions) ──
  {
    id: 'ep_v01',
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
    id: 'ep_v02',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'Which C++ data type is best suited to store a single character like \'A\'?',
    options: ['char', 'int', 'bool', 'double'],
    correctIndex: 0,
    explanation: 'The `char` type stores a single ASCII character enclosed in single quotes.',
  },
  {
    id: 'ep_v03',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'What is the result of `17 % 5` in C++?',
    options: ['2', '3', '3.4', '5'],
    correctIndex: 0,
    explanation: 'The modulo operator `%` returns the remainder of integer division: 17 = 5*3 + 2.',
  },
  {
    id: 'ep_v04',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'Which keyword prevents a C++ variable from being modified after initialization?',
    options: ['const', 'fixed', 'final', 'static'],
    correctIndex: 0,
    explanation: '`const` declares a read-only constant whose value cannot be reassigned.',
  },
  {
    id: 'ep_v05',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'What does `2 + 3 * 4` evaluate to in C++?',
    options: ['14', '20', '24', '9'],
    correctIndex: 0,
    explanation: 'Multiplication has higher operator precedence than addition: 3 * 4 = 12, then 2 + 12 = 14.',
  },
  {
    id: 'ep_v06',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'Which of the following is a VALID C++ variable identifier?',
    options: ['student_score1', '1student_score', 'int', 'student-score'],
    correctIndex: 0,
    explanation: 'Identifiers cannot start with a digit, contain hyphens, or be reserved keywords like `int`.',
  },
  {
    id: 'ep_v07',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'Which C++ data type stores `true` or `false` values?',
    options: ['bool', 'bit', 'flag', 'char'],
    correctIndex: 0,
    explanation: '`bool` is the built-in boolean type holding `true` or `false`.',
  },
  {
    id: 'ep_v08',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'What value does `y` hold after running this C++ snippet?',
    code: 'int y = 9.95;',
    options: ['9', '10', '9.95', '0'],
    correctIndex: 0,
    explanation: 'Assigning a decimal to an `int` truncates the fractional part without rounding, storing `9`.',
  },
  {
    id: 'ep_v09',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'What is the value of `n` after these two C++ statements?',
    code: 'int n = 4;\nn += 6;',
    options: ['10', '6', '24', '4'],
    correctIndex: 0,
    explanation: '`n += 6;` is shorthand for `n = n + 6;`, updating `n` from 4 to 10.',
  },
  {
    id: 'ep_v10',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    topicLabel: 'Variables & Types',
    prompt: 'Which expression produces `3.5` instead of `3` in C++?',
    options: ['7.0 / 2', '7 / 2', '7 % 2', '(int)7 / 2'],
    correctIndex: 0,
    explanation: 'Making at least one operand floating-point (`7.0 / 2`) performs decimal division.',
  },

  // ── CP1-CLO2: Logic Gate Keep — Control Structures & Branching (10 Questions) ──
  {
    id: 'ep_c01',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'Which operator checks whether two values are EQUAL in a C++ `if` condition?',
    options: ['==', '=', ':=', '!='],
    correctIndex: 0,
    explanation: '`==` compares equality, whereas `=` performs assignment.',
  },
  {
    id: 'ep_c02',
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
    id: 'ep_c03',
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
    id: 'ep_c04',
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
    id: 'ep_c05',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'What does `!(5 == 5)` evaluate to in C++?',
    options: ['false', 'true', '5', '0.5'],
    correctIndex: 0,
    explanation: '`5 == 5` is `true`, and logical NOT (`!`) negates it to `false`.',
  },
  {
    id: 'ep_c06',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'What value does `res` receive from this ternary expression?',
    code: 'int x = 4;\nstring res = (x % 2 == 0) ? "Even" : "Odd";',
    options: ['"Even"', '"Odd"', '"0"', 'Compilation error'],
    correctIndex: 0,
    explanation: '4 % 2 == 0 is true, so the ternary operator selects the first branch ("Even").',
  },
  {
    id: 'ep_c07',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'Which operator represents logical OR in C++?',
    options: ['||', '&&', '!=', 'OR'],
    correctIndex: 0,
    explanation: '`||` evaluates to true if at least one of its two conditions is true.',
  },
  {
    id: 'ep_c08',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'Which branch runs in a `switch` statement when NO `case` matches the expression?',
    options: ['default:', 'else:', 'fallback:', 'catch:'],
    correctIndex: 0,
    explanation: 'The `default:` label handles any value that does not match an explicit `case`.',
  },
  {
    id: 'ep_c09',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'What does `10 != 10` evaluate to in C++?',
    options: ['false', 'true', '10', '0.0'],
    correctIndex: 0,
    explanation: '`!=` checks inequality; since 10 equals 10, `10 != 10` is `false`.',
  },
  {
    id: 'ep_c10',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    topicLabel: 'Control Structures',
    prompt: 'What is printed by this nested conditional?',
    code: 'int a = 8, b = 3;\nif (a > 5) {\n  if (b > 5) cout << "X";\n  else cout << "Y";\n}',
    options: ['Y', 'X', 'XY', 'Nothing'],
    correctIndex: 0,
    explanation: '`a > 5` is true, then `b > 5` (3 > 5) is false, so the inner `else` prints "Y".',
  },

  // ── CP1-CLO3: Looping Labyrinth — Iteration & Loops (10 Questions) ─────────
  {
    id: 'ep_l01',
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
    id: 'ep_l02',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'Which C++ loop is GUARANTEED to execute its body at least once even if the condition is false?',
    options: ['do-while loop', 'while loop', 'for loop', 'range-based for loop'],
    correctIndex: 0,
    explanation: 'A `do-while` loop tests its condition after executing the loop body.',
  },
  {
    id: 'ep_l03',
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
    id: 'ep_l04',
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
    id: 'ep_l05',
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
    id: 'ep_l06',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'How many asterisks `*` are printed by this nested loop?',
    code: 'for (int r = 0; r < 3; r++)\n  for (int c = 0; c < 4; c++)\n    cout << "*";',
    options: ['12', '7', '3', '16'],
    correctIndex: 0,
    explanation: 'The outer loop runs 3 times and the inner loop runs 4 times each: 3 × 4 = 12.',
  },
  {
    id: 'ep_l07',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'What does the `break;` statement do inside a `while` or `for` loop?',
    options: [
      'Immediately exits the innermost loop',
      'Skips one iteration only',
      'Resets the loop counter to 0',
      'Pauses for user input',
    ],
    correctIndex: 0,
    explanation: '`break;` terminates the enclosing loop right away.',
  },
  {
    id: 'ep_l08',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'What numbers are printed by this loop?',
    code: 'for (int i = 2; i <= 6; i += 2) cout << i << " ";',
    options: ['2 4 6', '2 3 4 5 6', '0 2 4 6', '2 4'],
    correctIndex: 0,
    explanation: 'Starting at 2 and incrementing by 2 up to 6 prints `2 4 6`.',
  },
  {
    id: 'ep_l09',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'How many times does this `while` loop run?',
    code: 'int k = 10;\nwhile (k < 5) { cout << k; k++; }',
    options: ['0 times', '5 times', '1 time', 'Infinite times'],
    correctIndex: 0,
    explanation: '`k < 5` is immediately false (10 < 5 is false), so a `while` loop executes 0 times.',
  },
  {
    id: 'ep_l10',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    topicLabel: 'Iteration & Loops',
    prompt: 'Which part of `for (init; condition; update)` runs BEFORE every iteration check?',
    options: ['condition (evaluated before each iteration)', 'init (runs every iteration)', 'update (runs before first iteration)', 'None of them'],
    correctIndex: 0,
    explanation: '`init` runs once at the start, `condition` is checked before every iteration, and `update` runs after each body.',
  },

  // ── CP1-CLO4: Function Forge — Functions, Parameters & Scope (10 Questions) ──
  {
    id: 'ep_f01',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'Which return type indicates that a C++ function does NOT return any value?',
    options: ['void', 'null', 'empty', 'none'],
    correctIndex: 0,
    explanation: '`void` specifies that a function performs an action without returning a value.',
  },
  {
    id: 'ep_f02',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'What symbol is placed after a parameter type in C++ to pass a variable BY REFERENCE?',
    options: ['&', '*', '%', '#'],
    correctIndex: 0,
    explanation: 'Using `&` (e.g., `int& x`) passes the original variable by reference so changes persist.',
  },
  {
    id: 'ep_f03',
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
    id: 'ep_f04',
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
    id: 'ep_f05',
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
    id: 'ep_f06',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'If `int x = 10;` is passed BY VALUE to a function that sets `x = 99;`, what is `x` back in `main()`?',
    options: ['10', '99', '0', '109'],
    correctIndex: 0,
    explanation: 'Pass-by-value sends a copy, so the original variable in `main()` remains 10.',
  },
  {
    id: 'ep_f07',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'What happens immediately when a `return` statement executes inside a function?',
    options: [
      'The function ends and hands control (and any value) back to the caller',
      'The function loops back to its first line',
      'All global variables are erased',
      'The program prints the return value automatically',
    ],
    correctIndex: 0,
    explanation: '`return` exits the function immediately and passes the result back to where it was called.',
  },
  {
    id: 'ep_f08',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'What is function overloading in C++?',
    options: [
      'Defining multiple functions with the same name but different parameter lists',
      'Calling a function more than 100 times',
      'Putting too many lines inside `main()`',
      'Returning two values at once',
    ],
    correctIndex: 0,
    explanation: 'C++ allows functions to share a name as long as their parameter types or counts differ.',
  },
  {
    id: 'ep_f09',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'What does `square(5)` return?',
    code: 'int square(int n) { return n * n; }',
    options: ['25', '10', '5', '55'],
    correctIndex: 0,
    explanation: '5 * 5 evaluates to 25.',
  },
  {
    id: 'ep_f10',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    topicLabel: 'Functions & Scope',
    prompt: 'Which value is used if a caller omits a parameter that has a default value (`int tax = 10`)?',
    options: ['10', '0', 'Compilation error', 'Random memory value'],
    correctIndex: 0,
    explanation: 'Default arguments supply the specified fallback value (`10`) when omitted by the caller.',
  },

  // ── CP1-CLO5: Array Catacombs — Arrays & Strings (10 Questions) ────────────
  {
    id: 'ep_a01',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'What is the index of the FIRST element of any C++ array?',
    options: ['0', '1', '-1', 'Depends on the array size'],
    correctIndex: 0,
    explanation: 'C++ arrays are zero-indexed, so the first element is always at index `0`.',
  },
  {
    id: 'ep_a02',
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
    id: 'ep_a03',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'What is the LAST valid index of `int scores[8];`?',
    options: ['7', '8', '9', '6'],
    correctIndex: 0,
    explanation: 'An array of size `N` has valid indices `0` through `N - 1` (0 to 7).',
  },
  {
    id: 'ep_a04',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'Which method returns the number of characters in a C++ `std::string s`?',
    options: ['s.length()', 's.count()', 'len(s)', 's.chars()'],
    correctIndex: 0,
    explanation: 'Both `s.length()` and `s.size()` return the character count of a `std::string`.',
  },
  {
    id: 'ep_a05',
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
    id: 'ep_a06',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'How do you access row 1, column 2 of a 2D array `int grid[3][4];`?',
    options: ['grid[1][2]', 'grid[1, 2]', 'grid(1)(2)', 'grid[2][1]'],
    correctIndex: 0,
    explanation: 'C++ 2D arrays use two bracket pairs: `array[row][col]`.',
  },
  {
    id: 'ep_a07',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'What does `word[0]` return for `string word = "PLMun";`?',
    options: ["'P'", "'L'", '"PLMun"', '5'],
    correctIndex: 0,
    explanation: 'Indexing a `std::string` at `0` returns its first character (`\'P\'`).',
  },
  {
    id: 'ep_a08',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'How many total integers can `int matrix[2][5];` store?',
    options: ['10', '7', '5', '25'],
    correctIndex: 0,
    explanation: 'A 2×5 matrix stores 2 rows × 5 columns = 10 integers.',
  },
  {
    id: 'ep_a09',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'Which operator concatenates (joins) two `std::string` objects in C++?',
    options: ['+', '&', '.', '*'],
    correctIndex: 0,
    explanation: '`std::string` overloads `+` to join strings (e.g., `"Smart" + "Learn"`).',
  },
  {
    id: 'ep_a10',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    topicLabel: 'Arrays & Strings',
    prompt: 'Can a single standard C++ array store both `int` and `string` elements at the same time?',
    options: [
      'No — all elements in an array must share the same data type',
      'Yes — arrays accept mixed types automatically',
      'Only if the array size is even',
      'Only in `main()`',
    ],
    correctIndex: 0,
    explanation: 'C++ arrays are homogeneous: every element must have the same declared type.',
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

/** Generates ALL 30 randomized multiple-choice Entrance Pass questions strictly for the given CP1 realm! */
export function generateEntrancePassExam(topicId: Cp1TopicId): GeneratedEntranceQuestion[] {
  const fullPool = [...ENTRANCE_PASS_QUESTIONS, ...EXTRA_ENTRANCE_PASS_QUESTIONS];
  const matching = fullPool.filter((q) => q.topicId === topicId);
  const randomized = shuffle(matching);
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
  total: number,
  realmTitle: string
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
      aiSummary: `Scored ${score}/${total} (${percentage}%) on ${realmTitle} Entrance Pass. Strong mastery — AI unlocked Easy, Intermediate, and Advanced tiers for ${realmTitle}.`,
    };
  }
  if (percentage >= 50) {
    return {
      percentage,
      capabilityBand: 'medium',
      unlockedTiers: ['easy', 'intermediate'],
      badgeLabel: 'MEDIUM CAPABILITY · ADEPT PLACEMENT',
      aiSummary: `Scored ${score}/${total} (${percentage}%) on ${realmTitle} Entrance Pass. Solid grasp — AI unlocked Easy and Intermediate tiers for ${realmTitle}.`,
    };
  }
  return {
    percentage,
    capabilityBand: 'low',
    unlockedTiers: ['easy'],
    badgeLabel: 'LOW CAPABILITY · FOUNDATIONAL TRACK',
    aiSummary: `Scored ${score}/${total} (${percentage}%) on ${realmTitle} Entrance Pass. Needs foundational support — AI placed student on Easy tier for ${realmTitle} and alerted faculty.`,
  };
}

// ── Persistence & Syllabus Access Sync (Per-Realm: Supabase + localStorage fallback) ──
const LOCAL_RESULT_MAP_PREFIX = 'smartlearn_entrance_pass_by_topic_v2_';
const LOCAL_ALL_RESULTS_KEY = 'smartlearn_entrance_pass_all_v2';
const LOCAL_ACCESS_MODE_KEY = 'smartlearn_entrance_pass_access_mode_v2';

export const DEFAULT_ENTRANCE_PASS_MODES: Record<Cp1TopicId, RealmAccessMode> = {
  cp1_variables: 'auto',
  cp1_conditionals: 'auto',
  cp1_loops: 'auto',
  cp1_functions: 'auto',
  cp1_arrays: 'auto',
};

function parseEntranceModesRaw(raw?: string | null): Record<Cp1TopicId, RealmAccessMode> | null {
  if (!raw) return null;
  if (raw === 'auto' || raw === 'open' || raw === 'locked' || raw === 'closed') {
    return {
      cp1_variables: raw,
      cp1_conditionals: raw,
      cp1_loops: raw,
      cp1_functions: raw,
      cp1_arrays: raw,
    };
  }
  try {
    const parsed = JSON.parse(raw) as Partial<Record<Cp1TopicId, string>>;
    const out: Record<Cp1TopicId, RealmAccessMode> = { ...DEFAULT_ENTRANCE_PASS_MODES };
    (Object.keys(DEFAULT_ENTRANCE_PASS_MODES) as Cp1TopicId[]).forEach((tid) => {
      const v = parsed[tid];
      if (v === 'auto' || v === 'open' || v === 'locked' || v === 'closed') {
        out[tid] = v;
      }
    });
    return out;
  } catch {
    return null;
  }
}

export async function getEntrancePassAccessModes(): Promise<Record<Cp1TopicId, RealmAccessMode>> {
  try {
    const supabase = createClient();
    const { data } = await supabase
      .from('syllabus_settings')
      .select('entrance_pass_access_mode')
      .limit(1)
      .maybeSingle();
    const parsed = parseEntranceModesRaw(
      (data as { entrance_pass_access_mode?: string } | null)?.entrance_pass_access_mode
    );
    if (parsed) {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LOCAL_ACCESS_MODE_KEY, JSON.stringify(parsed));
      }
      return parsed;
    }
  } catch {
    // Graceful fallback to localStorage
  }
  if (typeof window !== 'undefined') {
    const parsedLocal = parseEntranceModesRaw(window.localStorage.getItem(LOCAL_ACCESS_MODE_KEY));
    if (parsedLocal) return parsedLocal;
  }
  return { ...DEFAULT_ENTRANCE_PASS_MODES };
}

export async function saveEntrancePassAccessModeForTopic(
  topicId: Cp1TopicId,
  mode: RealmAccessMode
): Promise<Record<Cp1TopicId, RealmAccessMode>> {
  const current = await getEntrancePassAccessModes();
  const updated: Record<Cp1TopicId, RealmAccessMode> = {
    ...current,
    [topicId]: mode,
  };
  const serialized = JSON.stringify(updated);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_ACCESS_MODE_KEY, serialized);
  }
  try {
    const supabase = createClient();
    const { data: existing } = await supabase.from('syllabus_settings').select('id').limit(1).maybeSingle();
    if (existing?.id) {
      await supabase
        .from('syllabus_settings')
        .update({ entrance_pass_access_mode: serialized })
        .eq('id', existing.id);
    }
  } catch {
    // Column optional if Migration 30 hasn't been executed yet
  }
  broadcastRealtimeEvent('SYLLABUS_UPDATED', { entrancePassModes: updated, topicId, mode });
  return updated;
}

export async function getEntrancePassAccessMode(): Promise<RealmAccessMode> {
  const modes = await getEntrancePassAccessModes();
  return modes.cp1_variables;
}

export async function saveEntrancePassAccessMode(mode: RealmAccessMode): Promise<void> {
  const allUpdated: Record<Cp1TopicId, RealmAccessMode> = {
    cp1_variables: mode,
    cp1_conditionals: mode,
    cp1_loops: mode,
    cp1_functions: mode,
    cp1_arrays: mode,
  };
  const serialized = JSON.stringify(allUpdated);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_ACCESS_MODE_KEY, serialized);
  }
  try {
    const supabase = createClient();
    const { data: existing } = await supabase.from('syllabus_settings').select('id').limit(1).maybeSingle();
    if (existing?.id) {
      await supabase
        .from('syllabus_settings')
        .update({ entrance_pass_access_mode: serialized })
        .eq('id', existing.id);
    }
  } catch {
    // Column optional if Migration 30 hasn't been executed yet
  }
  broadcastRealtimeEvent('SYLLABUS_UPDATED', { entrancePassModes: allUpdated });
}

export async function loadStudentEntrancePassesByTopic(
  studentId: string
): Promise<Record<string, EntrancePassResult>> {
  const resultMap: Record<string, EntrancePassResult> = {};

  if (typeof window !== 'undefined') {
    const raw = window.localStorage.getItem(`${LOCAL_RESULT_MAP_PREFIX}${studentId}`);
    if (raw) {
      try {
        Object.assign(resultMap, JSON.parse(raw) as Record<string, EntrancePassResult>);
      } catch {
        // ignore parse error
      }
    }
  }

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('entrance_pass_results')
      .select('*')
      .eq('student_id', studentId);
    if (!error && data) {
      data.forEach((row) => {
        const tId = (row.topic_id || 'cp1_variables') as Cp1TopicId;
        resultMap[tId] = {
          id: row.id,
          studentId: row.student_id,
          studentName: row.student_name || 'Student',
          topicId: tId,
          realmTitle: row.realm_title || tId,
          cloCode: row.clo_code || 'CP1',
          score: row.score,
          total: row.total,
          percentage: row.percentage,
          capabilityBand: row.capability_band as EntranceCapabilityBand,
          unlockedTiers: (row.unlocked_tiers || ['easy']) as GameDifficultyTier[],
          topicBreakdown: (row.topic_breakdown || []) as EntrancePassTopicBreakdown[],
          tabSwitches: row.tab_switches ?? 0,
          aiSummary: row.ai_summary || '',
          completedAt: row.completed_at,
        };
      });
    }
  } catch {
    // Graceful fallback to localStorage map
  }

  return resultMap;
}

export async function loadAllEntrancePassResults(): Promise<EntrancePassResult[]> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('entrance_pass_results')
      .select('*')
      .order('completed_at', { ascending: false })
      .limit(100);
    if (!error && data && data.length > 0) {
      return data.map((row) => ({
        id: row.id,
        studentId: row.student_id,
        studentName: row.student_name || 'Student',
        topicId: (row.topic_id || 'cp1_variables') as Cp1TopicId,
        realmTitle: row.realm_title || row.topic_id || 'Syntax Valley',
        cloCode: row.clo_code || 'CP1',
        score: row.score,
        total: row.total,
        percentage: row.percentage,
        capabilityBand: row.capability_band as EntranceCapabilityBand,
        unlockedTiers: (row.unlocked_tiers || ['easy']) as GameDifficultyTier[],
        topicBreakdown: (row.topic_breakdown || []) as EntrancePassTopicBreakdown[],
        tabSwitches: row.tab_switches ?? 0,
        aiSummary: row.ai_summary || '',
        completedAt: row.completed_at,
      }));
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

export async function resetStudentEntrancePass(studentId: string, topicId: string): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      const rawMap = window.localStorage.getItem(`${LOCAL_RESULT_MAP_PREFIX}${studentId}`);
      if (rawMap) {
        const parsed = JSON.parse(rawMap) as Record<string, EntrancePassResult>;
        delete parsed[topicId];
        window.localStorage.setItem(`${LOCAL_RESULT_MAP_PREFIX}${studentId}`, JSON.stringify(parsed));
      }
      const rawAll = window.localStorage.getItem(LOCAL_ALL_RESULTS_KEY);
      if (rawAll) {
        const list: EntrancePassResult[] = JSON.parse(rawAll);
        window.localStorage.setItem(
          LOCAL_ALL_RESULTS_KEY,
          JSON.stringify(list.filter((r) => !(r.studentId === studentId && r.topicId === topicId)))
        );
      }
    } catch {
      // ignore storage error
    }
  }
  try {
    const supabase = createClient();
    await supabase
      .from('entrance_pass_results')
      .delete()
      .eq('student_id', studentId)
      .eq('topic_id', topicId);
  } catch {
    // Graceful fallback if table/policy not migrated
  }
  broadcastRealtimeEvent('ENTRANCE_PASS_COMPLETED', { studentId, topicId, reset: true });
}

export async function saveEntrancePassResultAndNotify(result: EntrancePassResult): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      const rawMap = window.localStorage.getItem(`${LOCAL_RESULT_MAP_PREFIX}${result.studentId}`);
      const parsed: Record<string, EntrancePassResult> = rawMap ? JSON.parse(rawMap) : {};
      parsed[result.topicId] = result;
      window.localStorage.setItem(`${LOCAL_RESULT_MAP_PREFIX}${result.studentId}`, JSON.stringify(parsed));

      const rawAll = window.localStorage.getItem(LOCAL_ALL_RESULTS_KEY);
      const allList: EntrancePassResult[] = rawAll ? JSON.parse(rawAll) : [];
      const filtered = allList.filter(
        (r) => !(r.studentId === result.studentId && r.topicId === result.topicId)
      );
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
        topic_id: result.topicId,
        realm_title: result.realmTitle,
        clo_code: result.cloCode,
        score: result.score,
        total: result.total,
        percentage: result.percentage,
        capability_band: result.capabilityBand,
        unlocked_tiers: result.unlockedTiers,
        topic_breakdown: result.topicBreakdown,
        tab_switches: result.tabSwitches ?? 0,
        ai_summary: result.aiSummary,
        completed_at: result.completedAt,
      },
      { onConflict: 'student_id,topic_id' }
    );

    // Notify Professors & Admins of this student's per-realm capability
    const { data: faculty } = await supabase
      .from('profiles')
      .select('id')
      .in('role', ['professor', 'admin']);

    if (faculty && faculty.length > 0) {
      const bandLabel = result.capabilityBand.toUpperCase();
      const notifRows = faculty.map((f: { id: string }) => ({
        user_id: f.id,
        title: `${result.realmTitle} Entrance Pass (${bandLabel}): ${result.studentName}`,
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
    topicId: result.topicId,
    realmTitle: result.realmTitle,
    capabilityBand: result.capabilityBand,
    percentage: result.percentage,
  });
}
