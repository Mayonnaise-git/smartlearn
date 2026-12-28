/**
 * Syntax Valley — Authoritative Delta-Time 2D Physics, AABB Combat Hit-Detection,
 * Velocity-Driven World Camera, Event-Driven Encounter Transitions,
 * Monster AI & Independent Bandit Emotion Engine.
 *
 * - Single source of truth for hero/enemy ground positions, velocity, gravity & collisions.
 * - Real 2D AABB sword hitbox vs. enemy hurtbox intersection during active attack frames.
 * - Authoritative monster HP: damage ONLY applies when hitbox & hurtbox actually overlap,
 *   with single-hit locking, proper hit-reaction/knockback, and full death -> completion flow.
 * - Velocity-driven continuous world scrolling (`worldScrollX`) for natural parallax sync.
 * - Independent per-bandit AI states, emotions, pacing, witness reactions, and staggered
 *   knockback / panic behaviors (never synchronized clones).
 */

import {
  ENTITY_PHYSICS_PROFILES,
  WORLD_GRAVITY,
  stepCriticallyDampedSpring,
  stepDampedCameraShake,
  type CameraShakeState,
} from './global-physics';
import { pixelSfx } from './pixel-sfx';

export type HeroAnimState =
  | 'IDLE'
  | 'CASUAL'
  | 'WALK'
  | 'RUN'
  | 'JUMP_PREPARATION'
  | 'JUMP_ANTICIPATION'
  | 'JUMP'
  | 'FALL'
  | 'LAND'
  | 'RECOVERY'
  | 'TURN'
  | 'SWING'
  | 'JUMP_ATTACK'
  | 'ATTACK_IMPACT'
  | 'QUICK_SLICE'
  | 'COMBO'
  | 'HURT'
  | 'KNOCKBACK'
  | 'SHOCKED'
  | 'CHEER'
  | 'DANCE'
  | 'INTERACT'
  | 'PICKUP'
  | 'USE_ITEM';

export type AttackPhase =
  | 'none'
  | 'anticipation'
  | 'windup'
  | 'active'
  | 'follow_through'
  | 'recovery';

export type EnemyAiState =
  | 'IDLE'
  | 'PATROL'
  | 'OBSERVE'
  | 'APPROACHING'
  | 'PREPARE_ATTACK'
  | 'ATTACK'
  | 'ATTACKING'
  | 'RECOVER'
  | 'HURT'
  | 'HIT_REACTION'
  | 'KNOCKBACK'
  | 'STAGGER'
  | 'STUNNED'
  | 'DYING'
  | 'DEFEATED'
  | 'DEAD';

export type EncounterState =
  | 'ACTIVE'
  | 'ENEMY_DEFEATED'
  | 'COMPLETION'
  | 'TRANSITIONING'
  | 'NEXT_ENCOUNTER';

export type BanditAiState =
  | 'IDLE'
  | 'PATROL'
  | 'OBSERVE'
  | 'ALERT'
  | 'APPROACH'
  | 'DEFEND'
  | 'RETREAT'
  | 'STAGGER'
  | 'HURT'
  | 'DEFEATED';

export type BanditEmotion =
  | 'CALM'
  | 'ALERT'
  | 'SUSPICIOUS'
  | 'SURPRISED'
  | 'AFRAID'
  | 'ANGRY'
  | 'AGGRESSIVE'
  | 'INJURED'
  | 'STUNNED'
  | 'RETREATING'
  | 'DEFEATED';

export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface BanditAgentSnapshot {
  id: 0 | 1 | 2;
  aiState: BanditAiState;
  emotion: BanditEmotion;
  offsetX: number;
  y: number;
  facing: 1 | -1;
  slashed: boolean;
  scared: boolean;
  bark: string | null;
  opacity: number;
  tiltDeg: number;
}

