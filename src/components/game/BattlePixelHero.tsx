'use client';

import React, { useEffect, useRef } from 'react';
import type {
  CharacterConfig,
  EyeColor,
  HairColor,
  SkinTone,
} from '@/components/character/PixelCharacter';
import type { HeroAnimState } from '@/lib/game-engine/syntax-valley-physics';

export type BattleHeroPose =
  | 'idle'
  | 'casual'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'swing'
  | 'jump_attack'
  | 'quick_slice'
  | 'hurt'
  | 'shocked'
  | 'cheer'
  | 'dance'
  | 'kneel_weep';

type InternalHeroAnimState = HeroAnimState | 'KNEEL_WEEP';

const SKIN: Record<SkinTone, { base: string; shadow: string; highlight: string }> = {
  light:        { base: '#FDDBB4', shadow: '#D8A074', highlight: '#FFF0D8' },
  medium_light: { base: '#F1C27D', shadow: '#C08552', highlight: '#F9DAA6' },
  medium:       { base: '#C68642', shadow: '#945724', highlight: '#DEA868' },
  tan:          { base: '#A0522D', shadow: '#743416', highlight: '#BE6E44' },
  dark:         { base: '#6B3A2A', shadow: '#461F10', highlight: '#854D3A' },
};

const HAIR: Record<HairColor, { base: string; shadow: string; highlight: string }> = {
  black:      { base: '#2A2118', shadow: '#16100A', highlight: '#463A30' },
  brown:      { base: '#7A4A2A', shadow: '#4A280E', highlight: '#A26844' },
  dark_brown: { base: '#3D2010', shadow: '#221006', highlight: '#5E341C' },
  auburn:     { base: '#922B0C', shadow: '#641806', highlight: '#C2441A' },
  blonde:     { base: '#D4A820', shadow: '#9B7214', highlight: '#F2D04E' },
  gray:       { base: '#8A8A82', shadow: '#54544A', highlight: '#B2B2AA' },
};

const EYES: Record<EyeColor, { iris: string; shine: string }> = {
  dark:    { iris: '#1A1208', shine: '#FFFFFF' },
  brown:   { iris: '#7A4A2A', shine: '#FDF6E2' },
  blue:    { iris: '#2575FC', shine: '#E1F5FE' },
  emerald: { iris: '#2E8B57', shine: '#E8F5E9' },
  amber:   { iris: '#D48806', shine: '#FFFBE6' },
  violet:  { iris: '#8A2BE2', shine: '#F9F0FF' },
};

// Consistent 16-bit pixel canvas with fixed ground anchor flush at bottom so feet NEVER float!
const CW = 66;
const CH = 60;
const GROUND_Y = 58;

