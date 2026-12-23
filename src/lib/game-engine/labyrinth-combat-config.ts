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
    operatorPos: { x: 16.0, y: 34.0 },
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
    operatorPos: { x: 16.0, y: 34.0 },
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
    operatorPos: { x: 16.0, y: 34.0 },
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

// ── 2. Centralized Configurable Monster Stats (Placeholder HP Ready for Scaling) ──

export interface EnemyCombatConfig {
  id: string;
  /** Configurable placeholder HP — awaiting final user-supplied HP scaling */
  maxHp: number;
  /** Continuous movement speed in normalized path-progress units per second */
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
}

export const LABYRINTH_ENEMY_STATS: Record<string, EnemyCombatConfig> = {
  // Easy Tier Regulars (Placeholder HP — easily adjustable later)
  clockwork_scarab: {
    id: 'clockwork_scarab',
    maxHp: 100,
    moveSpeed: 0.032,
    bastionDamage: 5,
    attackCooldownSec: 1.8,
    heightPct: 11.2,
    shadowWidthPx: 30,
    knockbackResistance: 0.15,
    sizeClass: 'small',
  },
  sandsworn_wisp: {
    id: 'sandsworn_wisp',
    maxHp: 110,
    moveSpeed: 0.028,
    bastionDamage: 6,
    attackCooldownSec: 2.0,
    heightPct: 12.6,
    shadowWidthPx: 28,
    knockbackResistance: 0.25,
    sizeClass: 'small',
  },
  ruinbound_sentinel: {
    id: 'ruinbound_sentinel',
    maxHp: 150,
    moveSpeed: 0.021,
    bastionDamage: 8,
    attackCooldownSec: 2.2,
    heightPct: 14.4,
    shadowWidthPx: 36,
    knockbackResistance: 0.55,
    sizeClass: 'standard',
  },
  chrono_moth: {
    id: 'chrono_moth',
    maxHp: 115,
    moveSpeed: 0.030,
    bastionDamage: 6,
    attackCooldownSec: 1.9,
    heightPct: 12.8,
    shadowWidthPx: 30,
    knockbackResistance: 0.2,
    sizeClass: 'small',
  },
  // Easy Tier Final Boss (Large & Intimidating)
  aion_timekeeper: {
    id: 'aion_timekeeper',
    maxHp: 420,
    moveSpeed: 0.015,
    bastionDamage: 16,
    attackCooldownSec: 2.4,
    heightPct: 28.0,
    shadowWidthPx: 74,
    knockbackResistance: 0.9,
    sizeClass: 'boss',
  },

  // Intermediate Tier Regulars (Placeholder HP)
  epoch_warden: {
    id: 'epoch_warden',
    maxHp: 160,
    moveSpeed: 0.023,
    bastionDamage: 9,
    attackCooldownSec: 2.1,
    heightPct: 14.8,
    shadowWidthPx: 38,
    knockbackResistance: 0.55,
    sizeClass: 'standard',
  },
  riftcoil_serpent: {
    id: 'riftcoil_serpent',
    maxHp: 135,
    moveSpeed: 0.031,
    bastionDamage: 7,
    attackCooldownSec: 1.7,
    heightPct: 13.4,
    shadowWidthPx: 34,
    knockbackResistance: 0.25,
    sizeClass: 'standard',
  },
  astral_sphinx: {
    id: 'astral_sphinx',
    maxHp: 175,
    moveSpeed: 0.025,
    bastionDamage: 10,
    attackCooldownSec: 2.0,
    heightPct: 15.2,
    shadowWidthPx: 42,
    knockbackResistance: 0.5,
    sizeClass: 'elite',
  },
  paradox_golem: {
    id: 'paradox_golem',
    maxHp: 210,
    moveSpeed: 0.018,
    bastionDamage: 12,
    attackCooldownSec: 2.5,
    heightPct: 16.4,
    shadowWidthPx: 46,
    knockbackResistance: 0.75,
    sizeClass: 'elite',
  },
  // Intermediate Tier Final Boss (Large & Intimidating)
  veydrak_sovereign: {
    id: 'veydrak_sovereign',
    maxHp: 520,
    moveSpeed: 0.014,
    bastionDamage: 18,
    attackCooldownSec: 2.3,
    heightPct: 29.5,
    shadowWidthPx: 80,
    knockbackResistance: 0.92,
    sizeClass: 'boss',
  },

  // Advanced Tier Regulars (Placeholder HP)
  eternity_executioner: {
    id: 'eternity_executioner',
    maxHp: 190,
    moveSpeed: 0.024,
    bastionDamage: 11,
    attackCooldownSec: 2.0,
    heightPct: 15.6,
    shadowWidthPx: 40,
    knockbackResistance: 0.6,
    sizeClass: 'elite',
  },
  riftstalker_scourge: {
    id: 'riftstalker_scourge',
    maxHp: 160,
    moveSpeed: 0.032,
    bastionDamage: 9,
    attackCooldownSec: 1.7,
    heightPct: 14.0,
    shadowWidthPx: 36,
    knockbackResistance: 0.3,
    sizeClass: 'standard',
  },
  relic_devourer: {
    id: 'relic_devourer',
    maxHp: 185,
    moveSpeed: 0.025,
    bastionDamage: 10,
    attackCooldownSec: 1.9,
    heightPct: 14.8,
    shadowWidthPx: 38,
    knockbackResistance: 0.45,
    sizeClass: 'elite',
  },
  chronosaur: {
    id: 'chronosaur',
    maxHp: 230,
    moveSpeed: 0.021,
    bastionDamage: 13,
    attackCooldownSec: 2.3,
    heightPct: 16.8,
    shadowWidthPx: 48,
    knockbackResistance: 0.7,
    sizeClass: 'elite',
  },
  // Advanced Tier Final Boss (Massive & Intimidating)
  aeon_paradox: {
    id: 'aeon_paradox',
    maxHp: 640,
    moveSpeed: 0.013,
    bastionDamage: 22,
    attackCooldownSec: 2.2,
    heightPct: 31.0,
    shadowWidthPx: 86,
    knockbackResistance: 0.95,
    sizeClass: 'boss',
  },
};

