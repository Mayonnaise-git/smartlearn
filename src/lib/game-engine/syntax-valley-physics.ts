/**
 * Syntax Valley — Delta-Time 2D Physics, Movement & Animation State Engine
 *
 * Drives natural momentum-based movement (acceleration, deceleration, weight transfer),
 * parabolic gravity jumping with anticipation & landing compression, multi-phase sword
 * attacks with synchronized active-frame hit triggers, enemy physics & knockback,
 * subtle camera tracking/shake, and a lightweight pixel particle pool.
 */

export type HeroAnimState =
  | 'IDLE'
  | 'CASUAL'
  | 'WALK'
  | 'RUN'
  | 'JUMP_ANTICIPATION'
  | 'JUMP'
  | 'FALL'
  | 'LAND'
  | 'TURN'
  | 'SWING'
  | 'JUMP_ATTACK'
  | 'QUICK_SLICE'
  | 'COMBO'
  | 'HURT'
  | 'KNOCKBACK'
  | 'SHOCKED'
  | 'CHEER'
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

export interface PixelParticle {
  id: number;
  x: number;
  y: number; // height above ground
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface StagePhysicsSnapshot {
  // Hero physical state (stage coordinate system: 0..1000 logical width, y >= 0 height above bridge)
  heroX: number;
  heroY: number;
  heroVx: number;
  heroVy: number;
  heroFacing: 1 | -1;
  heroState: HeroAnimState;
  heroStateTime: number;
  heroAnimFrame: number; // discrete pixel frame index
  heroAttackPhase: AttackPhase;
  heroSquashX: number;
  heroSquashY: number;
  heroTiltDeg: number;
  heroGrounded: boolean;

  // Enemy / NPC physical state
  enemyX: number;
  enemyY: number;
  enemyVx: number;
  enemyVy: number;
  enemyFacing: 1 | -1;
  enemyScaleX: number;
  enemyScaleY: number;
  enemyTiltDeg: number;
  enemyOpacity: number;
  enemyHitFlash: boolean;

  // Camera & Juice
  cameraOffsetX: number;
  shakeX: number;
  shakeY: number;
  hitStopTimer: number;
  scrollSpeed: number;

  // Lightweight pixel dust & impact particles
  particles: PixelParticle[];
}

export const STAGE_LOGICAL_WIDTH = 1000;
export const HERO_HOME_X = 145;
export const ENEMY_HOME_X = 815;
export const HERO_COLLISION_HALF_W = 34;
export const ENEMY_COLLISION_HALF_W = 46;

const GRAVITY = 1650; // logical px/s^2
const MAX_WALK_SPEED = 145;
const MAX_RUN_SPEED = 430;
const GROUND_ACCEL = 1650;
const GROUND_FRICTION = 1480;
const JUMP_IMPULSE = 530;
const JUMP_ATTACK_IMPULSE = 590;

const STATE_PRIORITY: Record<HeroAnimState, number> = {
  IDLE: 0,
  CASUAL: 0,
  WALK: 1,
  TURN: 2,
  RUN: 2,
  JUMP_ANTICIPATION: 3,
  JUMP: 3,
  FALL: 3,
  LAND: 3,
  INTERACT: 4,
  PICKUP: 4,
  USE_ITEM: 4,
  CHEER: 4,
  SWING: 5,
  QUICK_SLICE: 5,
  JUMP_ATTACK: 5,
  COMBO: 5,
  HURT: 6,
  KNOCKBACK: 6,
  SHOCKED: 6,
};

export function getAttackPhase(state: HeroAnimState, stateTime: number, duration: number): AttackPhase {
  if (state !== 'SWING' && state !== 'QUICK_SLICE' && state !== 'JUMP_ATTACK' && state !== 'COMBO') {
    return 'none';
  }
  const p = Math.min(1, Math.max(0, stateTime / Math.max(0.01, duration)));
  if (p < 0.16) return 'anticipation';
  if (p < 0.34) return 'windup';
  if (p < 0.64) return 'active';
  if (p < 0.84) return 'follow_through';
  return 'recovery';
}

interface PendingAction {
  kind: 'engage_attack' | 'engage_help' | 'walk_off' | 'enter_stage' | 'return_home';
  targetX: number;
  attackStyle?: 'SWING' | 'JUMP_ATTACK' | 'QUICK_SLICE';
  helpState?: 'PICKUP' | 'USE_ITEM' | 'CHEER';
  onActiveHit?: () => void;
  onComplete?: () => void;
  hitFired?: boolean;
  jumped?: boolean;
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

