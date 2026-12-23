/**
 * Centralized Configuration for Realm 03: Chrono Sanctuary Labyrinth
 *
 * IMPORTANT (Combat-First / Future HP Scaling):
 * All monster HP values, movement speeds, bastion damages, cannon damage percentages,
 * scene anchors, wave schedules, and attack probabilities live here in ONE centralized
 * registry. Updating any monster's `maxHp` later automatically updates its health bar,
 * dynamic damage calculations, and death threshold across the entire combat engine.
 */

import type { GameDifficultyTier } from './types';
import type { Waypoint } from './looping-labyrinth-bank';

// ── 1. Configurable Scene Anchors (Independent of Map Artwork) ───────────────

export interface LabyrinthSceneAnchors {
  /** Watchtower cannon mount position (ground contact point) */
  cannonPos: Waypoint;
  /** Player avatar cannon-operating station directly behind/beside cannon breech */
  operatorPos: Waypoint;
  /** Direct-fire cannon barrel muzzle origin */
  muzzlePos: Waypoint;
  /** Upward-angled aerial barrage launch muzzle origin */
  aerialMuzzlePos: Waypoint;
  /** Watchtower bastion center / HP bar anchor */
  bastionPos: Waypoint;
  /** Right circular portal pedestal ground-contact center */
  portalPos: Waypoint;
  /** Designated bastion attack slots so multiple enemies can besiege the gate simultaneously */
  gateAttackSlots: Waypoint[];
  /** Optional structural anchors (bridges / balconies / gateways) for reference & depth tuning */
  structures: {
    balcony: Waypoint;
    gateway: Waypoint;
    bridges?: Waypoint[];
  };
  /** Continuous pathways from portal entry to bastion gate (Advanced uses 2 split-ring lanes) */
  paths: Waypoint[][];
}

export const LABYRINTH_SCENE_ANCHORS: Record<GameDifficultyTier, LabyrinthSceneAnchors> = {
  easy: {
    cannonPos: { x: 20.8, y: 34.5 },
    operatorPos: { x: 17.8, y: 34.4 },
    muzzlePos: { x: 24.0, y: 31.5 },
    aerialMuzzlePos: { x: 22.4, y: 27.0 },
    bastionPos: { x: 18.0, y: 50.0 },
    portalPos: { x: 92.0, y: 51.0 },
    gateAttackSlots: [
      { x: 25.0, y: 63.0 },
      { x: 27.2, y: 68.5 },
      { x: 23.4, y: 67.5 },
      { x: 29.0, y: 74.0 },
    ],
    structures: {
      balcony: { x: 17.5, y: 32.0 },
      gateway: { x: 23.5, y: 61.0 },
    },
    paths: [
      [
        { x: 90.0, y: 51.5 },
        { x: 84.5, y: 57.0 },
        { x: 80.5, y: 74.0 },
        { x: 75.5, y: 78.5 },
        { x: 60.5, y: 61.5 },
        { x: 68.5, y: 51.5 },
        { x: 59.5, y: 40.5 },
        { x: 53.0, y: 48.5 },
        { x: 46.5, y: 66.5 },
        { x: 41.5, y: 80.5 },
        { x: 35.0, y: 85.0 },
        { x: 29.0, y: 76.0 },
        { x: 25.0, y: 63.5 },
      ],
    ],
  },

  intermediate: {
    cannonPos: { x: 20.8, y: 34.5 },
    operatorPos: { x: 17.8, y: 34.4 },
    muzzlePos: { x: 24.0, y: 31.5 },
    aerialMuzzlePos: { x: 22.4, y: 27.0 },
    bastionPos: { x: 18.0, y: 50.0 },
    portalPos: { x: 92.0, y: 58.0 },
    gateAttackSlots: [
      { x: 25.0, y: 63.0 },
      { x: 27.2, y: 69.0 },
      { x: 23.4, y: 67.5 },
      { x: 29.2, y: 75.0 },
    ],
    structures: {
      balcony: { x: 17.5, y: 32.0 },
      gateway: { x: 23.5, y: 61.0 },
      bridges: [
        { x: 60.5, y: 46.0 },
        { x: 49.0, y: 76.0 },
      ],
    },
    paths: [
      [
        { x: 90.0, y: 58.0 },
        { x: 84.5, y: 67.5 },
        { x: 78.5, y: 82.0 },
        { x: 72.5, y: 76.0 },
        { x: 74.5, y: 54.0 },
        { x: 67.5, y: 42.5 },
        { x: 60.5, y: 46.5 },
        { x: 53.5, y: 56.5 },
        { x: 55.5, y: 67.5 },
        { x: 49.0, y: 76.5 },
        { x: 38.5, y: 86.0 },
        { x: 29.5, y: 78.0 },
        { x: 25.0, y: 63.5 },
      ],
    ],
  },

  advanced: {
    cannonPos: { x: 20.8, y: 34.5 },
    operatorPos: { x: 17.8, y: 34.4 },
    muzzlePos: { x: 24.0, y: 31.5 },
    aerialMuzzlePos: { x: 22.4, y: 27.0 },
    bastionPos: { x: 18.0, y: 50.0 },
    portalPos: { x: 94.0, y: 55.5 },
    gateAttackSlots: [
      { x: 25.0, y: 63.0 },
      { x: 27.2, y: 69.0 },
      { x: 23.4, y: 67.5 },
      { x: 29.2, y: 75.0 },
    ],
    structures: {
      balcony: { x: 17.5, y: 32.0 },
      gateway: { x: 23.5, y: 61.0 },
      bridges: [{ x: 63.0, y: 48.0 }],
    },
    paths: [
      // Upper Split-Ring Lane
      [
        { x: 91.5, y: 56.0 },
        { x: 86.5, y: 64.5 },
        { x: 79.0, y: 69.5 },
        { x: 74.0, y: 56.5 },
        { x: 63.0, y: 48.5 },
        { x: 51.0, y: 52.5 },
        { x: 43.5, y: 67.5 },
        { x: 35.0, y: 84.0 },
        { x: 29.0, y: 78.0 },
        { x: 25.0, y: 63.5 },
      ],
      // Lower Split-Ring Lane
      [
        { x: 91.5, y: 56.0 },
        { x: 86.5, y: 64.5 },
        { x: 79.0, y: 69.5 },
        { x: 71.5, y: 80.5 },
        { x: 58.0, y: 85.0 },
        { x: 46.5, y: 76.5 },
        { x: 43.5, y: 67.5 },
        { x: 35.0, y: 84.0 },
        { x: 29.0, y: 78.0 },
        { x: 25.0, y: 63.5 },
      ],
    ],
  },
};

