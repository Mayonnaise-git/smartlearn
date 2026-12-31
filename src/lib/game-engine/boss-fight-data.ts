export type BossCompanionTier = 'dusk' | 'dread' | 'blight' | 'eden';
export type BossWeaponClass = 'sword' | 'staff' | 'bow' | 'dagger' | 'axe';

export interface BossCompanion {
  id: number;
  name: string;
  title: string;
  tier: BossCompanionTier;
  tierLabel: string;
  weaponClass: BossWeaponClass;
  weaponLabel: string;
  attackStyleLabel: string;
  idleSprite: string;
  attackSprite: string;
  weaponSprite: string;
  /** Optional 4x8 animated sprite sheet (Walk, Run, Jump, Attack — weapon drawn natively in hands) */
  spriteSheet?: string;
  /** Optional 1x8 animated idle breathing sprite sheet (weapon drawn natively in hands) */
  idleSheet?: string;
  vfxPatterns: [string, string, string];
  accentHex: string;
  glowRgba: string;
  borderClass: string;
  badgeClass: string;
}

/** Companion IDs that have full 5-category animated sprite sheets under public/images/boss-fight/companions/sheets/ */
const ANIMATED_COMPANION_SHEET_IDS = new Set<number>([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
const COMBINED_5X8_SHEET_IDS = new Set<number>([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);

const pad2 = (n: number) => String(n).padStart(2, '0');

const TIER_META: Record<
  BossCompanionTier,
  { label: string; accentHex: string; glowRgba: string; borderClass: string; badgeClass: string }
> = {
  dusk: {
    label: 'Easy · Dusk',
    accentHex: '#38bdf8',
    glowRgba: 'rgba(56, 189, 248, 0.85)',
    borderClass: 'border-sky-400/80',
    badgeClass: 'border-sky-400/70 bg-sky-950/90 text-sky-200',
  },
  dread: {
    label: 'Interm. · Dread',
    accentHex: '#fb923c',
    glowRgba: 'rgba(251, 146, 60, 0.85)',
    borderClass: 'border-orange-400/80',
    badgeClass: 'border-orange-400/70 bg-orange-950/90 text-orange-200',
  },
  blight: {
    label: 'Adv. · Blight',
    accentHex: '#f43f5e',
    glowRgba: 'rgba(244, 63, 94, 0.88)',
    borderClass: 'border-rose-400/80',
    badgeClass: 'border-rose-400/70 bg-rose-950/90 text-rose-200',
  },
  eden: {
    label: 'Purified · Eden',
    accentHex: '#34d399',
    glowRgba: 'rgba(52, 211, 153, 0.88)',
    borderClass: 'border-emerald-400/80',
    badgeClass: 'border-emerald-400/70 bg-emerald-950/90 text-emerald-200',
  },
};

const WEAPON_META: Record<BossWeaponClass, { label: string; style: string }> = {
  sword: { label: 'Sword', style: 'Crescent Dash Cleave' },
  staff: { label: 'Staff', style: 'Arcane Surge Cast' },
  bow: { label: 'Bow', style: 'Piercing Arrow Volley' },
  dagger: { label: 'Dagger', style: 'Phantom Blink-Slash' },
  axe: { label: 'Warhammer', style: 'Seismic Ground Smash' },
};

function makeCompanion(
  id: number,
  name: string,
  title: string,
  tier: BossCompanionTier,
  weaponClass: BossWeaponClass
): BossCompanion {
  const k = pad2(id);
  const tm = TIER_META[tier];
  const wm = WEAPON_META[weaponClass];
  return {
    id,
    name,
    title,
    tier,
    tierLabel: tm.label,
    weaponClass,
    weaponLabel: wm.label,
    attackStyleLabel: wm.style,
    idleSprite: `/images/boss-fight/companions/c-${k}-idle.png`,
    attackSprite: `/images/boss-fight/companions/c-${k}-attack.png`,
    weaponSprite: `/images/boss-fight/weapons/w-${k}.png`,
    spriteSheet: COMBINED_5X8_SHEET_IDS.has(id)
      ? `/images/boss-fight/companions/sheets/c-${k}-5x8.webp`
      : ANIMATED_COMPANION_SHEET_IDS.has(id)
        ? `/images/boss-fight/companions/sheets/c-${k}-sheet.webp`
        : undefined,
    idleSheet: COMBINED_5X8_SHEET_IDS.has(id)
      ? `/images/boss-fight/companions/sheets/c-${k}-5x8.webp`
      : ANIMATED_COMPANION_SHEET_IDS.has(id)
        ? `/images/boss-fight/companions/sheets/c-${k}-idle-sheet.webp`
        : undefined,
    vfxPatterns: [
      `/images/boss-fight/vfx/weapons/vfx-${k}-p1.png`,
      `/images/boss-fight/vfx/weapons/vfx-${k}-p2.png`,
      `/images/boss-fight/vfx/weapons/vfx-${k}-p3.png`,
    ],
    accentHex: tm.accentHex,
    glowRgba: tm.glowRgba,
    borderClass: tm.borderClass,
    badgeClass: tm.badgeClass,
  };
}

/**
 * Exact 4x5 Companion Roster (20 Recruitable Companions)
 * Row 0 (0-4): Easy / Dusk
 * Row 1 (5-9): Intermediate / Dread
 * Row 2 (10-14): Advanced / Blight
 * Row 3 (15-19): Purified / Eden
 * Columns: 0 Sword, 1 Staff, 2 Bow, 3 Dagger, 4 Axe/Warhammer
 */
export const BOSS_COMPANIONS: BossCompanion[] = [
  // Row 0 — Easy / Dusk
  makeCompanion(0, 'Sir Aldric', 'Dusk Squire Knight', 'dusk', 'sword'),
  makeCompanion(1, 'Caelum Vane', 'Indigo Rune Scholar', 'dusk', 'staff'),
  makeCompanion(2, 'Rowan Moss', 'Canopy Longbowman', 'dusk', 'bow'),
  makeCompanion(3, 'Vex Hollow', 'Twilight Forest Scout', 'dusk', 'dagger'),
  makeCompanion(4, 'Garrick Iron', 'Valley Forge Warden', 'dusk', 'axe'),

  // Row 1 — Intermediate / Dread
  makeCompanion(5, 'Kurokaze', 'Storm-Blaze Ronin', 'dread', 'sword'),
  makeCompanion(6, 'Malakor', 'Tempest Hood Seer', 'dread', 'staff'),
  makeCompanion(7, 'Nyx Vale', 'Dread Shadow Archer', 'dread', 'bow'),
  makeCompanion(8, 'Silas Veil', 'Amethyst Nightblade', 'dread', 'dagger'),
  makeCompanion(9, 'Thane Ironjaw', 'Horned Dread Vanguard', 'dread', 'axe'),

  // Row 2 — Advanced / Blight
  makeCompanion(10, 'Kenshin Ash', 'Bone-Mask Blood Samurai', 'blight', 'sword'),
  makeCompanion(11, 'Marrow Veil', 'Ashen Necro-Arcanist', 'blight', 'staff'),
  makeCompanion(12, 'Valkor Horn', 'Horned Blight Marksman', 'blight', 'bow'),
  makeCompanion(13, 'Raze Shade', 'Crimson Abyss Stalker', 'blight', 'dagger'),
  makeCompanion(14, 'Ignis Forge', 'Flame-Crest Juggernaut', 'blight', 'axe'),

  // Row 3 — Purified / Eden
  makeCompanion(15, 'Seraphiel', 'Winged Eden Seraph', 'eden', 'sword'),
  makeCompanion(16, 'Aurelius', 'Radiant Dawn Cleric', 'eden', 'staff'),
  makeCompanion(17, 'Sylvanis', 'Emerald Arch-Ranger', 'eden', 'bow'),
  makeCompanion(18, 'Kaelen Jade', 'Swift Dawn Bladedancer', 'eden', 'dagger'),
  makeCompanion(19, 'Solarius', 'Sun-Crowned Paladin', 'eden', 'axe'),
];

export interface AzragothAttackVfx {
  id: number;
  name: string;
  src: string;
  flavor: string;
}

export const AZRAGOTH_ATTACK_VFX: AzragothAttackVfx[] = [
  {
    id: 0,
    name: 'Corrupted Energy Beam',
    src: '/images/boss-fight/azragoth/azragoth-attack-beam-4x4.webp',
    flavor: 'Azragoth charges its eye and unleashes a searing Corrupted Energy Beam across your party!',
  },
  {
    id: 1,
    name: 'Flesh Devouring Wave',
    src: '/images/boss-fight/azragoth/azragoth-attack-wave-4x4.webp',
    flavor: 'A massive Flesh Devouring Wave of corrupted flesh and toxic energy crashes across your party!',
  },
  {
    id: 2,
    name: 'Aberrant Tendril Barrage',
    src: '/images/boss-fight/azragoth/azragoth-attack-tendril-vfx-4x4.webp',
    flavor: 'Azragoth narrows its eye and unleashes an Aberrant Tendril Barrage across the battlefield!',
  },
  {
    id: 3,
    name: 'Corrupted Energy Detonation',
    src: '/images/boss-fight/azragoth/azragoth-attack-detonation-4x4.webp',
    flavor: 'Azragoth condenses a glowing orb and triggers a violent Corrupted Energy Detonation!',
  },
];

export type ArchiveTopicKey =
  | 'cp1_variables'
  | 'cp1_conditionals'
  | 'cp1_loops'
  | 'cp1_functions'
  | 'cp1_arrays';

export interface BossExamQuestion {
  id: string;
  topicId: ArchiveTopicKey;
  cloCode: string;
  archiveName: string;
  prompt: string;
  codeSnippet?: string;
  choices: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

/**
 * 50 Comprehensive CP1 Final Exam Questions (Exact 10 per Archive)
 */
export const FINAL_EXAM_QUESTION_BANK: BossExamQuestion[] = [
  // =========================================================================
  // ARCHIVE 1: SYNTAX VALLEY (CP1-CLO1 · Variables, Data Types & I/O) — 10
  // =========================================================================
  {
    id: 'fe-v-01',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    archiveName: 'Syntax Valley',
    prompt: 'Which C++ data type is best suited to store a single character like \'A\'?',
    choices: ['char', 'string', 'int', 'bool'],
    correctIndex: 0,
    explanation: 'char stores a single ASCII character enclosed in single quotes.',
  },
  {
    id: 'fe-v-02',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    archiveName: 'Syntax Valley',
    prompt: 'What is the output of this integer division in C++?',
    codeSnippet: 'int a = 7, b = 2;\ncout << a / b;',
    choices: ['3', '3.5', '4', '3.0'],
    correctIndex: 0,
    explanation: 'Dividing two int values truncates the fractional remainder, producing 3.',
  },
  {
    id: 'fe-v-03',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    archiveName: 'Syntax Valley',
    prompt: 'Which operator is used with cin to read input from the keyboard?',
    choices: ['>>', '<<', '==', '::'],
    correctIndex: 0,
    explanation: 'The extraction operator >> reads data from cin into a variable.',
  },
  {
    id: 'fe-v-04',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    archiveName: 'Syntax Valley',
    prompt: 'Which variable name is INVALID in C++?',
    choices: ['2ndScore', '_totalScore', 'score2', 'max_HP'],
    correctIndex: 0,
    explanation: 'C++ identifiers cannot start with a digit.',
  },
  {
    id: 'fe-v-05',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    archiveName: 'Syntax Valley',
    prompt: 'What keyword prevents a variable’s value from being modified after initialization?',
    choices: ['const', 'static', 'void', 'auto'],
    correctIndex: 0,
    explanation: 'Declaring a variable as const makes it read-only after initialization.',
  },
  {
    id: 'fe-v-06',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    archiveName: 'Syntax Valley',
    prompt: 'What value does the modulo expression 17 % 5 evaluate to?',
    choices: ['2', '3', '5', '1'],
    correctIndex: 0,
    explanation: '17 divided by 5 is 3 with a remainder of 2.',
  },
  {
    id: 'fe-v-07',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    archiveName: 'Syntax Valley',
    prompt: 'What is printed by the following snippet?',
    codeSnippet: 'int x = 5;\ncout << ++x;',
    choices: ['6', '5', '4', '7'],
    correctIndex: 0,
    explanation: 'Pre-increment (++x) increments x to 6 before sending it to cout.',
  },
  {
    id: 'fe-v-08',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    archiveName: 'Syntax Valley',
    prompt: 'Which header must be included to use cout and cin in C++?',
    choices: ['<iostream>', '<cmath>', '<cstring>', '<vector>'],
    correctIndex: 0,
    explanation: '<iostream> defines standard input/output streams like cin and cout.',
  },
  {
    id: 'fe-v-09',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    archiveName: 'Syntax Valley',
    prompt: 'Which type provides higher floating-point precision: float or double?',
    choices: ['double', 'float', 'int', 'short'],
    correctIndex: 0,
    explanation: 'double uses 64 bits (approx. 15–17 digits) compared to 32-bit float.',
  },
  {
    id: 'fe-v-10',
    topicId: 'cp1_variables',
    cloCode: 'CP1-CLO1',
    archiveName: 'Syntax Valley',
    prompt: 'What does static_cast<double>(5) / 2 evaluate to?',
    choices: ['2.5', '2', '3', '2.0'],
    correctIndex: 0,
    explanation: 'Casting 5 to double performs floating-point division, yielding 2.5.',
  },

  // =========================================================================
  // ARCHIVE 2: LOGIC GATE KEEP (CP1-CLO2 · Conditionals & Operators) — 10
  // =========================================================================
  {
    id: 'fe-c-01',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    archiveName: 'Logic Gate Keep',
    prompt: 'Which operator tests whether two values are equal in C++?',
    choices: ['==', '=', '!=', '==='],
    correctIndex: 0,
    explanation: '== checks equality, whereas = performs assignment.',
  },
  {
    id: 'fe-c-02',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    archiveName: 'Logic Gate Keep',
    prompt: 'What is the result of (true && false) || true?',
    choices: ['true', 'false', '0', 'Compile error'],
    correctIndex: 0,
    explanation: '(true && false) is false, and false || true evaluates to true.',
  },
  {
    id: 'fe-c-03',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    archiveName: 'Logic Gate Keep',
    prompt: 'What happens in a switch statement if a case omits break;?',
    choices: [
      'Execution falls through to the next case',
      'The program crashes immediately',
      'The compiler refuses to build',
      'It jumps back to the first case',
    ],
    correctIndex: 0,
    explanation: 'Without break;, switch execution falls through into subsequent cases.',
  },
  {
    id: 'fe-c-04',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    archiveName: 'Logic Gate Keep',
    prompt: 'What is printed by this conditional?',
    codeSnippet: 'int hp = 40;\nif (hp > 50) cout << "SAFE";\nelse if (hp >= 40) cout << "WARN";\nelse cout << "CRIT";',
    choices: ['WARN', 'SAFE', 'CRIT', 'Nothing'],
    correctIndex: 0,
    explanation: 'hp > 50 is false, and hp >= 40 is true, so WARN is printed.',
  },
  {
    id: 'fe-c-05',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    archiveName: 'Logic Gate Keep',
    prompt: 'Which logical operator inverts a boolean condition?',
    choices: ['!', '&&', '||', '^'],
    correctIndex: 0,
    explanation: 'The logical NOT operator ! turns true into false and false into true.',
  },
  {
    id: 'fe-c-06',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    archiveName: 'Logic Gate Keep',
    prompt: 'What does the ternary expression (10 > 20 ? 100 : 200) return?',
    choices: ['200', '100', '10', '20'],
    correctIndex: 0,
    explanation: 'Since 10 > 20 is false, the second branch (200) is returned.',
  },
  {
    id: 'fe-c-07',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    archiveName: 'Logic Gate Keep',
    prompt: 'In C++, which integer value represents false when evaluated as a boolean?',
    choices: ['0', '1', '-1', '2'],
    correctIndex: 0,
    explanation: '0 converts to false; any non-zero integer converts to true.',
  },
  {
    id: 'fe-c-08',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    archiveName: 'Logic Gate Keep',
    prompt: 'Which expression checks that x is strictly between 10 and 20?',
    choices: ['x > 10 && x < 20', '10 < x < 20', 'x > 10 || x < 20', 'x >= 10 && x <= 20'],
    correctIndex: 0,
    explanation: 'You must combine two comparisons with &&; chained 10 < x < 20 compares a bool to 20.',
  },
  {
    id: 'fe-c-09',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    archiveName: 'Logic Gate Keep',
    prompt: 'What does the default: label inside a switch block do?',
    choices: [
      'Runs when no other case matches',
      'Always runs before case 0',
      'Terminates the entire program',
      'Repeats the switch statement',
    ],
    correctIndex: 0,
    explanation: 'default: acts as the fallback branch when none of the case values match.',
  },
  {
    id: 'fe-c-10',
    topicId: 'cp1_conditionals',
    cloCode: 'CP1-CLO2',
    archiveName: 'Logic Gate Keep',
    prompt: 'Because of short-circuit evaluation in (a != 0 && b / a > 2), what happens when a is 0?',
    choices: [
      'b / a is never evaluated, avoiding division by zero',
      'b / a still runs and crashes',
      'Both sides always evaluate',
      'It returns true automatically',
    ],
    correctIndex: 0,
    explanation: 'When the left side of && is false, C++ skips evaluating the right side.',
  },

  // =========================================================================
  // ARCHIVE 3: LOOPING LABYRINTH (CP1-CLO3 · Loops & Iteration) — 10
  // =========================================================================
  {
    id: 'fe-l-01',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    archiveName: 'Looping Labyrinth',
    prompt: 'How many times does this for loop execute?',
    codeSnippet: 'for (int i = 0; i < 5; i++) { /* body */ }',
    choices: ['5', '4', '6', 'Infinite'],
    correctIndex: 0,
    explanation: 'i takes values 0, 1, 2, 3, 4 — a total of 5 iterations.',
  },
  {
    id: 'fe-l-02',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    archiveName: 'Looping Labyrinth',
    prompt: 'Which loop is GUARANTEED to execute its body at least once?',
    choices: ['do-while', 'while', 'for', 'range-for'],
    correctIndex: 0,
    explanation: 'A do-while loop checks its condition after running the body.',
  },
  {
    id: 'fe-l-03',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    archiveName: 'Looping Labyrinth',
    prompt: 'What does the continue; statement do inside a loop?',
    choices: [
      'Skips the rest of the current iteration and moves to the next',
      'Exits the loop completely',
      'Restarts the entire program',
      'Pauses execution for 1 second',
    ],
    correctIndex: 0,
    explanation: 'continue jumps straight to the next iteration check/update.',
  },
  {
    id: 'fe-l-04',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    archiveName: 'Looping Labyrinth',
    prompt: 'What is the final value of sum after this loop finishes?',
    codeSnippet: 'int sum = 0;\nfor (int i = 1; i <= 4; i++) sum += i;',
    choices: ['10', '6', '15', '4'],
    correctIndex: 0,
    explanation: '1 + 2 + 3 + 4 = 10.',
  },
  {
    id: 'fe-l-05',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    archiveName: 'Looping Labyrinth',
    prompt: 'What does break; do inside a nested inner loop?',
    choices: [
      'Exits only the innermost loop containing it',
      'Exits all nested loops at once',
      'Skips one iteration of the outer loop',
      'Returns from main()',
    ],
    correctIndex: 0,
    explanation: 'break exits only the immediately enclosing loop or switch.',
  },
  {
    id: 'fe-l-06',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    archiveName: 'Looping Labyrinth',
    prompt: 'How many total stars (*) are printed by these nested loops?',
    codeSnippet: 'for (int r = 0; r < 3; r++)\n  for (int c = 0; c < 4; c++) cout << "*";',
    choices: ['12', '7', '9', '16'],
    correctIndex: 0,
    explanation: '3 outer iterations × 4 inner iterations = 12 stars.',
  },
  {
    id: 'fe-l-07',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    archiveName: 'Looping Labyrinth',
    prompt: 'What causes an infinite while loop?',
    choices: [
      'Its loop condition never becomes false',
      'Using an int counter starting at 0',
      'Having a break; inside an if block',
      'Using i += 2 instead of i++',
    ],
    correctIndex: 0,
    explanation: 'If the condition remains true forever (and nothing breaks out), the loop never ends.',
  },
  {
    id: 'fe-l-08',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    archiveName: 'Looping Labyrinth',
    prompt: 'What values of i are printed by: for (int i = 6; i > 0; i -= 2) cout << i;',
    choices: ['642', '6420', '654321', '420'],
    correctIndex: 0,
    explanation: 'i prints 6, then 4, then 2, and stops when i reaches 0.',
  },
  {
    id: 'fe-l-09',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    archiveName: 'Looping Labyrinth',
    prompt: 'In a while (x < 10) loop, where is the condition evaluated?',
    choices: [
      'Before each iteration begins',
      'Only once after the loop ends',
      'After the first body run only',
      'At compile time',
    ],
    correctIndex: 0,
    explanation: 'while is a pre-test loop that checks its condition before entering the body.',
  },
  {
    id: 'fe-l-10',
    topicId: 'cp1_loops',
    cloCode: 'CP1-CLO3',
    archiveName: 'Looping Labyrinth',
    prompt: 'What is a sentinel value in loop-controlled input?',
    choices: [
      'A special input value that signals the loop to stop',
      'The maximum integer allowed in C++',
      'A syntax error in a for header',
      'A pointer to the loop counter',
    ],
    correctIndex: 0,
    explanation: 'A sentinel (such as -1 or "quit") terminates an input loop when entered.',
  },

  // =========================================================================
  // ARCHIVE 4: FUNCTION FORGE (CP1-CLO4 · Functions, Scope & Recursion) — 10
  // =========================================================================
  {
    id: 'fe-f-01',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    archiveName: 'Function Forge',
    prompt: 'What return type is used for a C++ function that returns no value?',
    choices: ['void', 'null', 'empty', 'none'],
    correctIndex: 0,
    explanation: 'void specifies that the function does not return a value.',
  },
  {
    id: 'fe-f-02',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    archiveName: 'Function Forge',
    prompt: 'Which parameter syntax passes an argument BY REFERENCE so changes affect the caller?',
    choices: ['void heal(int &hp)', 'void heal(int hp)', 'void heal(const int hp)', 'void heal(int %hp)'],
    correctIndex: 0,
    explanation: 'The & symbol creates a reference parameter bound directly to the caller’s variable.',
  },
  {
    id: 'fe-f-03',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    archiveName: 'Function Forge',
    prompt: 'What is the output of this pass-by-value call?',
    codeSnippet: 'void addTen(int x) { x += 10; }\nint main() { int n = 5; addTen(n); cout << n; }',
    choices: ['5', '15', '10', '0'],
    correctIndex: 0,
    explanation: 'Pass-by-value modifies only a local copy; n in main() remains 5.',
  },
  {
    id: 'fe-f-04',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    archiveName: 'Function Forge',
    prompt: 'Why do we write a function prototype above main()?',
    choices: [
      'So the compiler knows the function signature before its definition',
      'To make the function run twice as fast',
      'To convert the function into a loop',
      'Because C++ forbids defining functions after main()',
    ],
    correctIndex: 0,
    explanation: 'A prototype declares the name, return type, and parameters before the call site.',
  },
  {
    id: 'fe-f-05',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    archiveName: 'Function Forge',
    prompt: 'What is function overloading in C++?',
    choices: [
      'Multiple functions with the same name but different parameter lists',
      'Calling a function more than 100 times',
      'Writing a function with no return statement',
      'Declaring two identical functions in the same scope',
    ],
    correctIndex: 0,
    explanation: 'Overloaded functions share a name and are distinguished by parameter types or counts.',
  },
  {
    id: 'fe-f-06',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    archiveName: 'Function Forge',
    prompt: 'Every recursive function MUST include what to avoid infinite recursion?',
    choices: ['A base case', 'A switch statement', 'A global variable', 'A do-while loop'],
    correctIndex: 0,
    explanation: 'A base case terminates recursive calls and prevents stack overflow.',
  },
  {
    id: 'fe-f-07',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    archiveName: 'Function Forge',
    prompt: 'What does fact(4) return for: int fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }',
    choices: ['24', '12', '10', '4'],
    correctIndex: 0,
    explanation: '4 × 3 × 2 × 1 = 24.',
  },
  {
    id: 'fe-f-08',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    archiveName: 'Function Forge',
    prompt: 'Where is a local variable declared inside a function accessible?',
    choices: [
      'Only inside the block/function where it is declared',
      'Anywhere in the entire program',
      'Inside main() automatically',
      'Only in other header files',
    ],
    correctIndex: 0,
    explanation: 'Local variables have block scope and are destroyed when the block ends.',
  },
  {
    id: 'fe-f-09',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    archiveName: 'Function Forge',
    prompt: 'What value does power(3) return if defined as: int power(int a, int b = 2) { return a * b; }',
    choices: ['6', '9', '3', 'Compile error'],
    correctIndex: 0,
    explanation: 'Default argument b = 2 is used when omitted, so 3 * 2 = 6.',
  },
  {
    id: 'fe-f-10',
    topicId: 'cp1_functions',
    cloCode: 'CP1-CLO4',
    archiveName: 'Function Forge',
    prompt: 'What happens immediately when a function executes a return statement?',
    choices: [
      'The function exits and sends the value back to its caller',
      'The function pauses and continues later',
      'All remaining lines in the function still execute',
      'The whole program terminates',
    ],
    correctIndex: 0,
    explanation: 'return immediately ends the current function call and hands control back.',
  },

  // =========================================================================
  // ARCHIVE 5: ARRAY APOTHECARY (CP1-CLO5 · Arrays, Indexing & Strings) — 10
  // =========================================================================
  {
    id: 'fe-a-01',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    archiveName: 'Array Apothecary',
    prompt: 'In C++, what is the index of the FIRST element in an array?',
    choices: ['0', '1', '-1', 'Depends on type'],
    correctIndex: 0,
    explanation: 'C++ arrays are zero-indexed, so the first element is always at index 0.',
  },
  {
    id: 'fe-a-02',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    archiveName: 'Array Apothecary',
    prompt: 'For int potions[5]; what is the valid index range?',
    choices: ['0 to 4', '1 to 5', '0 to 5', '1 to 4'],
    correctIndex: 0,
    explanation: 'An array of size N has valid indices from 0 through N - 1.',
  },
  {
    id: 'fe-a-03',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    archiveName: 'Array Apothecary',
    prompt: 'What does this code print?',
    codeSnippet: 'int a[4] = {10, 20, 30, 40};\ncout << a[2];',
    choices: ['30', '20', '40', '10'],
    correctIndex: 0,
    explanation: 'Index 0 is 10, index 1 is 20, and index 2 is 30.',
  },
  {
    id: 'fe-a-04',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    archiveName: 'Array Apothecary',
    prompt: 'What happens if you access arr[5] on int arr[5];?',
    choices: [
      'Undefined behavior (out-of-bounds memory access)',
      'It safely returns 0 every time',
      'The array automatically resizes to 6',
      'It wraps around to arr[0]',
    ],
    correctIndex: 0,
    explanation: 'Raw C++ arrays do not bounds-check; reading past N - 1 causes undefined behavior.',
  },
  {
    id: 'fe-a-05',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    archiveName: 'Array Apothecary',
    prompt: 'In a partially initialized array int nums[4] = {7, 9}; what are nums[2] and nums[3]?',
    choices: ['0 and 0', '7 and 9', 'Garbage values', '-1 and -1'],
    correctIndex: 0,
    explanation: 'Remaining elements of a brace-initialized array are automatically zero-initialized.',
  },
  {
    id: 'fe-a-06',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    archiveName: 'Array Apothecary',
    prompt: 'How do you access row 1, column 2 in int grid[3][4];?',
    choices: ['grid[1][2]', 'grid[1, 2]', 'grid(1)(2)', 'grid[2][1]'],
    correctIndex: 0,
    explanation: '2D arrays use separate square brackets: array[row][col].',
  },
  {
    id: 'fe-a-07',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    archiveName: 'Array Apothecary',
    prompt: 'When you pass a C++ array to a function void modify(int a[], int n), how is it passed?',
    choices: [
      'By pointer/address, so edits affect the original array',
      'As a full independent copy of every element',
      'As a read-only constant automatically',
      'Only the first element is sent',
    ],
    correctIndex: 0,
    explanation: 'Arrays decay to a pointer to their first element when passed to a function.',
  },
  {
    id: 'fe-a-08',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    archiveName: 'Array Apothecary',
    prompt: 'Which expression computes the number of elements in int arr[] = {2, 4, 6, 8};?',
    choices: [
      'sizeof(arr) / sizeof(arr[0])',
      'arr.length()',
      'sizeof(arr)',
      'count(arr)',
    ],
    correctIndex: 0,
    explanation: 'Dividing total array bytes by one element’s byte size gives the element count (4).',
  },
  {
    id: 'fe-a-09',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    archiveName: 'Array Apothecary',
    prompt: 'What special character terminates a C-style character string like "C++"?',
    choices: ["'\\0' (null terminator)", "'\\n'", "' '", "'EOF'"],
    correctIndex: 0,
    explanation: 'C-style strings end with the null character \\0 so string functions know where to stop.',
  },
  {
    id: 'fe-a-10',
    topicId: 'cp1_arrays',
    cloCode: 'CP1-CLO5',
    archiveName: 'Array Apothecary',
    prompt: 'In linear search over an unsorted array of N items, what is the worst-case number of comparisons?',
    choices: ['N', '1', 'log2(N)', 'N / 2'],
    correctIndex: 0,
    explanation: 'If the target is last or absent, linear search inspects all N elements.',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Builds a freshly randomized 50-question Final Exam deck (all 5 archives interleaved randomly)
 * with each question's 4 answer choices shuffled across the 4 companion slots.
 */
export function buildShuffledFinalExamDeck(): BossExamQuestion[] {
  const shuffledQuestions = shuffleArray(FINAL_EXAM_QUESTION_BANK);
  return shuffledQuestions.map((q) => {
    const tagged = q.choices.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
    const shuffledChoices = shuffleArray(tagged);
    const newCorrectIndex = shuffledChoices.findIndex((c) => c.isCorrect);
    return {
      ...q,
      choices: [
        shuffledChoices[0].text,
        shuffledChoices[1].text,
        shuffledChoices[2].text,
        shuffledChoices[3].text,
      ],
      correctIndex: newCorrectIndex,
    };
  });
}
