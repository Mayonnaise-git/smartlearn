/**
 * Real-Time Kingdom Rush-Inspired Tower Defense Simulation Engine
 * for Realm 03: Chrono Sanctuary Labyrinth.
 *
 * Pure TypeScript simulation separated from React rendering so it can be:
 * - Stepped deterministically inside a single requestAnimationFrame loop
 * - Verified by automated headless probability & combat tests
 */

import type { GameDifficultyTier } from './types';
import {
  LABYRINTH_TIERS,
  samplePathPosition,
  type LabyrinthEnemySpec,
  type Waypoint,
} from './looping-labyrinth-bank';
import {
  LABYRINTH_CANNON_CONFIG,
  LABYRINTH_SCENE_ANCHORS,
  LABYRINTH_TIER_CANNON_CONFIG,
  LABYRINTH_WAVE_SCHEDULES,
  getEnemyCombatConfig,
  rollCannonAttackOutcome,
  type CannonAttackOutcomeType,
  type EnemyCombatConfig,
} from './labyrinth-combat-config';

export type EnemyLifecycleState = 'marching' | 'attacking_bastion' | 'dying' | 'dead';

export type OperatorAnimState =
  | 'idle'
  | 'preparing'
  | 'operating'
  | 'firing'
  | 'reloading'
  | 'hit';

export interface ActiveEnemy {
  uid: string;
  spec: LabyrinthEnemySpec;
  combat: EnemyCombatConfig;
  hp: number;
  maxHp: number;
  laneIndex: number;
  /** 0 = portal entry, 1 = bastion attack slot */
  pathProgress: number;
  /** Subtle lateral offset so simultaneous enemies form a natural crowd */
  crowdOffsetX: number;
  crowdOffsetY: number;
  /** Current world coordinates (0..100) */
  pos: Waypoint;
  state: EnemyLifecycleState;
  /** Assigned bastion gate attack slot when besieging */
  attackSlotIndex: number;
  /** Seconds remaining until next bastion swing */
  attackTimerSec: number;
  /** Visual attack lunge timer (> 0 while striking bastion) */
  attackAnimTimerSec: number;
  /** Duration of current attack animation window (for multi-frame windup -> smash) */
  attackAnimDurationSec: number;
  /** Visual hit flash timer (> 0 right after taking cannon damage) */
  hitFlashTimerSec: number;
  /** Death dissolve timer (counts down from 0.45s to 0 before removal) */
  deathTimerSec: number;
  /** Monotonic walk phase for frame-by-frame Kingdom Rush locomotion */
  walkPhase: number;
  /** Direction along path so sprites face their real travel direction */
  facingDir: 'left' | 'right';
  /** Subtle path slope angle in degrees for crawling/flying alignment */
  slopeDeg: number;
}

export interface ActiveProjectile {
  uid: string;
  mode: 'direct' | 'aerial';
  sourcePos: Waypoint;
  targetUid: string;
  /** Snapshot of target position updated while target is alive, or last known spot if killed mid-flight */
  targetPos: Waypoint;
  /** Normalized progress 0..1 */
  progress: number;
  durationSec: number;
  damage: number;
  resolved: boolean;
  /** Peak arc height in % of stage height (for aerial parabolic descent) */
  arcHeightPct: number;
}

export interface QueuedCannonShot {
  delayRemainingSec: number;
  mode: 'direct' | 'aerial';
  targetUid: string;
  damage: number;
  shotIndex: number;
  totalShots: number;
}

export interface ActiveImpactVfx {
  uid: string;
  pos: Waypoint;
  kind: 'impact' | 'aerial_impact' | 'bastion_hit' | 'muzzle_smoke';
  ageSec: number;
  durationSec: number;
}

export interface FloatingDamagePopup {
  uid: string;
  pos: Waypoint;
  amount: number;
  isCritOrAerial: boolean;
  ageSec: number;
  durationSec: number;
}

export interface PendingSpawnItem {
  waveNumber: number;
  enemyId: string;
  laneIndex: number;
  spawnAtElapsedSec: number;
}

export interface LastAttackBanner {
  outcomeType: CannonAttackOutcomeType;
  label: string;
  shotCount: number;
  triggeredByPity: boolean;
  timestampSec: number;
}

