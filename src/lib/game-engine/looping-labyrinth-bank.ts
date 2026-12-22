/**
 * Realm 03: Looping Labyrinth — Maps, Waypoints, Difficulty-Synced Monsters/Bosses & CP1-CLO3 Question Bank
 *
 * Covers C++ Iteration & Loops (CP1-CLO3):
 * - Easy: `for` & `while` fundamentals, iteration counts, accumulators, infinite-loop spotting
 * - Intermediate: `do-while`, `break`/`continue`, step increments, off-by-one debugging, loop coding
 * - Advanced: nested `for` loops, loop invariants, tricky `while`+`continue` traps, pattern/matrix coding
 */

import type { GameDifficultyTier } from './types';

export interface Waypoint {
  x: number; // percentage 0..100
  y: number; // percentage 0..100
}

export interface LabyrinthEnemySpec {
  id: string;
  name: string;
  title: string;
  sprite: string;
  isBoss?: boolean;
  scale?: number;
  taunt: string;
}

export interface LabyrinthTierConfig {
  tier: GameDifficultyTier;
  realmLabel: string;
  atmosphereName: string;
  bgActive: string;
  bgEden: string;
  accentColor: string;
  borderClass: string;
  portalPos: Waypoint;
  cannonPos: Waypoint;
  muzzlePos: Waypoint;
  heroPos: Waypoint;
  gatePos: Waypoint;
  paths: Waypoint[][];
  waveCount: number; // total encounters including final boss
  enemies: LabyrinthEnemySpec[];
  boss: LabyrinthEnemySpec;
}

export type LoopQuestionFormat = 'mcq' | 'code';

export interface LoopEncounterQuestion {
  id: string;
  tier: GameDifficultyTier;
  format: LoopQuestionFormat;
  conceptTag: string;
  cloFocus: string;
  prompt: string;
  codeSnippet?: string;
  // For MCQ:
  options?: string[];
  correctIndex?: number;
  // For Code:
  starterCode?: string;
  expectedPatterns?: RegExp[];
  forbiddenPatterns?: RegExp[];
  solutionExample?: string;
  // Shared:
  hint: string;
  traceExplanation: string;
}

export interface GeneratedLabyrinthWave {
  waveNumber: number;
  totalWaves: number;
  enemy: LabyrinthEnemySpec;
  isBoss: boolean;
  laneIndex: number;
  question: LoopEncounterQuestion;
}

const IMG = '/images/looping-labyrinth';

export const LABYRINTH_ASSETS = {
  sanctuaryAttacked: `${IMG}/bg-sanctuary-attacked.png`,
  sanctuaryRestored: `${IMG}/bg-sanctuary-restored.png`,
  cannonIdle: `${IMG}/prop-chrono-cannon.png`,
  cannonFire: `${IMG}/prop-chrono-cannon-fire.png`,
  portal: `${IMG}/prop-chrono-portal.png`,
  relic: `${IMG}/prop-chrono-relic.png`,
  masterChrono: `${IMG}/npc-master-chrono.png`,
  // Combat VFX
  vfxBolt: `${IMG}/vfx-chrono-bolt.png`,
  vfxImpact: `${IMG}/vfx-impact-burst.png`,
  vfxRiftStrike: `${IMG}/vfx-rift-strike.png`,
  vfxTimeFreeze: `${IMG}/vfx-time-freeze.png`,
  vfxPurify: `${IMG}/vfx-purify-sparkles.png`,
  // Intro Chaos VFX
  vfxLightning: `${IMG}/vfx-rift-lightning.png`,
  vfxDebris: `${IMG}/vfx-falling-debris.png`,
  vfxFireball: `${IMG}/vfx-chaos-fireball.png`,
  vfxShockwave: `${IMG}/vfx-shockwave-ring.png`,
  vfxPortalSurge: `${IMG}/vfx-portal-surge.png`,
  vfxSmoke: `${IMG}/vfx-smoke-plume.png`,
  vfxEmbers: `${IMG}/vfx-floating-embers.png`,
  vfxTimeCrack: `${IMG}/vfx-time-crack.png`,
  // Victory & Defeat Cutscene Sprites
  victoryChronoCast: `${IMG}/cutscene-victory-chrono-cast.png`,
  victoryReversalWave: `${IMG}/cutscene-victory-reversal-wave.png`,
  victoryRestoration: `${IMG}/cutscene-victory-restoration.png`,
  victorySanctuaryCard: `${IMG}/cutscene-victory-sanctuary-restored.png`,
  defeatMasterOverwhelmed: `${IMG}/cutscene-defeat-master-overwhelmed.png`,
  defeatRiftExplosion: `${IMG}/cutscene-defeat-rift-explosion.png`,
  defeatSpreadingBlight: `${IMG}/cutscene-defeat-spreading-blight.png`,
  defeatSanctuaryCard: `${IMG}/cutscene-defeat-sanctuary-fallen.png`,
} as const;

