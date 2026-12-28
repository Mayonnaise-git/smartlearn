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
  /** Conceptual C++ rule hint shown when using a Logic Hint Scroll (never spoils the exact answer!) */
  hintTip?: string;
  /** Concise 1-line boolean evaluation trace shown on wrong answers */
  logicTrace?: string;
  /** Whether the traveler's condition evaluates to opening the gate (true) or dropping the trapdoor (false) */
  shouldAllowAlly: boolean;
  codingChallenge: {
    instruction: string;
    /** Variable setup shown on the left in Live Coding mode (NEVER reveals the answer condition!) */
    contextCode: string;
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
  /** Fresh Phase-2 question for the 2-Hit Final Boss Finale */
  bossPhase2Question?: LogicGateQuestion;
  bossPhase2Options?: Array<{
    id: string;
    label: string;
    isCorrect: boolean;
  }>;
  bossPhase2Mode?: GateChallengeMode;
  kind: GateTravelerKind;
  mode: GateChallengeMode;
  isBoss: boolean;
  traveler: GateTravelerAsset;
  /** True when a traveler approaches in the Hooded Mystery Cloak until resolved */
  startsCloaked: boolean;
  /** When a spy disguises as a friendly NPC (so NPCs are not always safe!) */
  disguisedAsNpc?: GateTravelerAsset;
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
    spritePath: '/images/logic-gate-keep/ally-courier.webp',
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
    bgPath: '/images/logic-gate-keep/bg-keep-easy.webp',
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
    bgPath: '/images/logic-gate-keep/bg-keep-intermediate.webp',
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
      spritePath: '/images/logic-gate-keep/boss-minotaur.webp',
    },
  },
  advanced: {
    title: 'Blood-Moon Obsidian Keep',
    subtitle: 'switch, Nested if & De Morgan Logic',
    encounterCount: 20,
    defaultTimerSeconds: 15 * 60,
    codingProbability: 0.55,
    bgPath: '/images/logic-gate-keep/bg-keep-advanced.webp',
    spies: [
      {
        id: 'abomination',
        name: 'Risen Abomination',
        role: 'Cursed Siege Brute',
        spritePath: '/images/logic-gate-keep/enemy-abomination.webp',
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
      spritePath: '/images/logic-gate-keep/boss-dragon.webp',
    },
  },
};