// ── 2. Centralized Configurable Monster Stats (Balance Sheet + Locomotion) ───

export type EnemyLocomotionKind = 'crawl' | 'float' | 'march' | 'fly' | 'titan';

export interface EnemyAnimFrames {
  /** Ordered locomotion cycle frames (all natively facing LEFT) */
  move: readonly string[];
  /** Attack frames at Bastion gate (1 frame for regulars, 2 frames [windup, smash] for boss) */
  attack: readonly string[];
  /** Optional stagger/hit reaction frame */
  hit?: string;
}

export interface EnemyCombatConfig {
  id: string;
  /** Balance Sheet HP */
  maxHp: number;
  /** Continuous movement speed in normalized path-progress units per second (0.0 portal -> 1.0 bastion) */
  moveSpeed: number;
  /** Actual damage dealt to the Bastion per attack swing */
  bastionDamage: number;
  /** Seconds between consecutive attacks once enemy reaches the Bastion */
  attackCooldownSec: number;
  /** Grounded sprite height as % of stage height (regular 11–16%, bosses 27–31%) */
  heightPct: number;
  /** Grounded ellipse shadow width in px (scaled proportionally) */
  shadowWidthPx: number;
  /** Resistance to knockback (0 = full knockback, 1 = immune) */
  knockbackResistance: number;
  /** Classification for threat priority & visual presentation */
  sizeClass: 'small' | 'standard' | 'elite' | 'boss';
  /** Physics-driven Kingdom Rush locomotion style */
  locomotion: EnemyLocomotionKind;
  /** Optional multi-frame sprite animation set */
  animFrames?: EnemyAnimFrames;
}

const ANIM = '/images/looping-labyrinth/anim';