export interface PixelParticle {
  id: number;
  x: number;
  y: number; // height above bridge deck
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface StagePhysicsSnapshot {
  // Hero physical state (logical 0..1000 width, y >= 0 above stone bridge deck)
  heroX: number;
  heroY: number;
  heroVx: number;
  heroVy: number;
  heroFacing: 1 | -1;
  heroState: HeroAnimState;
  heroStateTime: number;
  heroAnimFrame: number;
  heroAttackPhase: AttackPhase;
  heroSquashX: number;
  heroSquashY: number;
  heroTiltDeg: number;
  heroGrounded: boolean;

  // Authoritative Enemy / NPC physical & combat state
  enemyX: number;
  enemyY: number;
  enemyVx: number;
  enemyVy: number;
  enemyFacing: 1 | -1;
  enemyHp: number;
  enemyMaxHp: number;
  enemyAiState: EnemyAiState;
  enemyScaleX: number;
  enemyScaleY: number;
  enemyTiltDeg: number;
  enemyOpacity: number;
  enemyHitFlash: boolean;

  // Encounter lifecycle state
  encounterState: EncounterState;

  // 3 Independent Bandit AI Agents
  bandits: [BanditAgentSnapshot, BanditAgentSnapshot, BanditAgentSnapshot];

  // Camera, Velocity-Driven World Scroll & Juice
  cameraOffsetX: number;
  worldScrollX: number;
  worldScrollVx: number;
  shakeX: number;
  shakeY: number;
  hitStopTimer: number;
  scrollSpeed: number;

  // Lightweight pixel dust & combat spark particles
  particles: PixelParticle[];
}

export const STAGE_LOGICAL_WIDTH = 1000;
export const HERO_HOME_X = 155;
export const ENEMY_HOME_X = 810;
export const HERO_COLLISION_HALF_W = 34;
export const ENEMY_COLLISION_HALF_W = 46;
export const ENEMY_HURTBOX_HEIGHT = 115;

const HERO_PROFILE = ENTITY_PHYSICS_PROFILES.hero_student;
const GRAVITY = WORLD_GRAVITY;
const MAX_WALK_SPEED = HERO_PROFILE.maxWalkSpeed;
const MAX_RUN_SPEED = HERO_PROFILE.maxRunSpeed;
const GROUND_ACCEL = HERO_PROFILE.groundAccel;
const GROUND_FRICTION = HERO_PROFILE.groundFriction;
const JUMP_IMPULSE = HERO_PROFILE.jumpImpulse;
const JUMP_ATTACK_LAUNCH_VY = 545;
const DEATH_ANIM_DURATION = 0.65;
const TRANSITION_RUN_SCROLL_SPEED = 225; // Natural RPG running pace (~22.5% of stage width/sec)

const STATE_PRIORITY: Record<HeroAnimState, number> = {
  IDLE: 0,
  CASUAL: 0,
  WALK: 1,
  TURN: 2,
  RUN: 2,
  JUMP_PREPARATION: 4,
  JUMP_ANTICIPATION: 3,
  JUMP: 3,
  FALL: 3,
  LAND: 3,
  RECOVERY: 3,
  INTERACT: 4,
  PICKUP: 4,
  USE_ITEM: 4,
  CHEER: 4,
  DANCE: 4,
  SWING: 5,
  QUICK_SLICE: 5,
  JUMP_ATTACK: 5,
  ATTACK_IMPACT: 5,
  COMBO: 5,
  HURT: 6,
  KNOCKBACK: 6,
  SHOCKED: 6,
};

export function aabbIntersects(a: AABB, b: AABB): boolean {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
}

export function computeEnemyHurtbox(enemyX: number, enemyY: number): AABB {
  return {
    minX: enemyX - ENEMY_COLLISION_HALF_W,
    maxX: enemyX + ENEMY_COLLISION_HALF_W,
    minY: Math.max(0, enemyY),
    maxY: Math.max(0, enemyY) + ENEMY_HURTBOX_HEIGHT,
  };
}

export function computeSwordHitbox(
  heroX: number,
  heroY: number,
  facing: 1 | -1,
  state: HeroAnimState,
  phase: AttackPhase
): AABB | null {
  if (phase !== 'active') return null;
  if (
    state !== 'SWING' &&
    state !== 'QUICK_SLICE' &&
    state !== 'JUMP_ATTACK' &&
    state !== 'ATTACK_IMPACT' &&
    state !== 'COMBO'
  ) {
    return null;
  }

  const reachFront = state === 'JUMP_ATTACK' ? 116 : state === 'QUICK_SLICE' ? 108 : 104;
  const reachBack = 10;
  const minX = facing === 1 ? heroX + reachBack : heroX - reachFront;
  const maxX = facing === 1 ? heroX + reachFront : heroX - reachBack;

  // Jump attack cleaves downward/diagonally from hero's airborne height down toward the enemy
  const minY = state === 'JUMP_ATTACK' ? Math.max(0, heroY - 56) : Math.max(0, heroY);
  const maxY = state === 'JUMP_ATTACK' ? heroY + 96 : heroY + 86;

  return { minX, maxX, minY, maxY };
}

export function getAttackPhase(state: HeroAnimState, stateTime: number, duration: number): AttackPhase {
  if (
    state !== 'SWING' &&
    state !== 'QUICK_SLICE' &&
    state !== 'JUMP_ATTACK' &&
    state !== 'ATTACK_IMPACT' &&
    state !== 'COMBO'
  ) {
    return 'none';
  }
  const p = Math.min(1, Math.max(0, stateTime / Math.max(0.01, duration)));
  if (state === 'JUMP_ATTACK') {
    if (p < 0.14) return 'anticipation';
    if (p < 0.24) return 'windup';
    if (p < 0.72) return 'active';
    if (p < 0.88) return 'follow_through';
    return 'recovery';
  }
  if (p < 0.16) return 'anticipation';
  if (p < 0.34) return 'windup';
  if (p < 0.66) return 'active';
  if (p < 0.84) return 'follow_through';
  return 'recovery';
}

interface PendingAction {
  kind: 'engage_attack' | 'engage_help' | 'walk_off' | 'enter_stage';
  targetX: number;
  attackStyle?: 'SWING' | 'JUMP_ATTACK' | 'QUICK_SLICE';
  damage?: number;
  helpState?: 'PICKUP' | 'USE_ITEM' | 'CHEER';
  onActiveHit?: (remainingHp: number) => void;
  onComplete?: () => void;
  onEnemyDefeated?: () => void;
  jumpPhase?: 'approach' | 'prep' | 'rising';
  prepTimer?: number;
  flightTimer?: number;
}

interface SeamlessTransitionScript {
  phase: 'depart' | 'approach';
  elapsed: number;
  swapped: boolean;
  onSwapEncounter: () => { isNpc: boolean; maxHp: number } | void;
  onTransitionReady?: () => void;
}

interface MonsterAttackScript {
  kind: 'slime_hops' | 'troll_crazy' | 'wraith_scare';
  elapsed: number;
  hopCount: number;
  hitFired: boolean;
  returning: boolean;
  onHit?: () => void;
  onComplete?: () => void;
}

interface InternalBanditAgent {
  id: 0 | 1 | 2;
  aiState: BanditAiState;
  emotion: BanditEmotion;
  offsetX: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  slashed: boolean;
  scared: boolean;
  bark: string | null;
  opacity: number;
  tiltDeg: number;
  clock: number;
  slashDelay: number;
  fleeDelay: number;
  pendingSlash: boolean;
  pendingFlee: boolean;
}

function createInitialBandits(): [InternalBanditAgent, InternalBanditAgent, InternalBanditAgent] {
  return [
    {
      id: 0,
      aiState: 'APPROACH',
      emotion: 'AGGRESSIVE',
      offsetX: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: -1,
      slashed: false,
      scared: false,
      bark: null,
      opacity: 1,
      tiltDeg: 0,
      clock: 0.2,
      slashDelay: 0,
      fleeDelay: 0.45,
      pendingSlash: false,
      pendingFlee: false,
    },
    {
      id: 1,
      aiState: 'OBSERVE',
      emotion: 'SUSPICIOUS',
      offsetX: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: 1,
      slashed: false,
      scared: false,
      bark: null,
      opacity: 1,
      tiltDeg: 0,
      clock: 1.4,
      slashDelay: 0.14,
      fleeDelay: 0.12,
      pendingSlash: false,
      pendingFlee: false,
    },
    {
      id: 2,
      aiState: 'PATROL',
      emotion: 'ALERT',
      offsetX: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: -1,
      slashed: false,
      scared: false,
      bark: null,
      opacity: 1,
      tiltDeg: 0,
      clock: 2.7,
      slashDelay: 0.28,
      fleeDelay: 0.02,
      pendingSlash: false,
      pendingFlee: false,
    },
  ];
}

export class SyntaxValleyPhysicsEngine {
  // Hero physics
  heroX = HERO_HOME_X;
  heroY = 0;
  heroVx = 0;
  heroVy = 0;
  heroFacing: 1 | -1 = 1;
  heroState: HeroAnimState = 'IDLE';
  heroStateTime = 0;
  heroSquashX = 1;
  heroSquashY = 1;
  heroTiltDeg = 0;
  defaultRestState: 'IDLE' | 'CASUAL' = 'IDLE';

  // Authoritative combat & animation timers
  private lockedStateDuration = 0;
  private attackDamage = 0;
  private attackHitCallback: ((remainingHp: number) => void) | null = null;
  private attackHitFired = false;
  private attackCompleteCallback: (() => void) | null = null;
  private enemyDefeatedCallback: (() => void) | null = null;
  private enemyDefeatedFired = false;
  private walkCycleClock = 0;
  private dustCooldown = 0;

  // Authoritative Enemy state
  enemyX = ENEMY_HOME_X;
  enemyBaseX = ENEMY_HOME_X;
  enemyY = 0;
  enemyVx = 0;
  enemyVy = 0;
  enemyFacing: 1 | -1 = -1;
  enemyHp = 100;
  enemyMaxHp = 100;
  enemyAiState: EnemyAiState = 'IDLE';
  enemyAiClock = 0;
  enemyScaleX = 1;
  enemyScaleY = 1;
  enemyTiltDeg = 0;
  enemyOpacity = 1;
  enemyHitFlashTimer = 0;
  private enemyHurtTimer = 0;
  private enemyDeathTimer = 0;

  // Encounter lifecycle & seamless transitions
  encounterState: EncounterState = 'ACTIVE';
  private transitionScript: SeamlessTransitionScript | null = null;

  // Independent Bandit AI trio
  private bandits: [InternalBanditAgent, InternalBanditAgent, InternalBanditAgent] =
    createInitialBandits();

  // Scripted choreography & player keyboard controls
  private pendingAction: PendingAction | null = null;
  private monsterScript: MonsterAttackScript | null = null;
  private inputLeft = false;
  private inputRight = false;
  private inputSprint = false;

  // Camera, Velocity-Driven World Scroll & Juice
  cameraOffsetX = 0;
  private cameraVelX = 0;
  worldScrollX = 0;
  worldScrollVx = 0;
  private shakeState: CameraShakeState = { trauma: 0, x: 0, y: 0, clock: 0 };
  private shakeTrauma = 0;
  shakeX = 0;
  shakeY = 0;
  hitStopTimer = 0;
  scrollSpeed = 0;

  // Lightweight particle pool
  particles: PixelParticle[] = [];
  private nextParticleId = 1;