  // State duration tracking
  private lockedStateDuration = 0;
  private attackHitCallback: (() => void) | null = null;
  private attackHitFired = false;
  private attackCompleteCallback: (() => void) | null = null;
  private walkCycleClock = 0;
  private dustCooldown = 0;

  // Enemy physics
  enemyX = ENEMY_HOME_X;
  enemyY = 0;
  enemyVx = 0;
  enemyVy = 0;
  enemyFacing: 1 | -1 = -1;
  enemyScaleX = 1;
  enemyScaleY = 1;
  enemyTiltDeg = 0;
  enemyOpacity = 1;
  enemyHitFlashTimer = 0;
  enemyBaseX = ENEMY_HOME_X;

  // Scripted choreography & player free-move input
  private pendingAction: PendingAction | null = null;
  private monsterScript: MonsterAttackScript | null = null;
  private inputLeft = false;
  private inputRight = false;
  private inputSprint = false;

  // Camera & Juice
  cameraOffsetX = 0;
  private shakeTrauma = 0;
  shakeX = 0;
  shakeY = 0;
  hitStopTimer = 0;
  scrollSpeed = 0;

  // Particles
  particles: PixelParticle[] = [];
  private nextParticleId = 1;

  resetForEncounter(isNpc: boolean, entrance = false) {
    this.defaultRestState = isNpc ? 'CASUAL' : 'IDLE';
    this.pendingAction = null;
    this.monsterScript = null;
    this.attackHitCallback = null;
    this.attackCompleteCallback = null;
    this.attackHitFired = false;
    this.lockedStateDuration = 0;
    this.hitStopTimer = 0;
    this.shakeTrauma = 0;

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
    this.enemyScaleX = 1;
    this.enemyScaleY = 1;
    this.enemyTiltDeg = 0;
    this.enemyOpacity = 1;
    this.enemyHitFlashTimer = 0;
    this.particles = [];

    if (entrance) {
      this.heroX = -60;
      this.heroVx = 310;
      this.setHeroState('RUN', true);
      this.pendingAction = {
        kind: 'enter_stage',
        targetX: HERO_HOME_X,
      };
    } else {
      this.heroX = HERO_HOME_X;
      this.heroVx = 0;
      this.setHeroState(this.defaultRestState, true);
    }
  }

  setInput(left: boolean, right: boolean, sprint = false) {
    this.inputLeft = left;
    this.inputRight = right;
    this.inputSprint = sprint;
  }

  triggerJump() {
    if (this.pendingAction || this.heroY > 2) return;
    if (STATE_PRIORITY[this.heroState] >= 5) return;
    this.setHeroState('JUMP_ANTICIPATION', true);
    this.lockedStateDuration = 0.075;
    this.heroSquashX = 1.16;
    this.heroSquashY = 0.84;
  }

  triggerHeroAttack(
    style: 'SWING' | 'JUMP_ATTACK' | 'QUICK_SLICE',
    targetX: number,
    onActiveHit?: () => void,
    onComplete?: () => void
  ) {
    this.pendingAction = {
      kind: 'engage_attack',
      targetX,
      attackStyle: style,
      onActiveHit,
      onComplete,
      hitFired: false,
      jumped: false,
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
      onActiveHit,
      onComplete,
      hitFired: false,
    };
    this.heroFacing = targetX >= this.heroX ? 1 : -1;
    this.setHeroState('RUN', true);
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
    this.heroVx = knockbackDir * (shocked ? 120 : 210);
    this.heroVy = shocked ? 140 : 190;
    this.setHeroState(shocked ? 'SHOCKED' : 'HURT', true);
    this.lockedStateDuration = shocked ? 0.82 : 0.56;
    this.addShake(shocked ? 8 : 6);
    this.spawnBurst(this.heroX, 34, '#f43f5e', 7);
  }

