/**
 * SmartLearn Global Physics, Biomechanics, Camera & Impact Foundation
 *
 * Shared deterministic physics primitives reused across all Realms (1–5) so that
 * player characters, NPCs, lightweight/heavy monsters, projectiles, levers, trapdoors,
 * and cameras all obey one coherent physical standard while preserving crisp 16-bit pixel art.
 */

export const WORLD_GRAVITY = 1650; // Logical units / sec^2
export const MAX_FRAME_DT = 0.05; // Clamped timestep prevents tunneling on tab switches

export type EntityPhysicsProfileId =
  | 'hero_student'
  | 'npc_villager'
  | 'monster_light'
  | 'monster_heavy'
  | 'creature_floating';

export interface EntityPhysicsProfile {
  id: EntityPhysicsProfileId;
  /** Physical mass (1.0 = student adventurer; heavy trolls/bosses = 2.4–2.8) */
  mass: number;
  maxWalkSpeed: number;
  maxRunSpeed: number;
  groundAccel: number;
  groundFriction: number;
  jumpImpulse: number;
  /** Divisor for incoming knockback impulses (heavier entities resist stagger) */
  knockbackResistance: number;
  /** Subtle landing squash intensity (kept restrained for crisp pixel art) */
  landingSquash: number;
  /** Seconds between grounded stride footstep audio contacts (0 = silent/floating) */
  footstepPeriodSec: number;
}

export const ENTITY_PHYSICS_PROFILES: Record<EntityPhysicsProfileId, EntityPhysicsProfile> = {
  hero_student: {
    id: 'hero_student',
    mass: 1.0,
    maxWalkSpeed: 145,
    maxRunSpeed: 360,
    groundAccel: 1500,
    groundFriction: 1480,
    jumpImpulse: 530,
    knockbackResistance: 1.0,
    landingSquash: 0.09,
    footstepPeriodSec: 0.24,
  },
  npc_villager: {
    id: 'npc_villager',
    mass: 0.95,
    maxWalkSpeed: 120,
    maxRunSpeed: 240,
    groundAccel: 1100,
    groundFriction: 1350,
    jumpImpulse: 420,
    knockbackResistance: 0.85,
    landingSquash: 0.07,
    footstepPeriodSec: 0.30,
  },
  monster_light: {
    id: 'monster_light',
    mass: 0.78,
    maxWalkSpeed: 170,
    maxRunSpeed: 340,
    groundAccel: 1650,
    groundFriction: 1200,
    jumpImpulse: 460,
    knockbackResistance: 0.72,
    landingSquash: 0.16,
    footstepPeriodSec: 0.22,
  },
  monster_heavy: {
    id: 'monster_heavy',
    mass: 2.5,
    maxWalkSpeed: 98,
    maxRunSpeed: 240,
    groundAccel: 940,
    groundFriction: 1850,
    jumpImpulse: 340,
    knockbackResistance: 2.35,
    landingSquash: 0.06,
    footstepPeriodSec: 0.38,
  },
  creature_floating: {
    id: 'creature_floating',
    mass: 0.65,
    maxWalkSpeed: 155,
    maxRunSpeed: 320,
    groundAccel: 1250,
    groundFriction: 900,
    jumpImpulse: 0,
    knockbackResistance: 0.8,
    landingSquash: 0.04,
    footstepPeriodSec: 0,
  },
};