  resetForEncounter(isNpc: boolean, entrance = false, maxHp = 100) {
    // If a seamless transition is actively streaming the next encounter in, only refresh
    // encounter-specific state without interrupting worldScrollX or the hero's continuous run!
    if (this.transitionScript) {
      this.defaultRestState = isNpc ? 'CASUAL' : 'IDLE';
      this.enemyMaxHp = maxHp;
      this.enemyHp = maxHp;
      this.enemyAiState = isNpc ? 'IDLE' : 'PATROL';
      this.enemyAiClock = 0;
      this.enemyY = 0;
      this.enemyVx = 0;
      this.enemyVy = 0;
      this.enemyScaleX = 1;
      this.enemyScaleY = 1;
      this.enemyTiltDeg = 0;
      this.enemyOpacity = 1;
      this.enemyHitFlashTimer = 0;
      this.enemyHurtTimer = 0;
      this.enemyDeathTimer = 0;
      this.enemyDefeatedFired = false;
      this.bandits = createInitialBandits();
      return;
    }

    this.defaultRestState = isNpc ? 'CASUAL' : 'IDLE';
    this.pendingAction = null;
    this.monsterScript = null;
    this.attackHitCallback = null;
    this.attackCompleteCallback = null;
    this.enemyDefeatedCallback = null;
    this.enemyDefeatedFired = false;
    this.attackHitFired = false;
    this.attackDamage = 0;
    this.lockedStateDuration = 0;
    this.hitStopTimer = 0;
    this.shakeTrauma = 0;
    this.encounterState = 'ACTIVE';

    this.heroY = 0;
    this.heroVy = 0;
    this.heroFacing = 1;
    this.heroSquashX = 1;
    this.heroSquashY = 1;
    this.heroTiltDeg = 0;

    this.enemyX = ENEMY_HOME_X;
    this.enemyBaseX = ENEMY_HOME_X;
    this.enemyY = 0;
    this.enemyVx = 0;
    this.enemyVy = 0;
    this.enemyFacing = -1;
    this.enemyHp = maxHp;
    this.enemyMaxHp = maxHp;
    this.enemyAiState = isNpc ? 'IDLE' : 'PATROL';
    this.enemyAiClock = 0;
    this.enemyScaleX = 1;
    this.enemyScaleY = 1;
    this.enemyTiltDeg = 0;
    this.enemyOpacity = 1;
    this.enemyHitFlashTimer = 0;
    this.enemyHurtTimer = 0;
    this.enemyDeathTimer = 0;
    this.bandits = createInitialBandits();
    this.particles = [];

    if (entrance) {
      this.heroX = -45;
      this.heroVx = 240;
      this.setHeroState('RUN', true);
      this.pendingAction = {
        kind: 'enter_stage',
        targetX: HERO_HOME_X,
      };
    } else {
      this.heroX = HERO_HOME_X;
      this.heroVx = 0;
      this.worldScrollVx = 0;
      this.setHeroState(this.defaultRestState, true);
    }
  }

  setInput(left: boolean, right: boolean, sprint = false) {
    this.inputLeft = left;
    this.inputRight = right;
    this.inputSprint = sprint;
  }

  triggerJump() {
    if (this.pendingAction || this.transitionScript || this.heroY > 2) return;
    if (STATE_PRIORITY[this.heroState] >= 5) return;
    this.setHeroState('JUMP_ANTICIPATION', true);
    this.lockedStateDuration = 0.075;
    this.heroSquashX = 1.16;
    this.heroSquashY = 0.84;
  }

  /**
   * Direct immediate Jump Attack from the hero's current position (without auto-running first).
   * Useful for manual player input and for testing both hits and out-of-range misses!
   */
  triggerImmediateJumpAttack(
    damage: number,
    onActiveHit?: (remainingHp: number) => void,
    onComplete?: () => void,
    onEnemyDefeated?: () => void
  ) {
    if (this.transitionScript || this.heroY > 2) return;
    this.pendingAction = {
      kind: 'engage_attack',
      targetX: this.heroX,
      attackStyle: 'JUMP_ATTACK',
      damage,
      onActiveHit,
      onComplete,
      onEnemyDefeated,
      jumpPhase: 'prep',
      prepTimer: 0.085,
      flightTimer: 0,
    };
    this.setHeroState('JUMP_PREPARATION', true);
    this.heroSquashX = 1.18;
    this.heroSquashY = 0.82;
    this.heroVx = 0;
  }

  triggerHeroAttack(
    style: 'SWING' | 'JUMP_ATTACK' | 'QUICK_SLICE',
    targetX: number,
    damage: number,
    onActiveHit?: (remainingHp: number) => void,
    onComplete?: () => void,
    onEnemyDefeated?: () => void
  ) {
    this.pendingAction = {
      kind: 'engage_attack',
      targetX,
      attackStyle: style,
      damage,
      onActiveHit,
      onComplete,
      onEnemyDefeated,
      jumpPhase: 'approach',
      prepTimer: 0,
      flightTimer: 0,
    };
    this.heroFacing = targetX >= this.heroX ? 1 : -1;
    this.setHeroState('RUN', true);
  }

  triggerHeroHelp(
    helpState: 'PICKUP' | 'USE_ITEM' | 'CHEER',
    targetX: number,
    onActiveHit?: () => void,
    onComplete?: () => void
  ) {
    this.pendingAction = {
      kind: 'engage_help',
      targetX,
      helpState,
      onActiveHit: onActiveHit ? () => onActiveHit() : undefined,
      onComplete,
    };
    this.heroFacing = targetX >= this.heroX ? 1 : -1;
    this.setHeroState('RUN', true);
  }

  /**
   * Seamless, continuous event-driven transition into the next encounter:
   * Hero stays visible & grounded on the bridge, runs naturally as the 3-layer parallax
   * bridge scrolls smoothly underneath, old encounter scrolls off left, and the next
   * encounter streams smoothly in from the right before decelerating into combat stance!
   */
  startSeamlessTransition(
    onSwapEncounter: () => { isNpc: boolean; maxHp: number } | void,
    onTransitionReady?: () => void
  ) {
    this.pendingAction = null;
    this.monsterScript = null;
    this.encounterState = 'TRANSITIONING';
    this.heroFacing = 1;
    this.setHeroState('RUN', true);
    this.transitionScript = {
      phase: 'depart',
      elapsed: 0,
      swapped: false,
      onSwapEncounter,
      onTransitionReady,
    };
  }

  triggerHeroWalkOff(onComplete?: () => void) {
    this.pendingAction = {
      kind: 'walk_off',
      targetX: STAGE_LOGICAL_WIDTH + 110,
      onComplete,
    };
    this.heroFacing = 1;
    this.setHeroState('RUN', true);
  }

  triggerHeroHurt(shocked = false, knockbackDir: 1 | -1 = -1) {
    this.pendingAction = null;
    this.heroVx = knockbackDir * (shocked ? 85 : 115);
    // Keep hero strictly grounded on the bridge when taking damage (no floating upward!)
    this.heroVy = 0;
    this.heroY = 0;
    this.setHeroState(shocked ? 'SHOCKED' : 'HURT', true);
    this.lockedStateDuration = shocked ? 0.82 : 0.56;
    this.addShake(shocked ? 8 : 6);
    this.spawnBurst(this.heroX, 34, '#f43f5e', 7);
  }

  triggerHeroCheer() {
    this.pendingAction = null;
    this.transitionScript = null;
    this.heroVx = 0;
    this.heroVy = 250;
    this.setHeroState('CHEER', true);
    this.lockedStateDuration = 1.4;
    this.spawnBurst(this.heroX, 46, '#fde047', 10);
  }

  triggerBanditsSlashed() {
    this.bandits[0].pendingSlash = true;
    this.bandits[0].slashDelay = 0;

    this.bandits[1].pendingSlash = true;
    this.bandits[1].slashDelay = 0.14;
    this.bandits[1].aiState = 'ALERT';
    this.bandits[1].emotion = 'SURPRISED';
    this.bandits[1].bark = 'HEY—WAIT!';

    this.bandits[2].pendingSlash = true;
    this.bandits[2].slashDelay = 0.28;
    this.bandits[2].aiState = 'RETREAT';
    this.bandits[2].emotion = 'AFRAID';
    this.bandits[2].facing = 1;
    this.bandits[2].bark = "NOPE, I'M OUT!";
  }