  triggerHeroCheer() {
    this.pendingAction = null;
    this.heroVx = 0;
    this.heroVy = 260;
    this.setHeroState('CHEER', true);
    this.lockedStateDuration = 1.4;
    this.spawnBurst(this.heroX, 46, '#fde047', 10);
  }

  triggerEnemyKnockback(isCritical = false) {
    this.enemyVx = isCritical ? 320 : 215;
    this.enemyVy = isCritical ? 210 : 135;
    this.enemyHitFlashTimer = 0.24;
    this.enemyTiltDeg = 12;
    this.enemyScaleX = 0.86;
    this.enemyScaleY = 1.15;
    this.hitStopTimer = isCritical ? 0.065 : 0.04;
    this.addShake(isCritical ? 11 : 5.5);
    this.spawnBurst(this.enemyX - 18, 42, isCritical ? '#fde047' : '#38bdf8', isCritical ? 12 : 8);
    this.spawnDust(this.enemyX, 5, -1);
  }

  triggerMonsterAttack(
    kind: 'slime_hops' | 'troll_crazy' | 'wraith_scare',
    onHit?: () => void,
    onComplete?: () => void
  ) {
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

    // Hit-stop freeze frame for crunchy combat impact!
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

    this.updateHero(dt);
    this.updateEnemy(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);
    this.updateShake(dt);

    return this.snapshot();
  }