export const LABYRINTH_ENEMY_STATS: Record<string, EnemyCombatConfig> = {
  // Easy Tier Regulars (Balance Sheet)
  clockwork_scarab: {
    id: 'clockwork_scarab',
    maxHp: 15,
    moveSpeed: 0.024,
    bastionDamage: 5,
    attackCooldownSec: 1.5,
    heightPct: 11.4,
    shadowWidthPx: 32,
    knockbackResistance: 0.10,
    sizeClass: 'small',
    locomotion: 'crawl',
    animFrames: {
      move: [`${ANIM}/scarab-walk-1.png`, `${ANIM}/scarab-walk-2.png`, `${ANIM}/scarab-walk-3.png`],
      attack: [`${ANIM}/scarab-attack.png`],
    },
  },
  sandsworn_wisp: {
    id: 'sandsworn_wisp',
    maxHp: 16,
    moveSpeed: 0.016,
    bastionDamage: 4,
    attackCooldownSec: 1.8,
    heightPct: 12.8,
    shadowWidthPx: 26,
    knockbackResistance: 0.15,
    sizeClass: 'small',
    locomotion: 'float',
    animFrames: {
      move: [`${ANIM}/wisp-float-1.png`, `${ANIM}/wisp-float-2.png`, `${ANIM}/wisp-float-3.png`],
      attack: [`${ANIM}/wisp-attack.png`],
    },
  },
  chrono_moth: {
    id: 'chrono_moth',
    maxHp: 15,
    moveSpeed: 0.022,
    bastionDamage: 4,
    attackCooldownSec: 1.6,
    heightPct: 13.0,
    shadowWidthPx: 26,
    knockbackResistance: 0.10,
    sizeClass: 'small',
    locomotion: 'fly',
    animFrames: {
      move: [`${ANIM}/moth-fly-1.png`, `${ANIM}/moth-fly-2.png`, `${ANIM}/moth-fly-3.png`],
      attack: [`${ANIM}/moth-attack.png`],
    },
  },
  ruinbound_sentinel: {
    id: 'ruinbound_sentinel',
    maxHp: 17,
    moveSpeed: 0.010,
    bastionDamage: 8,
    attackCooldownSec: 2.0,
    heightPct: 14.6,
    shadowWidthPx: 36,
    knockbackResistance: 0.65,
    sizeClass: 'standard',
    locomotion: 'march',
    animFrames: {
      move: [`${ANIM}/sentinel-walk-1.png`, `${ANIM}/sentinel-walk-2.png`, `${ANIM}/sentinel-walk-3.png`],
      attack: [`${ANIM}/sentinel-attack.png`],
    },
  },
  // Easy Tier Final Boss (Colossal & Intimidating)
  aion_timekeeper: {
    id: 'aion_timekeeper',
    maxHp: 112,
    moveSpeed: 0.012,
    bastionDamage: 12,
    attackCooldownSec: 2.2,
    heightPct: 38.5,
    shadowWidthPx: 106,
    knockbackResistance: 0.90,
    sizeClass: 'boss',
    locomotion: 'titan',
    animFrames: {
      move: [`${ANIM}/aion-walk-1.png`, `${ANIM}/aion-walk-2.png`, `${ANIM}/aion-walk-3.png`],
      attack: [`${ANIM}/aion-windup.png`, `${ANIM}/aion-smash.png`],
      hit: `${ANIM}/aion-hit.png`,
    },
  },

  // Intermediate Tier Regulars (Balance Sheet + Animated Frames)
  riftcoil_serpent: {
    id: 'riftcoil_serpent',
    maxHp: 35,
    moveSpeed: 0.025,
    bastionDamage: 7,
    attackCooldownSec: 1.5,
    heightPct: 13.4,
    shadowWidthPx: 34,
    knockbackResistance: 0.10,
    sizeClass: 'standard',
    locomotion: 'crawl',
    animFrames: {
      move: [`${ANIM}/serpent-slither-1.png`, `${ANIM}/serpent-slither-2.png`, `${ANIM}/serpent-slither-3.png`],
      attack: [`${ANIM}/serpent-attack.png`],
    },
  },
  epoch_warden: {
    id: 'epoch_warden',
    maxHp: 40,
    moveSpeed: 0.016,
    bastionDamage: 8,
    attackCooldownSec: 1.7,
    heightPct: 14.8,
    shadowWidthPx: 38,
    knockbackResistance: 0.40,
    sizeClass: 'standard',
    locomotion: 'march',
    animFrames: {
      move: [`${ANIM}/warden-walk-1.png`, `${ANIM}/warden-walk-2.png`, `${ANIM}/warden-walk-3.png`],
      attack: [`${ANIM}/warden-attack.png`],
    },
  },
  astral_sphinx: {
    id: 'astral_sphinx',
    maxHp: 45,
    moveSpeed: 0.019,
    bastionDamage: 9,
    attackCooldownSec: 1.7,
    heightPct: 15.2,
    shadowWidthPx: 42,
    knockbackResistance: 0.30,
    sizeClass: 'elite',
    locomotion: 'fly',
    animFrames: {
      move: [`${ANIM}/sphinx-fly-1.png`, `${ANIM}/sphinx-fly-2.png`, `${ANIM}/sphinx-fly-3.png`],
      attack: [`${ANIM}/sphinx-attack.png`],
    },
  },
  paradox_golem: {
    id: 'paradox_golem',
    maxHp: 45,
    moveSpeed: 0.009,
    bastionDamage: 12,
    attackCooldownSec: 2.0,
    heightPct: 16.4,
    shadowWidthPx: 46,
    knockbackResistance: 0.75,
    sizeClass: 'elite',
    locomotion: 'titan',
    animFrames: {
      move: [`${ANIM}/golem-stomp-1.png`, `${ANIM}/golem-stomp-2.png`, `${ANIM}/golem-stomp-3.png`],
      attack: [`${ANIM}/golem-attack.png`],
    },
  },
  // Intermediate Tier Final Boss (Colossal Flying Storm Dragon!)
  veydrak_sovereign: {
    id: 'veydrak_sovereign',
    maxHp: 169,
    moveSpeed: 0.010,
    bastionDamage: 16,
    attackCooldownSec: 2.2,
    heightPct: 41.0,
    shadowWidthPx: 112,
    knockbackResistance: 0.90,
    sizeClass: 'boss',
    locomotion: 'fly',
    animFrames: {
      move: [`${ANIM}/veydrak-fly-1.png`, `${ANIM}/veydrak-fly-2.png`, `${ANIM}/veydrak-fly-3.png`],
      attack: [`${ANIM}/veydrak-windup.png`, `${ANIM}/veydrak-blast.png`],
      hit: `${ANIM}/veydrak-hit.png`,
    },
  },

  // Advanced Tier Regulars (Balance Sheet + Animated Frames)
  riftstalker_scourge: {
    id: 'riftstalker_scourge',
    maxHp: 70,
    moveSpeed: 0.025,
    bastionDamage: 10,
    attackCooldownSec: 1.4,
    heightPct: 14.0,
    shadowWidthPx: 36,
    knockbackResistance: 0.10,
    sizeClass: 'standard',
    locomotion: 'crawl',
    animFrames: {
      move: [`${ANIM}/scourge-prowl-1.png`, `${ANIM}/scourge-prowl-2.png`, `${ANIM}/scourge-prowl-3.png`],
      attack: [`${ANIM}/scourge-attack.png`],
    },
  },
  relic_devourer: {
    id: 'relic_devourer',
    maxHp: 75,
    moveSpeed: 0.019,
    bastionDamage: 12,
    attackCooldownSec: 1.6,
    heightPct: 14.8,
    shadowWidthPx: 38,
    knockbackResistance: 0.25,
    sizeClass: 'elite',
    locomotion: 'float',
    animFrames: {
      move: [`${ANIM}/devourer-float-1.png`, `${ANIM}/devourer-float-2.png`, `${ANIM}/devourer-float-3.png`],
      attack: [`${ANIM}/devourer-attack.png`],
    },
  },
  eternity_executioner: {
    id: 'eternity_executioner',
    maxHp: 80,
    moveSpeed: 0.013,
    bastionDamage: 14,
    attackCooldownSec: 1.8,
    heightPct: 15.6,
    shadowWidthPx: 40,
    knockbackResistance: 0.60,
    sizeClass: 'elite',
    locomotion: 'march',
    animFrames: {
      move: [`${ANIM}/executioner-walk-1.png`, `${ANIM}/executioner-walk-2.png`, `${ANIM}/executioner-walk-3.png`],
      attack: [`${ANIM}/executioner-attack.png`],
    },
  },
  chronosaur: {
    id: 'chronosaur',
    maxHp: 93,
    moveSpeed: 0.009,
    bastionDamage: 18,
    attackCooldownSec: 2.0,
    heightPct: 16.8,
    shadowWidthPx: 48,
    knockbackResistance: 0.80,
    sizeClass: 'elite',
    locomotion: 'titan',
    animFrames: {
      move: [`${ANIM}/chronosaur-stomp-1.png`, `${ANIM}/chronosaur-stomp-2.png`, `${ANIM}/chronosaur-stomp-3.png`],
      attack: [`${ANIM}/chronosaur-attack.png`],
    },
  },
  // Advanced Tier Final Boss (Large Demigod Form — glides down the Blight Ring after shattering the Portal!)
  aeon_paradox: {
    id: 'aeon_paradox',
    maxHp: 236,
    moveSpeed: 0.009,
    bastionDamage: 22,
    attackCooldownSec: 2.2,
    heightPct: 44.0,
    shadowWidthPx: 118,
    knockbackResistance: 0.95,
    sizeClass: 'boss',
    locomotion: 'float',
    animFrames: {
      move: [`${ANIM}/aeon-glide-1.png`, `${ANIM}/aeon-glide-2.png`, `${ANIM}/aeon-glide-3.png`],
      attack: [`${ANIM}/aeon-windup.png`, `${ANIM}/aeon-slash.png`],
      hit: `${ANIM}/aeon-hit.png`,
    },
  },
};