export const LABYRINTH_TIERS: Record<GameDifficultyTier, LabyrinthTierConfig> = {
  easy: {
    tier: 'easy',
    realmLabel: 'Looping Labyrinth · Dusk Terraces',
    atmosphereName: 'Twilight Dusk',
    bgActive: `${IMG}/bg-labyrinth-easy.png`,
    bgEden: `${IMG}/bg-labyrinth-easy-eden.png`,
    accentColor: 'amber',
    borderClass: 'border-amber-500/80',
    portalPos: { x: 92, y: 48 },
    cannonPos: { x: 20.5, y: 34 },
    muzzlePos: { x: 24, y: 32 },
    heroPos: { x: 14.5, y: 31 },
    gatePos: { x: 24.5, y: 63 },
    paths: [
      [
        { x: 90, y: 50 },
        { x: 84.5, y: 56 },
        { x: 80.5, y: 74 },
        { x: 75.5, y: 78 },
        { x: 60.5, y: 61 },
        { x: 68.5, y: 51 },
        { x: 59.5, y: 40 },
        { x: 53, y: 48 },
        { x: 46.5, y: 66 },
        { x: 41.5, y: 80 },
        { x: 35, y: 85 },
        { x: 29, y: 76 },
        { x: 24.5, y: 63 },
      ],
    ],
    waveCount: 5,
    enemies: [
      {
        id: 'clockwork_scarab',
        name: 'Clockwork Scarab',
        title: 'Loop-Gear Scuttler',
        sprite: `${IMG}/enemy-clockwork-scarab.png`,
        scale: 0.92,
        taunt: 'Click-clack! One off-by-one slip and I slip past your cannon!',
      },
      {
        id: 'sandsworn_wisp',
        name: 'Sandsworn Wisp',
        title: 'Drifting Hourglass Spirit',
        sprite: `${IMG}/enemy-sandsworn-wisp.png`,
        scale: 0.95,
        taunt: 'Count every cycle carefully, or vanish in my sands!',
      },
      {
        id: 'ruinbound_sentinel',
        name: 'Ruinbound Sentinel',
        title: 'Temple Loop Guard',
        sprite: `${IMG}/enemy-ruinbound-sentinel.png`,
        scale: 1.0,
        taunt: 'My march repeats without end until your condition breaks!',
      },
      {
        id: 'chrono_moth',
        name: 'Chrono Moth',
        title: 'Dusk Pendulum Flier',
        sprite: `${IMG}/enemy-chrono-moth.png`,
        scale: 0.96,
        taunt: 'Fluttering through your while-loop... can you trace my path?',
      },
    ],
    boss: {
      id: 'aion_timekeeper',
      name: 'Aion, The Forgotten Timekeeper',
      title: 'Easy Tier Final Boss',
      sprite: `${IMG}/boss-aion-timekeeper.png`,
      isBoss: true,
      scale: 1.38,
      taunt: 'Time bends to my infinite cycle! Break my loop—if you dare!',
    },
  },

  intermediate: {
    tier: 'intermediate',
    realmLabel: 'Looping Labyrinth · Dread River',
    atmosphereName: 'Stormy Dread',
    bgActive: `${IMG}/bg-labyrinth-intermediate.png`,
    bgEden: `${IMG}/bg-labyrinth-intermediate-eden.png`,
    accentColor: 'violet',
    borderClass: 'border-violet-500/80',
    portalPos: { x: 92, y: 56 },
    cannonPos: { x: 20.5, y: 34 },
    muzzlePos: { x: 24, y: 32 },
    heroPos: { x: 14.5, y: 31 },
    gatePos: { x: 24.5, y: 63 },
    paths: [
      [
        { x: 90, y: 57 },
        { x: 84.5, y: 67 },
        { x: 78.5, y: 82 },
        { x: 72.5, y: 76 },
        { x: 74.5, y: 54 },
        { x: 67.5, y: 42 },
        { x: 60.5, y: 46 },
        { x: 53.5, y: 56 },
        { x: 55.5, y: 67 },
        { x: 49, y: 76 },
        { x: 38.5, y: 86 },
        { x: 29.5, y: 78 },
        { x: 24.5, y: 63 },
      ],
    ],
    waveCount: 7,
    enemies: [
      {
        id: 'epoch_warden',
        name: 'Epoch Warden',
        title: 'Pendulum Halberdier',
        sprite: `${IMG}/enemy-epoch-warden.png`,
        scale: 1.02,
        taunt: 'No break statement can halt my iron stride!',
      },
      {
        id: 'riftcoil_serpent',
        name: 'Riftcoil Serpent',
        title: 'Storm-Loop Viper',
        sprite: `${IMG}/enemy-riftcoil-serpent.png`,
        scale: 0.98,
        taunt: 'Skip a single continue and my coils reach the Watchtower!',
      },
      {
        id: 'astral_sphinx',
        name: 'Astral Sphinx',
        title: 'Riddler of Iterations',
        sprite: `${IMG}/enemy-astral-sphinx.png`,
        scale: 1.0,
        taunt: 'Answer my do-while riddle, or watch the gates fall!',
      },
      {
        id: 'paradox_golem',
        name: 'Paradox Golem',
        title: 'Slate-Core Juggernaut',
        sprite: `${IMG}/enemy-paradox-golem.png`,
        scale: 1.08,
        taunt: 'Every off-by-one mistake only fuels my temporal core!',
      },
    ],
    boss: {
      id: 'veydrak_sovereign',
      name: 'Veydrak, The Fractured Sovereign',
      title: 'Intermediate Tier Final Boss',
      sprite: `${IMG}/boss-veydrak-sovereign.png`,
      isBoss: true,
      scale: 1.44,
      taunt: 'My storm loops shatter empires! Master every branch and cycle!',
    },
  },

  advanced: {
    tier: 'advanced',
    realmLabel: 'Looping Labyrinth · Blight Ring',
    atmosphereName: 'Cursed Blight',
    bgActive: `${IMG}/bg-labyrinth-advanced.png`,
    bgEden: `${IMG}/bg-labyrinth-advanced-eden.png`,
    accentColor: 'rose',
    borderClass: 'border-rose-500/80',
    portalPos: { x: 94.5, y: 54 },
    cannonPos: { x: 20.5, y: 34 },
    muzzlePos: { x: 24, y: 32 },
    heroPos: { x: 14.5, y: 31 },
    gatePos: { x: 24.5, y: 63 },
    paths: [
      // Upper Ring Lane
      [
        { x: 91.5, y: 55 },
        { x: 86.5, y: 64 },
        { x: 79, y: 69 },
        { x: 74, y: 56 },
        { x: 63, y: 48 },
        { x: 51, y: 52 },
        { x: 43.5, y: 67 },
        { x: 35, y: 84 },
        { x: 29, y: 78 },
        { x: 24.5, y: 63 },
      ],
      // Lower Ring Lane
      [
        { x: 91.5, y: 55 },
        { x: 86.5, y: 64 },
        { x: 79, y: 69 },
        { x: 71.5, y: 80 },
        { x: 58, y: 85 },
        { x: 46.5, y: 76 },
        { x: 43.5, y: 67 },
        { x: 35, y: 84 },
        { x: 29, y: 78 },
        { x: 24.5, y: 63 },
      ],
    ],
    waveCount: 9,
    enemies: [
      {
        id: 'eternity_executioner',
        name: 'Eternity Executioner',
        title: 'Crimson Loop Reaper',
        sprite: `${IMG}/enemy-eternity-executioner.png`,
        scale: 1.06,
        taunt: 'Nested loops trap the careless—my axe ends your trace!',
      },
      {
        id: 'riftstalker_scourge',
        name: 'Riftstalker Scourge',
        title: 'Split-Lane Predator',
        sprite: `${IMG}/enemy-riftstalker-scourge.png`,
        scale: 1.02,
        taunt: 'Upper lane or lower lane—your inner loop cannot catch me!',
      },
      {
        id: 'relic_devourer',
        name: 'Relic Devourer',
        title: 'Hourglass Consumer',
        sprite: `${IMG}/enemy-relic-devourer.png`,
        scale: 1.04,
        taunt: 'I feast on infinite loops and unclosed conditions!',
      },
      {
        id: 'chronosaur',
        name: 'Chronosaur',
        title: 'Clockwork Apex Raptor',
        sprite: `${IMG}/enemy-chrono-hydra.png`,
        scale: 1.08,
        taunt: 'My gears spin faster with every nested iteration!',
      },
    ],
    boss: {
      id: 'aeon_paradox',
      name: 'Aeon, The Eternal Paradox',
      title: 'Advanced Tier Final Boss',
      sprite: `${IMG}/boss-aeon-paradox.png`,
      isBoss: true,
      scale: 1.5,
      taunt: 'I AM THE INFINITE LOOP! Rewrite time itself or be consumed!',
    },
  },
};