  triggerBanditsAbominationPanic() {
    this.bandits[0].aiState = 'DEFEND';
    this.bandits[0].emotion = 'ANGRY';
    this.bandits[0].scared = true;
    this.bandits[0].bark = 'STAY BACK!!';
    this.bandits[0].pendingFlee = true;
    this.bandits[0].fleeDelay = 0.48;

    this.bandits[1].aiState = 'RETREAT';
    this.bandits[1].emotion = 'AFRAID';
    this.bandits[1].scared = true;
    this.bandits[1].facing = 1;
    this.bandits[1].bark = 'WHAT IS THAT?!';
    this.bandits[1].pendingFlee = true;
    this.bandits[1].fleeDelay = 0.14;

    this.bandits[2].aiState = 'RETREAT';
    this.bandits[2].emotion = 'RETREATING';
    this.bandits[2].scared = true;
    this.bandits[2].facing = 1;
    this.bandits[2].bark = 'FORGET THE LOOT!!';
    this.bandits[2].pendingFlee = true;
    this.bandits[2].fleeDelay = 0.0;
  }

  triggerEnemyKnockback(isCritical = false) {
    this.enemyVx = isCritical ? 310 : 210;
    this.enemyVy = isCritical ? 195 : 125;
    this.enemyHitFlashTimer = 0.24;
    this.enemyTiltDeg = 12;
    this.enemyScaleX = 0.86;
    this.enemyScaleY = 1.15;
    this.hitStopTimer = isCritical ? 0.065 : 0.04;
    this.addShake(isCritical ? 10 : 5.5);
    this.spawnBurst(this.enemyX - 18, 42, isCritical ? '#fde047' : '#38bdf8', isCritical ? 12 : 8);
    this.spawnDust(this.enemyX, 5, -1);
  }

  triggerMonsterAttack(
    kind: 'slime_hops' | 'troll_crazy' | 'wraith_scare',
    onHit?: () => void,
    onComplete?: () => void
  ) {
    if (
      this.enemyAiState === 'DEAD' ||
      this.enemyAiState === 'DYING' ||
      this.enemyAiState === 'DEFEATED' ||
      this.enemyHp <= 0
    ) {
      return;
    }
    this.enemyAiState = 'ATTACKING';
    this.monsterScript = {
      kind,
      elapsed: 0,
      hopCount: 0,
      hitFired: false,
      returning: false,
      onHit,
      onComplete,
    };
  }

  addShake(amount: number) {
    this.shakeTrauma = Math.min(14, this.shakeTrauma + amount);
  }

  private setHeroState(next: HeroAnimState, force = false) {
    if (this.heroState === next) return;
    if (!force && this.lockedStateDuration > 0 && STATE_PRIORITY[next] < STATE_PRIORITY[this.heroState]) {
      return;
    }
    this.heroState = next;
    this.heroStateTime = 0;
  }

