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
  sanctuaryAttacked: `${IMG}/bg-sanctuary-attacked.webp`,
  sanctuaryRestored: `${IMG}/bg-sanctuary-restored.webp`,
  sanctuaryDestroyed: `${IMG}/bg-sanctuary-destroyed.webp`,
  // Advanced Wave 5 Aeon Paradox Boss Sequence Maps, Beacon Overlays & God-Killing Cannon Assets
  advancedAeonArrival: `${IMG}/bg-labyrinth-advanced-aeon-arrival.webp`,
  colossalAeonOverlay: `${IMG}/overlay-colossal-aeon.webp`,
  advancedCrater: `${IMG}/bg-labyrinth-advanced-crater.webp`,
  aeonDescent: `${IMG}/cutscene-aeon-descent.webp`,
  aeonDescentEyesLit: `${IMG}/cutscene-aeon-descent-eyes-lit.webp`,
  aeonShrinkFrames: [
    `${IMG}/aeon-shrink-1.webp`,
    `${IMG}/aeon-shrink-2.webp`,
    `${IMG}/aeon-shrink-3.webp`,
  ] as const,
  aeonCompressionOrb: `${IMG}/vfx-aeon-compression-orb.webp`,
  aeonDeathFrames: [
    `${IMG}/anim/aeon-death-1.webp`,
    `${IMG}/anim/aeon-death-2.webp`,
    `${IMG}/anim/aeon-death-3.webp`,
  ] as const,
  aeonTemporalSlash: `${IMG}/vfx-aeon-temporal-slash.png`,
  beaconSummonBeam: `${IMG}/vfx-beacon-summon-beam.webp`,
  beaconOrbAwakening: `${IMG}/vfx-beacon-orb-awakening.webp`,
  beaconOrbFull: `${IMG}/vfx-beacon-orb-full.webp`,
  pylonEnergyStream: `${IMG}/vfx-pylon-energy-stream.png`,
  chronoRelicAura: `${IMG}/vfx-chrono-relic-aura.webp`,
  beaconOverlayIntact: `${IMG}/overlay-advanced-beacon-intact.png`,
  beaconOverlayCrater: `${IMG}/overlay-advanced-beacon-crater.png`,
  beaconOverlayEden: `${IMG}/overlay-advanced-beacon-eden.png`,
  godCannonIdle: `${IMG}/prop-god-cannon.webp`,
  godCannonFire: `${IMG}/prop-god-cannon-fire.webp`,
  godCannonUpgrade: `${IMG}/vfx-god-cannon-upgrade.webp`,
  cannonForgeTransforming: `${IMG}/prop-cannon-forge-transforming.webp`,
  godBullet: `${IMG}/vfx-god-bullet.png`,
  godImpact: `${IMG}/vfx-god-impact.webp`,
  cannonIdle: `${IMG}/prop-chrono-cannon.png`,
  cannonFire: `${IMG}/prop-chrono-cannon-fire.png`,
  cannonBodyNoWheels: `${IMG}/prop-chrono-cannon-body.png`,
  cannonWheel: `${IMG}/prop-chrono-cannon-wheel.png`,
  portal: `${IMG}/prop-chrono-portal.png`,
  portalBroken: `${IMG}/prop-chrono-portal-broken.webp`,
  portalVortexDisc: `${IMG}/vfx-portal-vortex-disc.webp`,
  portalSpawnFlare: `${IMG}/vfx-portal-spawn-flare.webp`,
  portalShatterExplosion: `${IMG}/vfx-portal-shatter-explosion.webp`,
  relic: `${IMG}/prop-chrono-relic.png`,
  masterChrono: `${IMG}/npc-master-chrono.png`,
  chronoShocked: `${IMG}/npc-chrono-shocked.png`,
  chronoIncantation: `${IMG}/npc-chrono-incantation.webp`,
  chronoCastBarrier: `${IMG}/npc-chrono-cast-barrier.webp`,
  chronoBracing: `${IMG}/npc-chrono-bracing.webp`,
  barrierIntact: `${IMG}/vfx-chrono-barrier-intact.webp`,
  barrierRelease: `${IMG}/vfx-chrono-barrier-release.webp`,
  timestopShockwave: `${IMG}/vfx-timestop-clock-shockwave.webp`,
  timestopGroundClock: `${IMG}/vfx-timestop-ground-clockface.webp`,
  cosmicTeleportFlash: `${IMG}/vfx-cosmic-teleport-flash.webp`,
  skyRiftTear: `${IMG}/vfx-sky-rift-tear.webp`,
  chronoPurgePillar: `${IMG}/vfx-chrono-purge-pillar.webp`,
  chronoPurgeSigil: `${IMG}/vfx-chrono-purge-sigil.webp`,
  groundImpactShockwave: `${IMG}/vfx-ground-impact-shockwave.webp`,
  // Front-facing Aion sprites (for Defeat Cutscene behind Professor Chrono)
  aionFrontIdle: [
    `${IMG}/anim/aion-front-idle-1.png`,
    `${IMG}/anim/aion-front-idle-2.png`,
    `${IMG}/anim/aion-front-idle-3.png`,
    `${IMG}/anim/aion-front-idle-4.png`,
  ] as const,
  aionFrontAttack: [
    `${IMG}/anim/aion-front-atk-1.png`,
    `${IMG}/anim/aion-front-atk-2.png`,
    `${IMG}/anim/aion-front-atk-3.png`,
    `${IMG}/anim/aion-front-atk-4.png`,
    `${IMG}/anim/aion-front-atk-5.png`,
    `${IMG}/anim/aion-front-atk-6.png`,
  ] as const,
  // Front-facing flying Veydrak sprites (for Intermediate Defeat Cutscene behind Professor Chrono)
  veydrakFrontIdle: [
    `${IMG}/anim/veydrak-front-idle-1.png`,
    `${IMG}/anim/veydrak-front-idle-2.png`,
    `${IMG}/anim/veydrak-front-idle-3.png`,
    `${IMG}/anim/veydrak-front-idle-4.png`,
  ] as const,
  veydrakFrontAttack: [
    `${IMG}/anim/veydrak-front-atk-1.png`,
    `${IMG}/anim/veydrak-front-atk-2.png`,
    `${IMG}/anim/veydrak-front-atk-3.png`,
    `${IMG}/anim/veydrak-front-atk-4.png`,
    `${IMG}/anim/veydrak-front-atk-5.png`,
    `${IMG}/anim/veydrak-front-atk-6.png`,
  ] as const,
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
    bgActive: `${IMG}/bg-labyrinth-easy.webp`,
    bgEden: `${IMG}/bg-labyrinth-easy-eden.webp`,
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
    bgActive: `${IMG}/bg-labyrinth-intermediate.webp`,
    bgEden: `${IMG}/bg-labyrinth-intermediate-eden.webp`,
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
    bgActive: `${IMG}/bg-labyrinth-advanced.webp`,
    bgEden: `${IMG}/bg-labyrinth-advanced-eden.webp`,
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