export const DEFAULT_ENEMY_COMBAT_CONFIG: EnemyCombatConfig = {
  id: 'default',
  maxHp: 20,
  moveSpeed: 0.020,
  bastionDamage: 6,
  attackCooldownSec: 1.8,
  heightPct: 13.5,
  shadowWidthPx: 34,
  knockbackResistance: 0.25,
  sizeClass: 'standard',
  locomotion: 'march',
};

export function getEnemyCombatConfig(enemyId: string): EnemyCombatConfig {
  return LABYRINTH_ENEMY_STATS[enemyId] || DEFAULT_ENEMY_COMBAT_CONFIG;
}

// ── 3. Centralized Tier Flat Cannon Damage & Anti-Spam Config ────────────────

export interface TierCannonBalanceConfig {
  questionBudget: number;
  /** Extra uncredited emergency reserve shells found after main budget is spent */
  extraReserveShots: number;
  bastionMaxHp: number;
  directHitMin: number;
  directHitMax: number;
  aerialHitMin: number;
  aerialHitMax: number;
  wrongAnswerJamSec: number;
  antiMashLockSec: number;
  bossDamageMultiplier: number;
}

export const LABYRINTH_TIER_CANNON_CONFIG: Record<GameDifficultyTier, TierCannonBalanceConfig> = {
  easy: {
    questionBudget: 10,
    extraReserveShots: 5,
    bastionMaxHp: 100,
    directHitMin: 8,
    directHitMax: 12,
    aerialHitMin: 8,
    aerialHitMax: 12,
    wrongAnswerJamSec: 2.5,
    antiMashLockSec: 0.7,
    bossDamageMultiplier: 1.0,
  },
  intermediate: {
    questionBudget: 15,
    extraReserveShots: 5,
    bastionMaxHp: 100,
    directHitMin: 11,
    directHitMax: 17,
    aerialHitMin: 11,
    aerialHitMax: 17,
    wrongAnswerJamSec: 2.5,
    antiMashLockSec: 0.7,
    bossDamageMultiplier: 1.0,
  },
  advanced: {
    questionBudget: 20,
    extraReserveShots: 5,
    bastionMaxHp: 100,
    directHitMin: 14,
    directHitMax: 22,
    aerialHitMin: 14,
    aerialHitMax: 22,
    wrongAnswerJamSec: 3.0,
    antiMashLockSec: 0.7,
    bossDamageMultiplier: 1.0,
  },
};