export interface LabyrinthSimState {
  tier: GameDifficultyTier;
  elapsedSec: number;
  bastionHp: number;
  bastionMaxHp: number;
  /** Wave progression */
  currentWaveNumber: number;
  totalWaves: number;
  pendingSpawns: PendingSpawnItem[];
  enemies: ActiveEnemy[];
  enemiesDefeated: number;
  totalEnemiesInRun: number;
  bossSpawned: boolean;
  bossDefeated: boolean;
  /** Cannon & Operator state */
  operatorState: OperatorAnimState;
  operatorStateTimerSec: number;
  cannonMode: 'direct' | 'aerial';
  cannonRecoilTimerSec: number;
  /** Wrong-answer Cannon Jam lockout timer (> 0 while jammed; 0 damage) */
  cannonJamTimerSec: number;
  queuedShots: QueuedCannonShot[];
  projectiles: ActiveProjectile[];
  impacts: ActiveImpactVfx[];
  damagePopups: FloatingDamagePopup[];
  screenShakeTimerSec: number;
  /** Probability & Pity state */
  consecutiveNonAerial: number;
  lastProcessedAnswerId: number;
  lastAttackBanner: LastAttackBanner | null;
  /** Telemetry counters for automated Monte Carlo verification */
  enemiesReachedBastion: number;
  bossKillElapsedSec: number | null;
  /** Exact battlefield coordinates where the final boss was last seen / defeated */
  lastBossPos: Waypoint | null;
  /** Win / Loss status */
  status: 'running' | 'victory' | 'defeat';
  /** Advanced Wave 5: God-Killing Chrono-Cannon unlocked by Professor Chrono */
  godCannonUnlocked: boolean;
  /** Advanced Wave 5: Rift Portal shattered by Demigod Aeon's teleport arrival */
  portalShattered: boolean;
  /** Advanced Wave 5: Pauses simulation to trigger the Epic Aeon Arrival sequence */
  aeonEventPending: boolean;
  /** Advanced Wave 5: True once the Epic Aeon Arrival sequence has resolved */
  aeonEventDone: boolean;
  /** Monotonic ID counter */
  nextUid: number;
}

function findEnemySpec(tier: GameDifficultyTier, enemyId: string): LabyrinthEnemySpec {
  const cfg = LABYRINTH_TIERS[tier];
  if (cfg.boss.id === enemyId) return cfg.boss;
  return cfg.enemies.find((e) => e.id === enemyId) || cfg.enemies[0];
}

/**
 * Builds the flat chronological spawn queue from the centralized wave schedule.
 * Per Balance Sheet: `leadDelaySec` is measured from the start of the difficulty,
 * and `delaySec` is measured from the start of that wave.
 */
function buildPendingSpawns(tier: GameDifficultyTier): PendingSpawnItem[] {
  const schedule = LABYRINTH_WAVE_SCHEDULES[tier];
  const anchors = LABYRINTH_SCENE_ANCHORS[tier];
  const items: PendingSpawnItem[] = [];

  for (const wave of schedule) {
    wave.spawns.forEach((entry, idx) => {
      const lane =
        typeof entry.laneIndex === 'number'
          ? entry.laneIndex % anchors.paths.length
          : idx % anchors.paths.length;
      items.push({
        waveNumber: wave.waveNumber,
        enemyId: entry.enemyId,
        laneIndex: lane,
        spawnAtElapsedSec: wave.leadDelaySec + entry.delaySec,
      });
    });
  }

  return items.sort((a, b) => a.spawnAtElapsedSec - b.spawnAtElapsedSec);
}

export function createLabyrinthSimState(tier: GameDifficultyTier): LabyrinthSimState {
  const pendingSpawns = buildPendingSpawns(tier);
  const totalWaves = LABYRINTH_WAVE_SCHEDULES[tier].length;
  const tierCannon = LABYRINTH_TIER_CANNON_CONFIG[tier];
  return {
    tier,
    elapsedSec: 0,
    bastionHp: tierCannon.bastionMaxHp,
    bastionMaxHp: tierCannon.bastionMaxHp,
    currentWaveNumber: 1,
    totalWaves,
    pendingSpawns,
    enemies: [],
    enemiesDefeated: 0,
    totalEnemiesInRun: pendingSpawns.length,
    bossSpawned: false,
    bossDefeated: false,
    operatorState: 'idle',
    operatorStateTimerSec: 0,
    cannonMode: 'direct',
    cannonRecoilTimerSec: 0,
    cannonJamTimerSec: 0,
    queuedShots: [],
    projectiles: [],
    impacts: [],
    damagePopups: [],
    screenShakeTimerSec: 0,
    consecutiveNonAerial: 0,
    lastProcessedAnswerId: -1,
    lastAttackBanner: null,
    enemiesReachedBastion: 0,
    bossKillElapsedSec: null,
    lastBossPos: null,
    status: 'running',
    godCannonUnlocked: false,
    portalShattered: false,
    aeonEventPending: false,
    aeonEventDone: false,
    nextUid: 1,
  };
}