// ── CP1-CLO3 C++ Iteration & Loops Question Bank (100% MCQ-Only: 10 / 15 / 20) ─

const EASY_QUESTIONS: LoopEncounterQuestion[] = [
  {
    id: 'll_e1',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'For Loop Count',
    cloFocus: 'CP1-CLO3 · Basic for-loop iterations',
    prompt: 'How many times does `"TICK"` print in this C++ `for` loop?',
    codeSnippet: `for (int i = 0; i < 4; i++) {\n  cout << "TICK ";\n}`,
    options: ['3 times', '4 times', '5 times', 'Infinite times'],
    correctIndex: 1,
    hint: 'List each value of i starting at 0 while i < 4: 0, 1, 2, 3.',
    traceExplanation: 'i takes values 0, 1, 2, 3 (stopping at 4), so `"TICK"` prints exactly 4 times.',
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
    traceExplanation: 'With i <= 4, energy accumulates 1 + 2 + 3 + 4 = 10.',
  },
  {
    id: 'll_e3',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'While Loop Countdown',
    cloFocus: 'CP1-CLO3 · While loop termination',
    prompt: 'What does this `while` loop print?',
    codeSnippet: `int n = 3;\nwhile (n > 0) {\n  cout << n << " ";\n  n--;\n}`,
    options: ['3 2 1 0', '3 2 1', '2 1 0', '1 2 3'],
    correctIndex: 1,
    hint: 'Check n > 0 BEFORE each print. When n reaches 0, the loop stops.',
    traceExplanation: 'Prints 3, 2, 1. At n == 0, n > 0 is false, so 0 is not printed.',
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
    traceExplanation: 'Without `x++`, `x` stays 1 forever so `x <= 5` never becomes false.',
  },
  {
    id: 'll_e5',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'Inclusive Upper Bound',
    cloFocus: 'CP1-CLO3 · < vs <= loop bounds',
    prompt: 'How many times does `"RUNE"` print in this loop?',
    codeSnippet: `for (int i = 1; i <= 3; i++) {\n  cout << "RUNE ";\n}`,
    options: ['2 times', '3 times', '4 times', '0 times'],
    correctIndex: 1,
    hint: 'Count inclusive values: i = 1, 2, 3.',
    traceExplanation: 'i runs for 1, 2, and 3 (stops at 4), printing RUNE 3 times.',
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
    traceExplanation: 'i steps through 2, 4, 6, 8; at 10 the condition fails.',
  },
  {
    id: 'll_e7',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'False Initial Condition',
    cloFocus: 'CP1-CLO3 · Pre-test while behavior',
    prompt: 'How many times does this `while` loop body execute?',
    codeSnippet: `int fuel = 0;\nwhile (fuel > 0) {\n  cout << "BOOST";\n  fuel--;\n}`,
    options: ['0 times', '1 time', 'Infinite times', 'Compile error'],
    correctIndex: 0,
    hint: '`while` checks its condition BEFORE entering the body.',
    traceExplanation: 'Since `0 > 0` is immediately false, the body runs 0 times.',
  },
  {
    id: 'll_e8',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'For Loop Parts',
    cloFocus: 'CP1-CLO3 · Structure of a for header',
    prompt: 'In `for (int i = 0; i < 5; i++)`, which part runs AFTER each body execution?',
    codeSnippet: `for (int i = 0; i < 5; i++) {\n  // loop body\n}`,
    options: ['int i = 0', 'i < 5', 'i++', 'The semicolon'],
    correctIndex: 2,
    hint: 'Order is: init once → check condition → run body → update.',
    traceExplanation: 'The update expression `i++` runs after every iteration of the loop body.',
  },
  {
    id: 'll_e9',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'Loop Counter Final Value',
    cloFocus: 'CP1-CLO3 · Post-loop variable state',
    prompt: 'What value is printed AFTER the loop ends?',
    codeSnippet: `int c = 0;\nwhile (c < 3) {\n  c++;\n}\ncout << c;`,
    options: ['2', '3', '4', '0'],
    correctIndex: 1,
    hint: 'Trace c: 0 → 1 → 2 → 3. When does `c < 3` become false?',
    traceExplanation: 'c increments to 3, making `3 < 3` false, so `cout << c` prints 3.',
  },
  {
    id: 'll_e10',
    tier: 'easy',
    format: 'mcq',
    conceptTag: 'Constant Accumulation',
    cloFocus: 'CP1-CLO3 · Repeated addition in loops',
    prompt: 'What is `shield` after this loop finishes?',
    codeSnippet: `int shield = 5;\nfor (int i = 0; i < 3; i++) {\n  shield += 2;\n}`,
    options: ['6', '9', '11', '13'],
    correctIndex: 2,
    hint: 'Start at 5 and add 2 three times: 5 + 2 + 2 + 2.',
    traceExplanation: 'Starting from 5, adding 2 across 3 iterations yields 5 + 6 = 11.',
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
    traceExplanation: 'The body runs once first, printing `SHIELD:0`, then exits because `hp > 0` is false.',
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
    traceExplanation: 'Prints 1 and 2. At i == 3, `break` exits immediately, skipping 3, 4, and 5.',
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
    traceExplanation: 'When i == 2, `cout` is skipped and the loop continues with 3 and 4, printing `1 3 4`.',
  },
  {
    id: 'll_m4',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Off-By-One Bug',
    cloFocus: 'CP1-CLO3 · Boundary condition debugging',
    prompt: 'We want to inspect indices `0` through `4` of a 5-element sequence. Which loop header avoids an off-by-one bug?',
    codeSnippet: `// Valid sequence indices: 0, 1, 2, 3, 4`,
    options: [
      'for (int i = 0; i <= 5; i++)',
      'for (int i = 1; i < 5; i++)',
      'for (int i = 0; i < 5; i++)',
      'for (int i = 0; i < 4; i++)',
    ],
    correctIndex: 2,
    hint: 'Count from 0 up to (but NOT including) 5.',
    traceExplanation: '`for (int i = 0; i < 5; i++)` visits 0, 1, 2, 3, 4 with zero out-of-bounds access.',
  },
  {
    id: 'll_m5',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'While Countdown Fix',
    cloFocus: 'CP1-CLO3 · Safe while-loop updates',
    prompt: 'Which line fixes this infinite countdown loop so it prints `5 4 3 2 1`?',
    codeSnippet: `int n = 5;\nwhile (n > 0) {\n  cout << n << " ";\n  // missing update\n}`,
    options: ['n++;', 'n--;', 'n = 5;', 'break;'],
    correctIndex: 1,
    hint: 'To reach `n == 0` from 5, decrease `n` by 1 each iteration.',
    traceExplanation: '`n--;` decrements n from 5 down to 0 so the loop terminates cleanly.',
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
    traceExplanation: 'p doubles 4 times (1→2, 2→4, 4→8, 8→16), then `16 < 16` is false.',
  },
  {
    id: 'll_m7',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Break Guard Trace',
    cloFocus: 'CP1-CLO3 · Conditional break inside for-loop',
    prompt: 'What is the final value of `total`?',
    codeSnippet: `int total = 0;\nfor (int i = 1; i <= 10; i++) {\n  if (i == 4) break;\n  total += i;\n}`,
    options: ['6', '10', '15', '55'],
    correctIndex: 0,
    hint: 'Add i for i = 1, 2, 3, then exit before adding 4.',
    traceExplanation: 'total adds 1 + 2 + 3 = 6; at i == 4, `break` stops the loop.',
  },
  {
    id: 'll_m8',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Even Number Filter',
    cloFocus: 'CP1-CLO3 · Modulo with continue',
    prompt: 'How many numbers are printed by this loop?',
    codeSnippet: `for (int i = 1; i <= 6; i++) {\n  if (i % 2 != 0) continue;\n  cout << i << " ";\n}`,
    options: ['2 numbers', '3 numbers', '4 numbers', '6 numbers'],
    correctIndex: 1,
    hint: 'Odd values (1, 3, 5) are skipped; even values (2, 4, 6) are printed.',
    traceExplanation: 'Only 2, 4, and 6 pass the condition, printing 3 numbers.',
  },
  {
    id: 'll_m9',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Do-While Iterations',
    cloFocus: 'CP1-CLO3 · Tracing do-while counts',
    prompt: 'What is `k` after this `do-while` loop terminates?',
    codeSnippet: `int k = 1;\ndo {\n  k += 3;\n} while (k < 10);`,
    options: ['7', '9', '10', '13'],
    correctIndex: 2,
    hint: 'Trace k: 1 → 4 → 7 → 10 (at 10, `10 < 10` is false).',
    traceExplanation: 'k steps 1→4→7→10; once k is 10, `k < 10` is false and the loop exits.',
  },
  {
    id: 'll_m10',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Reverse Step Loop',
    cloFocus: 'CP1-CLO3 · Decrementing by step > 1',
    prompt: 'What does this reverse loop print?',
    codeSnippet: `for (int i = 9; i > 0; i -= 3) {\n  cout << i << " ";\n}`,
    options: ['9 6 3 0', '9 6 3', '9 6', '6 3 0'],
    correctIndex: 1,
    hint: 'Stop as soon as i is no longer > 0.',
    traceExplanation: 'Prints 9, 6, 3. On the next step i becomes 0, failing `i > 0`.',
  },
  {
    id: 'll_m11',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Double Update Trap',
    cloFocus: 'CP1-CLO3 · Modifying loop variable in body',
    prompt: 'How many times does `"ZAP"` print?',
    codeSnippet: `for (int i = 0; i < 6; i++) {\n  cout << "ZAP ";\n  i++;\n}`,
    options: ['2 times', '3 times', '6 times', 'Infinite times'],
    correctIndex: 1,
    hint: 'i increases TWICE per cycle (once in body, once in header).',
    traceExplanation: 'i runs for 0, 2, 4 (incrementing by 2 each cycle), printing ZAP 3 times.',
  },
  {
    id: 'll_m12',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Factorial Accumulator',
    cloFocus: 'CP1-CLO3 · Multiplicative accumulation',
    prompt: 'What is `prod` after this loop finishes?',
    codeSnippet: `int prod = 1;\nfor (int i = 1; i <= 4; i++) {\n  prod *= i;\n}`,
    options: ['10', '16', '24', '120'],
    correctIndex: 2,
    hint: 'Compute 1 × 1 × 2 × 3 × 4.',
    traceExplanation: 'prod computes 4! = 1 × 2 × 3 × 4 = 24.',
  },
  {
    id: 'll_m13',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Sentinel Exit',
    cloFocus: 'CP1-CLO3 · While condition with compound check',
    prompt: 'What is printed when this loop stops?',
    codeSnippet: `int x = 10, steps = 0;\nwhile (x > 2 && steps < 3) {\n  x -= 3;\n  steps++;\n}\ncout << x;`,
    options: ['1', '4', '7', '-2'],
    correctIndex: 0,
    hint: 'Step 1: x=7 (steps=1), Step 2: x=4 (steps=2), Step 3: x=1 (steps=3).',
    traceExplanation: 'After 3 iterations x becomes 1, failing both conditions, so `1` is printed.',
  },
  {
    id: 'll_m14',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Continue Before Sum',
    cloFocus: 'CP1-CLO3 · Control flow with continue',
    prompt: 'What is the final value of `sum`?',
    codeSnippet: `int sum = 0;\nfor (int i = 1; i <= 5; i++) {\n  if (i == 3) continue;\n  sum += i;\n}`,
    options: ['12', '15', '3', '10'],
    correctIndex: 0,
    hint: 'Sum 1..5 is 15, minus the skipped value 3.',
    traceExplanation: 'Adds 1 + 2 + 4 + 5 = 12 because i == 3 is skipped.',
  },
  {
    id: 'll_m15',
    tier: 'intermediate',
    format: 'mcq',
    conceptTag: 'Division Loop',
    cloFocus: 'CP1-CLO3 · Integer division termination',
    prompt: 'How many times does this loop run?',
    codeSnippet: `int n = 20, count = 0;\nwhile (n > 1) {\n  n /= 2;\n  count++;\n}`,
    options: ['3 times', '4 times', '5 times', '10 times'],
    correctIndex: 1,
    hint: 'Integer division halves n: 20 → 10 → 5 → 2 → 1.',
    traceExplanation: 'n becomes 10, 5, 2, then 1 (4 iterations), after which `1 > 1` is false.',
  },
];