export const DEFAULT_ENEMY_COMBAT_CONFIG: EnemyCombatConfig = {
  id: 'default',
  maxHp: 120,
  moveSpeed: 0.025,
  bastionDamage: 8,
  attackCooldownSec: 2.0,
  heightPct: 13.5,
  shadowWidthPx: 34,
  knockbackResistance: 0.3,
  sizeClass: 'standard',
};

export function getEnemyCombatConfig(enemyId: string): EnemyCombatConfig {
  return LABYRINTH_ENEMY_STATS[enemyId] || DEFAULT_ENEMY_COMBAT_CONFIG;
}

// ── 3. Centralized Cannon Damage & Bastion Config (1%–50% Dynamic HP Damage) ─

export const LABYRINTH_CANNON_CONFIG = {
  /** Bastion maximum HP (takes real damage from besieging enemies) */
  bastionMaxHp: 100,
  /**
   * Dynamic damage range as a fraction of target's maxHp (strictly within 1%–50% per hit).
   * Configurable placeholder values until final HP scaling is supplied.
   */
  directHitMinPct: 0.20,
  directHitMaxPct: 0.42,
  /** Reduced grazing damage on incorrect answers (still fires cannon & deals real 1%–50% HP damage) */
  grazingHitMinPct: 0.08,
  grazingHitMaxPct: 0.16,
  /** Aerial barrage damage range per descending shell (fraction of target maxHp) */
  aerialHitMinPct: 0.22,
  aerialHitMaxPct: 0.40,
  /** Absolute clamp guaranteeing every hit stays within 1%–50% of target maxHp */
  hardMinPct: 0.01,
  hardMaxPct: 0.50,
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
  easy: [
    {
      waveNumber: 1,
      title: 'Dusk Scouts',
      leadDelaySec: 0.4,
      spawns: [
        { enemyId: 'clockwork_scarab', delaySec: 0 },
        { enemyId: 'sandsworn_wisp', delaySec: 3.2 },
        { enemyId: 'clockwork_scarab', delaySec: 6.4 },
      ],
    },
    {
      waveNumber: 2,
      title: 'Temple Vanguard',
      leadDelaySec: 6.5,
      spawns: [
        { enemyId: 'ruinbound_sentinel', delaySec: 0 },
        { enemyId: 'chrono_moth', delaySec: 2.8 },
        { enemyId: 'sandsworn_wisp', delaySec: 5.8 },
      ],
    },
    {
      waveNumber: 3,
      title: 'Timekeeper Assault',
      leadDelaySec: 7.0,
      isBossWave: true,
      spawns: [
        { enemyId: 'clockwork_scarab', delaySec: 0 },
        { enemyId: 'ruinbound_sentinel', delaySec: 2.5 },
        { enemyId: 'aion_timekeeper', delaySec: 4.8 },
        { enemyId: 'chrono_moth', delaySec: 7.5 },
      ],
    },
  ],

  intermediate: [
    {
      waveNumber: 1,
      title: 'Stormy River Crossing',
      leadDelaySec: 0.4,
      spawns: [
        { enemyId: 'riftcoil_serpent', delaySec: 0 },
        { enemyId: 'epoch_warden', delaySec: 2.8 },
        { enemyId: 'riftcoil_serpent', delaySec: 5.6 },
      ],
    },
    {
      waveNumber: 2,
      title: 'Temporal Phalanx',
      leadDelaySec: 6.0,
      spawns: [
        { enemyId: 'astral_sphinx', delaySec: 0 },
        { enemyId: 'paradox_golem', delaySec: 3.0 },
        { enemyId: 'epoch_warden', delaySec: 6.2 },
        { enemyId: 'riftcoil_serpent', delaySec: 8.8 },
      ],
    },
    {
      waveNumber: 3,
      title: 'Sovereign Tempest',
      leadDelaySec: 7.0,
      isBossWave: true,
      spawns: [
        { enemyId: 'epoch_warden', delaySec: 0 },
        { enemyId: 'astral_sphinx', delaySec: 2.6 },
        { enemyId: 'veydrak_sovereign', delaySec: 5.0 },
        { enemyId: 'paradox_golem', delaySec: 8.2 },
      ],
    },
  ],

  advanced: [
    {
      waveNumber: 1,
      title: 'Split-Ring Incursion',
      leadDelaySec: 0.4,
      spawns: [
        { enemyId: 'riftstalker_scourge', delaySec: 0, laneIndex: 0 },
        { enemyId: 'relic_devourer', delaySec: 2.4, laneIndex: 1 },
        { enemyId: 'eternity_executioner', delaySec: 5.0, laneIndex: 0 },
        { enemyId: 'riftstalker_scourge', delaySec: 7.2, laneIndex: 1 },
      ],
    },
    {
      waveNumber: 2,
      title: 'Blight Convergence',
      leadDelaySec: 6.0,
      spawns: [
        { enemyId: 'chronosaur', delaySec: 0, laneIndex: 0 },
        { enemyId: 'eternity_executioner', delaySec: 2.5, laneIndex: 1 },
        { enemyId: 'relic_devourer', delaySec: 5.2, laneIndex: 0 },
        { enemyId: 'chronosaur', delaySec: 7.8, laneIndex: 1 },
      ],
    },
    {
      waveNumber: 3,
      title: 'The Eternal Paradox',
      leadDelaySec: 7.0,
      isBossWave: true,
      spawns: [
        { enemyId: 'riftstalker_scourge', delaySec: 0, laneIndex: 0 },
        { enemyId: 'eternity_executioner', delaySec: 2.4, laneIndex: 1 },
        { enemyId: 'aeon_paradox', delaySec: 4.8, laneIndex: 0 },
        { enemyId: 'chronosaur', delaySec: 7.6, laneIndex: 1 },
        { enemyId: 'relic_devourer', delaySec: 10.0, laneIndex: 0 },
      ],
    },
  ],
};