export interface KinematicBody2D {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface GravityStepResult {
  grounded: boolean;
  justLanded: boolean;
  impactSpeed: number;
}

/**
 * Integrates 2D velocity, gravity, ground friction, and floor contact cleanly.
 * Returns `justLanded` and `impactSpeed` so landing SFX, dust, and squash trigger
 * strictly on the exact frame of physical ground contact.
 */
export function stepGravityBody(
  body: KinematicBody2D,
  profile: EntityPhysicsProfile,
  dt: number,
  applyFriction = true,
  gravity = WORLD_GRAVITY
): GravityStepResult {
  const safeDt = Math.min(MAX_FRAME_DT, Math.max(0, dt));
  const wasAirborne = body.y > 0.5;
  let impactSpeed = 0;

  // Horizontal integration + ground friction
  body.x += body.vx * safeDt;
  if (applyFriction && body.y <= 0.5 && Math.abs(body.vx) > 0.1) {
    const decel = profile.groundFriction * safeDt;
    if (Math.abs(body.vx) <= decel) {
      body.vx = 0;
    } else {
      body.vx -= Math.sign(body.vx) * decel;
    }
  }

  // Vertical gravity integration
  if (body.y > 0 || body.vy !== 0) {
    body.vy -= gravity * safeDt;
    body.y += body.vy * safeDt;
    if (body.y <= 0) {
      impactSpeed = Math.abs(body.vy);
      body.y = 0;
      body.vy = 0;
    }
  }

  const grounded = body.y <= 0.5;
  return {
    grounded,
    justLanded: wasAirborne && grounded,
    impactSpeed,
  };
}

/**
 * Applies a physical force impulse scaled by the target entity's mass & knockback resistance.
 */
export function applyPhysicalImpulse(
  body: KinematicBody2D,
  impulseX: number,
  impulseY: number,
  profile: EntityPhysicsProfile
): void {
  const resist = Math.max(0.4, profile.knockbackResistance);
  body.vx += impulseX / resist;
  body.vy += impulseY / Math.max(0.5, profile.mass);
}

/**
 * Smooth critically damped spring solver for camera follow, recoil recovery, and mechanical levers.
 * Eliminates sudden snapping and unnatural overshoot.
 */
export function stepCriticallyDampedSpring(
  current: number,
  target: number,
  velocity: number,
  stiffness: number,
  dt: number
): { value: number; velocity: number } {
  const safeDt = Math.min(MAX_FRAME_DT, Math.max(0, dt));
  const damping = 2 * Math.sqrt(Math.max(1, stiffness));
  const force = (target - current) * stiffness - velocity * damping;
  const nextVel = velocity + force * safeDt;
  const nextVal = current + nextVel * safeDt;
  return { value: nextVal, velocity: nextVel };
}

export interface CameraShakeState {
  trauma: number; // 0..1 normalized trauma
  x: number;
  y: number;
  clock: number;
}

/**
 * Trauma-squared damped camera shake (smooth organic decay, zero high-frequency teleport jitter).
 */
export function stepDampedCameraShake(
  state: CameraShakeState,
  dt: number,
  maxOffsetPx = 9,
  decayPerSec = 2.4
): void {
  const safeDt = Math.min(MAX_FRAME_DT, Math.max(0, dt));
  state.clock += safeDt;
  if (state.trauma <= 0.001) {
    state.trauma = 0;
    state.x = 0;
    state.y = 0;
    return;
  }
  const intensity = state.trauma * state.trauma * maxOffsetPx;
  state.x = Math.sin(state.clock * 54) * intensity;
  state.y = Math.cos(state.clock * 67) * intensity * 0.72;
  state.trauma = Math.max(0, state.trauma - decayPerSec * safeDt);
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* CENTRALIZED PHYSICS-DRIVEN LOCOMOTION ANIMATION STATE MACHINE               */
/* Reusable across player characters, NPCs, enemies, and monsters.             */
/* ─────────────────────────────────────────────────────────────────────────── */
export type LocomotionState =
  | 'IDLE'
  | 'WALK'
  | 'RUN'
  | 'JUMP_PREPARATION'
  | 'JUMP'
  | 'FALL'
  | 'LAND'
  | 'RECOVERY';

export interface LocomotionStateMachine {
  state: LocomotionState;
  stateTime: number;
  cyclePhase: number;
  frame: number;
  landTimer: number;
  recoveryTimer: number;
}

export function createLocomotionStateMachine(): LocomotionStateMachine {
  return {
    state: 'IDLE',
    stateTime: 0,
    cyclePhase: 0,
    frame: 0,
    landTimer: 0,
    recoveryTimer: 0,
  };
}

/**
 * Advances a centralized physics-driven locomotion state machine from real
 * velocity `(vx, vy)` and ground contact. Prevents foot sliding by advancing
 * walk/run frames proportionally to actual horizontal speed, and maps vertical
 * velocity directly to the 8-frame jump/fall/land/recovery sequence.
 */
export function stepLocomotionStateMachine(
  sm: LocomotionStateMachine,
  vx: number,
  vy: number,
  grounded: boolean,
  justLanded: boolean,
  profile: EntityPhysicsProfile,
  dt: number,
  walkFrames = 8,
  runFrames = 8
): LocomotionStateMachine {
  const safeDt = Math.min(MAX_FRAME_DT, Math.max(0, dt));
  const absVx = Math.abs(vx);
  let nextState: LocomotionState = sm.state;

  if (justLanded) {
    sm.landTimer = 0.14;
    sm.recoveryTimer = 0.12;
    nextState = 'LAND';
  } else if (!grounded) {
    sm.landTimer = 0;
    sm.recoveryTimer = 0;
    nextState = vy > -40 ? 'JUMP' : 'FALL';
  } else if (sm.landTimer > 0) {
    sm.landTimer = Math.max(0, sm.landTimer - safeDt);
    nextState = 'LAND';
  } else if (sm.recoveryTimer > 0 && absVx < 18) {
    sm.recoveryTimer = Math.max(0, sm.recoveryTimer - safeDt);
    nextState = 'RECOVERY';
  } else if (absVx >= profile.maxWalkSpeed * 1.15) {
    sm.recoveryTimer = 0;
    nextState = 'RUN';
  } else if (absVx >= 12) {
    sm.recoveryTimer = 0;
    nextState = 'WALK';
  } else {
    nextState = 'IDLE';
  }

  if (nextState !== sm.state) {
    sm.state = nextState;
    sm.stateTime = 0;
  } else {
    sm.stateTime += safeDt;
  }

  // Velocity-coupled frame selection (zero foot sliding!)
  if (sm.state === 'WALK') {
    const speedRatio = Math.max(0.45, absVx / Math.max(1, profile.maxWalkSpeed));
    sm.cyclePhase = (sm.cyclePhase + safeDt * 8.2 * speedRatio) % walkFrames;
    sm.frame = Math.floor(sm.cyclePhase) % walkFrames;
  } else if (sm.state === 'RUN') {
    const speedRatio = Math.max(0.65, absVx / Math.max(1, profile.maxRunSpeed));
    sm.cyclePhase = (sm.cyclePhase + safeDt * 12.2 * speedRatio) % runFrames;
    sm.frame = Math.floor(sm.cyclePhase) % runFrames;
  } else if (sm.state === 'JUMP') {
    // 0: takeoff stretch (jump2), 1: rising (jump3), 2: tuck (jump4), 3: apex (jump5)
    if (vy > profile.jumpImpulse * 0.64) sm.frame = 0;
    else if (vy > profile.jumpImpulse * 0.34) sm.frame = 1;
    else if (vy > profile.jumpImpulse * 0.1) sm.frame = 2;
    else sm.frame = 3;
  } else {
    sm.frame = 0;
  }

  return sm;
}

/**
 * True parabolic projectile / jump arc sampler returning both position and exact flight tangent angle.
 */
export function sampleParabolicArc(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  progress: number,
  arcHeight: number
): { x: number; y: number; angleDeg: number } {
  const t = Math.max(0, Math.min(1, progress));
  const x = startX + (endX - startX) * t;
  const linearY = startY + (endY - startY) * t;
  // Standard vertical parabola: 4 * t * (1 - t) peaks cleanly at t = 0.5
  const arcOffset = 4 * t * (1 - t) * arcHeight;
  const y = linearY - arcOffset;

  // Analytical derivative for smooth physical orientation along the flight path
  const dx = endX - startX;
  const dy = endY - startY - 4 * (1 - 2 * t) * arcHeight;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angleDeg };
}

/**
 * Mass-scaled hit-stop freeze duration (in seconds) so heavy/critical impacts feel weighty.
 */
export function computeImpactHitStopSec(isCritical: boolean, targetMass = 1.0): number {
  const base = isCritical ? 0.075 : 0.038;
  const massFactor = Math.min(1.4, Math.max(0.85, 0.8 + targetMass * 0.2));
  return base * massFactor;
}