const ADVANCED_QUESTIONS: LoopEncounterQuestion[] = [
  {
    id: 'll_a1',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Nested Loop Count',
    cloFocus: 'CP1-CLO3 · Nested iteration multiplication',
    prompt: 'What is the final value of `cells` after this nested loop finishes?',
    codeSnippet: `int cells = 0;\nfor (int r = 0; r < 3; r++) {\n  for (int c = 0; c < 4; c++) {\n    cells++;\n  }\n}`,
    options: ['7', '12', '16', '9'],
    correctIndex: 1,
    hint: 'Outer runs 3 times; for EACH outer step, the inner runs 4 times (3 × 4).',
    traceExplanation: '3 outer × 4 inner iterations = 12 total executions of `cells++`.',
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
    traceExplanation: 'In a `while` loop, `continue` skips `i++` at the bottom, trapping `i` at 2 forever.',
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
    hint: '`break` only exits the INNER `j` loop (after j=0, 1). Outer `i` still runs 3 times.',
    traceExplanation: 'Each of the 3 outer iterations prints PING twice (j=0, 1), totaling 3 × 2 = 6.',
  },
  {
    id: 'll_a5',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Nested Accumulator Sum',
    cloFocus: 'CP1-CLO3 · Tracing nested accumulators',
    prompt: 'What is `score` after this nested loop finishes?',
    codeSnippet: `int score = 0;\nfor (int i = 0; i < 3; i++) {\n  for (int j = 0; j < 2; j++) {\n    score += i;\n  }\n}`,
    options: ['3', '6', '9', '12'],
    correctIndex: 1,
    hint: 'i=0 adds 0 twice, i=1 adds 1 twice, i=2 adds 2 twice.',
    traceExplanation: '2×0 + 2×1 + 2×2 = 0 + 2 + 4 = 6.',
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
    hint: 'The `;` right after `for (...)` makes the loop body EMPTY.',
    traceExplanation: 'The empty loop increments `i` to 4, then `cout << i;` runs once and prints `4`.',
  },
  {
    id: 'll_a7',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Even Sum Guard',
    cloFocus: 'CP1-CLO3 · Filtered loop accumulation',
    prompt: 'What is the final value of `sum`?',
    codeSnippet: `int sum = 0;\nfor (int i = 1; i <= 6; i++) {\n  if (i % 2 != 0) continue;\n  sum += i;\n}`,
    options: ['9', '12', '15', '21'],
    correctIndex: 1,
    hint: 'Odd numbers are skipped via `continue`; only 2, 4, 6 are added.',
    traceExplanation: 'Only i = 2, 4, 6 pass the guard, giving 2 + 4 + 6 = 12.',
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
    format: 'mcq',
    conceptTag: 'Boss Paradox Sum',
    cloFocus: 'CP1-CLO3 · Even-step summation',
    prompt: 'What is the final value of `sum`?',
    codeSnippet: `int sum = 0;\nfor (int i = 2; i <= 10; i += 2) {\n  sum += i;\n}`,
    options: ['20', '25', '30', '32'],
    correctIndex: 2,
    hint: 'Add 2 + 4 + 6 + 8 + 10.',
    traceExplanation: 'Stepping by 2 from 2 to 10 adds 2 + 4 + 6 + 8 + 10 = 30.',
  },
  {
    id: 'll_a10',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Inner Continue Scope',
    cloFocus: 'CP1-CLO3 · Continue inside nested loops',
    prompt: 'How many times does `count++` execute?',
    codeSnippet: `int count = 0;\nfor (int i = 0; i < 3; i++) {\n  for (int j = 0; j < 3; j++) {\n    if (i == j) continue;\n    count++;\n  }\n}`,
    options: ['3', '6', '9', '0'],
    correctIndex: 1,
    hint: 'A 3×3 grid has 9 cells; skip the 3 diagonal cells where i == j.',
    traceExplanation: '9 total pairs minus 3 diagonal pairs (0,0), (1,1), (2,2) leaves 6.',
  },
  {
    id: 'll_a11',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Two-Variable For Loop',
    cloFocus: 'CP1-CLO3 · Comma operator in for header',
    prompt: 'How many iterations does this two-pointer loop perform?',
    codeSnippet: `int steps = 0;\nfor (int i = 0, j = 10; i < j; i += 2, j -= 2) {\n  steps++;\n}`,
    options: ['2', '3', '5', '10'],
    correctIndex: 1,
    hint: 'Pairs (i, j): (0,10) → (2,8) → (4,6) → (6,4 stops).',
    traceExplanation: 'Runs for (0,10), (2,8), and (4,6) — exactly 3 iterations.',
  },
  {
    id: 'll_a12',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Pre vs Post Increment',
    cloFocus: 'CP1-CLO3 · Condition side-effects in while',
    prompt: 'What is printed by this `while` loop?',
    codeSnippet: `int i = 0;\nwhile (++i < 4) {\n  cout << i;\n}`,
    options: ['0123', '123', '1234', '012'],
    correctIndex: 1,
    hint: '`++i` increments BEFORE comparing with 4.',
    traceExplanation: 'i becomes 1 (<4, prints 1), 2 (<4, prints 2), 3 (<4, prints 3), 4 (stops).',
  },
  {
    id: 'll_a13',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Post-Increment Condition',
    cloFocus: 'CP1-CLO3 · Post-increment in while test',
    prompt: 'What is printed by this `while` loop?',
    codeSnippet: `int i = 0;\nwhile (i++ < 3) {\n  cout << i;\n}`,
    options: ['012', '123', '0123', '1234'],
    correctIndex: 1,
    hint: '`i++` compares OLD i with 3, then increments i BEFORE `cout << i` runs!',
    traceExplanation: 'Tests 0<3 (prints 1), 1<3 (prints 2), 2<3 (prints 3), then 3<3 fails.',
  },
  {
    id: 'll_a14',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Reverse Triangle Count',
    cloFocus: 'CP1-CLO3 · Shrinking inner loop bounds',
    prompt: 'How many `#` symbols are printed?',
    codeSnippet: `for (int i = 3; i >= 1; i--) {\n  for (int j = 0; j < i; j++) {\n    cout << "#";\n  }\n}`,
    options: ['3', '6', '9', '10'],
    correctIndex: 1,
    hint: 'Row counts: 3 + 2 + 1.',
    traceExplanation: 'Prints 3 + 2 + 1 = 6 `#` symbols.',
  },
  {
    id: 'll_a15',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Loop Invariant Check',
    cloFocus: 'CP1-CLO3 · Preserving invariants across iterations',
    prompt: 'Which expression stays CONSTANT (invariant) at the start of every iteration?',
    codeSnippet: `int a = 0, b = 10;\nwhile (a < 10) {\n  a++;\n  b--;\n}`,
    options: ['a * b', 'a - b', 'a + b', 'b / (a + 1)'],
    correctIndex: 2,
    hint: 'Each step adds 1 to `a` and subtracts 1 from `b`.',
    traceExplanation: 'Because `a` increases by 1 and `b` decreases by 1, `a + b` is always 10.',
  },
  {
    id: 'll_a16',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Nested Break + Flag',
    cloFocus: 'CP1-CLO3 · Exiting nested loops with a flag',
    prompt: 'What is `found` after this loop finishes?',
    codeSnippet: `int found = -1;\nfor (int i = 1; i <= 3 && found == -1; i++) {\n  for (int j = 1; j <= 3; j++) {\n    if (i * j == 4) { found = i + j; break; }\n  }\n}`,
    options: ['-1', '4', '5', '6'],
    correctIndex: 1,
    hint: 'First pair with i*j == 4 is i=2, j=2.',
    traceExplanation: 'When i=2, j=2, `i*j == 4` sets `found = 4` and both loops exit.',
  },
  {
    id: 'll_a17',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Logarithmic Loop',
    cloFocus: 'CP1-CLO3 · Doubling inner counter',
    prompt: 'What is `ops` after this loop completes?',
    codeSnippet: `int ops = 0;\nfor (int i = 1; i <= 16; i *= 2) {\n  ops++;\n}`,
    options: ['4', '5', '8', '16'],
    correctIndex: 1,
    hint: 'Values of i: 1, 2, 4, 8, 16.',
    traceExplanation: 'i takes 5 powers of two (1, 2, 4, 8, 16), so `ops` is 5.',
  },
  {
    id: 'll_a18',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Do-While + Break',
    cloFocus: 'CP1-CLO3 · Early exit inside do-while',
    prompt: 'What is printed by this `do-while` loop?',
    codeSnippet: `int x = 1;\ndo {\n  x *= 3;\n  if (x > 10) break;\n} while (x < 100);\ncout << x;`,
    options: ['3', '9', '27', '81'],
    correctIndex: 2,
    hint: 'Trace x: 1 → 3 → 9 → 27 (27 > 10 triggers break).',
    traceExplanation: 'x reaches 27, triggers `if (x > 10) break;`, and prints 27.',
  },
  {
    id: 'll_a19',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Shadowed Inner Variable',
    cloFocus: 'CP1-CLO3 · Variable scope in nested loops',
    prompt: 'What is `sum` after this loop?',
    codeSnippet: `int sum = 0;\nfor (int i = 1; i <= 2; i++) {\n  for (int j = i; j <= 3; j++) {\n    sum += j;\n  }\n}`,
    options: ['6', '9', '11', '12'],
    correctIndex: 2,
    hint: 'i=1 adds 1+2+3=6; i=2 adds 2+3=5.',
    traceExplanation: 'First outer cycle adds 1+2+3 = 6; second adds 2+3 = 5; total = 11.',
  },
  {
    id: 'll_a20',
    tier: 'advanced',
    format: 'mcq',
    conceptTag: 'Zero-Execution Outer Loop',
    cloFocus: 'CP1-CLO3 · Nested loop boundary edge case',
    prompt: 'How many times does `cout << "X";` run?',
    codeSnippet: `for (int i = 5; i < 5; i++) {\n  for (int j = 0; j < 10; j++) {\n    cout << "X";\n  }\n}`,
    options: ['0 times', '10 times', '50 times', 'Infinite times'],
    correctIndex: 0,
    hint: 'Check the outer loop condition `5 < 5` first.',
    traceExplanation: 'Because `5 < 5` is immediately false, the inner loop never executes (0 times).',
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

/**
 * Shuffles an MCQ question's 4 options while remapping `correctIndex` cleanly
 * so students cannot memorize A/B/C/D letter positions.
 */
export function shuffleMcqOptions(question: LoopEncounterQuestion): LoopEncounterQuestion {
  if (!question.options || typeof question.correctIndex !== 'number') return question;
  const indexed = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.correctIndex,
  }));
  const shuffled = shuffleArray(indexed);
  return {
    ...question,
    options: shuffled.map((o) => o.text),
    correctIndex: shuffled.findIndex((o) => o.isCorrect),
  };
}