/**
 * Resolves the Advanced Tier Wave 5 Epic Aeon Arrival Event:
 * - Professor Chrono wipes remaining regular monsters & upgrades the cannon into the God-Killing Cannon
 * - Aeon transforms into his large Demigod Form and teleports onto the spawn pad, shattering the Portal
 */
export function resolveAeonArrivalEvent(state: LabyrinthSimState): void {
  if (state.aeonEventDone) return;
  const anchors = LABYRINTH_SCENE_ANCHORS[state.tier];

  // Clear any remaining regular monsters (credited cleanly)
  for (const enemy of state.enemies) {
    if (!enemy.spec.isBoss && enemy.state !== 'dead' && enemy.state !== 'dying') {
      enemy.hp = 0;
      enemy.state = 'dying';
      enemy.deathTimerSec = 0.25;
      state.enemiesDefeated++;
    }
  }

  state.godCannonUnlocked = true;
  state.portalShattered = true;
  state.aeonEventPending = false;
  state.aeonEventDone = true;
  state.screenShakeTimerSec = 0.4;

  // Pop Aeon Paradox from pendingSpawns and spawn his large Demigod Form at the shattered portal!
  const idx = state.pendingSpawns.findIndex((p) => p.enemyId === 'aeon_paradox');
  const spawnItem = idx >= 0 ? state.pendingSpawns.splice(idx, 1)[0] : null;
  const lane = spawnItem ? spawnItem.laneIndex : 0;
  const spec = findEnemySpec(state.tier, 'aeon_paradox');
  const combat = getEnemyCombatConfig('aeon_paradox');
  const path = anchors.paths[lane % anchors.paths.length];
  const startPos = samplePathPosition(path, 0);

  state.currentWaveNumber = Math.max(state.currentWaveNumber, state.totalWaves);
  state.bossSpawned = true;

  state.enemies.push({
    uid: `enemy_${state.nextUid++}`,
    spec,
    combat,
    hp: combat.maxHp,
    maxHp: combat.maxHp,
    laneIndex: lane,
    pathProgress: 0,
    crowdOffsetX: 0,
    crowdOffsetY: 0,
    pos: { x: startPos.x, y: startPos.y },
    state: 'marching',
    attackSlotIndex: 0,
    attackTimerSec: 0.4,
    attackAnimTimerSec: 0,
    attackAnimDurationSec: 0.62,
    hitFlashTimerSec: 0,
    deathTimerSec: 0.45,
    walkPhase: 0,
    facingDir: 'left',
    slopeDeg: 0,
  });

  state.impacts.push({
    uid: `vfx_${state.nextUid++}`,
    pos: { ...anchors.portalPos },
    kind: 'aerial_impact',
    ageSec: 0,
    durationSec: 0.75,
  });
}

/**
 * Flat per-projectile damage rolled independently within the tier's configured min/max range.
 * Bosses use their configured HP directly (`bossDamageMultiplier = 1.0`).
 */
export function calculateFlatCannonDamage(
  tier: GameDifficultyTier,
  mode: 'direct' | 'aerial',
  isBoss: boolean,
  rng: () => number = Math.random,
  godCannonUnlocked = false
): number {
  const cfg = LABYRINTH_TIER_CANNON_CONFIG[tier];
  const minDmg = mode === 'aerial' ? cfg.aerialHitMin : cfg.directHitMin;
  const maxDmg = mode === 'aerial' ? cfg.aerialHitMax : cfg.directHitMax;
  const raw = minDmg + rng() * (maxDmg - minDmg);
  const godMult = godCannonUnlocked ? 1.35 : 1.0;
  const scaled = (isBoss ? raw * cfg.bossDamageMultiplier : raw) * godMult;
  return Math.max(1, Math.round(scaled));
}

/**
 * Returns whether an enemy is currently alive and visible inside the battlefield bounds.
 */
export function isEnemyValidTarget(enemy: ActiveEnemy): boolean {
  if (enemy.state === 'dying' || enemy.state === 'dead' || enemy.hp <= 0) return false;
  return (
    enemy.pos.x >= 0 &&
    enemy.pos.x <= 100 &&
    enemy.pos.y >= 0 &&
    enemy.pos.y <= 100
  );
}