export const LABYRINTH_CANNON_CONFIG = {
  /** Default bastion max HP */
  bastionMaxHp: 100,
  /** Delay between staggered shots in multi-shot barrages (seconds) */
  shotIntervalSec: 0.18,
  /** Travel duration for direct cannonbolts (seconds) */
  directProjectileDurationSec: 0.34,
  /** Travel duration for parabolic aerial barrage shells (seconds) */
  aerialProjectileDurationSec: 0.88,
  /** Maximum distinct visible targets struck by a single aerial barrage */
  aerialMaxTargets: 5,
  /** Knockback distance in path-progress units before knockbackResistance */
  baseKnockbackProgress: 0.014,
} as const;

// ── 4. Balanced Cannon Attack Probability System + Soft Pity ─────────────────

export type CannonAttackOutcomeType =
  | 'single'
  | 'double'
  | 'triple'
  | 'quad'
  | 'penta'
  | 'aerial';

export interface CannonAttackDistributionEntry {
  type: CannonAttackOutcomeType;
  label: string;
  weight: number; // Must sum to exactly 100
  shotCount: number;
  mode: 'direct' | 'aerial';
}

/**
 * Exact mutually exclusive probability distribution (sum = 100):
 * 20% Single | 20% Double | 20% Triple | 15% Four-Shot | 10% Five-Shot | 15% Special Aerial
 */
