/**
 * Logic Gate Keep (CP1-CLO2: Control Structures — if, else, else if, &&, ||, !, switch)
 * 24 unique C++ questions supporting BOTH Multiple-Choice AND Live C++ Coding challenges.
 * Randomized per run so every student receives a unique gatehouse inspection sequence.
 * Encounter counts: Easy = 10, Intermediate = 15, Advanced = 20.
 * Final encounter of each tier is a towering 3x-scale Final Boss defeated via the Arcane Logic Staff!
 */

import type { GameDifficultyTier } from './types';

export type GateTravelerKind = 'ally' | 'spy' | 'boss';
export type GateChallengeMode = 'multiple_choice' | 'coding';

export interface LogicGateQuestion {
  id: string;
  cloCode: 'CP1-CLO2';
  tierBand: GameDifficultyTier;
  concept: string;
  prompt: string;
  travelerVars: Array<{ key: string; value: string; suspicious?: boolean }>;
  allyLine: string;
  spyLine: string;
  bossLine: string;
  code: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
  /** Whether the traveler's condition evaluates to opening the gate (true) or dropping the trapdoor (false) */
  shouldAllowAlly: boolean;
  codingChallenge: {
    instruction: string;
    starterCode: string;
    requiredPatterns: RegExp[];
    forbiddenPatterns?: RegExp[];
    sampleSolution: string;
  };
}

export interface GateTravelerAsset {
  id: string;
  name: string;
  role: string;
  spritePath: string;
}

export interface GeneratedGateEncounter {
  encounterNumber: number;
  question: LogicGateQuestion;
  kind: GateTravelerKind;
  mode: GateChallengeMode;
  isBoss: boolean;
  traveler: GateTravelerAsset;
  /** True when a spy approaches disguised in the Hooded Mystery Cloak until unmasked */
  startsCloaked: boolean;
  shuffledOptions: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
  }>;
}

export const LOGIC_GATE_ALLIES: GateTravelerAsset[] = [
  {
    id: 'merchant',
    name: 'Merchant Bram',
    role: 'Royal Supply Trader',
    spritePath: '/images/logic-gate-keep/ally-merchant.png',
  },
  {
    id: 'courier',
    name: 'Sir Aldric',
    role: 'Royal Courier Knight',
    spritePath: '/images/logic-gate-keep/ally-courier.png',
  },
  {
    id: 'herbalist',
    name: 'Lyra',
    role: 'Citadel Herbalist',
    spritePath: '/images/logic-gate-keep/ally-herbalist.png',
  },
];

export const LOGIC_GATE_TIERS: Record<
  GameDifficultyTier,
  {
    title: string;
    subtitle: string;
    encounterCount: number;
    defaultTimerSeconds: number;
    codingProbability: number;
    bgPath: string;
    spies: GateTravelerAsset[];
    boss: GateTravelerAsset;
  }
> = {
  easy: {
    title: 'Twilight Dusk Gatehouse',
    subtitle: 'if / else & Relational Checks',
    encounterCount: 10,
    defaultTimerSeconds: 8 * 60,
    codingProbability: 0.35,
    bgPath: '/images/logic-gate-keep/bg-keep-easy.png',
    spies: [
      {
        id: 'goblin',
        name: 'Sneak Goblin',
        role: 'Disguised Infiltrator',
        spritePath: '/images/logic-gate-keep/enemy-goblin.png',
      },
      {
        id: 'bandit',
        name: 'Shadow Bandit',
        role: 'Forged-Pass Rogue',
        spritePath: '/images/logic-gate-keep/enemy-bandit.png',
      },
    ],
    boss: {
      id: 'kobold',
      name: 'Kobold War-Sapper',
      role: 'FINAL BOSS · EASY TIER',
      spritePath: '/images/logic-gate-keep/boss-kobold.png',
    },
  },
  intermediate: {
    title: 'Storm-Mist Siege Keep',
    subtitle: '&&, ||, ! & else if Chains',
    encounterCount: 15,
    defaultTimerSeconds: 12 * 60,
    codingProbability: 0.45,
    bgPath: '/images/logic-gate-keep/bg-keep-intermediate.png',
    spies: [
      {
        id: 'skeleton',
        name: 'Skeleton Spy',
        role: 'Undead Gatecrasher',
        spritePath: '/images/logic-gate-keep/enemy-skeleton.png',
      },
      {
        id: 'mimic',
        name: 'Chest Mimic',
        role: 'Contraband Ambush',
        spritePath: '/images/logic-gate-keep/enemy-mimic.png',
      },
    ],
    boss: {
      id: 'minotaur',
      name: 'Minotaur Siegebreaker',
      role: 'FINAL BOSS · INTERMEDIATE TIER',
      spritePath: '/images/logic-gate-keep/boss-minotaur.png',
    },
  },
  advanced: {
    title: 'Blood-Moon Obsidian Keep',
    subtitle: 'switch, Nested if & De Morgan Logic',
    encounterCount: 20,
    defaultTimerSeconds: 15 * 60,
    codingProbability: 0.55,
    bgPath: '/images/logic-gate-keep/bg-keep-advanced.png',
    spies: [
      {
        id: 'abomination',
        name: 'Risen Abomination',
        role: 'Cursed Siege Brute',
        spritePath: '/images/logic-gate-keep/enemy-abomination.png',
      },
      {
        id: 'paladin',
        name: 'Fallen Paladin',
        role: 'Oathbreaker Knight',
        spritePath: '/images/logic-gate-keep/enemy-paladin.png',
      },
    ],
    boss: {
      id: 'dragon',
      name: 'Young Crimson Dragon',
      role: 'FINAL BOSS · ADVANCED TIER',
      spritePath: '/images/logic-gate-keep/boss-dragon.png',
    },
  },
};