/**
 * Prioritizes valid visible targets:
 * 1. Closest to the bastion (highest pathProgress / attacking_bastion)
 * 2. Highest immediate threat (attacking_bastion > boss > remaining HP)
 * 3. Other valid visible enemies
 */
export function getPrioritizedVisibleEnemies(enemies: ActiveEnemy[]): ActiveEnemy[] {
  return enemies
    .filter(isEnemyValidTarget)
    .sort((a, b) => {
      const aAttacking = a.state === 'attacking_bastion' ? 1 : 0;
      const bAttacking = b.state === 'attacking_bastion' ? 1 : 0;
      if (aAttacking !== bAttacking) return bAttacking - aAttacking;

      const progDiff = b.pathProgress - a.pathProgress;
      if (Math.abs(progDiff) > 0.04) return progDiff;

      const aBoss = a.spec.isBoss ? 1 : 0;
      const bBoss = b.spec.isBoss ? 1 : 0;
      if (aBoss !== bBoss) return bBoss - aBoss;

      return b.hp - a.hp;
    });
}

/**
 * Selects up to `maxTargets` distinct visible enemies for the Special Aerial Multi-Target Barrage.
 * Never creates fake targets when fewer enemies are visible.
 */
export function selectAerialTargets(
  enemies: ActiveEnemy[],
  maxTargets: number = LABYRINTH_CANNON_CONFIG.aerialMaxTargets
): ActiveEnemy[] {
  const sorted = getPrioritizedVisibleEnemies(enemies);
  return sorted.slice(0, Math.min(maxTargets, sorted.length));
}

/**
 * Computes the mathematical world position of a projectile at `progress` in [0, 1].
 * - 'direct': straight high-velocity cannon trajectory with slight ballistic lift
 * - 'aerial': steep upward launch into the sky, curving high above the map, then plunging down
 */