export const LABYRINTH_ATTACK_DISTRIBUTION: readonly CannonAttackDistributionEntry[] = [
  { type: 'single', label: 'Single Shot', weight: 20, shotCount: 1, mode: 'direct' },
  { type: 'double', label: 'Double Shot', weight: 20, shotCount: 2, mode: 'direct' },
  { type: 'triple', label: 'Triple Shot', weight: 20, shotCount: 3, mode: 'direct' },
  { type: 'quad', label: 'Four-Shot Barrage', weight: 15, shotCount: 4, mode: 'direct' },
  { type: 'penta', label: 'Five-Shot Barrage', weight: 10, shotCount: 5, mode: 'direct' },
  { type: 'aerial', label: 'Aerial Multi-Target Barrage', weight: 15, shotCount: 5, mode: 'aerial' },
] as const;

export const AERIAL_PITY_THRESHOLD = 5; // After 5 consecutive non-aerial rolls, the 6th is guaranteed aerial

export interface CannonRollResult {
  outcome: CannonAttackDistributionEntry;
  triggeredByPity: boolean;
  nextConsecutiveNonAerial: number;
}

/**
 * Centralized, mutually exclusive attack-outcome roller with soft pity protection.
 * Accepts an optional `rng` function (default `Math.random`) for deterministic testing.
 */
export function rollCannonAttackOutcome(
  consecutiveNonAerial: number,
  rng: () => number = Math.random
): CannonRollResult {
  const aerialEntry = LABYRINTH_ATTACK_DISTRIBUTION.find((e) => e.type === 'aerial')!;

  // Soft pity: if 5 consecutive answers did not trigger aerial, guarantee aerial on the 6th
  if (consecutiveNonAerial >= AERIAL_PITY_THRESHOLD) {
    return {
      outcome: aerialEntry,
      triggeredByPity: true,
      nextConsecutiveNonAerial: 0,
    };
  }

  const totalWeight = LABYRINTH_ATTACK_DISTRIBUTION.reduce((sum, e) => sum + e.weight, 0);
  const roll = Math.max(0, Math.min(0.9999999999, rng())) * totalWeight;

  let cumulative = 0;
  for (const entry of LABYRINTH_ATTACK_DISTRIBUTION) {
    cumulative += entry.weight;
    if (roll < cumulative) {
      return {
        outcome: entry,
        triggeredByPity: false,
        nextConsecutiveNonAerial: entry.type === 'aerial' ? 0 : consecutiveNonAerial + 1,
      };
    }
  }

  // Fallback safeguard (unreachable under normal [0, 1) rng)
  const fallback = LABYRINTH_ATTACK_DISTRIBUTION[0];
  return {
    outcome: fallback,
    triggeredByPity: false,
    nextConsecutiveNonAerial: consecutiveNonAerial + 1,
  };
}

// ── 5. Continuous Kingdom Rush-Style Wave Schedules ──────────────────────────

export interface WaveSpawnEntry {
  enemyId: string;
  /** Delay in seconds from the start of the wave */
  delaySec: number;
  /** Optional lane override (used on Advanced split-ring lanes) */
  laneIndex?: number;
}

export interface LabyrinthWaveDefinition {
  waveNumber: number;
  title: string;
  /** Seconds after previous wave finishes spawning before this wave begins */
  leadDelaySec: number;
  isBossWave?: boolean;
  spawns: WaveSpawnEntry[];
}