/**
 * Generates the exact 10 / 15 / 20 MCQ-only question deck for a Labyrinth run.
 * Every question's options are shuffled independently.
 */
export function generateLabyrinthQuestionDeck(tier: GameDifficultyTier): LoopEncounterQuestion[] {
  const pool =
    tier === 'easy'
      ? EASY_QUESTIONS
      : tier === 'intermediate'
        ? INTERMEDIATE_QUESTIONS
        : ADVANCED_QUESTIONS;

  const targetCount = tier === 'easy' ? 10 : tier === 'intermediate' ? 15 : 20;
  return shuffleArray(pool).slice(0, targetCount).map(shuffleMcqOptions);
}

/**
 * Generates the uncredited Emergency Reserve deck (+5 extra shells) once the main
 * 10 / 15 / 20 credited questions are spent. Prioritizes missed questions first,
 * then tops up to `count` (5) with freshly shuffled review questions from the tier pool.
 */
export function generateReserveQuestionDeck(
  tier: GameDifficultyTier,
  missedQuestions: LoopEncounterQuestion[],
  count: number = 5
): LoopEncounterQuestion[] {
  const pool =
    tier === 'easy'
      ? EASY_QUESTIONS
      : tier === 'intermediate'
        ? INTERMEDIATE_QUESTIONS
        : ADVANCED_QUESTIONS;

  const chosen: LoopEncounterQuestion[] = [];
  const usedIds = new Set<string>();

  for (const q of shuffleArray(missedQuestions)) {
    if (chosen.length >= count) break;
    if (!usedIds.has(q.id)) {
      usedIds.add(q.id);
      chosen.push(shuffleMcqOptions(q));
    }
  }

  for (const q of shuffleArray(pool)) {
    if (chosen.length >= count) break;
    if (!usedIds.has(q.id)) {
      usedIds.add(q.id);
      chosen.push(shuffleMcqOptions(q));
    }
  }

  return chosen.slice(0, count);
}

export function generateLabyrinthRun(tier: GameDifficultyTier): GeneratedLabyrinthWave[] {
  const cfg = LABYRINTH_TIERS[tier];
  const deck = generateLabyrinthQuestionDeck(tier);
  const totalWaves = deck.length;

  return deck.map((question, idx) => {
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