export function sampleProjectilePosition(proj: ActiveProjectile): {
  x: number;
  y: number;
  angleDeg: number;
} {
  const t = Math.max(0, Math.min(1, proj.progress));
  const sx = proj.sourcePos.x;
  const sy = proj.sourcePos.y;
  const tx = proj.targetPos.x;
  const ty = proj.targetPos.y;

  if (proj.mode === 'aerial') {
    // Quadratic Bezier with high aerial apex above the battlefield
    const cx = sx + (tx - sx) * 0.42;
    const cy = Math.min(sy, ty) - proj.arcHeightPct;
    const inv = 1 - t;
    const x = inv * inv * sx + 2 * inv * t * cx + t * t * tx;
    const y = inv * inv * sy + 2 * inv * t * cy + t * t * ty;

    // Derivative for true velocity tangent angle
    const dx = 2 * inv * (cx - sx) + 2 * t * (tx - cx);
    const dy = 2 * inv * (cy - sy) + 2 * t * (ty - cy);
    return { x, y, angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI };
  }

  // Direct cannonbolt with subtle ballistic arc
  const lift = Math.sin(Math.PI * t) * 3.5;
  const x = sx + (tx - sx) * t;
  const y = sy + (ty - sy) * t - lift;
  const dx = tx - sx;
  const dy = ty - sy - Math.cos(Math.PI * t) * Math.PI * 3.5;
  return { x, y, angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/**
 * Triggers ONE cannon attack sequence from a confirmed player answer.
 * - Guards against duplicate firing via `answerSeqId`.
 * - WRONG ANSWER: 0 damage, starts `wrongAnswerJamSec` cooldown (does NOT fire or alter pity).
 * - CORRECT ANSWER: Rolls the balanced probability distribution with soft pity and queues
 *   distinct staggered flat-damage shots (1–5 direct shots OR aerial multi-target barrage).
 */
export function triggerAnswerCannonAttack(
  state: LabyrinthSimState,
  isCorrectAnswer: boolean,
  answerSeqId: number,
  rng: () => number = Math.random
): {
  triggered: boolean;
  jammed?: boolean;
  jamDurationSec?: number;
  outcomeType?: CannonAttackOutcomeType;
  label?: string;
  shotCount?: number;
  triggeredByPity?: boolean;
} {
  if (state.status !== 'running') return { triggered: false };
  // Prevent duplicate firing from repeated input events for the same answer
  if (answerSeqId === state.lastProcessedAnswerId) return { triggered: false };
  state.lastProcessedAnswerId = answerSeqId;

  const tierCfg = LABYRINTH_TIER_CANNON_CONFIG[state.tier];

  // Wrong answer -> ZERO damage + Cannon Jam cooldown while enemies keep marching!
  if (!isCorrectAnswer) {
    state.cannonJamTimerSec = tierCfg.wrongAnswerJamSec;
    state.operatorState = 'hit';
    state.operatorStateTimerSec = 0.55;
    state.screenShakeTimerSec = 0.16;
    return {
      triggered: false,
      jammed: true,
      jamDurationSec: tierCfg.wrongAnswerJamSec,
      shotCount: 0,
    };
  }

  const roll = rollCannonAttackOutcome(state.consecutiveNonAerial, rng);
  state.consecutiveNonAerial = roll.nextConsecutiveNonAerial;
  state.cannonMode = roll.outcome.mode;

  const visibleTargets = getPrioritizedVisibleEnemies(state.enemies);
  state.lastAttackBanner = {
    outcomeType: roll.outcome.type,
    label: roll.outcome.label,
    shotCount: roll.outcome.shotCount,
    triggeredByPity: roll.triggeredByPity,
    timestampSec: state.elapsedSec,
  };

  // Operator prepares & operates the cannon immediately
  state.operatorState = 'operating';
  state.operatorStateTimerSec = 0.25 + roll.outcome.shotCount * LABYRINTH_CANNON_CONFIG.shotIntervalSec;

  if (visibleTargets.length === 0) {
    return {
      triggered: true,
      outcomeType: roll.outcome.type,
      label: roll.outcome.label,
      shotCount: 0,
      triggeredByPity: roll.triggeredByPity,
    };
  }

  if (roll.outcome.mode === 'aerial') {
    const aerialTargets = selectAerialTargets(
      state.enemies,
      LABYRINTH_CANNON_CONFIG.aerialMaxTargets
    );
    aerialTargets.forEach((target, idx) => {
      const dmg = calculateFlatCannonDamage(
        state.tier,
        'aerial',
        Boolean(target.spec.isBoss),
        rng,
        state.godCannonUnlocked
      );
      state.queuedShots.push({
        delayRemainingSec: idx * 0.14,
        mode: 'aerial',
        targetUid: target.uid,
        damage: dmg,
        shotIndex: idx,
        totalShots: aerialTargets.length,
      });
    });
    return {
      triggered: true,
      outcomeType: roll.outcome.type,
      label: roll.outcome.label,
      shotCount: aerialTargets.length,
      triggeredByPity: roll.triggeredByPity,
    };
  }

  // Direct multi-shot (1 to 5 distinct projectiles with independent flat damage rolls)
  for (let i = 0; i < roll.outcome.shotCount; i++) {
    const target = visibleTargets[i % visibleTargets.length];
    const dmg = calculateFlatCannonDamage(
      state.tier,
      'direct',
      Boolean(target.spec.isBoss),
      rng,
      state.godCannonUnlocked
    );
    state.queuedShots.push({
      delayRemainingSec: i * LABYRINTH_CANNON_CONFIG.shotIntervalSec,
      mode: 'direct',
      targetUid: target.uid,
      damage: dmg,
      shotIndex: i,
      totalShots: roll.outcome.shotCount,
    });
  }

  return {
    triggered: true,
    outcomeType: roll.outcome.type,
    label: roll.outcome.label,
    shotCount: roll.outcome.shotCount,
    triggeredByPity: roll.triggeredByPity,
  };
}

export interface SimulationStepEvents {
  shotsFired: number;
  aerialShotsFired: number;
  enemiesHit: number;
  enemiesKilled: number;
  bastionHits: number;
  bossEntered: boolean;
}

/**
 * Advances the entire Kingdom Rush-style real-time simulation by `dtSec`.
 * Mutates `state` in place for zero-GC-churn 60 FPS performance and returns frame events for SFX.
 */
export function stepLabyrinthSimulation(
  state: LabyrinthSimState,
  dtSec: number
): SimulationStepEvents {
  const events: SimulationStepEvents = {
    shotsFired: 0,
    aerialShotsFired: 0,
    enemiesHit: 0,
    enemiesKilled: 0,
    bastionHits: 0,
    bossEntered: false,
  };

  if (state.status !== 'running') return events;
  const dt = Math.min(0.1, Math.max(0, dtSec));
  state.elapsedSec += dt;

  const anchors = LABYRINTH_SCENE_ANCHORS[state.tier];

  // 1. Continuous Wave Spawning (never pauses for unanswered questions!)
  while (
    state.pendingSpawns.length > 0 &&
    state.pendingSpawns[0].spawnAtElapsedSec <= state.elapsedSec
  ) {
    // Advanced Wave 5: Pause right before Aeon Paradox spawns so the Beacon -> Galactic Descent -> God-Killing Cannon sequence plays!
    if (
      state.tier === 'advanced' &&
      !state.aeonEventDone &&
      state.pendingSpawns[0].enemyId === 'aeon_paradox'
    ) {
      state.aeonEventPending = true;
      state.currentWaveNumber = Math.max(state.currentWaveNumber, state.totalWaves);
      break;
    }

    const next = state.pendingSpawns.shift()!;
    const spec = findEnemySpec(state.tier, next.enemyId);
    const combat = getEnemyCombatConfig(next.enemyId);
    const path = anchors.paths[next.laneIndex % anchors.paths.length];
    const startPos = samplePathPosition(path, 0);

    // Deterministic slight crowd dispersion so enemies don't stack identically
    const spreadIdx = state.nextUid;
    const crowdOffsetX = spec.isBoss ? 0 : ((spreadIdx % 3) - 1) * 1.15;
    const crowdOffsetY = spec.isBoss ? 0 : (((spreadIdx * 2) % 3) - 1) * 1.0;

    state.currentWaveNumber = Math.max(state.currentWaveNumber, next.waveNumber);
    if (spec.isBoss) {
      state.bossSpawned = true;
      events.bossEntered = true;
    }

    state.enemies.push({
      uid: `enemy_${state.nextUid++}`,
      spec,
      combat,
      hp: combat.maxHp,
      maxHp: combat.maxHp,
      laneIndex: next.laneIndex,
      pathProgress: 0,
      crowdOffsetX,
      crowdOffsetY,
      pos: { x: startPos.x + crowdOffsetX, y: startPos.y + crowdOffsetY },
      state: 'marching',
      attackSlotIndex: (state.nextUid - 1) % anchors.gateAttackSlots.length,
      attackTimerSec: 0.4,
      attackAnimTimerSec: 0,
      attackAnimDurationSec: spec.isBoss ? 0.62 : 0.36,
      hitFlashTimerSec: 0,
      deathTimerSec: 0.45,
      walkPhase: (spreadIdx % 7) * 0.9,
      facingDir: 'left',
      slopeDeg: 0,
    });
  }

  // 2. Process Staggered Queued Cannon Shots -> Spawn Real Projectiles
  const remainingQueue: QueuedCannonShot[] = [];
  for (const shot of state.queuedShots) {
    shot.delayRemainingSec -= dt;
    if (shot.delayRemainingSec <= 0) {
      // Re-verify target is still alive; if it died before this staggered shot fired, re-acquire nearest valid target
      let target = state.enemies.find((e) => e.uid === shot.targetUid && isEnemyValidTarget(e));
      if (!target) {
        const fallbackTargets = getPrioritizedVisibleEnemies(state.enemies);
        target = fallbackTargets[0];
      }

      if (target) {
        const sourcePos =
          shot.mode === 'aerial' ? { ...anchors.aerialMuzzlePos } : { ...anchors.muzzlePos };
        state.projectiles.push({
          uid: `proj_${state.nextUid++}`,
          mode: shot.mode,
          sourcePos,
          targetUid: target.uid,
          targetPos: { x: target.pos.x, y: target.pos.y - target.combat.heightPct * 0.35 },
          progress: 0,
          durationSec:
            shot.mode === 'aerial'
              ? LABYRINTH_CANNON_CONFIG.aerialProjectileDurationSec
              : LABYRINTH_CANNON_CONFIG.directProjectileDurationSec,
          damage: shot.damage,
          resolved: false,
          arcHeightPct: shot.mode === 'aerial' ? 38 + (shot.shotIndex % 3) * 5 : 0,
        });

        state.cannonMode = shot.mode;
        state.cannonRecoilTimerSec = 0.16;
        state.operatorState = 'firing';
        state.operatorStateTimerSec = 0.24;

        state.impacts.push({
          uid: `vfx_${state.nextUid++}`,
          pos: { ...sourcePos },
          kind: 'muzzle_smoke',
          ageSec: 0,
          durationSec: 0.32,
        });

        events.shotsFired++;
        if (shot.mode === 'aerial') events.aerialShotsFired++;
      }
    } else {
      remainingQueue.push(shot);
    }
  }
  state.queuedShots = remainingQueue;

  // 3. Continuous Enemy Movement, Crowd Progression & Bastion Attacks
  for (const enemy of state.enemies) {
    if (enemy.spec.isBoss) {
      state.lastBossPos = { x: enemy.pos.x, y: enemy.pos.y };
    }
    if (enemy.hitFlashTimerSec > 0) {
      enemy.hitFlashTimerSec = Math.max(0, enemy.hitFlashTimerSec - dt);
    }
    if (enemy.attackAnimTimerSec > 0) {
      enemy.attackAnimTimerSec = Math.max(0, enemy.attackAnimTimerSec - dt);
    }

    if (enemy.state === 'dying') {
      enemy.deathTimerSec -= dt;
      if (enemy.deathTimerSec <= 0) {
        enemy.state = 'dead';
      }
      continue;
    }

    if (enemy.state === 'marching') {
      const prevX = enemy.pos.x;
      const prevY = enemy.pos.y;
      enemy.pathProgress = Math.min(1, enemy.pathProgress + enemy.combat.moveSpeed * dt);

      // Locomotion-specific cadence matching body physics
      const cadence =
        enemy.combat.locomotion === 'crawl'
          ? 12.5
          : enemy.combat.locomotion === 'fly'
            ? 11.0
            : enemy.combat.locomotion === 'float'
              ? 6.0
              : enemy.combat.locomotion === 'titan'
                ? 4.6
                : 7.4;
      enemy.walkPhase += dt * cadence;

      const path = anchors.paths[enemy.laneIndex % anchors.paths.length];
      const basePos = samplePathPosition(path, enemy.pathProgress);
      enemy.pos = {
        x: basePos.x + enemy.crowdOffsetX,
        y: basePos.y + enemy.crowdOffsetY,
      };

      const dx = enemy.pos.x - prevX;
      const dy = enemy.pos.y - prevY;
      if (Math.abs(dx) > 0.004) {
        enemy.facingDir = dx > 0 ? 'right' : 'left';
      }
      if (Math.abs(dx) + Math.abs(dy) > 0.004) {
        const rawSlope = (Math.atan2(dy, Math.abs(dx) + 0.001) * 180) / Math.PI;
        enemy.slopeDeg = Math.max(-14, Math.min(14, rawSlope * 0.35));
      }

      if (enemy.pathProgress >= 1) {
        enemy.state = 'attacking_bastion';
        enemy.facingDir = 'left';
        enemy.slopeDeg = 0;
        state.enemiesReachedBastion++;
        const slot = anchors.gateAttackSlots[enemy.attackSlotIndex % anchors.gateAttackSlots.length];
        enemy.pos = { x: slot.x, y: slot.y };
        enemy.attackTimerSec = 0.35;
      }
    } else if (enemy.state === 'attacking_bastion') {
      // Keep flyers & floaters flapping/hovering smoothly while besieging the Bastion!
      if (enemy.combat.locomotion === 'fly') {
        enemy.walkPhase += dt * 10.5;
      } else if (enemy.combat.locomotion === 'float') {
        enemy.walkPhase += dt * 5.5;
      }
      enemy.attackTimerSec -= dt;
      if (enemy.attackTimerSec <= 0) {
        enemy.attackTimerSec = enemy.combat.attackCooldownSec;
        enemy.attackAnimDurationSec = enemy.spec.isBoss ? 0.62 : 0.38;
        enemy.attackAnimTimerSec = enemy.attackAnimDurationSec;

        // Deal REAL damage to the Bastion
        state.bastionHp = Math.max(0, state.bastionHp - enemy.combat.bastionDamage);
        state.screenShakeTimerSec = 0.28;
        state.operatorState = 'hit';
        state.operatorStateTimerSec = 0.4;
        events.bastionHits++;

        state.impacts.push({
          uid: `vfx_${state.nextUid++}`,
          pos: { x: anchors.structures.gateway.x + 1, y: anchors.structures.gateway.y },
          kind: 'bastion_hit',
          ageSec: 0,
          durationSec: 0.42,
        });

        if (state.bastionHp <= 0) {
          state.status = 'defeat';
        }
      }
    }
  }

  // 4. Advance Real Projectiles & Resolve Impact Collisions
  for (const proj of state.projectiles) {
    if (proj.resolved) continue;

    // Track moving live target consistently while projectile is in flight
    const liveTarget = state.enemies.find(
      (e) => e.uid === proj.targetUid && e.state !== 'dying' && e.state !== 'dead' && e.hp > 0
    );
    if (liveTarget) {
      proj.targetPos = {
        x: liveTarget.pos.x,
        y: liveTarget.pos.y - liveTarget.combat.heightPct * 0.35,
      };
    }

    proj.progress = Math.min(1, proj.progress + dt / Math.max(0.05, proj.durationSec));

    if (proj.progress >= 1 && !proj.resolved) {
      proj.resolved = true;

      // Verify enemy still exists, is alive, and projectile hasn't already resolved
      if (liveTarget && liveTarget.hp > 0 && liveTarget.state !== 'dying' && liveTarget.state !== 'dead') {
        const appliedDamage = Math.min(liveTarget.hp, proj.damage);
        liveTarget.hp = Math.max(0, liveTarget.hp - appliedDamage);
        liveTarget.hitFlashTimerSec = 0.22;
        events.enemiesHit++;

        // Slight grounded knockback for marching non-boss enemies
        if (liveTarget.state === 'marching' && liveTarget.combat.knockbackResistance < 1) {
          const kb =
            LABYRINTH_CANNON_CONFIG.baseKnockbackProgress *
            (1 - liveTarget.combat.knockbackResistance);
          liveTarget.pathProgress = Math.max(0, liveTarget.pathProgress - kb);
        }

        state.impacts.push({
          uid: `vfx_${state.nextUid++}`,
          pos: { ...proj.targetPos },
          kind: proj.mode === 'aerial' ? 'aerial_impact' : 'impact',
          ageSec: 0,
          durationSec: proj.mode === 'aerial' ? 0.52 : 0.38,
        });

        state.damagePopups.push({
          uid: `dmg_${state.nextUid++}`,
          pos: { x: proj.targetPos.x, y: proj.targetPos.y - 3 },
          amount: appliedDamage,
          isCritOrAerial: proj.mode === 'aerial',
          ageSec: 0,
          durationSec: 0.85,
        });

        // Enemy dies ONLY when actual HP reaches zero
        if (liveTarget.hp <= 0) {
          liveTarget.state = 'dying';
          liveTarget.deathTimerSec = 0.45;
          state.enemiesDefeated++;
          events.enemiesKilled++;
          if (liveTarget.spec.isBoss) {
            state.bossDefeated = true;
            state.bossKillElapsedSec = state.elapsedSec;
          }
        }
      }
    }
  }

  // Prune resolved projectiles & dead enemies
  state.projectiles = state.projectiles.filter((p) => !p.resolved);
  state.enemies = state.enemies.filter((e) => e.state !== 'dead');

  // 5. Update Timers & VFX Lifetimes
  if (state.cannonRecoilTimerSec > 0) {
    state.cannonRecoilTimerSec = Math.max(0, state.cannonRecoilTimerSec - dt);
  }
  if (state.cannonJamTimerSec > 0) {
    state.cannonJamTimerSec = Math.max(0, state.cannonJamTimerSec - dt);
  }
  if (state.screenShakeTimerSec > 0) {
    state.screenShakeTimerSec = Math.max(0, state.screenShakeTimerSec - dt);
  }
  if (state.operatorStateTimerSec > 0) {
    state.operatorStateTimerSec = Math.max(0, state.operatorStateTimerSec - dt);
    if (state.operatorStateTimerSec <= 0) {
      if (state.operatorState === 'firing' && state.queuedShots.length === 0) {
        state.operatorState = 'reloading';
        state.operatorStateTimerSec = 0.45;
      } else {
        state.operatorState = 'idle';
      }
    }
  }

  state.impacts = state.impacts
    .map((v) => ({ ...v, ageSec: v.ageSec + dt }))
    .filter((v) => v.ageSec < v.durationSec);

  state.damagePopups = state.damagePopups
    .map((p) => ({ ...p, ageSec: p.ageSec + dt }))
    .filter((p) => p.ageSec < p.durationSec);

  // 6. Check Victory Condition (all scheduled enemies spawned & every enemy dead while bastion stands)
  if (
    state.status === 'running' &&
    state.bastionHp > 0 &&
    state.pendingSpawns.length === 0 &&
    state.enemies.length === 0
  ) {
    state.status = 'victory';
  }

  return events;
}