export const LOGIC_GATE_QUESTION_BANK: LogicGateQuestion[] = [
  // ── EASY BAND: if / else & Relational Operators ───────────────────────────
  {
    id: 'lg_q01',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Basic if / else',
    prompt: 'What does this C++ `if / else` gate rule output?',
    travelerVars: [{ key: 'hasPass', value: 'true' }],
    allyLine: 'Good evening, Gatekeeper! Here is my royal pass—let me through!',
    spyLine: 'Heh, just open the gate already, no need to check the pass...',
    bossLine: 'NO TRAPDOOR CAN HOLD ME! Break my logic if you dare!',
    code: 'bool hasPass = true;\nif (hasPass) {\n  cout << "OPEN";\n} else {\n  cout << "DROP";\n}',
    options: ['OPEN', 'DROP', 'Nothing'],
    correctIndex: 0,
    explanation: 'Because `hasPass` is `true`, the `if` branch runs and outputs `"OPEN"`.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` statement that outputs `"OPEN"` when `hasPass` is true.',
      starterCode: '// Complete the if check\n',
      requiredPatterns: [/\bif\s*\(\s*hasPass(\s*==\s*true)?\s*\)/, /cout\s*<<\s*"OPEN"\s*;/],
      sampleSolution: 'if (hasPass) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q02',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Equality Operator (==)',
    prompt: 'What is printed when `code` is compared with `==`?',
    travelerVars: [{ key: 'code', value: '404', suspicious: true }],
    allyLine: 'My cipher seal is stamped right here—check the code!',
    spyLine: 'Uhh... 404 is totally the royal cipher, right?',
    bossLine: 'Your flimsy equality checks will shatter before my might!',
    code: 'int code = 404;\nif (code == 777) {\n  cout << "ALLOW";\n} else {\n  cout << "TRAP";\n}',
    options: ['TRAP', 'ALLOW', '777'],
    correctIndex: 0,
    explanation: '`404 == 777` is `false`, so execution skips the `if` block and runs the `else` branch, printing `"TRAP"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` check testing whether `code` equals `777` using `==`.',
      starterCode: '// Check if code equals 777\n',
      requiredPatterns: [/\bif\s*\(\s*code\s*==\s*777\s*\)/],
      forbiddenPatterns: [/\bif\s*\(\s*code\s*=\s*777\s*\)/],
      sampleSolution: 'if (code == 777) { cout << "ALLOW"; }',
    },
  },
  {
    id: 'lg_q03',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Greater-Than-Or-Equal (>=)',
    prompt: 'What does the gatekeeper code print for `level = 5`?',
    travelerVars: [{ key: 'level', value: '5' }],
    allyLine: 'I reached Rank 5 this morning! Am I cleared for the Keep?',
    spyLine: 'Five? That is plenty, pull the golden lever!',
    bossLine: 'My power level dwarfs your gatehouse scales!',
    code: 'int level = 5;\nif (level >= 5) {\n  cout << "PASS";\n} else {\n  cout << "DENY";\n}',
    options: ['PASS', 'DENY', 'Compile error'],
    correctIndex: 0,
    explanation: '`>=` means greater than OR equal to. Since `5 >= 5` is `true`, `"PASS"` is printed.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` condition that checks if `level` is at least `5` (`>=`).',
      starterCode: '// Check level >= 5\n',
      requiredPatterns: [/\bif\s*\(\s*level\s*>=\s*5\s*\)/],
      sampleSolution: 'if (level >= 5) { cout << "PASS"; }',
    },
  },
  {
    id: 'lg_q04',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Not-Equal Operator (!=)',
    prompt: 'What is printed by this `!=` condition?',
    travelerVars: [{ key: 'faction', value: '"GOBLIN"', suspicious: true }],
    allyLine: 'Check my guild banner—I serve the Royal Citadel!',
    spyLine: 'Nothing suspicious under this cloak, keep moving...',
    bossLine: 'I answer to NO Citadel faction!',
    code: 'string faction = "GOBLIN";\nif (faction != "ROYAL") {\n  cout << "DROP";\n} else {\n  cout << "OPEN";\n}',
    options: ['DROP', 'OPEN', 'ROYAL'],
    correctIndex: 0,
    explanation: '`"GOBLIN" != "ROYAL"` evaluates to `true`, triggering the `"DROP"` branch.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` condition checking that `faction` is NOT equal to `"ROYAL"`.',
      starterCode: '// Check faction != "ROYAL"\n',
      requiredPatterns: [/\bif\s*\(\s*faction\s*!=\s*"ROYAL"\s*\)/],
      sampleSolution: 'if (faction != "ROYAL") { cout << "DROP"; }',
    },
  },
  {
    id: 'lg_q05',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Strict Less-Than (<)',
    prompt: 'What happens when `weight = 100` is tested against `< 100`?',
    travelerVars: [{ key: 'weight', value: '100', suspicious: true }],
    allyLine: 'My supply cart is right at the bridge limit—will it hold?',
    spyLine: 'A hundred pounds of totally harmless cargo, heh heh...',
    bossLine: 'My footsteps alone crack your stone bridge!',
    code: 'int weight = 100;\nif (weight < 100) {\n  cout << "SAFE";\n} else {\n  cout << "TRAP";\n}',
    options: ['TRAP', 'SAFE', '100'],
    correctIndex: 0,
    explanation: 'Strict `<` excludes equality: `100 < 100` is `false`, so the `else` branch prints `"TRAP"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` condition that checks whether `weight` is strictly less than `100`.',
      starterCode: '// Check weight < 100\n',
      requiredPatterns: [/\bif\s*\(\s*weight\s*<\s*100\s*\)/],
      sampleSolution: 'if (weight < 100) { cout << "SAFE"; }',
    },
  },
  {
    id: 'lg_q06',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Modulo Even Check',
    prompt: 'What does this parity check output for `seal = 14`?',
    travelerVars: [{ key: 'seal', value: '14' }],
    allyLine: 'Even-numbered seals belong to the Night Watch couriers!',
    spyLine: 'Even or odd, what difference does it make?',
    bossLine: 'Your arithmetic runes cannot bind me!',
    code: 'int seal = 14;\nif (seal % 2 == 0) {\n  cout << "VALID";\n} else {\n  cout << "FORGED";\n}',
    options: ['VALID', 'FORGED', '0'],
    correctIndex: 0,
    explanation: '`14 % 2` has remainder `0`, so `0 == 0` is `true` and `"VALID"` is printed.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` condition checking whether `seal` is even using `% 2 == 0`.',
      starterCode: '// Check if seal is even\n',
      requiredPatterns: [/\bif\s*\(\s*seal\s*%\s*2\s*==\s*0\s*\)/],
      sampleSolution: 'if (seal % 2 == 0) { cout << "VALID"; }',
    },
  },
  {
    id: 'lg_q07',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Assignment (=) vs Equality (==)',
    prompt: 'Which C++ condition correctly checks if `gold` equals `10` without mutating `gold`?',
    travelerVars: [{ key: 'gold', value: '10' }],
    allyLine: 'Here is the exact 10-gold bridge toll, Gatekeeper!',
    spyLine: 'I paid ten gold! Probably! Maybe!',
    bossLine: 'Gold means nothing to the Lord of the Siege!',
    code: 'int gold = 10;\n// Choose the bug-free equality check:',
    options: ['if (gold == 10)', 'if (gold = 10)', 'if (gold := 10)'],
    correctIndex: 0,
    explanation: '`==` compares values for equality, whereas single `=` assigns `10` to `gold` and `:=` is not valid C++.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` statement checking `gold == 10` and printing `"PAID"`.',
      starterCode: '// Use == for comparison\n',
      requiredPatterns: [/\bif\s*\(\s*gold\s*==\s*10\s*\)/, /cout\s*<<\s*"PAID"\s*;/],
      sampleSolution: 'if (gold == 10) { cout << "PAID"; }',
    },
  },
  {
    id: 'lg_q08',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Zero as False in C++',
    prompt: 'In C++, what does `if (0)` evaluate to?',
    travelerVars: [{ key: 'badgeId', value: '0', suspicious: true }],
    allyLine: 'Wait—let me double-check my badge number!',
    spyLine: 'Badge #0 is super rare, trust me!',
    bossLine: 'Null logic! Zero mercy!',
    code: 'int badgeId = 0;\nif (badgeId) {\n  cout << "ALLOW";\n} else {\n  cout << "TRAP";\n}',
    options: ['TRAP', 'ALLOW', 'Compile error'],
    correctIndex: 0,
    explanation: 'In C++, `0` converts to `false` in boolean context (and any non-zero integer converts to `true`), so `"TRAP"` runs.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if / else` checking `badgeId != 0` to print `"ALLOW"` or `"TRAP"`.',
      starterCode: '// Reject badgeId == 0\n',
      requiredPatterns: [/\bif\s*\(\s*badgeId\s*!=\s*0\s*\)/, /\belse\b/],
      sampleSolution: 'if (badgeId != 0) { cout << "ALLOW"; } else { cout << "TRAP"; }',
    },
  },

  // ── INTERMEDIATE BAND: &&, ||, !, else if ─────────────────────────────────
  {
    id: 'lg_q09',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Logical AND (&&)',
    prompt: 'What does this compound `&&` gate check print?',
    travelerVars: [
      { key: 'hasPass', value: 'true' },
      { key: 'hasWeapon', value: 'true', suspicious: true },
    ],
    allyLine: 'I have my royal pass and left my blades at the outpost!',
    spyLine: 'Hey, I have a pass! Ignore the shiny dagger...',
    bossLine: 'Both conditions fail when my axe cleaves your gate!',
    code: 'bool hasPass = true, hasWeapon = true;\nif (hasPass && !hasWeapon) {\n  cout << "OPEN";\n} else {\n  cout << "DROP";\n}',
    options: ['DROP', 'OPEN', 'true'],
    correctIndex: 0,
    explanation: '`!hasWeapon` is `false`, and `true && false` is `false`—so the `else` branch outputs `"DROP"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` condition requiring BOTH `hasPass` AND `!hasWeapon`.',
      starterCode: '// Require pass and no weapon\n',
      requiredPatterns: [/\bif\s*\(\s*hasPass\s*&&\s*!hasWeapon\s*\)/],
      sampleSolution: 'if (hasPass && !hasWeapon) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q10',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Logical OR (||)',
    prompt: 'What does this `||` rule output for a royal courier without a coin toll?',
    travelerVars: [
      { key: 'paidToll', value: 'false' },
      { key: 'isRoyal', value: 'true' },
    ],
    allyLine: 'Urgent dispatch from the Citadel—Royal Couriers ride toll-free!',
    spyLine: 'I am totally royalty! Open up!',
    bossLine: 'Neither gold nor bloodline will save your keep!',
    code: 'bool paidToll = false, isRoyal = true;\nif (paidToll || isRoyal) {\n  cout << "OPEN";\n} else {\n  cout << "DROP";\n}',
    options: ['OPEN', 'DROP', 'false'],
    correctIndex: 0,
    explanation: 'Logical OR (`||`) is `true` if at least one operand is `true`. Since `isRoyal` is `true`, it prints `"OPEN"`.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` condition allowing entry if `paidToll` OR `isRoyal` is true.',
      starterCode: '// Allow if paidToll || isRoyal\n',
      requiredPatterns: [/\bif\s*\(\s*paidToll\s*\|\|\s*isRoyal\s*\)/],
      sampleSolution: 'if (paidToll || isRoyal) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q11',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'else if Ladder Ordering',
    prompt: 'What is printed for `trust = 85` in this `else if` chain?',
    travelerVars: [{ key: 'trust', value: '85' }],
    allyLine: 'My Citadel reputation score is 85—which gate rank do I get?',
    spyLine: 'Trust score? Just wave me through!',
    bossLine: 'Your ladder of rules ends here!',
    code: 'int trust = 85;\nif (trust >= 90) cout << "VIP";\nelse if (trust >= 70) cout << "ALLOW";\nelse cout << "DROP";',
    options: ['ALLOW', 'VIP', 'DROP'],
    correctIndex: 0,
    explanation: '`85 >= 90` is `false`, so C++ checks the next `else if`: `85 >= 70` is `true`, printing `"ALLOW"` and skipping `else`.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `else if (trust >= 70)` branch that outputs `"ALLOW"`.',
      starterCode: 'if (trust >= 90) { cout << "VIP"; }\n// Add else if branch\n',
      requiredPatterns: [/\belse\s+if\s*\(\s*trust\s*>=\s*70\s*\)/, /cout\s*<<\s*"ALLOW"\s*;/],
      sampleSolution: 'if (trust >= 90) { cout << "VIP"; }\nelse if (trust >= 70) { cout << "ALLOW"; }',
    },
  },
  {
    id: 'lg_q12',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Logical NOT (!)',
    prompt: 'What does `!isCursed` evaluate to when `isCursed = true`?',
    travelerVars: [{ key: 'isCursed', value: 'true', suspicious: true }],
    allyLine: 'Scan my cloak—zero dark mana on me!',
    spyLine: 'That purple smoke? Just... uh... lavender incense!',
    bossLine: 'My curse overwhelms your puny booleans!',
    code: 'bool isCursed = true;\nif (!isCursed) {\n  cout << "ENTER";\n} else {\n  cout << "MOAT";\n}',
    options: ['MOAT', 'ENTER', 'true'],
    correctIndex: 0,
    explanation: '`!true` flips to `false`, so the `else` branch executes and prints `"MOAT"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` check using `!isCursed` to print `"ENTER"`.',
      starterCode: '// Only allow if NOT cursed\n',
      requiredPatterns: [/\bif\s*\(\s*!isCursed\s*\)/, /cout\s*<<\s*"ENTER"\s*;/],
      sampleSolution: 'if (!isCursed) { cout << "ENTER"; }',
    },
  },
  {
    id: 'lg_q13',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Range Check (&&)',
    prompt: 'Which expression properly checks whether `hour` is between `6` and `18` inclusive?',
    travelerVars: [{ key: 'hour', value: '12' }],
    allyLine: 'It is high noon (hour 12)—the trade gate is open!',
    spyLine: 'Nighttime curfew? Never heard of it!',
    bossLine: 'Day or night, this keep falls!',
    code: 'int hour = 12;\n// Check if 6 <= hour <= 18 in valid C++:',
    options: [
      'if (hour >= 6 && hour <= 18)',
      'if (6 <= hour <= 18)',
      'if (hour >= 6 || hour <= 18)',
    ],
    correctIndex: 0,
    explanation: 'In C++, chained `6 <= hour <= 18` evaluates `(6 <= hour)` to `1` or `0`, then compares that to `18`. Always combine two comparisons with `&&`.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` condition checking that `hour` is between `6` and `18` inclusive using `&&`.',
      starterCode: '// Check hour between 6 and 18\n',
      requiredPatterns: [/\bif\s*\(\s*hour\s*>=\s*6\s*&&\s*hour\s*<=\s*18\s*\)/],
      sampleSolution: 'if (hour >= 6 && hour <= 18) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q14',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Short-Circuit Evaluation',
    prompt: 'Why does `if (count != 0 && total / count > 5)` avoid a divide-by-zero crash when `count == 0`?',
    travelerVars: [
      { key: 'count', value: '0', suspicious: true },
      { key: 'total', value: '50' },
    ],
    allyLine: 'My manifest has zero crates—will the gate ledger crash?',
    spyLine: 'Divide by zero and break the gatehouse gears, heh heh!',
    bossLine: 'Crash your gate logic and surrender!',
    code: 'int count = 0, total = 50;\nif (count != 0 && total / count > 5) {\n  cout << "OK";\n} else {\n  cout << "SAFE_DROP";\n}',
    options: [
      'Short-circuiting stops at `count != 0` (false) and prints SAFE_DROP',
      'It still crashes with division by zero',
      'It prints OK',
    ],
    correctIndex: 0,
    explanation: 'Because the left side of `&&` is `false`, C++ short-circuits and never evaluates `total / count`, safely printing `"SAFE_DROP"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write a safe guarded `if` checking `count != 0 && total / count > 5`.',
      starterCode: '// Guard against divide-by-zero with &&\n',
      requiredPatterns: [/\bif\s*\(\s*count\s*!=\s*0\s*&&\s*total\s*\/\s*count\s*>\s*5\s*\)/],
      sampleSolution: 'if (count != 0 && total / count > 5) { cout << "OK"; }',
    },
  },
  {
    id: 'lg_q15',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Operator Precedence (&& before ||)',
    prompt: 'What does this expression evaluate to (remember `&&` binds tighter than `||`)?',
    travelerVars: [
      { key: 'isAlly', value: 'true' },
      { key: 'isSpy', value: 'true', suspicious: true },
      { key: 'hasSeal', value: 'false' },
    ],
    allyLine: 'Check my precedence carefully, Gatekeeper!',
    spyLine: 'Wait—does `||` or `&&` run first?!',
    bossLine: 'Precedence traps fools—let us see if you survive!',
    code: 'bool isAlly = true, isSpy = true, hasSeal = false;\nif (isAlly || isSpy && hasSeal) {\n  cout << "OPEN";\n} else {\n  cout << "DROP";\n}',
    options: ['OPEN', 'DROP', 'Compile error'],
    correctIndex: 0,
    explanation: '`&&` has higher precedence than `||`, so it evaluates as `isAlly || (isSpy && hasSeal)` → `true || false` → `true` (`"OPEN"`).',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` using parentheses so `(isAlly || isSpy) && hasSeal` is explicitly grouped.',
      starterCode: '// Group OR before AND with parentheses\n',
      requiredPatterns: [/\bif\s*\(\s*\(\s*isAlly\s*\|\|\s*isSpy\s*\)\s*&&\s*hasSeal\s*\)/],
      sampleSolution: 'if ((isAlly || isSpy) && hasSeal) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q16',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Multiple Independent ifs vs else if',
    prompt: 'What is printed when two separate `if` statements are both true?',
    travelerVars: [{ key: 'score', value: '95' }],
    allyLine: 'I scored 95 on the Citadel exam—do I trigger one banner or two?',
    spyLine: 'Two separate ifs? Hope you do not miss the second one!',
    bossLine: 'Trace every branch or fall!',
    code: 'int score = 95;\nif (score >= 90) cout << "A";\nif (score >= 80) cout << "B";',
    options: ['AB', 'A', 'B'],
    correctIndex: 0,
    explanation: 'Because the second statement is a standalone `if` (not `else if`), BOTH conditions are checked and both are true, printing `"AB"`.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Fix the chain by writing `if (score >= 90)` followed by `else if (score >= 80)`.',
      starterCode: '// Use else if so only one grade prints\n',
      requiredPatterns: [/\bif\s*\(\s*score\s*>=\s*90\s*\)/, /\belse\s+if\s*\(\s*score\s*>=\s*80\s*\)/],
      sampleSolution: 'if (score >= 90) cout << "A"; else if (score >= 80) cout << "B";',
    },
  },

  // ── ADVANCED BAND: switch, break, Nested if, De Morgan, Ternary ───────────
  {
    id: 'lg_q17',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: 'switch Statement with break',
    prompt: 'What does this `switch` gate router print when `lane = 2`?',
    travelerVars: [{ key: 'lane', value: '2' }],
    allyLine: 'Routing request for Lane 2—Royal Armory delivery!',
    spyLine: 'Switch me to the treasure vault, quick!',
    bossLine: 'No switch-case can redirect my fury!',
    code: 'int lane = 2;\nswitch (lane) {\n  case 1: cout << "KEEP"; break;\n  case 2: cout << "ARMORY"; break;\n  default: cout << "MOAT";\n}',
    options: ['ARMORY', 'KEEP', 'ARMORYMOAT'],
    correctIndex: 0,
    explanation: '`case 2` matches `lane = 2`, prints `"ARMORY"`, and `break` immediately exits the `switch`.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write a `switch (lane)` with `case 1:` and a `break;` statement.',
      starterCode: '// Write a switch on lane\n',
      requiredPatterns: [/\bswitch\s*\(\s*lane\s*\)/, /\bcase\s+1\s*:/, /\bbreak\s*;/],
      sampleSolution: 'switch (lane) { case 1: cout << "KEEP"; break; }',
    },
  },
  {
    id: 'lg_q18',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: 'switch Fall-Through (Missing break)',
    prompt: 'What is printed when `break` is missing in `case 1`?',
    travelerVars: [{ key: 'tier', value: '1', suspicious: true }],
    allyLine: 'Careful—did someone remove the `break` pin from the gate gear?',
    spyLine: 'Heh! Without `break`, I slip straight into the next case!',
    bossLine: 'Your missing break just collapsed your defense!',
    code: 'int tier = 1;\nswitch (tier) {\n  case 1: cout << "A";\n  case 2: cout << "B"; break;\n  default: cout << "C";\n}',
    options: ['AB', 'A', 'ABC'],
    correctIndex: 0,
    explanation: 'Without `break` after `case 1`, execution falls through into `case 2`, printing `"A"` then `"B"`, before stopping at `case 2`’s `break`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write `case 1:` printing `"A"` followed properly by `break;` to prevent fall-through.',
      starterCode: '// Stop fall-through with break;\n',
      requiredPatterns: [/\bcase\s+1\s*:/, /cout\s*<<\s*"A"\s*;/, /\bbreak\s*;/],
      sampleSolution: 'case 1: cout << "A"; break;',
    },
  },
  {
    id: 'lg_q19',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: 'switch default Branch',
    prompt: 'What runs when `code = 9` matches no `case` label?',
    travelerVars: [{ key: 'code', value: '9', suspicious: true }],
    allyLine: 'Wait, is code 9 even on the Citadel registry?',
    spyLine: 'Code 9 is super secret, definitely not a forged pass!',
    bossLine: 'I match no mortal case—default to doom!',
    code: 'int code = 9;\nswitch (code) {\n  case 1: cout << "OPEN"; break;\n  case 2: cout << "TOLL"; break;\n  default: cout << "TRAP";\n}',
    options: ['TRAP', 'OPEN', 'Nothing'],
    correctIndex: 0,
    explanation: 'When no `case` matches `9`, the `default` branch executes and outputs `"TRAP"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write a `default:` branch inside a switch that prints `"TRAP"`.',
      starterCode: '// Add default branch\n',
      requiredPatterns: [/\bdefault\s*:/, /cout\s*<<\s*"TRAP"\s*;/],
      sampleSolution: 'default: cout << "TRAP"; break;',
    },
  },
  {
    id: 'lg_q20',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: 'Nested if / Dangling else',
    prompt: 'In C++, which `if` does the `else` pair with in this nested snippet?',
    travelerVars: [
      { key: 'a', value: 'false', suspicious: true },
      { key: 'b', value: 'true' },
    ],
    allyLine: 'Watch those missing braces—where does that `else` attach?',
    spyLine: 'Aha! The dangling else trick always fools rookie guards!',
    bossLine: 'Unbraced logic is a fortress with no walls!',
    code: 'bool a = false, b = true;\nif (a)\n  if (b) cout << "X";\nelse\n  cout << "Y";',
    options: ['Nothing is printed', 'Y', 'X'],
    correctIndex: 0,
    explanation: 'The dangling `else` binds to the NEAREST unmatched `if` (`if (b)`). Because the outer `if (a)` is `false`, neither the inner `if` nor its `else` runs!',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Use explicit `{ }` braces around the inner `if (b)` so the `else` binds to `if (a)`.',
      starterCode: '// Add braces so else belongs to if (a)\n',
      requiredPatterns: [/\bif\s*\(\s*a\s*\)\s*\{/, /\bif\s*\(\s*b\s*\)/, /\}\s*else\b/],
      sampleSolution: 'if (a) { if (b) cout << "X"; } else { cout << "Y"; }',
    },
  },
  {
    id: 'lg_q21',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: "De Morgan's Law",
    prompt: "By De Morgan's Law, `!(isSpy || isCursed)` is logically equivalent to which expression?",
    travelerVars: [
      { key: 'isSpy', value: 'false' },
      { key: 'isCursed', value: 'false' },
    ],
    allyLine: 'I am neither a spy nor cursed—verify my De Morgan seal!',
    spyLine: 'Wait—does flipping `||` turn it into `&&`?!',
    bossLine: 'Invert your laws all you want—feel my flame!',
    code: '// Simplify !(isSpy || isCursed):',
    options: [
      '!isSpy && !isCursed',
      '!isSpy || !isCursed',
      'isSpy && isCursed',
    ],
    correctIndex: 0,
    explanation: "De Morgan's Law states `!(A || B) === (!A && !B)`. Negating an OR distributes `!` and flips `||` to `&&`.",
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` condition using `!isSpy && !isCursed`.',
      starterCode: "// Apply De Morgan's Law\n",
      requiredPatterns: [/\bif\s*\(\s*!isSpy\s*&&\s*!isCursed\s*\)/],
      sampleSolution: 'if (!isSpy && !isCursed) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q22',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: 'Ternary Operator (? :)',
    prompt: 'What string is stored in `action` by this ternary expression?',
    travelerVars: [{ key: 'shields', value: '3' }],
    allyLine: 'Three castle shields standing strong—what is the gate status?',
    spyLine: 'One-line ternary?! Let me slip past while you read it!',
    bossLine: 'Your shields will soon drop to zero!',
    code: 'int shields = 3;\nstring action = (shields > 0) ? "HOLD" : "FALL";',
    options: ['"HOLD"', '"FALL"', 'true'],
    correctIndex: 0,
    explanation: 'Since `shields > 0` (`3 > 0`) is `true`, the ternary `? :` selects the first branch `"HOLD"`.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Assign `action` using a ternary: `(shields > 0) ? "HOLD" : "FALL";`.',
      starterCode: '// Complete the ternary assignment\n',
      requiredPatterns: [/shields\s*>\s*0/, /\?\s*"HOLD"\s*:\s*"FALL"\s*;/],
      sampleSolution: 'string action = (shields > 0) ? "HOLD" : "FALL";',
    },
  },
  {
    id: 'lg_q23',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: 'Nested Access Gate',
    prompt: 'What does this nested `if` print when `hasKey = true` and `rank = 2`?',
    travelerVars: [
      { key: 'hasKey', value: 'true' },
      { key: 'rank', value: '2', suspicious: true },
    ],
    allyLine: 'I brought the key—is Rank 2 high enough for the Inner Keep?',
    spyLine: 'I stole the key! Why is the inner rank check still blocking me?!',
    bossLine: 'I need no key to smash through your inner vault!',
    code: 'bool hasKey = true;\nint rank = 2;\nif (hasKey) {\n  if (rank >= 4) cout << "VAULT";\n  else cout << "DENY";\n}',
    options: ['DENY', 'VAULT', 'Nothing'],
    correctIndex: 0,
    explanation: '`hasKey` is `true`, so execution enters the outer block; then `rank >= 4` (`2 >= 4`) is `false`, printing `"DENY"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Combine both checks into a single `if (hasKey && rank >= 4)` statement.',
      starterCode: '// Flatten nested if using &&\n',
      requiredPatterns: [/\bif\s*\(\s*hasKey\s*&&\s*rank\s*>=\s*4\s*\)/],
      sampleSolution: 'if (hasKey && rank >= 4) { cout << "VAULT"; }',
    },
  },
  {
    id: 'lg_q24',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: 'switch with char',
    prompt: 'What does this `char`-based `switch` output when `rank = \'S\'`?',
    travelerVars: [{ key: 'rank', value: "'S'" }],
    allyLine: 'Rank S Herald reporting to Logic Gate Keep!',
    spyLine: 'Rank S? Sure, write whatever letter you want on my cloak!',
    bossLine: 'Even Rank S guardians kneel before the Crimson Dragon!',
    code: "char rank = 'S';\nswitch (rank) {\n  case 'S':\n  case 'A': cout << \"ELITE\"; break;\n  default: cout << \"CHECK\";\n}",
    options: ['ELITE', 'CHECK', 'Compile error'],
    correctIndex: 0,
    explanation: "Intentional grouped `case 'S':` and `case 'A':` share the same body, so `'S'` prints `\"ELITE\"` and exits via `break`.",
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: "Write a `case 'S':` label that prints `\"ELITE\"` and ends with `break;`.",
      starterCode: "// Match char 'S'\n",
      requiredPatterns: [/\bcase\s+'S'\s*:/, /cout\s*<<\s*"ELITE"\s*;/, /\bbreak\s*;/],
      sampleSolution: "case 'S': cout << \"ELITE\"; break;",
    },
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