class PixelBuffer {
  grid: (string | null)[][];
  constructor(public w: number, public h: number) {
    this.grid = Array.from({ length: h }, () => Array<string | null>(w).fill(null));
  }
  set(x: number, y: number, color: string) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < this.w && iy >= 0 && iy < this.h) {
      this.grid[iy][ix] = color;
    }
  }
  rect(x: number, y: number, w: number, h: number, color: string) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.set(x + dx, y + dy, color);
      }
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, color: string, thickness = 1) {
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let cx = Math.round(x0);
    let cy = Math.round(y0);
    const ex = Math.round(x1);
    const ey = Math.round(y1);
    while (true) {
      this.rect(cx, cy, thickness, thickness, color);
      if (cx === ex && cy === ey) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  }
  renderTo(ctx: CanvasRenderingContext2D, outlineColor = '#0E0A14') {
    // Pass 1: crisp 1px dark outline
    ctx.fillStyle = outlineColor;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.grid[y][x] !== null) continue;
        const touches =
          (y > 0 && this.grid[y - 1][x] !== null) ||
          (y < this.h - 1 && this.grid[y + 1][x] !== null) ||
          (x > 0 && this.grid[y][x - 1] !== null) ||
          (x < this.w - 1 && this.grid[y][x + 1] !== null);
        if (touches) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    // Pass 2: shaded pixel fill
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const c = this.grid[y][x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
}

function drawArcaneStaff(
  buf: PixelBuffer,
  hx: number,
  hy: number,
  mode: 'ready' | 'raised' | 'lever'
) {
  const shaftDark = '#78350F';
  const shaftMid = '#B45309';
  const gold = '#FBBF24';
  const goldHi = '#FEF08A';
  const orbOuter = '#0284C7';
  const orbMid = '#38BDF8';
  const orbCore = '#E0F2FE';
  const runeViolet = '#C084FC';

  if (mode === 'raised') {
    // Staff held high overhead to channel the Arcane Logic Blast!
    buf.line(hx, hy + 9, hx + 1, hy - 13, shaftDark, 1);
    buf.line(hx + 1, hy + 9, hx + 2, hy - 13, shaftMid, 1);
    // Gold grip collar right at the hand
    buf.rect(hx, hy - 1, 2, 2, gold);
    // Ornate golden finial prongs cradling the arcane crystal
    buf.rect(hx - 1, hy - 14, 5, 2, gold);
    buf.set(hx - 1, hy - 16, goldHi);
    buf.set(hx + 3, hy - 16, goldHi);
    // Glowing arcane crystal orb
    buf.rect(hx, hy - 18, 3, 4, orbOuter);
    buf.rect(hx, hy - 17, 3, 2, orbMid);
    buf.set(hx + 1, hy - 17, orbCore);
    buf.set(hx + 1, hy - 19, runeViolet);
  } else if (mode === 'lever') {
    // Held firmly in hand while pulling the gatehouse lever
    buf.line(hx - 1, hy + 10, hx + 3, hy - 12, shaftDark, 1);
    buf.line(hx, hy + 10, hx + 4, hy - 12, shaftMid, 1);
    buf.rect(hx, hy - 1, 2, 2, gold);
    buf.rect(hx + 2, hy - 13, 4, 2, gold);
    buf.rect(hx + 2, hy - 16, 3, 3, orbMid);
    buf.set(hx + 3, hy - 15, orbCore);
  } else {
    // Upright royal gatekeeper stance — gripped right in the hero's hand!
    buf.line(hx, hy + 11, hx + 2, hy - 13, shaftDark, 1);
    buf.line(hx + 1, hy + 11, hx + 3, hy - 13, shaftMid, 1);
    // Gold collar at hand & base ferrule
    buf.rect(hx, hy - 1, 2, 2, gold);
    buf.rect(hx, hy + 10, 2, 2, gold);
    // Ornate golden crown & prongs at staff tip
    buf.rect(hx + 1, hy - 14, 4, 2, gold);
    buf.set(hx + 1, hy - 16, goldHi);
    buf.set(hx + 4, hy - 16, goldHi);
    // Glowing cyan/violet arcane orb
    buf.rect(hx + 1, hy - 18, 3, 4, orbOuter);
    buf.rect(hx + 2, hy - 17, 2, 2, orbMid);
    buf.set(hx + 2, hy - 17, orbCore);
    buf.set(hx + 2, hy - 15, runeViolet);
  }
}

type SwordAngle = 'ready' | 'coil_back' | 'high_up' | 'cleave_mid' | 'cleave_low' | 'thrust' | 'trail_back' | 'cheer_up';

function drawArcaneSword(buf: PixelBuffer, hx: number, hy: number, angle: SwordAngle) {
  const hilt = '#78350F';
  const guard = '#FBBF24';
  const guardHi = '#FEF08A';
  const steelHi = '#F8FAFC';
  const steelMid = '#CBD5E1';
  const steelShade = '#64748B';
  const runeCyan = '#38BDF8';

  if (angle === 'ready') {
    buf.line(hx - 2, hy + 2, hx, hy, hilt, 1);
    buf.line(hx - 1, hy - 2, hx + 2, hy + 1, guard, 1);
    buf.set(hx, hy - 1, guardHi);
    buf.line(hx + 2, hy - 1, hx + 16, hy - 15, steelShade, 1);
    buf.line(hx + 1, hy - 2, hx + 15, hy - 16, steelHi, 1);
    buf.line(hx + 2, hy - 2, hx + 14, hy - 14, steelMid, 1);
    buf.set(hx + 5, hy - 5, runeCyan);
    buf.set(hx + 9, hy - 9, runeCyan);
    buf.set(hx + 13, hy - 13, runeCyan);
    buf.set(hx + 16, hy - 16, '#FFFFFF');
  } else if (angle === 'coil_back') {
    buf.line(hx + 1, hy + 1, hx, hy, hilt, 1);
    buf.line(hx - 1, hy - 2, hx - 1, hy + 2, guard, 1);
    buf.line(hx - 2, hy - 1, hx - 14, hy - 11, steelHi, 1);
    buf.line(hx - 2, hy, hx - 13, hy - 10, runeCyan, 1);
  } else if (angle === 'high_up') {
    buf.line(hx, hy + 2, hx, hy, hilt, 1);
    buf.line(hx - 2, hy - 1, hx + 2, hy - 1, guard, 1);
    buf.set(hx, hy - 1, guardHi);
    buf.line(hx, hy - 2, hx - 6, hy - 19, steelShade, 1);
    buf.line(hx - 1, hy - 2, hx - 7, hy - 19, steelHi, 1);
    buf.set(hx - 3, hy - 8, runeCyan);
    buf.set(hx - 5, hy - 14, runeCyan);
    buf.set(hx - 7, hy - 19, '#FFFFFF');
  } else if (angle === 'cleave_mid') {
    buf.line(hx - 2, hy, hx, hy, hilt, 1);
    buf.line(hx, hy - 2, hx, hy + 2, guard, 1);
    buf.line(hx + 1, hy - 1, hx + 19, hy - 3, steelHi, 1);
    buf.line(hx + 1, hy, hx + 18, hy - 2, runeCyan, 1);
    buf.set(hx + 19, hy - 3, '#FFFFFF');
  } else if (angle === 'cleave_low') {
    buf.line(hx - 2, hy - 2, hx, hy, hilt, 1);
    buf.line(hx + 1, hy - 2, hx - 2, hy + 1, guard, 1);
    buf.line(hx + 1, hy + 1, hx + 16, hy + 13, steelHi, 1);
    buf.line(hx, hy + 2, hx + 15, hy + 14, runeCyan, 1);
    buf.set(hx + 16, hy + 13, '#FFFFFF');
  } else if (angle === 'thrust') {
    buf.line(hx - 3, hy, hx - 1, hy, hilt, 1);
    buf.line(hx, hy - 2, hx, hy + 2, guard, 1);
    buf.line(hx + 1, hy, hx + 20, hy, steelHi, 1);
    buf.line(hx + 1, hy + 1, hx + 19, hy + 1, runeCyan, 1);
    buf.set(hx + 20, hy, '#FFFFFF');
  } else if (angle === 'cheer_up') {
    buf.line(hx, hy + 2, hx, hy, hilt, 1);
    buf.line(hx - 2, hy - 1, hx + 2, hy - 1, guard, 1);
    buf.line(hx, hy - 2, hx, hy - 18, steelHi, 1);
    buf.line(hx + 1, hy - 2, hx + 1, hy - 17, steelMid, 1);
    buf.set(hx, hy - 7, runeCyan);
    buf.set(hx, hy - 13, runeCyan);
    buf.set(hx, hy - 18, '#FFFFFF');
  } else {
    // trail_back while sprinting
    buf.line(hx + 1, hy + 1, hx - 1, hy, hilt, 1);
    buf.line(hx - 2, hy - 1, hx - 1, hy + 2, guard, 1);
    buf.line(hx - 3, hy - 1, hx - 15, hy - 7, steelHi, 1);
    buf.line(hx - 3, hy, hx - 14, hy - 6, runeCyan, 1);
  }
}

/** Draw a jointed 2-segment pixel leg (hip -> knee -> ankle -> shoe) */
function drawJointedLeg(
  buf: PixelBuffer,
  hipX: number,
  hipY: number,
  kneeX: number,
  kneeY: number,
  footX: number,
  footY: number,
  pantMain: string,
  pantShade: string,
  shoeMain: string,
  shoeHi: string,
  isSkirtFemale: boolean,
  skBase: string
) {
  // Upper thigh
  buf.line(hipX, hipY, kneeX, kneeY, pantMain, 3);
  buf.line(hipX, hipY, kneeX, kneeY, pantShade, 1);
  // Lower shin (bare knee/calf + white sock for skirt uniform, olive slacks for pants)
  if (isSkirtFemale) {
    buf.line(kneeX, kneeY, footX, footY - 2, skBase, 2);
    buf.rect(footX - 1, footY - 3, 3, 2, '#F1F5F9');
  } else {
    buf.line(kneeX, kneeY, footX, footY - 1, pantMain, 3);
    buf.line(kneeX, kneeY, footX, footY - 1, pantShade, 1);
  }
  // Grounded pixel shoe
  buf.rect(footX - 1, footY - 1, 5, 3, shoeMain);
  buf.rect(footX, footY - 1, 3, 1, shoeHi);
}

/** 6-frame natural walk kinematics (Contact -> Down -> Passing -> Opp Contact -> Opp Down -> Opp Passing) */
const WALK_KINEMATICS = [
  // Frame 0: Right Contact (right foot forward heel, left foot back toe, left arm fwd, right arm back)
  { bob: 0, lKnee: [-3, 6], lFoot: [-7, 13], rKnee: [3, 6], rFoot: [6, 13], bArm: [5, 7], fArm: [-4, 8] },
  // Frame 1: Down / Weight Transfer (body drops +1px absorbing weight onto right foot)
  { bob: 1, lKnee: [-1, 6], lFoot: [-5, 11], rKnee: [2, 6], rFoot: [3, 12], bArm: [6, 7], fArm: [-5, 7] },
  // Frame 2: Passing (right leg vertical, left knee lifts & passes, body rises -1px)
  { bob: -1, lKnee: [2, 6], lFoot: [-1, 12], rKnee: [0, 7], rFoot: [0, 14], bArm: [1, 9], fArm: [0, 9] },
  // Frame 3: Opposite Contact (left foot forward heel, right foot back toe, right arm fwd)
  { bob: 0, lKnee: [3, 6], lFoot: [6, 13], rKnee: [-3, 6], rFoot: [-7, 13], bArm: [-4, 8], fArm: [5, 7] },
  // Frame 4: Opposite Down / Weight Transfer (body drops +1px onto left foot)
  { bob: 1, lKnee: [2, 6], lFoot: [3, 12], rKnee: [-1, 6], rFoot: [-5, 11], bArm: [-5, 7], fArm: [6, 7] },
  // Frame 5: Opposite Passing (left leg vertical, right knee lifts & passes, body rises -1px)
  { bob: -1, lKnee: [0, 7], lFoot: [0, 14], rKnee: [2, 6], rFoot: [-1, 12], bArm: [0, 9], fArm: [1, 9] },
] as const;

/** 6-frame energetic run kinematics (Extended stride -> Compression -> Passing -> Airborne push-off) */
const RUN_KINEMATICS = [
  // Frame 0: Extended right stride
  { bob: -1, lKnee: [-5, 5], lFoot: [-10, 10], rKnee: [6, 5], rFoot: [9, 13], bArm: [8, 4], fArm: [-6, 6] },
  // Frame 1: Right compression / contact
  { bob: 1, lKnee: [-2, 6], lFoot: [-8, 10], rKnee: [4, 6], rFoot: [4, 12], bArm: [6, 6], fArm: [-4, 7] },
  // Frame 2: Passing / spring up (brief airborne)
  { bob: -2, lKnee: [4, 5], lFoot: [-2, 11], rKnee: [-2, 6], rFoot: [-6, 13], bArm: [0, 8], fArm: [2, 8] },
  // Frame 3: Extended left stride
  { bob: -1, lKnee: [6, 5], lFoot: [9, 13], rKnee: [-5, 5], rFoot: [-10, 10], bArm: [-6, 6], fArm: [8, 4] },
  // Frame 4: Left compression / contact
  { bob: 1, lKnee: [4, 6], lFoot: [4, 12], rKnee: [-2, 6], rFoot: [-8, 10], bArm: [-4, 7], fArm: [6, 6] },
  // Frame 5: Opposite passing / spring up
  { bob: -2, lKnee: [-2, 6], lFoot: [-6, 13], rKnee: [4, 5], rFoot: [-2, 11], bArm: [2, 8], fArm: [0, 8] },
] as const;

function mapPoseToAnimState(pose: BattleHeroPose): InternalHeroAnimState {
  switch (pose) {
    case 'casual': return 'CASUAL';
    case 'walk': return 'WALK';
    case 'run': return 'RUN';
    case 'jump': return 'JUMP';
    case 'fall': return 'FALL';
    case 'land': return 'LAND';
    case 'swing': return 'SWING';
    case 'jump_attack': return 'JUMP_ATTACK';
    case 'quick_slice': return 'QUICK_SLICE';
    case 'hurt': return 'HURT';
    case 'shocked': return 'SHOCKED';
    case 'cheer': return 'CHEER';
    case 'dance': return 'DANCE';
    case 'kneel_weep': return 'KNEEL_WEEP';
    default: return 'IDLE';
  }
}

function drawHeroFrame(
  ctx: CanvasRenderingContext2D,
  config: CharacterConfig,
  state: InternalHeroAnimState,
  frame: number,
  hasSword: boolean,
  damageLevel: 0 | 1 | 2 | 3,
  hasStaff = false
) {
  ctx.clearRect(0, 0, CW, CH);

  const sk = SKIN[config.skinTone] || SKIN.light;
  const hr = HAIR[config.hairColor] || HAIR.brown;
  const eye = EYES[config.eyeColor || 'dark'] || EYES.dark;
  const isFemale = config.gender === 'female';
  const isCriticalDamage = damageLevel >= 3;

  // Crisp 16-bit PLMun student uniform palette
  const shirtHi = '#FFFFFF';
  const shirtMid = '#E6ECF4';
  const shirtShade = '#B4C0D0';
  const oliveHi = '#9DA354';
  const oliveMid = '#737836';
  const oliveShade = '#484C20';
  const lanyardGreen = '#16A34A';
  const idGold = '#FACC15';
  const packMain = '#78350F';
  const packHi = '#B45309';
  const beltDark = '#2A2214';
  const shoeMain = '#1C1B22';
  const shoeHi = '#484654';

  const isWalking = state === 'WALK';
  const isRunning = state === 'RUN';
  const isAirborne = state === 'JUMP' || state === 'FALL' || state === 'JUMP_ATTACK';
  const isCrouch = state === 'JUMP_ANTICIPATION' || state === 'JUMP_PREPARATION' || state === 'LAND';
  const isAttack =
    state === 'SWING' ||
    state === 'QUICK_SLICE' ||
    state === 'JUMP_ATTACK' ||
    state === 'ATTACK_IMPACT' ||
    state === 'COMBO';
  const attackPhaseIdx = Math.min(4, Math.max(0, frame));

  // Kinematic body offset (strictly anchored to GROUND_Y = 55!)
  let bob = 0;
  let leanX = 0;
  if (isWalking) {
    bob = WALK_KINEMATICS[frame % 6].bob;
    leanX = 1;
  } else if (isRunning) {
    bob = RUN_KINEMATICS[frame % 6].bob;
    leanX = 3;
  } else if (state === 'IDLE' || state === 'CASUAL') {
    bob = frame % 4 === 2 ? 1 : 0;
  } else if (isCrouch) {
    bob = 3;
    leanX = 1;
  } else if (state === 'DANCE') {
    // Joyful 4-frame victory dance: bounce, sway left/right, arm pumps!
    const dStep = frame % 4;
    bob = dStep === 1 || dStep === 3 ? -3 : 1;
    leanX = dStep === 0 ? -2 : dStep === 2 ? 2 : 0;
  } else if (state === 'HURT' || state === 'KNOCKBACK') {
    leanX = -3;
    bob = 1;
  } else if (state === 'KNEEL_WEEP') {
    // Firmly kneeling on the ground — ZERO bouncing! Only subtle bowed torso/head breath.
    leanX = 2;
    bob = 0;
  } else if (isAttack) {
    leanX = attackPhaseIdx === 0 ? -2 : attackPhaseIdx === 1 ? -1 : attackPhaseIdx === 2 ? 4 : attackPhaseIdx === 3 ? 3 : 1;
    bob = attackPhaseIdx === 2 ? 1 : 0;
  }

  const isKneelWeep = state === 'KNEEL_WEEP';
  const weepSobShift = isKneelWeep && frame % 4 === 2 ? 1 : 0;
  const cx = 25 + leanX; // torso center X
  const hipY = isKneelWeep ? GROUND_Y - 6 : GROUND_Y - 13 + bob; // kneeling drops hips close to ground
  const shoulderY = hipY - (isKneelWeep ? 11 : 13) + weepSobShift;
  const headX = cx - 4 + (isRunning ? 1 : isKneelWeep ? 2 : 0);
  const headY = shoulderY - (isKneelWeep ? 11 : 13);

  // Ground contact shadow (shrinks when airborne!)
  if (!isAirborne) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    const shadowW = isRunning ? 24 : isWalking ? 22 : isCrouch ? 24 : 18;
    ctx.fillRect(Math.round(cx - shadowW / 2 + 1), GROUND_Y + 1, shadowW, 3);
    ctx.fillRect(Math.round(cx - shadowW / 2 + 3), GROUND_Y, shadowW - 4, 1);
  }

  const buf = new PixelBuffer(CW, CH);

  // ── 1. BACKPACK & BACK HAIR (Secondary motion responds to bob & run velocity!) ──
  const hairTrail = isRunning ? 3 : isWalking ? 1 : state === 'FALL' ? -2 : 0;
  const hairBounce = isRunning ? (frame % 2 === 0 ? -1 : 1) : frame % 4 === 2 ? 1 : 0;

  // Student backpack on back (matches Master Sprite Sheet!)
  const packX = cx - 8 - (isRunning ? 1 : 0);
  const packY = shoulderY + 2 + (isRunning ? (frame % 2 === 0 ? -1 : 0) : 0);
  buf.rect(packX, packY, 5, 10, packMain);
  buf.rect(packX + 1, packY + 1, 3, 4, packHi);
  buf.rect(packX, packY + 5, 5, 1, beltDark);

  const style = config.hairStyle;
  if (style === 'long') {
    buf.line(headX + 1, headY + 3, headX - 5 - hairTrail, shoulderY + 10 + hairBounce, hr.shadow, 4);
    buf.line(headX + 2, headY + 4, headX - 3 - hairTrail, shoulderY + 9 + hairBounce, hr.base, 3);
    buf.line(headX + 1, headY + 6, headX - 2 - hairTrail, shoulderY + 6 + hairBounce, hr.highlight, 1);
  } else if (style === 'ponytail') {
    buf.rect(headX - 2, headY + 4, 2, 3, '#DC2626');
    buf.line(headX - 3, headY + 5, headX - 9 - hairTrail, shoulderY + 5 + hairBounce, hr.shadow, 3);
    buf.line(headX - 3, headY + 4, headX - 8 - hairTrail, shoulderY + 3 + hairBounce, hr.base, 2);
  } else if (style === 'braids') {
    buf.rect(headX - 3, headY + 7, 3, 3, hr.shadow);
    buf.rect(headX - 4 - Math.min(2, hairTrail), headY + 10, 3, 3, hr.base);
    buf.rect(headX - 3 - Math.min(2, hairTrail), headY + 13, 3, 3, hr.shadow);
    buf.rect(headX - 4 - Math.min(2, hairTrail), headY + 16, 2, 2, '#DC2626');
  }

  // ── 2. BACK ARM (Opposite arm swing for natural weight transfer!) ──
  if (isWalking) {
    const k = WALK_KINEMATICS[frame % 6];
    buf.line(cx + 2, shoulderY + 2, cx + k.bArm[0], shoulderY + k.bArm[1], shirtShade, 2);
    buf.rect(cx + k.bArm[0], shoulderY + k.bArm[1], 2, 2, sk.shadow);
  } else if (isRunning) {
    const k = RUN_KINEMATICS[frame % 6];
    buf.line(cx + 2, shoulderY + 2, cx + k.bArm[0], shoulderY + k.bArm[1], shirtShade, 2);
    buf.rect(cx + k.bArm[0], shoulderY + k.bArm[1], 2, 2, sk.shadow);
  } else if (state === 'JUMP' || state === 'JUMP_ATTACK') {
    buf.line(cx + 2, shoulderY + 2, cx + 8, shoulderY - 3, shirtShade, 2);
    buf.rect(cx + 8, shoulderY - 4, 2, 2, sk.shadow);
  } else if (state === 'CHEER') {
    buf.line(cx + 2, shoulderY + 2, cx + 8, shoulderY - 5, shirtShade, 2);
    buf.rect(cx + 8, shoulderY - 6, 2, 2, sk.shadow);
  } else if (state === 'DANCE') {
    const dStep = frame % 4;
    const armY = dStep === 0 || dStep === 1 ? shoulderY - 6 : shoulderY + 2;
    const armX = dStep === 0 ? cx + 9 : dStep === 2 ? cx + 6 : cx + 8;
    buf.line(cx + 2, shoulderY + 2, armX, armY, shirtShade, 2);
    buf.rect(armX, armY - 1, 2, 2, sk.shadow);
  } else if (state === 'SHOCKED' || state === 'HURT') {
    buf.line(cx + 2, shoulderY + 3, cx + 7, shoulderY + 1, shirtShade, 2);
    buf.rect(cx + 7, shoulderY, 2, 2, sk.shadow);
  } else if (state === 'KNEEL_WEEP') {
    // Back arm resting down on front knee in quiet grief
    buf.line(cx + 2, shoulderY + 3, cx + 6, hipY, shirtShade, 2);
    buf.rect(cx + 6, hipY, 2, 2, sk.shadow);
  } else {
    // Relaxed / combat guard back arm
    buf.line(cx + 2, shoulderY + 3, cx + 5, shoulderY + 9, shirtShade, 2);
    buf.rect(cx + 5, shoulderY + 9, 2, 2, sk.shadow);
  }

  // ── 3. LEGS (Jointed 2-segment legs with weight transfer & grounded feet!) ──
  if (isWalking) {
    const k = WALK_KINEMATICS[frame % 6];
    drawJointedLeg(buf, cx - 1, hipY, cx + k.lKnee[0], hipY + k.lKnee[1], cx + k.lFoot[0], GROUND_Y - 1 - (k.lFoot[1] < 13 ? 1 : 0), oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
    drawJointedLeg(buf, cx + 1, hipY, cx + k.rKnee[0], hipY + k.rKnee[1], cx + k.rFoot[0], GROUND_Y - 1 - (k.rFoot[1] < 13 ? 1 : 0), oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
  } else if (isRunning) {
    const k = RUN_KINEMATICS[frame % 6];
    drawJointedLeg(buf, cx - 1, hipY, cx + k.lKnee[0], hipY + k.lKnee[1], cx + k.lFoot[0], hipY + k.lFoot[1], oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
    drawJointedLeg(buf, cx + 1, hipY, cx + k.rKnee[0], hipY + k.rKnee[1], cx + k.rFoot[0], hipY + k.rFoot[1], oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
  } else if (state === 'JUMP' || state === 'JUMP_ATTACK') {
    // Dynamic airborne knee tuck (front knee high, back leg extended down-back)
    drawJointedLeg(buf, cx - 1, hipY, cx - 5, hipY + 5, cx - 8, hipY + 11, oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
    drawJointedLeg(buf, cx + 1, hipY, cx + 6, hipY + 3, cx + 4, hipY + 9, oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
  } else if (state === 'FALL') {
    // Reaching feet downward toward bridge
    drawJointedLeg(buf, cx - 2, hipY, cx - 4, hipY + 6, cx - 5, hipY + 13, oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
    drawJointedLeg(buf, cx + 2, hipY, cx + 4, hipY + 5, cx + 5, hipY + 12, oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
  } else if (isCrouch) {
    // Bent knees absorbing landing / jump anticipation
    drawJointedLeg(buf, cx - 2, hipY, cx - 5, hipY + 5, cx - 4, GROUND_Y - 1, oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
    drawJointedLeg(buf, cx + 2, hipY, cx + 6, hipY + 5, cx + 5, GROUND_Y - 1, oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
  } else if (isAttack && attackPhaseIdx >= 2) {
    // Wide grounded combat lunge stance!
    drawJointedLeg(buf, cx - 2, hipY, cx - 6, hipY + 6, cx - 9, GROUND_Y - 1, oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
    drawJointedLeg(buf, cx + 2, hipY, cx + 6, hipY + 6, cx + 8, GROUND_Y - 1, oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
  } else if (state === 'DANCE') {
    // Alternating happy little dance hops & heel kicks!
    const dStep = frame % 4;
    if (dStep === 0) {
      drawJointedLeg(buf, cx - 2, hipY, cx - 5, hipY + 5, cx - 7, GROUND_Y - 1, oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
      drawJointedLeg(buf, cx + 2, hipY, cx + 5, hipY + 4, cx + 8, GROUND_Y - 3, oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
    } else if (dStep === 2) {
      drawJointedLeg(buf, cx - 2, hipY, cx - 5, hipY + 4, cx - 8, GROUND_Y - 3, oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
      drawJointedLeg(buf, cx + 2, hipY, cx + 5, hipY + 5, cx + 7, GROUND_Y - 1, oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
    } else {
      // Mid-hop!
      drawJointedLeg(buf, cx - 2, hipY, cx - 4, hipY + 5, cx - 5, GROUND_Y - 3, oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
      drawJointedLeg(buf, cx + 2, hipY, cx + 4, hipY + 5, cx + 5, GROUND_Y - 3, oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
    }
  } else if (state === 'KNEEL_WEEP') {
    // Grounded kneeling pose: back knee & shin resting flat on the stone floor, front knee bent with boot planted!
    drawJointedLeg(buf, cx - 2, hipY, cx - 2, GROUND_Y - 1, cx - 9, GROUND_Y - 1, oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
    drawJointedLeg(buf, cx + 1, hipY, cx + 6, hipY + 1, cx + 6, GROUND_Y - 1, oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
  } else if (state === 'CASUAL') {
    // Natural relaxed standing feet together
    drawJointedLeg(buf, cx - 2, hipY, cx - 2, hipY + 6, cx - 3, GROUND_Y - 1, oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
    drawJointedLeg(buf, cx + 2, hipY, cx + 2, hipY + 6, cx + 2, GROUND_Y - 1, oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
  } else {
    // Athletic combat-ready stance
    drawJointedLeg(buf, cx - 2, hipY, cx - 4, hipY + 6, cx - 6, GROUND_Y - 1, oliveShade, oliveShade, shoeMain, shoeHi, isFemale, sk.shadow);
    drawJointedLeg(buf, cx + 2, hipY, cx + 4, hipY + 6, cx + 5, GROUND_Y - 1, oliveMid, oliveShade, shoeMain, shoeHi, isFemale, sk.base);
  }

  // ── 4. TORSO (PLMun Crisp White Uniform Polo + Olive Waist/Skirt + Green Lanyard) ──
  buf.rect(cx - 4, shoulderY + 1, 9, 12, shirtMid);
  buf.rect(cx - 2, shoulderY + 1, 6, 11, shirtHi);
  buf.rect(cx - 4, shoulderY + 2, 2, 10, shirtShade);
  // Collar
  buf.rect(cx - 2, shoulderY, 5, 2, shirtHi);
  // Official green PLMun ID lanyard + gold badge (sways slightly when moving!)
  const lanSway = isRunning ? -1 : isWalking ? (frame % 2 === 0 ? 0 : 1) : 0;
  buf.line(cx, shoulderY + 1, cx + 2 + lanSway, shoulderY + 7, lanyardGreen, 1);
  buf.rect(cx + 1 + lanSway, shoulderY + 7, 3, 3, idGold);
  buf.set(cx + 2 + lanSway, shoulderY + 8, '#FFFFFF');
  // Belt & Olive pleated skirt (female) or waistband (male)
  buf.rect(cx - 4, hipY - 1, 9, 2, beltDark);
  if (isFemale) {
    buf.rect(cx - 5, hipY + 1, 11, 5, oliveMid);
    buf.rect(cx - 3, hipY + 1, 6, 4, oliveHi);
    buf.rect(cx - 5, hipY + 4, 11, 2, oliveShade);
  } else {
    buf.rect(cx - 4, hipY + 1, 9, 2, oliveMid);
  }

  // Battle damage scuffs (preserve existing damage visual feedback!)
  if (damageLevel >= 1) {
    buf.rect(cx - 2, shoulderY + 6, 2, 1, '#94A3B8');
  }
  if (damageLevel >= 2) {
    buf.rect(cx + 1, shoulderY + 4, 2, 2, '#64748B');
    buf.set(cx - 3, shoulderY + 9, '#78716C');
  }
  if (isCriticalDamage) {
    buf.rect(cx - 1, shoulderY + 8, 3, 2, '#DC2626');
    buf.set(cx + 2, shoulderY + 5, '#475569');
  }

  // ── 5. HEAD, EXPRESSIVE FACE & BLINKING ──
  buf.rect(headX + 1, headY + 2, 10, 11, sk.base);
  buf.rect(headX + 2, headY + 2, 7, 3, sk.highlight);
  buf.rect(headX + 1, headY + 10, 9, 3, sk.shadow);
  // Subtle ear
  buf.rect(headX, headY + 7, 2, 3, sk.shadow);

  const isBlinking = (state === 'IDLE' || state === 'CASUAL') && frame % 4 === 3;
  if (state === 'HURT' || state === 'KNOCKBACK') {
    // Squeezed shut pain eyes + wince mouth
    buf.line(headX + 5, headY + 6, headX + 7, headY + 8, '#1A1208', 1);
    buf.line(headX + 7, headY + 6, headX + 5, headY + 8, '#1A1208', 1);
    buf.rect(headX + 6, headY + 10, 3, 2, '#991B1B');
  } else if (state === 'SHOCKED') {
    // Wide startled eyes + open O mouth
    buf.rect(headX + 4, headY + 6, 3, 3, '#FFFFFF');
    buf.set(headX + 6, headY + 7, '#0F0A14');
    buf.rect(headX + 8, headY + 6, 3, 3, '#FFFFFF');
    buf.set(headX + 9, headY + 7, '#0F0A14');
    buf.rect(headX + 6, headY + 10, 3, 3, '#7F1D1D');
  } else if (state === 'CHEER' || state === 'DANCE') {
    // Happy curved eyes + bright grin
    buf.line(headX + 5, headY + 7, headX + 7, headY + 6, '#1A1208', 1);
    buf.line(headX + 8, headY + 6, headX + 10, headY + 7, '#1A1208', 1);
    buf.rect(headX + 6, headY + 10, 3, 2, '#FFFFFF');
  } else if (state === 'KNEEL_WEEP') {
    // Sorrowful downcast closed eyes + sad tilted brows + trembling sad mouth
    buf.line(headX + 5, headY + 5, headX + 7, headY + 6, hr.shadow, 1);
    buf.line(headX + 9, headY + 6, headX + 10, headY + 5, hr.shadow, 1);
    buf.rect(headX + 5, headY + 8, 2, 1, '#1A1208');
    buf.rect(headX + 9, headY + 8, 2, 1, '#1A1208');
    // Glistening tear pool right under the eyes
    buf.set(headX + 6, headY + 9, '#7DD3FC');
    buf.set(headX + 9, headY + 9, '#7DD3FC');
    // Quiet sad frown
    buf.rect(headX + 7, headY + 11, 2, 1, '#7F1D1D');
  } else if (isBlinking) {
    // Natural blink frame!
    buf.rect(headX + 5, headY + 8, 2, 1, '#1A1208');
    buf.rect(headX + 9, headY + 8, 2, 1, '#1A1208');
    buf.rect(headX + 7, headY + 11, 2, 1, sk.shadow);
  } else {
    // Crisp expressive 16-bit eyes looking forward
    buf.rect(headX + 5, headY + 6, 2, 3, eye.iris);
    buf.set(headX + 5, headY + 6, eye.shine);
    buf.rect(headX + 9, headY + 6, 2, 3, eye.iris);
    buf.set(headX + 9, headY + 6, eye.shine);
    // Determined mouth in combat, friendly smile in casual/walk
    if (isAttack) {
      buf.rect(headX + 6, headY + 10, 3, 2, '#7F1D1D');
    } else {
      buf.rect(headX + 7, headY + 11, 2, 1, '#9A5B3C');
    }
  }

  // ── 6. FRONT HAIR CROWN (Synced to student's chosen hairstyle!) ──
  buf.rect(headX, headY, 11, 4, hr.base);
  buf.rect(headX + 2, headY, 6, 2, hr.highlight);
  if (style === 'spiky') {
    buf.line(headX + 1, headY + 1, headX - 2, headY - 2, hr.base, 2);
    buf.line(headX + 5, headY, headX + 7, headY - 3, hr.highlight, 2);
    buf.line(headX + 8, headY + 1, headX + 12, headY - 1, hr.base, 2);
    buf.rect(headX, headY + 3, 3, 5, hr.shadow);
  } else if (style === 'curly') {
    buf.rect(headX - 1, headY - 1, 13, 5, hr.base);
    buf.rect(headX + 1, headY - 1, 4, 2, hr.highlight);
    buf.rect(headX + 7, headY, 4, 2, hr.highlight);
    buf.rect(headX - 1, headY + 3, 3, 6, hr.shadow);
  } else if (style === 'bob') {
    buf.rect(headX - 1, headY + 2, 4, 10, hr.base);
    buf.rect(headX, headY + 11, 4, 2, hr.shadow);
    buf.rect(headX + 3, headY + 3, 8, 2, hr.base);
  } else if (style === 'long' || style === 'ponytail' || style === 'braids' || style === 'wavy') {
    buf.rect(headX - 1, headY + 2, 3, 8, hr.base);
    buf.line(headX + 4, headY + 1, headX + 11, headY + 4, hr.base, 2);
    buf.line(headX + 3, headY + 4, headX + 2, headY + 11, hr.base, 2);
  } else {
    // Clean neat student short / pixie cut
    buf.rect(headX - 1, headY + 2, 3, 6, hr.shadow);
    buf.rect(headX + 2, headY + 3, 8, 2, hr.base);
    buf.rect(headX + 1, headY + 4, 2, 4, hr.shadow);
  }

  // ── 7. FRONT ARM + MULTI-PHASE ARCANE SWORD OR ARCANE LOGIC STAFF ──
  if (hasStaff && !hasSword) {
    if (state === 'CHEER') {
      const hx = cx + 7;
      const hy = shoulderY - 2 + (frame % 2 === 0 ? 0 : 1);
      buf.line(cx + 2, shoulderY + 3, hx, hy, shirtHi, 2);
      buf.rect(hx, hy, 2, 2, sk.base);
      drawArcaneStaff(buf, hx, hy, 'raised');
    } else if (isAttack) {
      const hx = cx + 8;
      const hy = shoulderY + 3 + (attackPhaseIdx % 2 === 0 ? -1 : 1);
      buf.line(cx + 1, shoulderY + 3, hx, hy, shirtHi, 2);
      buf.rect(hx, hy, 2, 2, sk.base);
      drawArcaneStaff(buf, hx, hy, 'lever');
    } else if (isWalking || isRunning) {
      const k = WALK_KINEMATICS[frame % 6];
      const hx = cx + 6 + Math.round(k.fArm[0] * 0.25);
      const hy = shoulderY + 6 + (k.bob > 0 ? 1 : 0);
      buf.line(cx + 1, shoulderY + 3, hx, hy, shirtHi, 2);
      buf.rect(hx, hy, 2, 2, sk.base);
      drawArcaneStaff(buf, hx, hy, 'ready');
    } else {
      // Grounded balcony gatekeeper holding the Arcane Logic Staff firmly in hand!
      const hx = cx + 7;
      const hy = shoulderY + 6 + (frame % 4 === 2 ? 1 : 0);
      buf.line(cx + 1, shoulderY + 3, cx + 4, shoulderY + 7, shirtMid, 2);
      buf.line(cx + 4, shoulderY + 7, hx, hy, shirtHi, 2);
      buf.rect(hx, hy, 2, 2, sk.base);
      drawArcaneStaff(buf, hx, hy, 'ready');
    }
  } else if (!hasSword) {
    if (isWalking) {
      const k = WALK_KINEMATICS[frame % 6];
      buf.line(cx - 1, shoulderY + 3, cx + k.fArm[0], shoulderY + k.fArm[1], shirtHi, 2);
      buf.rect(cx + k.fArm[0], shoulderY + k.fArm[1], 2, 2, sk.base);
    } else if (isRunning) {
      const k = RUN_KINEMATICS[frame % 6];
      buf.line(cx - 1, shoulderY + 3, cx + k.fArm[0], shoulderY + k.fArm[1], shirtHi, 2);
      buf.rect(cx + k.fArm[0], shoulderY + k.fArm[1], 2, 2, sk.base);
    } else if (state === 'CHEER' || state === 'PICKUP' || state === 'USE_ITEM') {
      const wy = frame % 2 === 0 ? shoulderY - 3 : shoulderY - 1;
      buf.line(cx + 1, shoulderY + 3, cx + 8, wy, shirtHi, 2);
      buf.rect(cx + 8, wy - 1, 2, 2, sk.base);
    } else if (state === 'KNEEL_WEEP') {
      // Front hand raised gently near eyes/cheek wiping tears
      const wipeY = headY + 9 + (frame % 4 === 1 ? -1 : 0);
      buf.line(cx, shoulderY + 3, cx + 4, shoulderY + 5, shirtMid, 2);
      buf.line(cx + 4, shoulderY + 5, headX + 5, wipeY, shirtHi, 2);
      buf.rect(headX + 5, wipeY - 1, 2, 2, sk.base);
    } else if (state === 'DANCE') {
      const dStep = frame % 4;
      const wy = dStep === 2 || dStep === 3 ? shoulderY - 5 : shoulderY + 3;
      const wx = dStep === 2 ? cx - 6 : cx + 8;
      buf.line(cx, shoulderY + 3, wx, wy, shirtHi, 2);
      buf.rect(wx, wy - 1, 2, 2, sk.base);
    } else if (state === 'JUMP') {
      buf.line(cx, shoulderY + 3, cx - 5, shoulderY + 7, shirtHi, 2);
      buf.rect(cx - 6, shoulderY + 7, 2, 2, sk.base);
    } else if (state === 'FALL') {
      buf.line(cx, shoulderY + 3, cx - 5, shoulderY - 2, shirtHi, 2);
      buf.rect(cx - 6, shoulderY - 3, 2, 2, sk.base);
    } else if (state === 'CASUAL') {
      buf.rect(cx - 1, shoulderY + 3, 2, 8, shirtHi);
      buf.rect(cx - 1, shoulderY + 11, 2, 2, sk.base);
    } else {
      // Reaching / idle unarmed
      buf.line(cx + 1, shoulderY + 3, cx + 8, shoulderY + 5, shirtHi, 2);
      buf.rect(cx + 8, shoulderY + 5, 2, 2, sk.base);
    }
  } else if (state === 'JUMP_PREPARATION') {
    // Phase 1 Anticipation: knees bent, sword coiled back ready to launch upward!
    const hx = cx - 4;
    const hy = shoulderY + 4;
    buf.line(cx, shoulderY + 3, hx, hy, shirtHi, 2);
    buf.rect(hx, hy, 2, 2, sk.base);
    drawArcaneSword(buf, hx, hy, 'coil_back');
  } else if (state === 'JUMP') {
    // Phase 2 Takeoff: sword raised high during upward leap!
    const hx = cx + 5;
    const hy = shoulderY - 3;
    buf.line(cx + 1, shoulderY + 3, hx, hy, shirtHi, 2);
    buf.rect(hx, hy, 2, 2, sk.base);
    drawArcaneSword(buf, hx, hy, 'high_up');
  } else if (isAttack) {
    // 5-PHASE SWORD ATTACK: Anticipation -> Windup -> Active -> Follow-Through -> Recovery
    let handX = cx + 8;
    let handY = shoulderY + 5;
    let swAngle: SwordAngle = 'ready';

    if (state === 'QUICK_SLICE') {
      if (attackPhaseIdx === 0) { handX = cx - 4; handY = shoulderY + 6; swAngle = 'coil_back'; }
      else if (attackPhaseIdx === 1) { handX = cx + 2; handY = shoulderY + 5; swAngle = 'thrust'; }
      else if (attackPhaseIdx === 2) { handX = cx + 11; handY = shoulderY + 4; swAngle = 'thrust'; }
      else if (attackPhaseIdx === 3) { handX = cx + 10; handY = shoulderY + 6; swAngle = 'cleave_mid'; }
      else { handX = cx + 8; handY = shoulderY + 6; swAngle = 'ready'; }
    } else if (state === 'JUMP_ATTACK') {
      // Dedicated aerial diagonal downward cleave!
      if (attackPhaseIdx === 0) { handX = cx + 3; handY = shoulderY - 5; swAngle = 'high_up'; }
      else if (attackPhaseIdx === 1) { handX = cx + 11; handY = shoulderY + 1; swAngle = 'cleave_mid'; }
      else if (attackPhaseIdx === 2) { handX = cx + 12; handY = shoulderY + 7; swAngle = 'cleave_low'; }
      else if (attackPhaseIdx === 3) { handX = cx + 10; handY = shoulderY + 10; swAngle = 'cleave_low'; }
      else { handX = cx + 8; handY = shoulderY + 6; swAngle = 'ready'; }
    } else {
      // Ground SWING
      if (attackPhaseIdx === 0) { handX = cx - 3; handY = shoulderY + 2; swAngle = 'coil_back'; }
      else if (attackPhaseIdx === 1) { handX = cx + 4; handY = shoulderY - 3; swAngle = 'high_up'; }
      else if (attackPhaseIdx === 2) { handX = cx + 11; handY = shoulderY + 4; swAngle = 'cleave_mid'; }
      else if (attackPhaseIdx === 3) { handX = cx + 9; handY = shoulderY + 9; swAngle = 'cleave_low'; }
      else { handX = cx + 8; handY = shoulderY + 6; swAngle = 'ready'; }
    }

    buf.line(cx + 1, shoulderY + 3, handX, handY, shirtHi, 2);
    buf.rect(handX, handY, 2, 2, sk.base);
    drawArcaneSword(buf, handX + 1, handY, swAngle);
  } else if (isRunning) {
    // Running with sword held dynamically behind for aerodynamic sprint
    const k = RUN_KINEMATICS[frame % 6];
    const hx = cx - 4 + Math.round(k.fArm[0] * 0.25);
    const hy = shoulderY + 6;
    buf.line(cx, shoulderY + 3, hx, hy, shirtHi, 2);
    buf.rect(hx, hy, 2, 2, sk.base);
    drawArcaneSword(buf, hx, hy, 'trail_back');
  } else if (isWalking) {
    const k = WALK_KINEMATICS[frame % 6];
    const hx = cx + 6 + Math.round(k.fArm[0] * 0.3);
    const hy = shoulderY + 6 + (k.bob > 0 ? 1 : 0);
    buf.line(cx + 1, shoulderY + 3, hx, hy, shirtHi, 2);
    buf.rect(hx, hy, 2, 2, sk.base);
    drawArcaneSword(buf, hx + 1, hy, 'ready');
  } else if (state === 'CHEER') {
    const hx = cx + 7;
    const hy = shoulderY - 2;
    buf.line(cx + 2, shoulderY + 3, hx, hy, shirtHi, 2);
    buf.rect(hx, hy, 2, 2, sk.base);
    drawArcaneSword(buf, hx, hy, 'cheer_up');
  } else if (state === 'DANCE') {
    const dStep = frame % 4;
    const hx = dStep === 0 || dStep === 1 ? cx + 7 : cx + 5;
    const hy = dStep === 1 || dStep === 3 ? shoulderY - 4 : shoulderY;
    buf.line(cx + 2, shoulderY + 3, hx, hy, shirtHi, 2);
    buf.rect(hx, hy, 2, 2, sk.base);
    drawArcaneSword(buf, hx, hy, dStep % 2 === 0 ? 'cheer_up' : 'ready');
  } else {
    // Armed combat-ready breathing guard
    const hx = cx + 8;
    const hy = shoulderY + 5 + (frame % 4 === 2 ? 1 : 0);
    buf.line(cx + 1, shoulderY + 3, cx + 5, shoulderY + 7, shirtMid, 2);
    buf.line(cx + 5, shoulderY + 7, hx, hy, shirtHi, 2);
    buf.rect(hx, hy, 2, 2, sk.base);
    drawArcaneSword(buf, hx + 1, hy, 'ready');
  }

  // Render crisp 16-bit hero sprite with dark pixel outline
  buf.renderTo(ctx, '#0E0A14');

  // ── 8. INTEGRATED PIXEL WEAPON TRAIL ON ACTIVE ATTACK PHASE! ──
  if (hasSword && isAttack && (attackPhaseIdx === 1 || attackPhaseIdx === 2 || attackPhaseIdx === 3)) {
    if (state === 'JUMP_ATTACK') {
      // Bold diagonal downward aerial cleave crescent arc!
      const aerialPts = [
        [cx + 6, shoulderY - 14], [cx + 12, shoulderY - 12], [cx + 18, shoulderY - 7],
        [cx + 22, shoulderY - 1], [cx + 24, shoulderY + 6], [cx + 23, shoulderY + 13],
        [cx + 19, shoulderY + 18], [cx + 13, shoulderY + 21],
      ];
      for (const [ax, ay] of aerialPts) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(ax - 1, ay - 1, 4, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(ax, ay, 2, 2);
      }
    } else if (attackPhaseIdx >= 2 && state === 'QUICK_SLICE') {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(cx + 12, shoulderY + 2, 16, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx + 16, shoulderY + 3, 14, 1);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(cx - 10, shoulderY + 5, 8, 1);
      ctx.fillRect(cx - 14, shoulderY + 8, 6, 1);
    } else if (attackPhaseIdx >= 2) {
      // Crescent sword swing arc following the blade motion!
      const arcPts = [
        [cx + 10, shoulderY - 12], [cx + 15, shoulderY - 10], [cx + 19, shoulderY - 6],
        [cx + 22, shoulderY - 1], [cx + 23, shoulderY + 4], [cx + 21, shoulderY + 9],
        [cx + 17, shoulderY + 13], [cx + 12, shoulderY + 15],
      ];
      for (const [ax, ay] of arcPts) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(ax - 1, ay - 1, 3, 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(ax, ay, 2, 2);
      }
    }
  }

  // Critical Final-Life Sweat Drop
  if (isCriticalDamage && state !== 'SHOCKED') {
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(headX, headY + 4 + (frame % 2), 2, 3);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(headX, headY + 4 + (frame % 2), 1, 1);
  }

  // Shocked "!" Alert
  if (state === 'SHOCKED') {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx + 10, headY - 6, 2, 5);
    ctx.fillRect(cx + 10, headY, 2, 2);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(headX - 1, headY + 2, 2, 3);
  }

  // Kneeling Weep: Real glistening pixel teardrops falling straight from the eyes down to the stone floor
  if (state === 'KNEEL_WEEP') {
    const f = frame % 4;
    // Left eye tear stream
    const ly1 = headY + 9 + f * 3;
    if (ly1 < GROUND_Y - 1) {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(headX + 6, ly1, 1, 2);
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(headX + 6, ly1, 1, 1);
    }
    // Right eye tear stream (staggered phase)
    const rf = (frame + 2) % 4;
    const ry1 = headY + 9 + rf * 3;
    if (ry1 < GROUND_Y - 1) {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(headX + 10, ry1, 1, 2);
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(headX + 10, ry1, 1, 1);
    }
    // Tiny tear droplet glint splashing on the stone floor beneath face
    if (f === 3) {
      ctx.fillStyle = '#7DD3FC';
      ctx.fillRect(headX + 8, GROUND_Y, 2, 1);
    }
  }

  // Celebratory Cheer & Dance Sparkles / Music Notes
  if (state === 'CHEER' || state === 'DANCE') {
    const sp = frame % 2 === 0 ? 0 : -2;
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(cx - 11, headY + 2 + sp, 3, 1);
    ctx.fillRect(cx - 10, headY + 1 + sp, 1, 3);
    ctx.fillRect(cx + 15, headY - 2 - sp, 3, 1);
    ctx.fillRect(cx + 16, headY - 3 - sp, 1, 3);
    if (state === 'DANCE') {
      // Little pixel music note ♪ bobbing above dancer!
      const ny = headY - 7 + (frame % 4 < 2 ? 0 : -2);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(cx + 12, ny, 2, 4);
      ctx.fillRect(cx + 12, ny, 4, 1);
      ctx.fillRect(cx + 10, ny + 3, 3, 2);
    }
  }
}

export function BattlePixelHero({
  config,
  pose = 'idle',
  animState,
  animFrame,
  facing = 1,
  hasSword = true,
  hasStaff = false,
  damageLevel = 0,
  scale = 2.15,
  className = '',
}: {
  config: CharacterConfig;
  pose?: BattleHeroPose;
  /** Optional physics-driven state (overrides `pose` when provided) */
  animState?: HeroAnimState;
  /** Optional physics-driven frame index (disables internal interval timer when provided) */
  animFrame?: number;
  facing?: 1 | -1;
  hasSword?: boolean;
  hasStaff?: boolean;
  damageLevel?: 0 | 1 | 2 | 3;
  scale?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const resolvedState = animState ?? mapPoseToAnimState(pose);

  // Physics-driven immediate draw when animFrame is supplied
  useEffect(() => {
    if (animFrame === undefined) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    drawHeroFrame(ctx, config, resolvedState, animFrame, hasSword, damageLevel, hasStaff);
  }, [config, resolvedState, animFrame, hasSword, hasStaff, damageLevel]);

  // Self-timed fallback loop (used in intro cutscenes where physics loop isn't active)
  useEffect(() => {
    if (animFrame !== undefined) return;
    let localFrame = 0;
    const maxFrames =
      resolvedState === 'WALK' || resolvedState === 'RUN'
        ? 6
        : resolvedState === 'SWING' || resolvedState === 'QUICK_SLICE' || resolvedState === 'JUMP_ATTACK'
          ? 5
          : 4;
    const speedMs =
      resolvedState === 'RUN'
        ? 95
        : resolvedState === 'WALK'
          ? 135
          : resolvedState === 'DANCE'
            ? 210
            : resolvedState === 'SWING' || resolvedState === 'QUICK_SLICE'
              ? 110
              : 420;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      drawHeroFrame(ctx, config, resolvedState, localFrame, hasSword, damageLevel, hasStaff);
    };

    draw();
    const timer = window.setInterval(() => {
      localFrame = (localFrame + 1) % maxFrames;
      draw();
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [config, resolvedState, animFrame, hasSword, hasStaff, damageLevel]);

  return (
    <canvas
      ref={canvasRef}
      width={CW}
      height={CH}
      className={className}
      style={{
        width: `${Math.round(CW * scale)}px`,
        height: `${Math.round(CH * scale)}px`,
        imageRendering: 'pixelated',
        transform: facing === -1 ? 'scaleX(-1)' : undefined,
      }}
      aria-label="Student combat avatar"
    />
  );
}