/**
 * Interpolates a position along a polyline path given progress `t` in [0, 1].
 */
export function samplePathPosition(path: Waypoint[], t: number): Waypoint {
  if (path.length === 0) return { x: 50, y: 50 };
  if (path.length === 1) return path[0];
  const clamped = Math.max(0, Math.min(1, t));

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const dx = path[i + 1].x - path[i].x;
    const dy = path[i + 1].y - path[i].y;
    const len = Math.hypot(dx, dy);
    segLens.push(len);
    totalLen += len;
  }

  let targetDist = clamped * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    const seg = segLens[i];
    if (targetDist <= seg || i === segLens.length - 1) {
      const localT = seg > 0 ? targetDist / seg : 0;
      return {
        x: path[i].x + (path[i + 1].x - path[i].x) * localT,
        y: path[i].y + (path[i + 1].y - path[i].y) * localT,
      };
    }
    targetDist -= seg;
  }
  return path[path.length - 1];
}

// ── CP1-CLO3 C++ Iteration & Loops Question Bank ─────────────────────────────

const EASY_QUESTIONS: LoopEncounterQuestion[] = [
  {
    id: 'll_e1',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'For Loop Count',
    cloFocus: 'CP1-CLO3 · Basic for-loop iterations',
    prompt: 'How many times does the Chrono-Cannon fire in this C++ loop?',
    codeSnippet: `for (int i = 0; i < 4; i++) {\n  cout << "FIRE ";\n}`,
    options: ['3 times', '4 times', '5 times', 'Infinite times'],
    correctIndex: 1,
    hint: 'List each value of i starting at 0 while i < 4: 0, 1, 2, 3.',
    traceExplanation: 'i takes values 0, 1, 2, 3 (stopping when i becomes 4), so the loop body runs exactly 4 times.',
  },
  {
    id: 'll_e2',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'Accumulator Sum',
    cloFocus: 'CP1-CLO3 · Loop accumulation',
    prompt: 'What is the final value of `energy` after this loop finishes?',
    codeSnippet: `int energy = 0;\nfor (int i = 1; i <= 4; i++) {\n  energy += i;\n}`,
    options: ['6', '8', '10', '14'],
    correctIndex: 2,
    hint: 'Add i on each iteration from 1 through 4 inclusive: 1 + 2 + 3 + 4.',
    traceExplanation: 'Because the condition is i <= 4, energy accumulates 1 + 2 + 3 + 4 = 10.',
  },
  {
    id: 'll_e3',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'While Loop Tracing',
    cloFocus: 'CP1-CLO3 · While loop termination',
    prompt: 'What does this `while` loop print?',
    codeSnippet: `int n = 3;\nwhile (n > 0) {\n  cout << n << " ";\n  n--;\n}`,
    options: ['3 2 1 0', '3 2 1', '2 1 0', '1 2 3'],
    correctIndex: 1,
    hint: 'Check n > 0 BEFORE each print. When n reaches 0, the loop stops.',
    traceExplanation: 'Prints 3, 2, 1. When n decrements to 0, n > 0 is false, so 0 is not printed.',
  },
  {
    id: 'll_e4',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'Infinite Loop Trap',
    cloFocus: 'CP1-CLO3 · Preventing infinite loops',
    prompt: 'Why does this loop cause an INFINITE TIME-LOOP anomaly?',
    codeSnippet: `int x = 1;\nwhile (x <= 5) {\n  cout << x;\n}`,
    options: [
      'x starts at 1 instead of 0',
      'x is never updated inside the loop',
      '<= cannot be used in a while loop',
      'cout stops the loop automatically',
    ],
    correctIndex: 1,
    hint: 'Look inside the curly braces — does `x` ever change?',
    traceExplanation: 'Without `x++` (or another update), `x` stays 1 forever, so `x <= 5` is always true.',
  },
  {
    id: 'll_e5',
    tier: 'easy',
    format: 'code',
    conceptTag: 'Write a For Loop',
    cloFocus: 'CP1-CLO3 · Definite iteration syntax',
    prompt: 'Charge the Chrono-Cannon! Write a C++ `for` loop that prints `"BOOM"` 3 times (using `i = 0; i < 3; i++` or `i = 1; i <= 3; i++`).',
    starterCode: `// Print "BOOM" 3 times using a for loop\nfor (int i = 0; i < 3; i++) {\n  \n}`,
    expectedPatterns: [/for\s*\(/i, /cout\s*<</i, /BOOM/i],
    forbiddenPatterns: [/while\s*\(\s*true\s*\)/i],
    solutionExample: `for (int i = 0; i < 3; i++) {\n  cout << "BOOM";\n}`,
    hint: 'Inside the for loop braces, add `cout << "BOOM";`.',
    traceExplanation: 'A standard `for (int i = 0; i < 3; i++)` executes `cout << "BOOM";` cleanly 3 times and terminates.',
  },
  {
    id: 'll_e6',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'Step Increment',
    cloFocus: 'CP1-CLO3 · Custom loop step',
    prompt: 'What output does this loop produce?',
    codeSnippet: `for (int i = 2; i <= 8; i += 2) {\n  cout << i << " ";\n}`,
    options: ['2 4 6', '2 4 6 8', '0 2 4 6 8', '2 3 4 5 6 7 8'],
    correctIndex: 1,
    hint: 'Start at 2 and add 2 each time while i <= 8.',
    traceExplanation: 'i steps through 2, 4, 6, 8. On the next step i becomes 10, ending the loop.',
  },
];

const INTERMEDIATE_QUESTIONS: LoopEncounterQuestion[] = [
  {
    id: 'll_m1',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Do-While Guarantee',
    cloFocus: 'CP1-CLO3 · Post-test do-while loops',
    prompt: 'What is printed by this `do-while` loop even though the condition is initially false?',
    codeSnippet: `int hp = 0;\ndo {\n  cout << "SHIELD:" << hp;\n} while (hp > 0);`,
    options: ['Nothing is printed', 'SHIELD:0', 'SHIELD:1', 'Infinite loop'],
    correctIndex: 1,
    hint: 'A `do-while` loop checks its condition AFTER running the body once.',
    traceExplanation: 'The body runs once first, printing `SHIELD:0`, then checks `hp > 0` (false) and exits.',
  },
  {
    id: 'll_m2',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Break Statement',
    cloFocus: 'CP1-CLO3 · Early loop exit with break',
    prompt: 'What is printed when `break` triggers inside this loop?',
    codeSnippet: `for (int i = 1; i <= 5; i++) {\n  if (i == 3) break;\n  cout << i << " ";\n}`,
    options: ['1 2', '1 2 3', '1 2 4 5', '3 4 5'],
    correctIndex: 0,
    hint: '`break` exits the entire loop immediately BEFORE `cout` runs for i == 3.',
    traceExplanation: 'Prints 1 and 2. When i is 3, `break` exits the loop completely, skipping 3, 4, and 5.',
  },
  {
    id: 'll_m3',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Continue Statement',
    cloFocus: 'CP1-CLO3 · Skipping an iteration with continue',
    prompt: 'What does this loop print when `continue` executes?',
    codeSnippet: `for (int i = 1; i <= 4; i++) {\n  if (i == 2) continue;\n  cout << i << " ";\n}`,
    options: ['1', '1 3 4', '1 2 3 4', '2 3 4'],
    correctIndex: 1,
    hint: '`continue` skips only the rest of the current iteration and moves to `i++`.',
    traceExplanation: 'When i == 2, `cout` is skipped and the loop continues with i = 3 and 4, printing `1 3 4`.',
  },
  {
    id: 'll_m4',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Off-By-One Bug',
    cloFocus: 'CP1-CLO3 · Boundary condition debugging',
    prompt: 'We want to fire at indices `0` through `4` of a 5-slot turret. Which loop header avoids an off-by-one out-of-bounds bug?',
    codeSnippet: `// Valid turret slots: 0, 1, 2, 3, 4`,
    options: [
      'for (int i = 0; i <= 5; i++)',
      'for (int i = 1; i < 5; i++)',
      'for (int i = 0; i < 5; i++)',
      'for (int i = 0; i < 4; i++)',
    ],
    correctIndex: 2,
    hint: 'Count from 0 up to (but NOT including) 5.',
    traceExplanation: '`for (int i = 0; i < 5; i++)` visits exactly 0, 1, 2, 3, 4 — all 5 slots with zero overflow.',
  },
  {
    id: 'll_m5',
    tier: 'intermediate',
    format: 'code',
    conceptTag: 'While Loop Fix',
    cloFocus: 'CP1-CLO3 · Writing safe while loops',
    prompt: 'Fix the infinite loop! Write a `while` loop that starts at `int n = 5;` and counts down while `n > 0`, decrementing `n` each cycle.',
    starterCode: `// Countdown from 5 to 1 without an infinite loop\nint n = 5;\nwhile (n > 0) {\n  cout << n << " ";\n  // decrement n here\n}`,
    expectedPatterns: [/while\s*\(\s*n\s*>\s*0\s*\)/i, /(n--|n\s*-=\s*1|n\s*=\s*n\s*-\s*1|--n)/i],
    forbiddenPatterns: [/n\+\+/i],
    solutionExample: `int n = 5;\nwhile (n > 0) {\n  cout << n << " ";\n  n--;\n}`,
    hint: 'Add `n--;` inside the while loop so `n` moves toward 0.',
    traceExplanation: 'Adding `n--;` decreases `n` from 5 down to 0 so the loop terminates cleanly after printing 5 4 3 2 1.',
  },
  {
    id: 'll_m6',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Multiplicative Growth',
    cloFocus: 'CP1-CLO3 · Non-linear loop updates',
    prompt: 'How many times does the loop body execute?',
    codeSnippet: `int p = 1;\nwhile (p < 16) {\n  p *= 2;\n}`,
    options: ['3 times', '4 times', '5 times', '15 times'],
    correctIndex: 1,
    hint: 'Trace p: 1 → 2 → 4 → 8 → 16 (stops when p == 16).',
    traceExplanation: 'p doubles 4 times (1→2, 2→4, 4→8, 8→16). At 16, `16 < 16` is false, so it ran 4 times.',
  },
  {
    id: 'll_m7',
    tier: 'intermediate',
    format: 'code',
    conceptTag: 'Break Guard Coding',
    cloFocus: 'CP1-CLO3 · Using break inside a for loop',
    prompt: 'Write a `for` loop from `i = 1` to `10` that stops immediately using `break;` when `i == 5`.',
    starterCode: `// Stop the loop when i == 5\nfor (int i = 1; i <= 10; i++) {\n  if (i == 5) \n  cout << i << " ";\n}`,
    expectedPatterns: [/for\s*\(/i, /if\s*\(\s*i\s*==\s*5\s*\)/i, /break\s*;/i],
    solutionExample: `for (int i = 1; i <= 10; i++) {\n  if (i == 5) break;\n  cout << i << " ";\n}`,
    hint: 'Place `break;` right after `if (i == 5)`.',
    traceExplanation: '`if (i == 5) break;` terminates the loop immediately on iteration 5.',
  },
];

const ADVANCED_QUESTIONS: LoopEncounterQuestion[] = [
  {
    id: 'll_a1',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Nested Loop Count',
    cloFocus: 'CP1-CLO3 · Nested iteration multiplication',
    prompt: 'How many total bolts are fired by this nested loop?',
    codeSnippet: `int bolts = 0;\nfor (int r = 0; r < 3; r++) {\n  for (int c = 0; c < 4; c++) {\n    bolts++;\n  }\n}`,
    options: ['7', '12', '16', '9'],
    correctIndex: 1,
    hint: 'Outer runs 3 times; for EACH outer step, the inner runs 4 times (3 × 4).',
    traceExplanation: '3 outer iterations × 4 inner iterations = 12 total executions of `bolts++`.',
  },
  {
    id: 'll_a2',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Triangular Nested Loop',
    cloFocus: 'CP1-CLO3 · Dependent inner loop bounds',
    prompt: 'How many `*` characters are printed by this dependent nested loop?',
    codeSnippet: `for (int i = 1; i <= 4; i++) {\n  for (int j = 1; j <= i; j++) {\n    cout << "*";\n  }\n}`,
    options: ['4', '8', '10', '16'],
    correctIndex: 2,
    hint: 'Count per row: i=1 prints 1, i=2 prints 2, i=3 prints 3, i=4 prints 4.',
    traceExplanation: '1 + 2 + 3 + 4 = 10 stars printed in total.',
  },
  {
    id: 'll_a3',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'While + Continue Trap',
    cloFocus: 'CP1-CLO3 · Subtle infinite loop with continue',
    prompt: 'What happens when this `while` loop executes?',
    codeSnippet: `int i = 0;\nwhile (i < 5) {\n  if (i == 2) continue;\n  cout << i;\n  i++;\n}`,
    options: [
      'Prints 0134 and stops',
      'Prints 01 and then enters an INFINITE LOOP',
      'Prints 01234',
      'Compile error',
    ],
    correctIndex: 1,
    hint: 'When `i == 2`, `continue` jumps back to `while (i < 5)` BEFORE `i++` runs!',
    traceExplanation: 'Unlike a `for` loop, `continue` in a `while` loop skips `i++` at the bottom — so `i` stays 2 forever!',
  },
  {
    id: 'll_a4',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Inner Break Scope',
    cloFocus: 'CP1-CLO3 · Break only exits innermost loop',
    prompt: 'How many times does `"PING"` print?',
    codeSnippet: `for (int i = 0; i < 3; i++) {\n  for (int j = 0; j < 5; j++) {\n    if (j == 2) break;\n    cout << "PING ";\n  }\n}`,
    options: ['2 times', '6 times', '10 times', '15 times'],
    correctIndex: 1,
    hint: '`break` only exits the INNER `j` loop (after j=0, 1). The outer `i` loop still runs all 3 times.',
    traceExplanation: 'Each of the 3 outer iterations prints PING twice (j=0 and j=1), totaling 3 × 2 = 6 times.',
  },
  {
    id: 'll_a5',
    tier: 'advanced',
    format: 'code',
    conceptTag: 'Nested For Loop Code',
    cloFocus: 'CP1-CLO3 · Constructing nested loops',
    prompt: 'Seal BOTH Split-Ring lanes! Write a nested `for` loop (`i` from `0` to `< 3`, `j` from `0` to `< 2`) that increments `hits++`.',
    starterCode: `int hits = 0;\n// Write outer loop (i < 3) and inner loop (j < 2)\nfor (int i = 0; i < 3; i++) {\n  \n}`,
    expectedPatterns: [/for\s*\(\s*int\s+i/i, /for\s*\(\s*int\s+j/i, /hits\+\+|hits\s*\+=\s*1/i],
    solutionExample: `for (int i = 0; i < 3; i++) {\n  for (int j = 0; j < 2; j++) {\n    hits++;\n  }\n}`,
    hint: 'Inside the `i` loop, nest `for (int j = 0; j < 2; j++) { hits++; }`.',
    traceExplanation: 'The nested loop executes `hits++` for 3 × 2 = 6 total synchronized shots.',
  },
  {
    id: 'll_a6',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Semicolon Trap',
    cloFocus: 'CP1-CLO3 · Empty loop body pitfall',
    prompt: 'Watch the stray semicolon! What does this C++ snippet print?',
    codeSnippet: `int i;\nfor (i = 0; i < 4; i++);\n  cout << i;`,
    options: ['0123', '3', '4', 'Nothing'],
    correctIndex: 2,
    hint: 'The `;` right after `for (...)` makes the loop body EMPTY. `cout << i;` runs ONCE after the loop finishes.',
    traceExplanation: 'The empty loop increments `i` from 0 to 4, then `cout << i;` runs once and prints `4`.',
  },
  {
    id: 'll_a7',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Sentinel While Loop',
    cloFocus: 'CP1-CLO3 · Condition evaluation order',
    prompt: 'What is the final value of `sum`?',
    codeSnippet: `int sum = 0;\nfor (int i = 1; i <= 6; i++) {\n  if (i % 2 != 0) continue;\n  sum += i;\n}`,
    options: ['9', '12', '15', '21'],
    correctIndex: 1,
    hint: 'Odd numbers are skipped via `continue`. Only even numbers (2, 4, 6) are added.',
    traceExplanation: 'Only i = 2, 4, 6 pass the guard, giving sum = 2 + 4 + 6 = 12.',
  },
  {
    id: 'll_a8',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Reverse Loop Step',
    cloFocus: 'CP1-CLO3 · Decrementing loop trace',
    prompt: 'What is printed by this countdown loop?',
    codeSnippet: `for (int i = 10; i > 0; i -= 3) {\n  cout << i << " ";\n}`,
    options: ['10 7 4 1', '10 7 4', '10 7 4 1 -2', '9 6 3 0'],
    correctIndex: 0,
    hint: 'Subtract 3 each step while `i > 0`: 10, 7, 4, 1, then -2 stops.',
    traceExplanation: 'Prints 10, 7, 4, 1. After 1, `i` becomes -2 which fails `i > 0`.',
  },
  {
    id: 'll_a9',
    tier: 'advanced',
    format: 'code',
    conceptTag: 'Boss Paradox Loop',
    cloFocus: 'CP1-CLO3 · Complete loop invariant solution',
    prompt: 'FINAL BOSS PARADOX! Write a C++ loop that sums even numbers from `2` to `10` (inclusive) into `sum` using `for` and `sum += i;`.',
    starterCode: `int sum = 0;\n// Sum even numbers 2, 4, 6, 8, 10 into sum\nfor (int i = 2; i <= 10; i += 2) {\n  \n}`,
    expectedPatterns: [/for\s*\(/i, /i\s*<=\s*10|i\s*<\s*11/i, /sum\s*\+=\s*i|sum\s*=\s*sum\s*\+\s*i/i],
    solutionExample: `for (int i = 2; i <= 10; i += 2) {\n  sum += i;\n}`,
    hint: 'Inside the loop body, add `sum += i;` so 2+4+6+8+10 = 30.',
    traceExplanation: 'Stepping by `i += 2` from 2 to 10 adds 2 + 4 + 6 + 8 + 10 = 30, shattering Aeon\'s infinite paradox!',
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateLabyrinthRun(tier: GameDifficultyTier): GeneratedLabyrinthWave[] {
  const cfg = LABYRINTH_TIERS[tier];
  const pool =
    tier === 'easy'
      ? EASY_QUESTIONS
      : tier === 'intermediate'
        ? INTERMEDIATE_QUESTIONS
        : ADVANCED_QUESTIONS;

  const totalWaves = cfg.waveCount;
  // Keep code challenges mixed cleanly and reserve a strong question for the final boss
  const shuffled = shuffleArray(pool);
  const selectedQuestions: LoopEncounterQuestion[] = [];
  for (let i = 0; i < totalWaves; i++) {
    selectedQuestions.push(shuffled[i % shuffled.length]);
  }

  return selectedQuestions.map((question, idx) => {
    const isBoss = idx === totalWaves - 1;
    const enemy = isBoss ? cfg.boss : cfg.enemies[idx % cfg.enemies.length];
    const laneIndex = cfg.paths.length > 1 ? idx % cfg.paths.length : 0;
    return {
      waveNumber: idx + 1,
      totalWaves,
      enemy,
      isBoss,
      laneIndex,
      question,
    };
  });
}

export function evaluateLoopCodeAnswer(
  code: string,
  question: LoopEncounterQuestion
): { isCorrect: boolean; feedback: string } {
  const trimmed = code.trim();
  if (!trimmed) {
    return { isCorrect: false, feedback: 'Write your C++ loop code before firing the Chrono-Cannon!' };
  }
  if (question.forbiddenPatterns?.some((rx) => rx.test(trimmed))) {
    return {
      isCorrect: false,
      feedback: 'Warning: Your code triggers an infinite-loop pattern! Check your update expression.',
    };
  }
  const missing = (question.expectedPatterns || []).some((rx) => !rx.test(trimmed));
  if (missing) {
    return {
      isCorrect: false,
      feedback: `Not quite! Hint: ${question.hint}`,
    };
  }
  return {
    isCorrect: true,
    feedback: 'Clean C++ loop syntax! Chrono-Cannon locked on target!',
  };
}