export function evaluateLogicCodingAnswer(
  question: LogicGateQuestion,
  studentCode: string
): { passed: boolean; feedback: string } {
  const normalized = studentCode.trim();
  if (!normalized) {
    return {
      passed: false,
      feedback: 'Type your C++ control-structure code before executing the Gate mechanism.',
    };
  }
  if (question.codingChallenge.forbiddenPatterns) {
    for (const forbidden of question.codingChallenge.forbiddenPatterns) {
      if (forbidden.test(normalized)) {
        return {
          passed: false,
          feedback: `Logic bug detected! Check your operator carefully. Expected pattern like: ${question.codingChallenge.sampleSolution}`,
        };
      }
    }
  }
  for (const pattern of question.codingChallenge.requiredPatterns) {
    if (!pattern.test(normalized)) {
      return {
        passed: false,
        feedback: `Almost! Make sure your C++ statement matches the required structure. Example: ${question.codingChallenge.sampleSolution}`,
      };
    }
  }
  return {
    passed: true,
    feedback: 'Clean C++ control-structure logic! Mechanism activated!',
  };
}

export function generateLogicGateKeepRun(tier: GameDifficultyTier): GeneratedGateEncounter[] {
  const config = LOGIC_GATE_TIERS[tier];
  const total = config.encounterCount;

  // Prioritize tier-appropriate questions first, then fill from remaining bank
  const primary = shuffleArray(LOGIC_GATE_QUESTION_BANK.filter((q) => q.tierBand === tier));
  const secondary = shuffleArray(LOGIC_GATE_QUESTION_BANK.filter((q) => q.tierBand !== tier));
  const orderedPool = [...primary, ...secondary];

  const encounters: GeneratedGateEncounter[] = [];
  for (let i = 0; i < total; i++) {
    const q = orderedPool[i % orderedPool.length];
    const isBoss = i === total - 1;

    let kind: GateTravelerKind;
    let traveler: GateTravelerAsset;
    let startsCloaked = false;

    if (isBoss) {
      kind = 'boss';
      traveler = config.boss;
      startsCloaked = false;
    } else if (q.shouldAllowAlly) {
      kind = 'ally';
      traveler = LOGIC_GATE_ALLIES[i % LOGIC_GATE_ALLIES.length];
    } else {
      kind = 'spy';
      traveler = config.spies[i % config.spies.length];
      startsCloaked = true;
    }

    const mode: GateChallengeMode =
      Math.random() < config.codingProbability ? 'coding' : 'multiple_choice';

    const indexedOptions = q.options.map((label, idx) => ({
      id: `${q.id}_opt_${idx}`,
      label,
      isCorrect: idx === q.correctIndex,
    }));

    encounters.push({
      encounterNumber: i + 1,
      question: q,
      kind,
      mode,
      isBoss,
      traveler,
      startsCloaked,
      shuffledOptions: shuffleArray(indexedOptions),
    });
  }

  return encounters;
}