export const LABYRINTH_WAVE_SCHEDULES: Record<GameDifficultyTier, LabyrinthWaveDefinition[]> = {
  // Easy — 10 questions, 3 waves, 1 lane (leadDelaySec measured from start of difficulty)
  easy: [
    {
      waveNumber: 1,
      title: 'Dusk Scouts',
      leadDelaySec: 0,
      spawns: [
        { enemyId: 'clockwork_scarab', delaySec: 0 },
        { enemyId: 'clockwork_scarab', delaySec: 5 },
        { enemyId: 'chrono_moth', delaySec: 9 },
        { enemyId: 'chrono_moth', delaySec: 14 },
      ],
    },
    {
      waveNumber: 2,
      title: 'Temple Vanguard',
      leadDelaySec: 20,
      spawns: [
        { enemyId: 'sandsworn_wisp', delaySec: 0 },
        { enemyId: 'sandsworn_wisp', delaySec: 9 },
      ],
    },
    {
      waveNumber: 3,
      title: 'Timekeeper Assault',
      leadDelaySec: 42,
      isBossWave: true,
      spawns: [
        { enemyId: 'ruinbound_sentinel', delaySec: 0 },
        { enemyId: 'ruinbound_sentinel', delaySec: 8 },
        { enemyId: 'aion_timekeeper', delaySec: 15 },
      ],
    },
  ],

  // Intermediate — 15 questions, 4 waves, 1 lane
  intermediate: [
    {
      waveNumber: 1,
      title: 'Stormy River Crossing',
      leadDelaySec: 0,
      spawns: [
        { enemyId: 'riftcoil_serpent', delaySec: 0 },
        { enemyId: 'riftcoil_serpent', delaySec: 7 },
      ],
    },
    {
      waveNumber: 2,
      title: 'Epoch Vanguard',
      leadDelaySec: 20,
      spawns: [
        { enemyId: 'epoch_warden', delaySec: 0 },
        { enemyId: 'epoch_warden', delaySec: 9 },
      ],
    },
    {
      waveNumber: 3,
      title: 'Astral Phalanx',
      leadDelaySec: 40,
      spawns: [
        { enemyId: 'astral_sphinx', delaySec: 0 },
        { enemyId: 'astral_sphinx', delaySec: 8 },
      ],
    },
    {
      waveNumber: 4,
      title: 'Sovereign Tempest',
      leadDelaySec: 60,
      isBossWave: true,
      spawns: [
        { enemyId: 'paradox_golem', delaySec: 0 },
        { enemyId: 'paradox_golem', delaySec: 10 },
        { enemyId: 'veydrak_sovereign', delaySec: 18 },
      ],
    },
  ],

  // Advanced — 20 questions, 5 waves, 2 alternating split-ring lanes
  advanced: [
    {
      waveNumber: 1,
      title: 'Split-Ring Incursion',
      leadDelaySec: 0,
      spawns: [
        { enemyId: 'riftstalker_scourge', delaySec: 0, laneIndex: 0 },
        { enemyId: 'riftstalker_scourge', delaySec: 6, laneIndex: 1 },
      ],
    },
    {
      waveNumber: 2,
      title: 'Relic Ambush',
      leadDelaySec: 18,
      spawns: [
        { enemyId: 'relic_devourer', delaySec: 0, laneIndex: 1 },
        { enemyId: 'relic_devourer', delaySec: 8, laneIndex: 0 },
      ],
    },
    {
      waveNumber: 3,
      title: 'Executioner March',
      leadDelaySec: 36,
      spawns: [
        { enemyId: 'eternity_executioner', delaySec: 0, laneIndex: 0 },
        { enemyId: 'eternity_executioner', delaySec: 9, laneIndex: 1 },
      ],
    },
    {
      waveNumber: 4,
      title: 'Blight Convergence',
      leadDelaySec: 54,
      spawns: [
        { enemyId: 'chronosaur', delaySec: 0, laneIndex: 1 },
        { enemyId: 'chronosaur', delaySec: 10, laneIndex: 0 },
      ],
    },
    {
      waveNumber: 5,
      title: 'The Eternal Paradox',
      leadDelaySec: 72,
      isBossWave: true,
      spawns: [
        { enemyId: 'aeon_paradox', delaySec: 0, laneIndex: 0 },
      ],
    },
  ],
};