export const LOGIC_GATE_QUESTION_BANK: LogicGateQuestion[] = [
  // ── EASY BAND: if / else & Relational Logic Gates ─────────────────────────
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
      contextCode: 'bool hasPass = true;\n// Goal: Print "OPEN" if hasPass is true',
      starterCode: '// Write your if check below\n',
      requiredPatterns: [/\bif\s*\(\s*hasPass(\s*==\s*true)?\s*\)/, /cout\s*<<\s*"OPEN"\s*;/],
      sampleSolution: 'if (hasPass) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q02',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Equality Gate (==)',
    prompt: 'What does this equality gate print when `code` is `404`?',
    travelerVars: [{ key: 'code', value: '404', suspicious: true }],
    allyLine: 'My cipher seal is stamped right here—verify my code!',
    spyLine: 'Uhh... 404 is totally the royal cipher, right?',
    bossLine: 'Your flimsy equality checks will shatter before my might!',
    code: 'int code = 404;\nif (code == 777) {\n  cout << "ALLOW";\n} else {\n  cout << "TRAP";\n}',
    options: ['TRAP', 'ALLOW', '777'],
    correctIndex: 0,
    explanation: '`404 == 777` is `false`, so execution skips the `if` block and runs the `else` branch, printing `"TRAP"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` condition testing whether `code` equals `777` and printing `"ALLOW"`.',
      contextCode: 'int code = 404;\n// Goal: Allow entry only when code equals 777',
      starterCode: '// Write your if condition below\n',
      requiredPatterns: [/\bif\s*\(\s*(code\s*==\s*777|777\s*==\s*code)\s*\)/],
      forbiddenPatterns: [/\bif\s*\(\s*code\s*=\s*777\s*\)/],
      sampleSolution: 'if (code == 777) { cout << "ALLOW"; }',
    },
  },
  {
    id: 'lg_q03',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Threshold Gate (>=)',
    prompt: 'What does the gatekeeper code print for `level = 5`?',
    travelerVars: [{ key: 'level', value: '5' }],
    allyLine: 'I reached Rank 5 this morning! Am I cleared for the Keep?',
    spyLine: 'Five? That is plenty, pull the golden lever!',
    bossLine: 'My power level dwarfs your gatehouse scales!',
    code: 'int level = 5;\nif (level >= 5) {\n  cout << "PASS";\n} else {\n  cout << "DENY";\n}',
    options: ['PASS', 'DENY', 'Nothing'],
    correctIndex: 0,
    explanation: '`>=` means greater than OR equal to. Since `5 >= 5` is `true`, `"PASS"` is printed.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` condition that checks if `level` is at least `5` (`>=`).',
      contextCode: 'int level = 5;\n// Goal: Pass travelers with level 5 or higher',
      starterCode: '// Write your if condition below\n',
      requiredPatterns: [/\bif\s*\(\s*(level\s*>=\s*5|5\s*<=\s*level)\s*\)/],
      sampleSolution: 'if (level >= 5) { cout << "PASS"; }',
    },
  },
  {
    id: 'lg_q04',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Exclusion Gate (!=)',
    prompt: 'What is printed by this `!=` branch condition?',
    travelerVars: [{ key: 'faction', value: '"OUTLAW"', suspicious: true }],
    allyLine: 'Check my guild banner—I serve the Royal Citadel!',
    spyLine: 'Nothing suspicious about my papers, keep moving...',
    bossLine: 'I answer to NO Citadel faction!',
    code: 'string faction = "OUTLAW";\nif (faction != "ROYAL") {\n  cout << "DROP";\n} else {\n  cout << "OPEN";\n}',
    options: ['DROP', 'OPEN', 'ROYAL'],
    correctIndex: 0,
    explanation: '`"OUTLAW" != "ROYAL"` evaluates to `true`, triggering the `"DROP"` branch.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` condition checking that `faction` is NOT equal to `"ROYAL"`.',
      contextCode: 'string faction = "OUTLAW";\n// Goal: Trigger trapdoor if faction is not "ROYAL"',
      starterCode: '// Write your if condition below\n',
      requiredPatterns: [/\bif\s*\(\s*(faction\s*!=\s*"ROYAL"|"ROYAL"\s*!=\s*faction)\s*\)/],
      sampleSolution: 'if (faction != "ROYAL") { cout << "DROP"; }',
    },
  },
  {
    id: 'lg_q05',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Strict Limit Gate (<)',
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
      contextCode: 'int weight = 100;\n// Goal: Allow only if weight is strictly below 100',
      starterCode: '// Write your if condition below\n',
      requiredPatterns: [/\bif\s*\(\s*(weight\s*<\s*100|100\s*>\s*weight)\s*\)/],
      sampleSolution: 'if (weight < 100) { cout << "SAFE"; }',
    },
  },
  {
    id: 'lg_q06',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Upper-Bound Gate (<=)',
    prompt: 'What does this `<=` gate rule output for `threat = 3`?',
    travelerVars: [{ key: 'threat', value: '3' }],
    allyLine: 'My risk rating is 3—within the Citadel safe limit!',
    spyLine: 'Threat level 3? Barely a scratch, let me pass!',
    bossLine: 'My threat level breaks your upper bound!',
    code: 'int threat = 3;\nif (threat <= 3) {\n  cout << "ALLOW";\n} else {\n  cout << "DROP";\n}',
    options: ['ALLOW', 'DROP', '3'],
    correctIndex: 0,
    explanation: '`<=` includes equality: `3 <= 3` is `true`, so the `if` branch runs and prints `"ALLOW"`.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` condition checking whether `threat` is less than or equal to `3` (`<=`).',
      contextCode: 'int threat = 3;\n// Goal: Allow entry when threat is at most 3',
      starterCode: '// Write your if condition below\n',
      requiredPatterns: [/\bif\s*\(\s*(threat\s*<=\s*3|3\s*>=\s*threat)\s*\)/],
      sampleSolution: 'if (threat <= 3) { cout << "ALLOW"; }',
    },
  },
  {
    id: 'lg_q07',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Strict Greater-Than Gate (>)',
    prompt: 'What does this boundary `>` condition output when `gold = 10`?',
    travelerVars: [{ key: 'gold', value: '10', suspicious: true }],
    allyLine: 'Here is 10 gold—is that strictly more than the 10-gold minimum?',
    spyLine: 'Ten gold is plenty! Open the portcullis now!',
    bossLine: 'Gold means nothing to the Lord of the Siege!',
    code: 'int gold = 10;\nif (gold > 10) {\n  cout << "OPEN";\n} else {\n  cout << "DENY";\n}',
    options: ['DENY', 'OPEN', '10'],
    correctIndex: 0,
    explanation: 'Strict `>` excludes equal values: `10 > 10` is `false`, so the `else` branch runs and outputs `"DENY"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` condition checking whether `gold` is strictly greater than `10` (`>`).',
      contextCode: 'int gold = 10;\n// Goal: Open only if gold is strictly greater than 10',
      starterCode: '// Write your if condition below\n',
      requiredPatterns: [/\bif\s*\(\s*(gold\s*>\s*10|10\s*<\s*gold)\s*\)/],
      sampleSolution: 'if (gold > 10) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q08',
    cloCode: 'CP1-CLO2',
    tierBand: 'easy',
    concept: 'Boolean Branching (if / else)',
    prompt: 'What does this boolean `if / else` gate output when `isBanned` is `true`?',
    travelerVars: [{ key: 'isBanned', value: 'true', suspicious: true }],
    allyLine: 'Wait—why is my name flagged on the watch list?!',
    spyLine: 'Banned? That must be a clerical error, let me inside!',
    bossLine: 'Ban me all you want—I walk where I please!',
    code: 'bool isBanned = true;\nif (isBanned) {\n  cout << "TRAP";\n} else {\n  cout << "OPEN";\n}',
    options: ['TRAP', 'OPEN', 'Nothing'],
    correctIndex: 0,
    explanation: 'Since `isBanned` is `true`, the `if` branch executes immediately and prints `"TRAP"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if / else` checking `isBanned` to print `"TRAP"` or `"OPEN"`.',
      contextCode: 'bool isBanned = true;\n// Goal: Print "TRAP" if isBanned is true, else "OPEN"',
      starterCode: '// Write your if / else below\n',
      requiredPatterns: [/\bif\s*\(\s*isBanned(\s*==\s*true)?\s*\)/, /\belse\b/],
      sampleSolution: 'if (isBanned) { cout << "TRAP"; } else { cout << "OPEN"; }',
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
    allyLine: 'I have my royal pass—check my gear at the gate!',
    spyLine: 'Hey, I have a pass! Ignore the shiny dagger...',
    bossLine: 'Both conditions fail when my axe cleaves your gate!',
    code: 'bool hasPass = true, hasWeapon = true;\nif (hasPass && !hasWeapon) {\n  cout << "OPEN";\n} else {\n  cout << "DROP";\n}',
    options: ['DROP', 'OPEN', 'true'],
    correctIndex: 0,
    explanation: '`!hasWeapon` is `false`, and `true && false` is `false`—so the `else` branch outputs `"DROP"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` condition requiring BOTH `hasPass` AND `!hasWeapon`.',
      contextCode: 'bool hasPass = true, hasWeapon = true;\n// Goal: Open only when traveler has a pass AND no weapon',
      starterCode: '// Write your compound && condition\n',
      requiredPatterns: [/\bif\s*\(\s*(hasPass\s*&&\s*!hasWeapon|!hasWeapon\s*&&\s*hasPass)\s*\)/],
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
      contextCode: 'bool paidToll = false, isRoyal = true;\n// Goal: Open if paidToll OR isRoyal is true',
      starterCode: '// Write your || condition below\n',
      requiredPatterns: [/\bif\s*\(\s*(paidToll\s*\|\|\s*isRoyal|isRoyal\s*\|\|\s*paidToll)\s*\)/],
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
      contextCode: 'int trust = 85;\nif (trust >= 90) { cout << "VIP"; }\n// Goal: Add else if branch for trust >= 70 printing "ALLOW"',
      starterCode: '// Add your else if branch below\n',
      requiredPatterns: [/\belse\s+if\s*\(\s*trust\s*>=\s*70\s*\)/, /cout\s*<<\s*"ALLOW"\s*;/],
      sampleSolution: 'else if (trust >= 70) { cout << "ALLOW"; }',
    },
  },
  {
    id: 'lg_q12',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Logical NOT (!)',
    prompt: 'What does `!isCursed` evaluate to when `isCursed = true`?',
    travelerVars: [{ key: 'isCursed', value: 'true', suspicious: true }],
    allyLine: 'Scan my cloak—let us check for dark mana!',
    spyLine: 'That purple smoke? Just... uh... lavender incense!',
    bossLine: 'My curse overwhelms your puny booleans!',
    code: 'bool isCursed = true;\nif (!isCursed) {\n  cout << "ENTER";\n} else {\n  cout << "MOAT";\n}',
    options: ['MOAT', 'ENTER', 'true'],
    correctIndex: 0,
    explanation: '`!true` flips to `false`, so the `else` branch executes and prints `"MOAT"`.',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` check using `!isCursed` to print `"ENTER"`.',
      contextCode: 'bool isCursed = true;\n// Goal: Allow entry only when NOT cursed (!isCursed)',
      starterCode: '// Write your !isCursed check below\n',
      requiredPatterns: [/\bif\s*\(\s*!isCursed\s*\)/, /cout\s*<<\s*"ENTER"\s*;/],
      sampleSolution: 'if (!isCursed) { cout << "ENTER"; }',
    },
  },
  {
    id: 'lg_q13',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Compound Range Gate (&&)',
    prompt: 'What does this compound range gate output when `hour = 12`?',
    travelerVars: [{ key: 'hour', value: '12' }],
    allyLine: 'It is high noon (hour 12)—is the trade gate open?',
    spyLine: 'Nighttime curfew? Never heard of it!',
    bossLine: 'Day or night, this keep falls!',
    code: 'int hour = 12;\nif (hour >= 6 && hour <= 18) {\n  cout << "OPEN";\n} else {\n  cout << "CLOSED";\n}',
    options: ['OPEN', 'CLOSED', 'Nothing'],
    correctIndex: 0,
    explanation: 'Both `12 >= 6` (`true`) and `12 <= 18` (`true`) hold, so `true && true` is `true` and `"OPEN"` is printed.',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` condition checking that `hour` is between `6` and `18` inclusive using `&&`.',
      contextCode: 'int hour = 12;\n// Goal: Open only when hour is from 6 through 18',
      starterCode: '// Write your range check using &&\n',
      requiredPatterns: [/\bif\s*\(\s*((hour\s*>=\s*6|6\s*<=\s*hour)\s*&&\s*(hour\s*<=\s*18|18\s*>=\s*hour)|(hour\s*<=\s*18|18\s*>=\s*hour)\s*&&\s*(hour\s*>=\s*6|6\s*<=\s*hour))\s*\)/],
      sampleSolution: 'if (hour >= 6 && hour <= 18) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q14',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Short-Circuit AND (&&)',
    prompt: 'When `hasClearance` is `false`, what does this `&&` gate output?',
    travelerVars: [
      { key: 'hasClearance', value: 'false', suspicious: true },
      { key: 'hasEscort', value: 'true' },
    ],
    allyLine: 'I have an escort, though my clearance scroll is still unsigned.',
    spyLine: 'I brought an escort—do not check the first condition!',
    bossLine: 'Short-circuit your gate logic and surrender!',
    code: 'bool hasClearance = false, hasEscort = true;\nif (hasClearance && hasEscort) {\n  cout << "ALLOW";\n} else {\n  cout << "DROP";\n}',
    options: ['DROP', 'ALLOW', 'Both'],
    correctIndex: 0,
    explanation: 'Because `hasClearance` is `false`, `&&` short-circuits immediately to `false` without needing `hasEscort`, running `else` (`"DROP"`).',
    shouldAllowAlly: false,
    codingChallenge: {
      instruction: 'Write an `if` condition requiring `hasClearance && hasEscort`.',
      contextCode: 'bool hasClearance = false, hasEscort = true;\n// Goal: Allow only when both clearance and escort are true',
      starterCode: '// Write your && gate condition\n',
      requiredPatterns: [/\bif\s*\(\s*(hasClearance\s*&&\s*hasEscort|hasEscort\s*&&\s*hasClearance)\s*\)/],
      sampleSolution: 'if (hasClearance && hasEscort) { cout << "ALLOW"; }',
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
    options: ['OPEN', 'DROP', 'Nothing'],
    correctIndex: 0,
    explanation: '`&&` has higher precedence than `||`, so it evaluates as `isAlly || (isSpy && hasSeal)` → `true || false` → `true` (`"OPEN"`).',
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: 'Write an `if` using parentheses so `(isAlly || isSpy) && hasSeal` is explicitly grouped.',
      contextCode: 'bool isAlly = true, isSpy = true, hasSeal = false;\n// Goal: Group (isAlly || isSpy) first, then AND with hasSeal',
      starterCode: '// Group OR before AND with parentheses\n',
      requiredPatterns: [/\bif\s*\(\s*\(\s*isAlly\s*\|\|\s*isSpy\s*\)\s*&&\s*hasSeal\s*\)/],
      sampleSolution: 'if ((isAlly || isSpy) && hasSeal) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q16',
    cloCode: 'CP1-CLO2',
    tierBand: 'intermediate',
    concept: 'Independent ifs vs else if',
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
      instruction: 'Write `if (score >= 90)` followed by `else if (score >= 80)` so only one branch runs.',
      contextCode: 'int score = 95;\n// Goal: Use if / else if so only the highest matching grade runs',
      starterCode: '// Write if and else if below\n',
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
      contextCode: 'int lane = 2;\n// Goal: Route lane using switch with case 1 and break;',
      starterCode: '// Write your switch statement below\n',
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
      instruction: 'Write `case 1:` printing `"A"` followed properly by `break;` to stop fall-through.',
      contextCode: 'int tier = 1;\nswitch (tier) {\n  // Goal: Add case 1 printing "A" with break;\n}',
      starterCode: '// Write case 1 with break;\n',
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
      contextCode: 'int code = 9;\nswitch (code) {\n  case 1: cout << "OPEN"; break;\n  // Goal: Add default branch printing "TRAP"\n}',
      starterCode: '// Add default branch below\n',
      requiredPatterns: [/\bdefault\s*:/, /cout\s*<<\s*"TRAP"\s*;/],
      sampleSolution: 'default: cout << "TRAP"; break;',
    },
  },
  {
    id: 'lg_q20',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: 'Nested if / Dangling else',
    prompt: 'In C++, what does this nested `if` without braces output?',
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
      contextCode: 'bool a = false, b = true;\n// Goal: Wrap inner if (b) in { } so else pairs with if (a)',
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
    code: 'bool isSpy = false, isCursed = false;\n// Simplify !(isSpy || isCursed):',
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
      contextCode: 'bool isSpy = false, isCursed = false;\n// Goal: Rewrite !(isSpy || isCursed) using De Morgan\'s Law',
      starterCode: "// Write your De Morgan's Law condition\n",
      requiredPatterns: [/\bif\s*\(\s*(!isSpy\s*&&\s*!isCursed|!isCursed\s*&&\s*!isSpy)\s*\)/],
      sampleSolution: 'if (!isSpy && !isCursed) { cout << "OPEN"; }',
    },
  },
  {
    id: 'lg_q22',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: 'Ternary Gate (? :)',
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
      contextCode: 'int shields = 3;\n// Goal: Set action to "HOLD" if shields > 0, else "FALL"',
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
      contextCode: 'bool hasKey = true;\nint rank = 2;\n// Goal: Combine hasKey and rank >= 4 into one if condition',
      starterCode: '// Flatten nested if using &&\n',
      requiredPatterns: [/\bif\s*\(\s*(hasKey\s*&&\s*(rank\s*>=\s*4|4\s*<=\s*rank)|(rank\s*>=\s*4|4\s*<=\s*rank)\s*&&\s*hasKey)\s*\)/],
      sampleSolution: 'if (hasKey && rank >= 4) { cout << "VAULT"; }',
    },
  },
  {
    id: 'lg_q24',
    cloCode: 'CP1-CLO2',
    tierBand: 'advanced',
    concept: 'Grouped switch Cases',
    prompt: 'What does this `char`-based `switch` output when `rank = \'S\'`?',
    travelerVars: [{ key: 'rank', value: "'S'" }],
    allyLine: 'Rank S Herald reporting to Logic Gate Keep!',
    spyLine: 'Rank S? Sure, write whatever letter you want on my cloak!',
    bossLine: 'Even Rank S guardians kneel before the Crimson Dragon!',
    code: "char rank = 'S';\nswitch (rank) {\n  case 'S':\n  case 'A': cout << \"ELITE\"; break;\n  default: cout << \"CHECK\";\n}",
    options: ['ELITE', 'CHECK', 'Nothing'],
    correctIndex: 0,
    explanation: "Intentional grouped `case 'S':` and `case 'A':` share the same body, so `'S'` prints `\"ELITE\"` and exits via `break`.",
    shouldAllowAlly: true,
    codingChallenge: {
      instruction: "Write a `case 'S':` label that prints `\"ELITE\"` and ends with `break;`.",
      contextCode: "char rank = 'S';\nswitch (rank) {\n  // Goal: Handle case 'S' printing \"ELITE\" and breaking\n}",
      starterCode: "// Write case 'S' with break;\n",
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

export function getConceptHintTip(question: LogicGateQuestion): string {
  if (question.hintTip) return question.hintTip;
  const c = question.concept.toLowerCase();
  if (c.includes('&&') || c.includes('and')) {
    return 'Rule: Logical AND (`&&`) is true ONLY when BOTH sides evaluate to true.';
  }
  if (c.includes('||') || c.includes('or')) {
    return 'Rule: Logical OR (`||`) is true when AT LEAST ONE side evaluates to true.';
  }
  if (c.includes('not') || c.includes('(!)')) {
    return 'Rule: Logical NOT (`!`) flips `true` to `false` and `false` to `true`.';
  }
  if (c.includes('precedence')) {
    return 'Rule: In C++, `&&` has higher precedence than `||` unless parentheses group `||` first.';
  }
  if (c.includes('de morgan')) {
    return "Rule: De Morgan's Law flips `!(A || B)` into `(!A && !B)`, and `!(A && B)` into `(!A || !B)`.";
  }
  if (c.includes('switch') || c.includes('fall-through')) {
    return 'Rule: `switch` jumps to the matching `case` (or `default`) and continues until it hits `break;`.';
  }
  if (c.includes('ternary')) {
    return 'Rule: Ternary `(condition) ? valueIfTrue : valueIfFalse` picks the left value when true, right when false.';
  }
  if (c.includes('else if')) {
    return 'Rule: In an `if / else if / else` ladder, ONLY the first matching branch executes.';
  }
  if (c.includes('dangling') || c.includes('nested')) {
    return 'Rule: Without braces `{ }`, an `else` pairs with the nearest unmatched `if`.';
  }
  if (c.includes('strict') || c.includes('>') || c.includes('<')) {
    return 'Rule: Strict `<` and `>` exclude equal values; `<=` and `>=` include equal values.';
  }
  return 'Rule: Trace the traveler variables step-by-step through the C++ condition to see which branch executes.';
}

export function getLogicTraceSummary(question: LogicGateQuestion): string {
  if (question.logicTrace) return question.logicTrace;
  const vars = question.travelerVars.map((v) => `${v.key}=${v.value}`).join(', ');
  const branch = question.shouldAllowAlly ? 'TRUE branch (Open Gate)' : 'FALSE / else branch (Trapdoor)';
  return `Trace: [${vars}] -> ${question.concept} -> ${branch}`;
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
  // Targeted tutoring hints for common C++ control-structure mistakes
  if (/\bif\s*\([^)]*[^=!<>]=\s*[^=][^)]*\)/.test(normalized)) {
    return {
      passed: false,
      feedback: 'Watch out! Single `=` assigns a value—use `==` to compare for equality inside `if (...)`.',
    };
  }
  if (question.codingChallenge.forbiddenPatterns) {
    for (const forbidden of question.codingChallenge.forbiddenPatterns) {
      if (forbidden.test(normalized)) {
        return {
          passed: false,
          feedback: `Logic bug detected! Check your comparison operator carefully. Example: ${question.codingChallenge.sampleSolution}`,
        };
      }
    }
  }
  if (/\bcout\s*<</.test(normalized) && !/;/.test(normalized)) {
    return {
      passed: false,
      feedback: 'Almost! Remember to end your `cout << ...` statement with a semicolon `;`.',
    };
  }
  if (/\bcase\s+/.test(question.codingChallenge.sampleSolution) && !/\bbreak\s*;/.test(normalized)) {
    return {
      passed: false,
      feedback: 'Careful of switch fall-through! Include `break;` at the end of your `case` branch.',
    };
  }
  if (/\belse\b/.test(question.codingChallenge.sampleSolution) && !/\belse\b/.test(normalized)) {
    return {
      passed: false,
      feedback: 'Remember to include the `else` (or `else if`) branch requested by the gate rule.',
    };
  }
  for (const pattern of question.codingChallenge.requiredPatterns) {
    if (!pattern.test(normalized)) {
      return {
        passed: false,
        feedback: `Almost! Check your C++ condition structure (${question.concept}). Example: ${question.codingChallenge.sampleSolution}`,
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

  // Build a guaranteed randomized mix of Multiple-Choice AND Live Coding encounters
  const targetCodingCount = Math.max(2, Math.round(total * config.codingProbability));
  const modeDeck: GateChallengeMode[] = shuffleArray([
    ...Array<GateChallengeMode>(targetCodingCount).fill('coding'),
    ...Array<GateChallengeMode>(Math.max(1, total - targetCodingCount)).fill('multiple_choice'),
  ]);

  const encounters: GeneratedGateEncounter[] = [];
  for (let i = 0; i < total; i++) {
    const q = orderedPool[i % orderedPool.length];
    const isBoss = i === total - 1;

    let kind: GateTravelerKind;
    let traveler: GateTravelerAsset;
    let startsCloaked = false;
    let disguisedAsNpc: GateTravelerAsset | undefined;

    if (isBoss) {
      kind = 'boss';
      traveler = config.boss;
      startsCloaked = false;
    } else if (q.shouldAllowAlly) {
      kind = 'ally';
      traveler = LOGIC_GATE_ALLIES[i % LOGIC_GATE_ALLIES.length];
      // Occasionally an innocent ally also wears a travel cloak so cloaked != automatically spy!
      startsCloaked = Math.random() < 0.25;
    } else {
      kind = 'spy';
      traveler = config.spies[i % config.spies.length];
      // Half of spies disguise themselves as friendly NPCs so looking like an NPC does NOT mean safe!
      if (Math.random() < 0.5) {
        disguisedAsNpc = LOGIC_GATE_ALLIES[Math.floor(Math.random() * LOGIC_GATE_ALLIES.length)];
        startsCloaked = false;
      } else {
        startsCloaked = true;
      }
    }

    const mode: GateChallengeMode = modeDeck[i] ?? 'multiple_choice';

    const indexedOptions = q.options.map((label, idx) => ({
      id: `${q.id}_opt_${idx}`,
      label,
      isCorrect: idx === q.correctIndex,
    }));

    // Pick a distinct Phase-2 question for the 2-Hit Final Boss Finale!
    let bossPhase2Question: LogicGateQuestion | undefined;
    let bossPhase2Options: Array<{ id: string; label: string; isCorrect: boolean }> | undefined;
    let bossPhase2Mode: GateChallengeMode | undefined;
    if (isBoss) {
      const candidate = orderedPool.find((cand) => cand.id !== q.id) ?? orderedPool[0];
      bossPhase2Question = candidate;
      bossPhase2Mode = mode === 'coding' ? 'multiple_choice' : 'coding';
      bossPhase2Options = shuffleArray(
        candidate.options.map((label, idx) => ({
          id: `${candidate.id}_boss2_opt_${idx}`,
          label,
          isCorrect: idx === candidate.correctIndex,
        }))
      );
    }

    encounters.push({
      encounterNumber: i + 1,
      question: q,
      bossPhase2Question,
      bossPhase2Options,
      bossPhase2Mode,
      kind,
      mode,
      isBoss,
      traveler,
      startsCloaked,
      disguisedAsNpc,
      shuffledOptions: shuffleArray(indexedOptions),
    });
  }

  return encounters;
}