  private updateHero(dt: number) {
    const prevY = this.heroY;

    // 1) Process scripted choreography (dash-to-attack, jump-attack, walk-off, entrance)
    if (this.pendingAction) {
      const act = this.pendingAction;
      const dx = act.targetX - this.heroX;
      const dist = Math.abs(dx);
      const dir: 1 | -1 = dx >= 0 ? 1 : -1;

      if (act.kind === 'engage_attack') {
        // For JUMP_ATTACK, launch into a real parabolic leap ~175px before the target!
        if (act.attackStyle === 'JUMP_ATTACK' && !act.jumped && dist < 210) {
          act.jumped = true;
          this.heroVy = JUMP_ATTACK_IMPULSE;
          this.heroVx = dir * 320;
          this.heroSquashX = 0.86;
          this.heroSquashY = 1.18;
          this.spawnDust(this.heroX, 5, -dir as 1 | -1);
          this.setHeroState('JUMP_ATTACK', true);
          this.lockedStateDuration = 0.64;
          this.attackHitCallback = act.onActiveHit ?? null;
          this.attackCompleteCallback = act.onComplete ?? null;
          this.attackHitFired = false;
          this.pendingAction = null;
        } else if (dist > 26) {
          this.heroFacing = dir;
          const targetSpd = act.attackStyle === 'QUICK_SLICE' ? 560 : 450;
          this.heroVx += (dir * targetSpd - this.heroVx) * Math.min(1, dt * 14);
          this.setHeroState(Math.abs(this.heroVx) > 130 ? 'RUN' : 'WALK', true);
        } else {
          // Arrived at melee distance -> execute multi-phase sword strike!
          this.heroX = act.targetX;
          this.heroVx = dir * 65; // slight forward lunge momentum
          const st = act.attackStyle ?? 'SWING';
          this.setHeroState(st, true);
          this.lockedStateDuration = st === 'QUICK_SLICE' ? 0.54 : 0.62;
          this.attackHitCallback = act.onActiveHit ?? null;
          this.attackCompleteCallback = act.onComplete ?? null;
          this.attackHitFired = false;
          this.pendingAction = null;
        }
      } else if (act.kind === 'engage_help') {
        if (dist > 22) {
          this.heroFacing = dir;
          this.heroVx += (dir * 380 - this.heroVx) * Math.min(1, dt * 12);
          this.setHeroState(Math.abs(this.heroVx) > 130 ? 'RUN' : 'WALK', true);
        } else {
          this.heroX = act.targetX;
          this.heroVx = 0;
          const st = act.helpState ?? 'CHEER';
          this.setHeroState(st, true);
          this.lockedStateDuration = 0.72;
          act.onActiveHit?.();
          this.attackCompleteCallback = act.onComplete ?? null;
          this.pendingAction = null;
        }
      } else if (act.kind === 'walk_off') {
        this.heroFacing = 1;
        this.heroVx += (430 - this.heroVx) * Math.min(1, dt * 9);
        this.setHeroState('RUN', true);
        if (this.heroX >= act.targetX) {
          const cb = act.onComplete;
          this.pendingAction = null;
          cb?.();
        }
      } else if (act.kind === 'enter_stage') {
        this.heroFacing = 1;
        if (dist > 14) {
          // Smooth deceleration as hero arrives at home position!
          const desired = Math.min(340, Math.max(85, dist * 2.8));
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
      // Crouch anticipation before takeoff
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
      this.heroState === 'COMBO'
    ) {
      // Attack phase progression + synchronized active-frame hit detection!
      const dur = this.heroState === 'QUICK_SLICE' ? 0.54 : this.heroState === 'JUMP_ATTACK' ? 0.64 : 0.62;
      const phase = getAttackPhase(this.heroState, this.heroStateTime, dur);

      // Gentle deceleration during ground follow-through
      if (this.heroY <= 0) {
        this.heroVx *= Math.max(0, 1 - dt * 10);
      } else {
        this.heroVx *= Math.max(0, 1 - dt * 2.2);
      }

      if (phase === 'active' && !this.attackHitFired) {
        this.attackHitFired = true;
        const cb = this.attackHitCallback;
        this.attackHitCallback = null;
        cb?.();
      }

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
      // Free keyboard movement (optional playground walk/run/turn/stop on the bridge!)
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
        // Natural friction deceleration
        if (Math.abs(this.heroVx) <= GROUND_FRICTION * dt) {
          this.heroVx = 0;
        } else {
          this.heroVx -= Math.sign(this.heroVx) * GROUND_FRICTION * dt;
        }
      }

      // Grounded locomotion state selection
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

    // 2) Integrate position & gravity
    this.heroX += this.heroVx * dt;
    if (this.heroY > 0 || this.heroVy > 0) {
      this.heroVy -= GRAVITY * dt;
      this.heroY += this.heroVy * dt;
      if (this.heroY > 0 && STATE_PRIORITY[this.heroState] < 4) {
        this.setHeroState(this.heroVy > -40 ? 'JUMP' : 'FALL', true);
      }
    }

    // 3) Ground collision & landing impact physics!
    if (this.heroY <= 0) {
      if (prevY > 0.5 && this.heroVy < -60) {
        // Landed from jump/fall -> absorb impact with squash + landing dust!
        const impactStrength = Math.min(1, Math.abs(this.heroVy) / 560);
        this.heroSquashX = 1 + 0.2 * impactStrength;
        this.heroSquashY = 1 - 0.18 * impactStrength;
        this.spawnDust(this.heroX, Math.round(3 + 4 * impactStrength), -this.heroFacing as 1 | -1);
        if (STATE_PRIORITY[this.heroState] <= 3) {
          this.setHeroState('LAND', true);
          this.lockedStateDuration = 0.11;
        }
      }
      this.heroY = 0;
      this.heroVy = 0;
    }

    // 4) Stage & entity boundary collision (when not entering/exiting)
    if (!this.pendingAction || (this.pendingAction.kind !== 'walk_off' && this.pendingAction.kind !== 'enter_stage')) {
      const minX = 48;
      const maxEnemyStop = this.enemyX - HERO_COLLISION_HALF_W - ENEMY_COLLISION_HALF_W;
      const maxX = Math.max(minX + 60, Math.min(STAGE_LOGICAL_WIDTH - 48, maxEnemyStop));
      if (this.heroX < minX) {
        this.heroX = minX;
        if (this.heroVx < 0) this.heroVx = 0;
      } else if (this.heroX > maxX && !this.pendingAction) {
        this.heroX = maxX;
        if (this.heroVx > 0) this.heroVx = 0;
      }
    }

    // 5) Secondary motion: elastic squash/stretch recovery, forward acceleration lean, footstep dust
    this.heroSquashX += (1 - this.heroSquashX) * Math.min(1, dt * 14);
    this.heroSquashY += (1 - this.heroSquashY) * Math.min(1, dt * 14);

    const targetTilt =
      this.heroState === 'RUN'
        ? this.heroFacing * 5.5
        : this.heroState === 'WALK'
          ? this.heroFacing * 2
          : this.heroState === 'HURT'
            ? -this.heroFacing * 9
            : 0;
    this.heroTiltDeg += (targetTilt - this.heroTiltDeg) * Math.min(1, dt * 12);

    // Advance walk/run cycle proportional to real ground velocity so feet NEVER slide!
    if (this.heroState === 'RUN' || this.heroState === 'WALK') {
      const speedFactor = Math.max(0.65, Math.abs(this.heroVx) / 140);
      this.walkCycleClock += dt * speedFactor * 4.2;
      if (this.heroState === 'RUN' && this.heroY <= 0 && this.dustCooldown <= 0) {
        this.spawnDust(this.heroX - this.heroFacing * 14, 2, -this.heroFacing as 1 | -1);
        this.dustCooldown = 0.14;
      }
    } else {
      this.walkCycleClock = 0;
    }

    // Background parallax scroll speed tied to actual hero run speed when traversing
    const isTraversing =
      this.pendingAction?.kind === 'walk_off' || this.pendingAction?.kind === 'enter_stage';
    const targetScroll = isTraversing ? Math.abs(this.heroVx) * 0.45 : 0;
    this.scrollSpeed += (targetScroll - this.scrollSpeed) * Math.min(1, dt * 8);
  }

  private updateEnemy(dt: number) {
    if (this.enemyHitFlashTimer > 0) {
      this.enemyHitFlashTimer = Math.max(0, this.enemyHitFlashTimer - dt);
    }

    if (this.monsterScript) {
      const sc = this.monsterScript;
      sc.elapsed += dt;
      const targetX = this.heroX + HERO_COLLISION_HALF_W + ENEMY_COLLISION_HALF_W + 18;

      if (sc.kind === 'slime_hops') {
        if (!sc.returning) {
          // 3 cute physical parabolic hops toward the hero!
          if (this.enemyY <= 0 && sc.hopCount < 3) {
            sc.hopCount += 1;
            const remainingDist = Math.max(40, this.enemyX - targetX);
            const hopDx = remainingDist / (4 - sc.hopCount);
            this.enemyVy = 360;
            this.enemyVx = -hopDx * 2.6;
            this.enemyScaleX = 0.82;
            this.enemyScaleY = 1.22;
            this.spawnDust(this.enemyX, 3, 1);
          }
          if (!sc.hitFired && (this.enemyX <= targetX + 35 || sc.elapsed >= 0.48)) {
            sc.hitFired = true;
            sc.onHit?.();
          }
          if (sc.elapsed >= 0.92) {
            sc.returning = true;
          }
        } else {
          // Hop cleanly back to home spot
          const dx = this.enemyBaseX - this.enemyX;
          this.enemyVx += (Math.min(420, dx * 4) - this.enemyVx) * Math.min(1, dt * 10);
          if (Math.abs(dx) < 12) {
            this.enemyX = this.enemyBaseX;
            this.enemyVx = 0;
            const cb = sc.onComplete;
            this.monsterScript = null;
            cb?.();
          }
        }
      } else if (sc.kind === 'troll_crazy') {
        if (!sc.returning) {
          // Heavy accelerating stomp-charge toward hero!
          const dx = targetX - this.enemyX;
          if (Math.abs(dx) > 16) {
            this.enemyVx += (-640 - this.enemyVx) * Math.min(1, dt * 8);
            if (this.enemyY <= 0) {
              this.enemyVy = 220;
              this.enemyTiltDeg = sc.hopCount % 2 === 0 ? -11 : 11;
              sc.hopCount += 1;
              this.addShake(2.2);
              this.spawnDust(this.enemyX, 3, 1);
            }
          } else {
            this.enemyVx = 0;
          }
          if (!sc.hitFired && (this.enemyX <= targetX + 40 || sc.elapsed >= 0.42)) {
            sc.hitFired = true;
            this.addShake(7.5);
            sc.onHit?.();
          }
          if (sc.elapsed >= 0.96) {
            sc.returning = true;
          }
        } else {
          const dx = this.enemyBaseX - this.enemyX;
          this.enemyVx += (Math.min(460, dx * 4.2) - this.enemyVx) * Math.min(1, dt * 10);
          if (Math.abs(dx) < 12) {
            this.enemyX = this.enemyBaseX;
            this.enemyVx = 0;
            this.enemyTiltDeg = 0;
            const cb = sc.onComplete;
            this.monsterScript = null;
            cb?.();
          }
        }
      } else if (sc.kind === 'wraith_scare') {
        // Phase-vanish -> blink right in front of hero -> jumpscare -> vanish back!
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
          const cb = sc.onComplete;
          this.monsterScript = null;
          cb?.();
        }
      }
    } else {
      // Knockback friction & gentle return to home X
      this.enemyVx *= Math.max(0, 1 - dt * 6.5);
      if (Math.abs(this.enemyVx) < 14 && Math.abs(this.enemyX - this.enemyBaseX) > 2) {
        this.enemyX += (this.enemyBaseX - this.enemyX) * Math.min(1, dt * 4);
      }
    }

    // Integrate enemy position & gravity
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

  private updateCamera(dt: number) {
    // Subtle camera lead that tracks hero movement without jarring zooms
    const normalizedHero = (this.heroX - HERO_HOME_X) / (STAGE_LOGICAL_WIDTH * 0.6);
    const targetCamX = Math.max(-18, Math.min(26, normalizedHero * 22));
    this.cameraOffsetX += (targetCamX - this.cameraOffsetX) * Math.min(1, dt * 5.5);
  }

  private updateShake(dt: number) {
    if (this.shakeTrauma > 0.05) {
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeTrauma;
      this.shakeY = (Math.random() - 0.5) * 1.4 * this.shakeTrauma;
      this.shakeTrauma *= Math.max(0, 1 - dt * 14);
    } else {
      this.shakeTrauma = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  private computeHeroFrame(): number {
    switch (this.heroState) {
      case 'WALK':
        return Math.floor(this.walkCycleClock) % 6;
      case 'RUN':
        return Math.floor(this.walkCycleClock * 1.45) % 6;
      case 'IDLE':
      case 'CASUAL':
        return Math.floor(this.heroStateTime * 2.2) % 4;
      case 'SWING':
      case 'QUICK_SLICE':
      case 'JUMP_ATTACK':
      case 'COMBO': {
        const dur = this.heroState === 'QUICK_SLICE' ? 0.54 : this.heroState === 'JUMP_ATTACK' ? 0.64 : 0.62;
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
      this.heroState === 'QUICK_SLICE' ? 0.54 : this.heroState === 'JUMP_ATTACK' ? 0.64 : 0.62;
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
      enemyScaleX: this.enemyScaleX,
      enemyScaleY: this.enemyScaleY,
      enemyTiltDeg: this.enemyTiltDeg,
      enemyOpacity: this.enemyOpacity,
      enemyHitFlash: this.enemyHitFlashTimer > 0,
      cameraOffsetX: this.cameraOffsetX,
      shakeX: this.shakeX,
      shakeY: this.shakeY,
      hitStopTimer: this.hitStopTimer,
      scrollSpeed: this.scrollSpeed,
      particles: this.particles.slice(),
    };
  }
}