  private spawnDust(x: number, count: number, dir: 1 | -1) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 28) this.particles.shift();
      this.particles.push({
        id: this.nextParticleId++,
        x: x + (Math.random() - 0.5) * 18,
        y: 2 + Math.random() * 6,
        vx: dir * (25 + Math.random() * 55) + (Math.random() - 0.5) * 30,
        vy: 35 + Math.random() * 65,
        size: 3 + Math.floor(Math.random() * 3),
        color: Math.random() > 0.45 ? '#e7e5e4' : '#fde68a',
        life: 0,
        maxLife: 0.28 + Math.random() * 0.2,
        gravity: 160,
      });
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 28) this.particles.shift();
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 85 + Math.random() * 140;
      this.particles.push({
        id: this.nextParticleId++,
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd + 60,
        size: 3 + Math.floor(Math.random() * 3),
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0,
        maxLife: 0.24 + Math.random() * 0.22,
        gravity: 340,
      });
    }
  }

  step(rawDt: number): StagePhysicsSnapshot {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.updateShake(dt);
      return this.snapshot();
    }

    this.heroStateTime += dt;
    this.dustCooldown = Math.max(0, this.dustCooldown - dt);
    if (this.lockedStateDuration > 0) {
      this.lockedStateDuration = Math.max(0, this.lockedStateDuration - dt);
    }

    if (this.transitionScript) {
      this.updateSeamlessTransition(dt);
    } else {
      this.updateHero(dt);
      this.updateEnemy(dt);
    }
    this.updateBandits(dt);
    this.updateParticles(dt);
    this.updateCameraAndWorldScroll(dt);
    this.updateShake(dt);

    return this.snapshot();
  }

  private updateSeamlessTransition(dt: number) {
    const tr = this.transitionScript;
    if (!tr) return;
    tr.elapsed += dt;

    // Ground hero cleanly if still descending
    if (this.heroY > 0) {
      this.heroVy -= GRAVITY * dt;
      this.heroY = Math.max(0, this.heroY + this.heroVy * dt);
      if (this.heroY === 0) this.heroVy = 0;
    }

    if (tr.phase === 'depart') {
      // Smoothly accelerate world scroll to natural running pace (225 logical units/sec)
      this.worldScrollVx += (TRANSITION_RUN_SCROLL_SPEED - this.worldScrollVx) * Math.min(1, dt * 8);
      this.heroFacing = 1;
      this.setHeroState('RUN', true);

      // Smoothly settle hero horizontally back toward HERO_HOME_X while running forward
      // (camera catches up to hero instead of snapping or teleporting!)
      const heroTargetX = HERO_HOME_X + 32;
      const dxHero = heroTargetX - this.heroX;
      this.heroX += dxHero * Math.min(1, dt * 5.2);
      this.heroVx = this.worldScrollVx; // Apparent running velocity matches bridge scroll 1:1!

      // Scroll old defeated enemy/props smoothly off the left edge at exact bridge speed
      this.enemyX -= this.worldScrollVx * dt;
      if (this.enemyOpacity > 0) {
        this.enemyOpacity = Math.max(0, this.enemyOpacity - dt * 2.2);
      }

      if (tr.elapsed >= 0.48 && !tr.swapped) {
        tr.swapped = true;
        tr.phase = 'approach';
        tr.elapsed = 0;
        const nextMeta = tr.onSwapEncounter();
        if (nextMeta) {
          this.defaultRestState = nextMeta.isNpc ? 'CASUAL' : 'IDLE';
          this.enemyMaxHp = nextMeta.maxHp;
          this.enemyHp = nextMeta.maxHp;
          this.enemyAiState = nextMeta.isNpc ? 'IDLE' : 'PATROL';
        }
        // Spawn the next encounter naturally just off the right edge of the bridge!
        this.enemyX = STAGE_LOGICAL_WIDTH + 95;
        this.enemyBaseX = ENEMY_HOME_X;
        this.enemyY = 0;
        this.enemyVx = 0;
        this.enemyVy = 0;
        this.enemyScaleX = 1;
        this.enemyScaleY = 1;
        this.enemyTiltDeg = 0;
        this.enemyOpacity = 1;
        this.enemyHitFlashTimer = 0;
        this.enemyHurtTimer = 0;
        this.enemyDeathTimer = 0;
        this.enemyDefeatedFired = false;
        this.bandits = createInitialBandits();
        this.encounterState = 'NEXT_ENCOUNTER';
      }
    } else {
      // Phase 'approach': stream the new encounter smoothly in from the right at bridge scroll speed
      const distRemaining = Math.max(0, this.enemyX - ENEMY_HOME_X);
      // Decelerate naturally as we arrive at the next encounter!
      const desiredScroll =
        distRemaining > 90
          ? TRANSITION_RUN_SCROLL_SPEED
          : Math.max(45, (distRemaining / 90) * TRANSITION_RUN_SCROLL_SPEED);
      this.worldScrollVx += (desiredScroll - this.worldScrollVx) * Math.min(1, dt * 9);

      this.enemyX = Math.max(ENEMY_HOME_X, this.enemyX - this.worldScrollVx * dt);
      const dxHero = HERO_HOME_X - this.heroX;
      this.heroX += dxHero * Math.min(1, dt * 6);
      this.heroVx = this.worldScrollVx;

      // Transition hero smoothly from RUN -> WALK as we decelerate!
      if (this.worldScrollVx > 135) {
        this.setHeroState('RUN', true);
      } else if (this.worldScrollVx > 20) {
        this.setHeroState('WALK', true);
      }

      if (this.enemyX <= ENEMY_HOME_X + 1.5 && Math.abs(this.heroX - HERO_HOME_X) <= 3.5) {
        this.enemyX = ENEMY_HOME_X;
        this.heroX = HERO_HOME_X;
        this.heroVx = 0;
        this.worldScrollVx = 0;
        this.setHeroState(this.defaultRestState, true);
        this.encounterState = 'ACTIVE';
        const readyCb = tr.onTransitionReady;
        this.transitionScript = null;
        readyCb?.();
      }
    }

    // Keep footstep dust & run stride synchronized with worldScrollVx!
    const effectiveSpeed = Math.abs(this.worldScrollVx);
    const speedFactor = Math.max(0.55, effectiveSpeed / 145);
    this.walkCycleClock += dt * speedFactor * 4.4;
    if (this.heroState === 'RUN' && this.heroY <= 0 && this.dustCooldown <= 0) {
      this.spawnDust(this.heroX - 14, 2, -1);
      this.dustCooldown = 0.16;
    }

    this.heroSquashX += (1 - this.heroSquashX) * Math.min(1, dt * 14);
    this.heroSquashY += (1 - this.heroSquashY) * Math.min(1, dt * 14);
    const targetTilt = this.heroState === 'RUN' ? 4.5 : this.heroState === 'WALK' ? 1.8 : 0;
    this.heroTiltDeg += (targetTilt - this.heroTiltDeg) * Math.min(1, dt * 12);
  }

  private updateHero(dt: number) {
    const prevY = this.heroY;

    if (this.pendingAction) {
      const act = this.pendingAction;
      const dx = act.targetX - this.heroX;
      const dist = Math.abs(dx);
      const dir: 1 | -1 = dx >= 0 ? 1 : -1;

      if (act.kind === 'engage_attack') {
        if (act.attackStyle === 'JUMP_ATTACK') {
          const jumpPhase = act.jumpPhase ?? 'approach';
          if (jumpPhase === 'approach') {
            // Run toward enemy until within optimal leap distance (160 units from melee target)
            if (dist > 160) {
              this.heroFacing = dir;
              this.heroVx += (dir * 340 - this.heroVx) * Math.min(1, dt * 13);
              this.setHeroState(Math.abs(this.heroVx) > 130 ? 'RUN' : 'WALK', true);
            } else {
              // Phase 1: JUMP_PREPARATION (knees bend, sword coils back)
              act.jumpPhase = 'prep';
              act.prepTimer = 0.085;
              this.heroFacing = dir;
              this.heroVx *= 0.25;
              this.heroSquashX = 1.18;
              this.heroSquashY = 0.82;
              this.setHeroState('JUMP_PREPARATION', true);
            }
          } else if (jumpPhase === 'prep') {
            this.heroVx *= Math.max(0, 1 - dt * 12);
            act.prepTimer = (act.prepTimer ?? 0) - dt;
            if ((act.prepTimer ?? 0) <= 0) {
              // Phase 2: TAKEOFF — launch upward & forward toward the enemy's position!
              act.jumpPhase = 'rising';
              act.flightTimer = 0;
              this.heroVy = JUMP_ATTACK_LAUNCH_VY;
              // Compute forward horizontal speed so the aerial arc carries the sword directly into the enemy hurtbox
              const distToTarget = act.targetX - this.heroX;
              const isManualInPlace = Math.abs(distToTarget) < 5;
              const launchVx = isManualInPlace
                ? this.heroFacing * 175
                : Math.sign(distToTarget) * Math.min(340, Math.max(150, Math.abs(distToTarget) / 0.44));
              this.heroVx = launchVx;
              this.heroSquashX = 0.84;
              this.heroSquashY = 1.2;
              this.spawnDust(this.heroX, 6, -this.heroFacing as 1 | -1);
              this.setHeroState('JUMP', true);
            }
          } else if (jumpPhase === 'rising') {
            // Rise toward apex, then initiate Phase 3: AIRBORNE JUMP_ATTACK downward cleave!
            act.flightTimer = (act.flightTimer ?? 0) + dt;
            if ((act.flightTimer ?? 0) >= 0.16 || this.heroVy <= 240) {
              this.setHeroState('JUMP_ATTACK', true);
              this.lockedStateDuration = 0.5;
              this.attackDamage = act.damage ?? 0;
              this.attackHitCallback = act.onActiveHit ?? null;
              this.attackCompleteCallback = act.onComplete ?? null;
              this.enemyDefeatedCallback = act.onEnemyDefeated ?? null;
              this.attackHitFired = false;
              this.pendingAction = null;
            }
          }
        } else if (dist > 26) {
          this.heroFacing = dir;
          const targetSpd = act.attackStyle === 'QUICK_SLICE' ? 460 : 380;
          this.heroVx += (dir * targetSpd - this.heroVx) * Math.min(1, dt * 14);
          this.setHeroState(Math.abs(this.heroVx) > 130 ? 'RUN' : 'WALK', true);
        } else {
          this.heroX = act.targetX;
          this.heroVx = dir * 55;
          const st = act.attackStyle ?? 'SWING';
          this.setHeroState(st, true);
          this.lockedStateDuration = st === 'QUICK_SLICE' ? 0.54 : 0.62;
          this.attackDamage = act.damage ?? 0;
          this.attackHitCallback = act.onActiveHit ?? null;
          this.attackCompleteCallback = act.onComplete ?? null;
          this.enemyDefeatedCallback = act.onEnemyDefeated ?? null;
          this.attackHitFired = false;
          this.pendingAction = null;
        }
      } else if (act.kind === 'engage_help') {
        if (dist > 22) {
          this.heroFacing = dir;
          this.heroVx += (dir * 320 - this.heroVx) * Math.min(1, dt * 12);
          this.setHeroState(Math.abs(this.heroVx) > 130 ? 'RUN' : 'WALK', true);
        } else {
          this.heroX = act.targetX;
          this.heroVx = 0;
          const st = act.helpState ?? 'CHEER';
          this.setHeroState(st, true);
          this.lockedStateDuration = 0.72;
          act.onActiveHit?.(this.enemyHp);
          this.attackCompleteCallback = act.onComplete ?? null;
          this.pendingAction = null;
        }
      } else if (act.kind === 'walk_off') {
        this.heroFacing = 1;
        this.heroVx += (290 - this.heroVx) * Math.min(1, dt * 9);
        this.setHeroState('RUN', true);
        if (this.heroX >= act.targetX) {
          const cb = act.onComplete;
          this.pendingAction = null;
          cb?.();
        }
      } else if (act.kind === 'enter_stage') {
        this.heroFacing = 1;
        if (dist > 14) {
          const desired = Math.min(260, Math.max(85, dist * 2.4));
          this.heroVx += (desired - this.heroVx) * Math.min(1, dt * 11);
          this.setHeroState(Math.abs(this.heroVx) > 135 ? 'RUN' : 'WALK', true);
        } else {
          this.heroX = act.targetX;
          this.heroVx = 0;
          this.pendingAction = null;
          this.setHeroState(this.defaultRestState, true);
        }
      }
    } else if (this.heroState === 'JUMP_ANTICIPATION') {
      this.heroVx *= Math.max(0, 1 - dt * 8);
      if (this.lockedStateDuration <= 0) {
        this.heroVy = JUMP_IMPULSE;
        this.heroSquashX = 0.85;
        this.heroSquashY = 1.18;
        this.spawnDust(this.heroX, 5, -this.heroFacing as 1 | -1);
        this.setHeroState('JUMP', true);
      }
    } else if (
      this.heroState === 'SWING' ||
      this.heroState === 'QUICK_SLICE' ||
      this.heroState === 'JUMP_ATTACK' ||
      this.heroState === 'ATTACK_IMPACT' ||
      this.heroState === 'COMBO'
    ) {
      const dur =
        this.heroState === 'QUICK_SLICE'
          ? 0.54
          : this.heroState === 'JUMP_ATTACK'
            ? 0.5
            : 0.62;
      const phase = getAttackPhase(this.heroState, this.heroStateTime, dur);

      if (this.heroY <= 0) {
        this.heroVx *= Math.max(0, 1 - dt * 10);
      } else {
        // Gentle air drag during aerial cleave so hero stays right on target
        this.heroVx *= Math.max(0, 1 - dt * 1.6);
      }

      // AUTHORITATIVE 2D AABB SWORD HITBOX vs ENEMY HURTBOX COLLISION CHECK!
      if (phase === 'active' && !this.attackHitFired) {
        const swordBox = computeSwordHitbox(
          this.heroX,
          this.heroY,
          this.heroFacing,
          this.heroState,
          phase
        );
        const enemyBox = computeEnemyHurtbox(this.enemyX, this.enemyY);
        const enemyAlive =
          this.enemyAiState !== 'DEAD' &&
          this.enemyAiState !== 'DYING' &&
          this.enemyAiState !== 'DEFEATED';

        if (swordBox && enemyAlive && aabbIntersects(swordBox, enemyBox)) {
          this.attackHitFired = true;
          if (this.attackDamage > 0 && this.enemyHp > 0) {
            this.enemyHp = Math.max(0, this.enemyHp - this.attackDamage);
            if (this.enemyHp === 0) {
              this.enemyAiState = 'DYING';
              this.encounterState = 'ENEMY_DEFEATED';
              this.monsterScript = null;
              this.enemyDeathTimer = 0.001;
            } else {
              this.enemyAiState = 'HIT_REACTION';
              this.enemyHurtTimer = 0.42;
            }
          }
          const cb = this.attackHitCallback;
          this.attackHitCallback = null;
          cb?.(this.enemyHp);
        }
      }

      // Never return to idle before landing on the bridge!
      if (this.lockedStateDuration <= 0 && this.heroY <= 0) {
        this.setHeroState('RECOVERY', true);
        this.lockedStateDuration = 0.09;
      }
    } else if (this.heroState === 'RECOVERY') {
      this.heroVx *= Math.max(0, 1 - dt * 12);
      if (this.lockedStateDuration <= 0 && this.heroY <= 0) {
        const doneCb = this.attackCompleteCallback;
        this.attackCompleteCallback = null;
        this.setHeroState(this.defaultRestState, true);
        doneCb?.();
      }
    } else if (
      this.heroState === 'HURT' ||
      this.heroState === 'SHOCKED' ||
      this.heroState === 'CHEER' ||
      this.heroState === 'PICKUP' ||
      this.heroState === 'USE_ITEM'
    ) {
      this.heroVx *= Math.max(0, 1 - dt * 7);
      if (this.lockedStateDuration <= 0 && this.heroY <= 0) {
        const doneCb = this.attackCompleteCallback;
        this.attackCompleteCallback = null;
        this.setHeroState(this.defaultRestState, true);
        doneCb?.();
      }
    } else {
      const moveDir = (this.inputRight ? 1 : 0) - (this.inputLeft ? 1 : 0);
      if (moveDir !== 0) {
        const maxSpd = this.inputSprint ? MAX_RUN_SPEED : MAX_WALK_SPEED;
        if (moveDir !== this.heroFacing && Math.abs(this.heroVx) > 85 && this.heroY <= 0) {
          this.setHeroState('TURN', false);
          this.spawnDust(this.heroX, 2, this.heroFacing);
        }
        this.heroFacing = moveDir as 1 | -1;
        this.heroVx += moveDir * GROUND_ACCEL * dt;
        if (Math.abs(this.heroVx) > maxSpd) {
          this.heroVx = Math.sign(this.heroVx) * maxSpd;
        }
      } else {
        if (Math.abs(this.heroVx) <= GROUND_FRICTION * dt) {
          this.heroVx = 0;
        } else {
          this.heroVx -= Math.sign(this.heroVx) * GROUND_FRICTION * dt;
        }
      }

      if (this.heroY <= 0) {
        if (this.heroState === 'LAND' && this.lockedStateDuration > 0) {
          // Hold brief landing compression
        } else if (Math.abs(this.heroVx) > 165) {
          this.setHeroState('RUN', false);
        } else if (Math.abs(this.heroVx) > 18) {
          this.setHeroState('WALK', false);
        } else {
          this.setHeroState(this.defaultRestState, false);
        }
      }
    }

    // Integrate position & gravity
    this.heroX += this.heroVx * dt;
    if (this.heroY > 0 || this.heroVy > 0) {
      this.heroVy -= GRAVITY * dt;
      this.heroY += this.heroVy * dt;
      if (this.heroY > 0 && STATE_PRIORITY[this.heroState] < 4) {
        this.setHeroState(this.heroVy > -40 ? 'JUMP' : 'FALL', true);
      }
    }

    // Ground collision & landing impact physics
    if (this.heroY <= 0) {
      if (prevY > 0.5 && this.heroVy < -60) {
        const impactStrength = Math.min(1, Math.abs(this.heroVy) / 560);
        this.heroSquashX = 1 + 0.2 * impactStrength;
        this.heroSquashY = 1 - 0.18 * impactStrength;
        this.spawnDust(this.heroX, Math.round(3 + 4 * impactStrength), -this.heroFacing as 1 | -1);
        pixelSfx.playLandImpact(impactStrength > 0.65 ? 'heavy' : 'medium');
        if (STATE_PRIORITY[this.heroState] <= 3) {
          this.setHeroState('LAND', true);
          this.lockedStateDuration = 0.11;
        }
      }
      this.heroY = 0;
      this.heroVy = 0;
    }

    // Bridge boundary & combatant collision box
    if (
      !this.pendingAction ||
      (this.pendingAction.kind !== 'walk_off' && this.pendingAction.kind !== 'enter_stage')
    ) {
      const minX = 48;
      const enemySolid =
        this.enemyAiState !== 'DEAD' &&
        this.enemyAiState !== 'DYING' &&
        this.enemyAiState !== 'DEFEATED';
      const maxEnemyStop = enemySolid
        ? this.enemyX - HERO_COLLISION_HALF_W - ENEMY_COLLISION_HALF_W
        : STAGE_LOGICAL_WIDTH - 48;
      const maxX = Math.max(minX + 60, Math.min(STAGE_LOGICAL_WIDTH - 48, maxEnemyStop));
      if (this.heroX < minX) {
        this.heroX = minX;
        if (this.heroVx < 0) this.heroVx = 0;
      } else if (this.heroX > maxX && !this.pendingAction) {
        this.heroX = maxX;
        if (this.heroVx > 0) this.heroVx = 0;
      }
    }

    // Secondary motion
    this.heroSquashX += (1 - this.heroSquashX) * Math.min(1, dt * 14);
    this.heroSquashY += (1 - this.heroSquashY) * Math.min(1, dt * 14);

    const targetTilt =
      this.heroState === 'RUN'
        ? this.heroFacing * 5.0
        : this.heroState === 'WALK'
          ? this.heroFacing * 2
          : this.heroState === 'JUMP_ATTACK'
            ? this.heroFacing * 8
            : this.heroState === 'HURT'
              ? -this.heroFacing * 9
              : 0;
    this.heroTiltDeg += (targetTilt - this.heroTiltDeg) * Math.min(1, dt * 12);

    if (this.heroState === 'RUN' || this.heroState === 'WALK') {
      const speedFactor = Math.max(0.6, Math.abs(this.heroVx) / 145);
      this.walkCycleClock += dt * speedFactor * 4.4;
      if (this.heroState === 'RUN' && this.heroY <= 0 && this.dustCooldown <= 0) {
        this.spawnDust(this.heroX - this.heroFacing * 14, 2, -this.heroFacing as 1 | -1);
        this.dustCooldown = 0.15;
      }
    } else {
      this.walkCycleClock = 0;
    }
  }

  private updateEnemy(dt: number) {
    this.enemyAiClock += dt;
    if (this.enemyHitFlashTimer > 0) {
      this.enemyHitFlashTimer = Math.max(0, this.enemyHitFlashTimer - dt);
    }

    // Authoritative Death Sequence (stops AI permanently, plays knockback & dissolve, then triggers COMPLETION!)
    if (
      this.enemyAiState === 'DYING' ||
      this.enemyAiState === 'DEFEATED' ||
      this.enemyAiState === 'DEAD'
    ) {
      this.enemyDeathTimer += dt;
      this.enemyVx *= Math.max(0, 1 - dt * 5);
      this.enemyTiltDeg = Math.min(36, this.enemyTiltDeg + dt * 95);
      this.enemyOpacity = Math.max(0, 1 - Math.max(0, this.enemyDeathTimer - 0.14) / 0.5);
      this.enemyX += this.enemyVx * dt;
      if (this.enemyY > 0 || this.enemyVy > 0) {
        this.enemyVy -= GRAVITY * dt;
        this.enemyY = Math.max(0, this.enemyY + this.enemyVy * dt);
      }

      if (this.enemyDeathTimer >= DEATH_ANIM_DURATION && !this.enemyDefeatedFired) {
        this.enemyDefeatedFired = true;
        this.enemyAiState = 'DEFEATED';
        this.enemyOpacity = 0;
        this.encounterState = 'COMPLETION';
        const cb = this.enemyDefeatedCallback;
        this.enemyDefeatedCallback = null;
        cb?.();
      }
      return;
    }

    // Brief hit-stun / knockback recovery when enemy survives a non-lethal attack
    if (this.enemyAiState === 'HIT_REACTION' || this.enemyAiState === 'HURT' || this.enemyAiState === 'KNOCKBACK') {
      this.enemyHurtTimer = Math.max(0, this.enemyHurtTimer - dt);
      if (this.enemyHurtTimer <= 0 && this.enemyY <= 0.5) {
        this.enemyAiState = 'PATROL';
      }
    }

    if (this.monsterScript) {
      const sc = this.monsterScript;
      sc.elapsed += dt;
      const targetX = this.heroX + HERO_COLLISION_HALF_W + ENEMY_COLLISION_HALF_W + 18;

      if (sc.kind === 'slime_hops') {
        if (!sc.returning) {
          if (this.enemyY <= 0 && sc.hopCount < 3) {
            sc.hopCount += 1;
            const remainingDist = Math.max(40, this.enemyX - targetX);
            const hopDx = remainingDist / (4 - sc.hopCount);
            this.enemyVy = 320;
            this.enemyVx = -Math.max(420, hopDx * 3.4);
            this.enemyScaleX = 0.82;
            this.enemyScaleY = 1.22;
            this.spawnDust(this.enemyX, 3, 1);
          }
          // Only trigger melee hit once monster physically reaches hero's front!
          if (!sc.hitFired && (this.enemyX <= targetX + 28 || sc.elapsed >= 0.88)) {
            sc.hitFired = true;
            sc.onHit?.();
          }
          if (sc.hitFired && sc.elapsed >= 1.05) sc.returning = true;
        } else {
          const dx = this.enemyBaseX - this.enemyX;
          this.enemyVx += (Math.min(420, dx * 4) - this.enemyVx) * Math.min(1, dt * 10);
          if (Math.abs(dx) < 12) {
            this.enemyX = this.enemyBaseX;
            this.enemyVx = 0;
            this.enemyAiState = 'PATROL';
            const cb = sc.onComplete;
            this.monsterScript = null;
            cb?.();
          }
        }
      } else if (sc.kind === 'troll_crazy') {
        if (!sc.returning) {
          const dx = targetX - this.enemyX;
          if (Math.abs(dx) > 16) {
            this.enemyVx += (-820 - this.enemyVx) * Math.min(1, dt * 11);
            if (this.enemyY <= 0) {
              this.enemyVy = 190;
              this.enemyTiltDeg = sc.hopCount % 2 === 0 ? -11 : 11;
              sc.hopCount += 1;
              this.addShake(2.2);
              this.spawnDust(this.enemyX, 3, 1);
            }
          } else {
            this.enemyVx = 0;
          }
          // Only trigger melee hit once troll physically reaches hero's front!
          if (!sc.hitFired && (this.enemyX <= targetX + 28 || sc.elapsed >= 0.82)) {
            sc.hitFired = true;
            this.addShake(7.5);
            sc.onHit?.();
          }
          if (sc.hitFired && sc.elapsed >= 1.02) sc.returning = true;
        } else {
          const dx = this.enemyBaseX - this.enemyX;
          this.enemyVx += (Math.min(460, dx * 4.2) - this.enemyVx) * Math.min(1, dt * 10);
          if (Math.abs(dx) < 12) {
            this.enemyX = this.enemyBaseX;
            this.enemyVx = 0;
            this.enemyTiltDeg = 0;
            this.enemyAiState = 'PATROL';
            const cb = sc.onComplete;
            this.monsterScript = null;
            cb?.();
          }
        }
      } else if (sc.kind === 'wraith_scare') {
        if (sc.elapsed < 0.24) {
          this.enemyOpacity = Math.max(0, 1 - sc.elapsed / 0.22);
        } else if (sc.elapsed < 0.34) {
          this.enemyX = targetX - 8;
          this.enemyOpacity = 0;
        } else if (sc.elapsed < 1.12) {
          this.enemyOpacity = Math.min(1, (sc.elapsed - 0.34) / 0.12);
          this.enemyScaleX = 1.18;
          this.enemyScaleY = 1.18;
          if (!sc.hitFired) {
            sc.hitFired = true;
            this.addShake(8);
            sc.onHit?.();
          }
        } else if (sc.elapsed < 1.32) {
          this.enemyOpacity = Math.max(0, 1 - (sc.elapsed - 1.12) / 0.18);
        } else {
          this.enemyX = this.enemyBaseX;
          this.enemyOpacity = 1;
          this.enemyScaleX = 1;
          this.enemyScaleY = 1;
          this.enemyAiState = 'PATROL';
          const cb = sc.onComplete;
          this.monsterScript = null;
          cb?.();
        }
      }
    } else {
      // Autonomous subtle monster patrol / alert pacing while alive
      this.enemyVx *= Math.max(0, 1 - dt * 6.5);
      const patrolOffset =
        this.enemyAiState === 'PATROL' ? Math.sin(this.enemyAiClock * 1.45) * 14 : 0;
      const desiredX = this.enemyBaseX + patrolOffset;
      if (Math.abs(this.enemyVx) < 14 && Math.abs(this.enemyX - desiredX) > 1.5) {
        this.enemyX += (desiredX - this.enemyX) * Math.min(1, dt * 3.5);
      }
    }

    this.enemyX += this.enemyVx * dt;
    if (this.enemyY > 0 || this.enemyVy > 0) {
      this.enemyVy -= GRAVITY * dt;
      this.enemyY += this.enemyVy * dt;
      if (this.enemyY <= 0) {
        this.enemyY = 0;
        this.enemyVy = 0;
        this.enemyScaleX = 1.16;
        this.enemyScaleY = 0.85;
      }
    }

    this.enemyScaleX += (1 - this.enemyScaleX) * Math.min(1, dt * 11);
    this.enemyScaleY += (1 - this.enemyScaleY) * Math.min(1, dt * 11);
    this.enemyTiltDeg += (0 - this.enemyTiltDeg) * Math.min(1, dt * 9);
  }

  private updateBandits(dt: number) {
    const slashBarks = ['GAH!!', 'WHOA—!', 'RETREAT!!'] as const;
    for (const bd of this.bandits) {
      bd.clock += dt;

      if (bd.pendingSlash && !bd.slashed) {
        bd.slashDelay -= dt;
        if (bd.slashDelay <= 0) {
          bd.slashed = true;
          bd.pendingSlash = false;
          bd.aiState = 'DEFEATED';
          bd.emotion = 'DEFEATED';
          bd.bark = slashBarks[bd.id];
          bd.vx = 115 + bd.id * 48;
          bd.vy = 210 + bd.id * 35;
          bd.tiltDeg = 18 + bd.id * 9;
        }
      }

      if (bd.pendingFlee && !bd.slashed) {
        bd.fleeDelay -= dt;
        if (bd.fleeDelay <= 0) {
          bd.aiState = 'RETREAT';
          bd.emotion = 'RETREATING';
          bd.facing = 1;
          bd.vx = 190 + bd.id * 55;
        }
      }

      if (bd.slashed) {
        bd.offsetX += bd.vx * dt;
        bd.vy -= GRAVITY * dt;
        bd.y = Math.max(0, bd.y + bd.vy * dt);
        bd.tiltDeg += dt * (85 + bd.id * 25);
        bd.opacity = Math.max(0, bd.opacity - dt * 1.45);
      } else if (bd.aiState === 'RETREAT' && bd.vx > 0) {
        bd.offsetX += bd.vx * dt;
        bd.y = Math.abs(Math.sin(bd.clock * 14)) * 14;
        bd.tiltDeg = Math.sin(bd.clock * 16) * 8;
        if (bd.offsetX > 220) bd.opacity = Math.max(0, bd.opacity - dt * 2.2);
      } else {
        if (bd.id === 0) {
          bd.offsetX = Math.sin(bd.clock * 2.1) * 7;
        } else if (bd.id === 1) {
          bd.facing = Math.sin(bd.clock * 1.2) > 0 ? 1 : -1;
          bd.offsetX = Math.cos(bd.clock * 1.5) * 4;
        } else {
          bd.offsetX = Math.sin(bd.clock * 1.7 + 1.2) * 6;
        }
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0, p.y + p.vy * dt);
    }
  }

  private updateCameraAndWorldScroll(dt: number) {
    // 1. Velocity-driven world camera scroll (NEVER arbitrary CSS speed; stops cleanly when player stops!)
    if (this.transitionScript) {
      this.worldScrollX += this.worldScrollVx * dt;
    } else {
      const isTraversing =
        this.pendingAction?.kind === 'walk_off' || this.pendingAction?.kind === 'enter_stage';
      const targetWorldVx = isTraversing
        ? this.heroVx * 0.65
        : Math.abs(this.heroVx) > 8
          ? this.heroVx * 0.28
          : 0;
      this.worldScrollVx += (targetWorldVx - this.worldScrollVx) * Math.min(1, dt * 9);
      if (Math.abs(this.worldScrollVx) < 0.8 && targetWorldVx === 0) {
        this.worldScrollVx = 0;
      }
      this.worldScrollX += this.worldScrollVx * dt;
    }

    this.scrollSpeed = Math.abs(this.worldScrollVx);

    const normalizedHero = (this.heroX - HERO_HOME_X) / (STAGE_LOGICAL_WIDTH * 0.6);
    const targetCamX = Math.max(-18, Math.min(26, normalizedHero * 22));
    const camSpring = stepCriticallyDampedSpring(
      this.cameraOffsetX,
      targetCamX,
      this.cameraVelX,
      42,
      dt
    );
    this.cameraOffsetX = camSpring.value;
    this.cameraVelX = camSpring.velocity;
  }

  private updateShake(dt: number) {
    if (this.shakeTrauma > 0) {
      this.shakeState.trauma = Math.min(1, Math.max(this.shakeState.trauma, this.shakeTrauma / 10));
      this.shakeTrauma = 0;
    }
    stepDampedCameraShake(this.shakeState, dt, 8.5, 2.8);
    this.shakeX = this.shakeState.x;
    this.shakeY = this.shakeState.y;
  }

  private computeHeroFrame(): number {
    switch (this.heroState) {
      case 'WALK':
        return Math.floor(this.walkCycleClock * 1.9) % 8;
      case 'RUN':
        return Math.floor(this.walkCycleClock * 2.2) % 8;
      case 'JUMP':
        // Velocity-driven 4-stage ascent (0: takeoff stretch, 1: rising, 2: tuck, 3: apex)
        if (this.heroVy > 340) return 0;
        if (this.heroVy > 180) return 1;
        if (this.heroVy > 55) return 2;
        return 3;
      case 'IDLE':
      case 'CASUAL':
        return Math.floor(this.heroStateTime * 2.2) % 4;
      case 'SWING':
      case 'QUICK_SLICE':
      case 'JUMP_ATTACK':
      case 'ATTACK_IMPACT':
      case 'COMBO': {
        const dur =
          this.heroState === 'QUICK_SLICE'
            ? 0.54
            : this.heroState === 'JUMP_ATTACK'
              ? 0.5
              : 0.62;
        return Math.min(4, Math.floor((this.heroStateTime / dur) * 5));
      }
      case 'CHEER':
      case 'PICKUP':
      case 'USE_ITEM':
        return Math.floor(this.heroStateTime * 4) % 2;
      default:
        return 0;
    }
  }

  snapshot(): StagePhysicsSnapshot {
    const dur =
      this.heroState === 'QUICK_SLICE'
        ? 0.54
        : this.heroState === 'JUMP_ATTACK'
          ? 0.5
          : 0.62;
    return {
      heroX: this.heroX,
      heroY: this.heroY,
      heroVx: this.heroVx,
      heroVy: this.heroVy,
      heroFacing: this.heroFacing,
      heroState: this.heroState,
      heroStateTime: this.heroStateTime,
      heroAnimFrame: this.computeHeroFrame(),
      heroAttackPhase: getAttackPhase(this.heroState, this.heroStateTime, dur),
      heroSquashX: this.heroSquashX,
      heroSquashY: this.heroSquashY,
      heroTiltDeg: this.heroTiltDeg,
      heroGrounded: this.heroY <= 0.5,
      enemyX: this.enemyX,
      enemyY: this.enemyY,
      enemyVx: this.enemyVx,
      enemyVy: this.enemyVy,
      enemyFacing: this.enemyFacing,
      enemyHp: this.enemyHp,
      enemyMaxHp: this.enemyMaxHp,
      enemyAiState: this.enemyAiState,
      enemyScaleX: this.enemyScaleX,
      enemyScaleY: this.enemyScaleY,
      enemyTiltDeg: this.enemyTiltDeg,
      enemyOpacity: this.enemyOpacity,
      enemyHitFlash: this.enemyHitFlashTimer > 0,
      encounterState: this.encounterState,
      bandits: [
        {
          id: this.bandits[0].id,
          aiState: this.bandits[0].aiState,
          emotion: this.bandits[0].emotion,
          offsetX: this.bandits[0].offsetX,
          y: this.bandits[0].y,
          facing: this.bandits[0].facing,
          slashed: this.bandits[0].slashed,
          scared: this.bandits[0].scared,
          bark: this.bandits[0].bark,
          opacity: this.bandits[0].opacity,
          tiltDeg: this.bandits[0].tiltDeg,
        },
        {
          id: this.bandits[1].id,
          aiState: this.bandits[1].aiState,
          emotion: this.bandits[1].emotion,
          offsetX: this.bandits[1].offsetX,
          y: this.bandits[1].y,
          facing: this.bandits[1].facing,
          slashed: this.bandits[1].slashed,
          scared: this.bandits[1].scared,
          bark: this.bandits[1].bark,
          opacity: this.bandits[1].opacity,
          tiltDeg: this.bandits[1].tiltDeg,
        },
        {
          id: this.bandits[2].id,
          aiState: this.bandits[2].aiState,
          emotion: this.bandits[2].emotion,
          offsetX: this.bandits[2].offsetX,
          y: this.bandits[2].y,
          facing: this.bandits[2].facing,
          slashed: this.bandits[2].slashed,
          scared: this.bandits[2].scared,
          bark: this.bandits[2].bark,
          opacity: this.bandits[2].opacity,
          tiltDeg: this.bandits[2].tiltDeg,
        },
      ],
      cameraOffsetX: this.cameraOffsetX,
      worldScrollX: this.worldScrollX,
      worldScrollVx: this.worldScrollVx,
      shakeX: this.shakeX,
      shakeY: this.shakeY,
      hitStopTimer: this.hitStopTimer,
      scrollSpeed: this.scrollSpeed,
      particles: this.particles.slice(),
    };
  }
}
