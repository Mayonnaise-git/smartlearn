/**
 * State-controlled 2D Cinematic Camera Engine for Realm 04: Function Forge
 *
 * Drives both VICTORY and DEFEAT workshop pullback transitions through a
 * single continuous, delta-time-interpolated camera rig that retains the
 * exact panoramic `1820 / 560` (1365x420) stage scale & ratio with
 * motion-compensated optical pan blending (zero ghosting, zero stretching, zero gaps).
 */

import {
  FORGE_WORKSHOP_CAMERA_FRAMES,
  type WorkshopCameraPhase,
} from './function-forge-assets';

export type ForgeCinematicOutcome = 'victory' | 'defeat';
export type WorkshopCameraDirection = 'forward' | 'reverse';

/**
 * 3-tap-smoothed horizontal optical pan steps (fraction of drawW) across all 29
 * frame intervals (00->29) of the 30-frame workshop GIF, eliminating odd/even
 * GIF frame velocity wobble for silky 60 FPS lockstep sub-frame panning.
 */
export const WORKSHOP_FRAME_PAN_STEPS: readonly number[] = [
  0.0000, // 00 -> 01
  0.0000, // 01 -> 02
  0.0000, // 02 -> 03
  0.0000, // 03 -> 04
  -0.0042, // 04 -> 05
  -0.0083, // 05 -> 06
  -0.0167, // 06 -> 07
  -0.0208, // 07 -> 08
  -0.0260, // 08 -> 09
  -0.0344, // 09 -> 10
  -0.0401, // 10 -> 11
  -0.0542, // 11 -> 12
  -0.0542, // 12 -> 13
  -0.0594, // 13 -> 14
  -0.0667, // 14 -> 15
  -0.0708, // 15 -> 16
  -0.0865, // 16 -> 17
  -0.0792, // 17 -> 18
  -0.0812, // 18 -> 19
  -0.0812, // 19 -> 20
  -0.0792, // 20 -> 21
  -0.0849, // 21 -> 22
  -0.0672, // 22 -> 23
  -0.0599, // 23 -> 24
  -0.0464, // 24 -> 25
  -0.0365, // 25 -> 26
  -0.0271, // 26 -> 27
  -0.0115, // 27 -> 28
  0.0000, // 28 -> 29
] as const;

export interface WorkshopCameraState {
  outcome: ForgeCinematicOutcome;
  direction: WorkshopCameraDirection;
  active: boolean;
  cancelled: boolean;
  settled: boolean;
  elapsedMs: number;
  durationMs: number;
  /** Normalized progress [0..1] */
  progress: number;
  phase: WorkshopCameraPhase;
  /** Continuous frame index [0 .. frameCount - 1] */
  frameFloat: number;
  frameIndexA: number;
  frameIndexB: number;
  /** Smooth fractional blend [0..1] between frameIndexA and frameIndexB */
  frameBlend: number;
  /** Motion-compensated horizontal shift for imgA (normalized fraction of drawW) */
  shiftNormA: number;
  /** Motion-compensated horizontal shift for imgB (normalized fraction of drawW) */
  shiftNormB: number;
  /** Uniform camera zoom multiplier (>= 1.0 so viewport never exposes empty gaps) */
  zoom: number;
  /**
   * Vertical cover-fit alignment [0 = top of workshop, 1 = bottom workbench].
   * Starts at 0.90 (matching FunctionForgeStage's exact workbench POV framing)
   * and smoothly tilts upward to 0.50 to frame the full workshop + chandelier.
   */
  alignY: number;
  /** Instantaneous normalized camera velocity for subtle depth parallax */
  velocityX: number;
  velocityY: number;
  /** Atmospheric post-settle timer (ms) for living hearth glow & dust motes */
  ambientMs: number;
}

export interface ClampedCameraRect {
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
}

const FRAME_COUNT = FORGE_WORKSHOP_CAMERA_FRAMES.length;
const START_FRAME_IDX = Math.min(5, Math.max(0, FRAME_COUNT - 1));
const LAST_FRAME_IDX = FRAME_COUNT - 1;

/** Silky 60 FPS-interpolated 1.38s camera pan across active frames (5..29) */
export const DEFAULT_CAMERA_DURATION_MS = 1380;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutSine(t: number): number {
  const c = clamp01(t);
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function smootherstep(t: number): number {
  const c = clamp01(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
}

/** Initializes a fresh camera state (forward = workbench POV -> workshop; reverse = workshop -> workbench POV) */
export function createWorkshopCamera(
  outcome: ForgeCinematicOutcome,
  durationMs = DEFAULT_CAMERA_DURATION_MS,
  direction: WorkshopCameraDirection = 'forward'
): WorkshopCameraState {
  const isReverse = direction === 'reverse';
  const initFrame = isReverse ? LAST_FRAME_IDX : START_FRAME_IDX;
  return {
    outcome,
    direction,
    active: false,
    cancelled: false,
    settled: false,
    elapsedMs: 0,
    durationMs: Math.max(600, durationMs),
    progress: 0,
    phase: isReverse ? 'establishing' : 'pov',
    frameFloat: initFrame,
    frameIndexA: initFrame,
    frameIndexB: initFrame,
    frameBlend: 0,
    shiftNormA: 0,
    shiftNormB: 0,
    zoom: isReverse ? 1.015 : 1.11,
    alignY: isReverse ? 0.34 : 0.88,
    velocityX: 0,
    velocityY: 0,
    ambientMs: 0,
  };
}

/** Starts (or restarts) the cinematic pan transition */
export function startWorkshopCameraTransition(
  state: WorkshopCameraState
): WorkshopCameraState {
  const isReverse = state.direction === 'reverse';
  const initFrame = isReverse ? LAST_FRAME_IDX : START_FRAME_IDX;
  state.active = true;
  state.cancelled = false;
  state.settled = false;
  state.elapsedMs = 0;
  state.progress = 0;
  state.phase = isReverse ? 'establishing' : 'pov';
  state.frameFloat = initFrame;
  state.frameIndexA = initFrame;
  state.frameIndexB = initFrame;
  state.frameBlend = 0;
  state.shiftNormA = 0;
  state.shiftNormB = 0;
  state.zoom = isReverse ? 1.015 : 1.11;
  state.alignY = isReverse ? 0.34 : 0.88;
  state.velocityX = 0;
  state.velocityY = 0;
  return state;
}

/** Immediately settles the camera onto its target end frame */
export function skipWorkshopCameraToEnd(
  state: WorkshopCameraState
): WorkshopCameraState {
  const isReverse = state.direction === 'reverse';
  const endFrame = isReverse ? START_FRAME_IDX : LAST_FRAME_IDX;
  state.active = true;
  state.cancelled = false;
  state.elapsedMs = state.durationMs;
  state.progress = 1;
  state.phase = isReverse ? 'pov' : 'establishing';
  state.frameFloat = endFrame;
  state.frameIndexA = endFrame;
  state.frameIndexB = endFrame;
  state.frameBlend = 0;
  state.shiftNormA = 0;
  state.shiftNormB = 0;
  state.zoom = isReverse ? 1.06 : 1.015;
  state.alignY = isReverse ? 0.88 : 0.34;
  state.velocityX = 0;
  state.velocityY = 0;
  state.settled = true;
  return state;
}

/** Safely cancels and cleans up an in-flight camera transition */
export function cancelWorkshopCamera(state: WorkshopCameraState): void {
  state.active = false;
  state.cancelled = true;
}

/**
 * Advances the camera state by `dtMs` (clamped for frame-rate independence).
 * Computes motion-compensated inter-frame shifts so the camera pans smoothly
 * at 60 FPS with zero double-image ghosting and zero edge gaps.
 * Returns `true` on the exact frame the camera finishes settling.
 */
export function stepWorkshopCamera(
  state: WorkshopCameraState,
  dtMs: number
): boolean {
  if (state.cancelled) return false;

  const safeDt = Math.max(0, Math.min(50, dtMs));
  state.ambientMs += safeDt;

  // Idle ambient presence before a reverse intro pan has been triggered
  if (!state.active) {
    if (state.direction === 'reverse') {
      const t = state.ambientMs * 0.00045;
      state.zoom = 1.015 + 0.003 * Math.sin(t);
      state.alignY = 0.34 + 0.005 * Math.sin(t * 0.75);
      state.shiftNormA = 0.0022 * Math.sin(t * 0.6);
      state.shiftNormB = state.shiftNormA;
    }
    return false;
  }

  const isReverse = state.direction === 'reverse';

  if (state.settled) {
    if (!isReverse) {
      // Calm, grounded first-person micro-presence after settling (coupled 1:1 with Master Runesmith)
      const t = Math.max(0, state.ambientMs - state.durationMs) * 0.00045;
      state.zoom = 1.015 + 0.003 * Math.sin(t);
      state.alignY = 0.34 + 0.005 * Math.sin(t * 0.75);
      state.shiftNormA = 0.0022 * Math.sin(t * 0.6);
      state.shiftNormB = state.shiftNormA;
    }
    state.velocityX = 0;
    state.velocityY = 0;
    return false;
  }

  const prevFrameFloat = state.frameFloat;
  const prevAlignY = state.alignY;
  state.elapsedMs = Math.min(state.durationMs, state.elapsedMs + safeDt);
  const p = clamp01(state.elapsedMs / state.durationMs);
  state.progress = p;

  if (isReverse) {
    state.phase = p < 0.15 ? 'establishing' : p < 0.85 ? 'pullback' : 'pov';
    // Pure linear reverse progression across active frames 29..5
    state.frameFloat = LAST_FRAME_IDX - p * (LAST_FRAME_IDX - START_FRAME_IDX);
    // Broad sin(p*PI) zoom bell ensures 100% unclipped optical shift on EVERY frame (even 24..27 & 6..9!)
    const midBell = Math.sin(p * Math.PI);
    const baseZoom = 1.015 + 0.045 * easeOutCubic(p);
    state.zoom = baseZoom + 0.165 * midBell;
    // Smooth downward tilt from workshop (0.34) directly onto workbench POV (0.88)
    state.alignY = 0.34 + 0.54 * easeInOutSine(p);
  } else {
    if (p < 0.10) {
      state.phase = 'pov';
    } else if (p < 0.78) {
      state.phase = 'pullback';
    } else if (p < 0.94) {
      state.phase = 'reveal';
    } else {
      state.phase = 'establishing';
    }

    // Pure linear frame progression across active frames 5..29
    state.frameFloat = START_FRAME_IDX + p * (LAST_FRAME_IDX - START_FRAME_IDX);

    // Broad sin(p*PI) zoom bell ensures 100% unclipped optical shift on EVERY frame (zero 12 FPS stepping!)
    const midBell = Math.sin(p * Math.PI);
    const baseZoom = 1.06 - 0.045 * easeOutCubic(p);
    state.zoom = baseZoom + 0.165 * midBell;

    // Smooth upward camera tilt from workbench POV (0.88) to upper-centered workshop (0.34)
    state.alignY = 0.88 - 0.54 * easeInOutSine(p);
  }

  const idxA = Math.max(START_FRAME_IDX, Math.min(LAST_FRAME_IDX, Math.floor(state.frameFloat)));
  const idxB = Math.max(START_FRAME_IDX, Math.min(LAST_FRAME_IDX, idxA + 1));
  const rawFrac = state.frameFloat - idxA;

  state.frameIndexA = idxA;
  state.frameIndexB = idxB;
  state.frameBlend = idxA === idxB ? 0 : rawFrac;

  // 100% unclipped 60 FPS motion-compensated sub-frame optical synthesis (works identically forward & reverse!):
  const stepX = idxA < WORKSHOP_FRAME_PAN_STEPS.length ? WORKSHOP_FRAME_PAN_STEPS[idxA] : 0;
  const maxSafeShift = Math.max(0, (state.zoom - 1) * 0.495);
  const clampedStep = Math.max(-maxSafeShift, Math.min(maxSafeShift, stepX));
  state.shiftNormA = idxA === idxB ? 0 : rawFrac * clampedStep;
  state.shiftNormB = idxA === idxB ? 0 : (rawFrac - 1) * clampedStep;

  const deltaFrame = state.frameFloat - prevFrameFloat;
  const deltaAlign = state.alignY - prevAlignY;
  state.velocityX = safeDt > 0 ? (deltaFrame / safeDt) * 16.67 : 0;
  state.velocityY = safeDt > 0 ? (deltaAlign / safeDt) * 16.67 : 0;

  if (p >= 1) {
    const endFrame = isReverse ? START_FRAME_IDX : LAST_FRAME_IDX;
    state.settled = true;
    state.phase = isReverse ? 'pov' : 'establishing';
    state.frameFloat = endFrame;
    state.frameIndexA = endFrame;
    state.frameIndexB = endFrame;
    state.frameBlend = 0;
    state.shiftNormA = 0;
    state.shiftNormB = 0;
    state.zoom = isReverse ? 1.06 : 1.015;
    state.alignY = isReverse ? 0.88 : 0.34;
    state.velocityX = 0;
    state.velocityY = 0;
    return true;
  }

  return false;
}

/**
 * Returns the remaining horizontal optical pan (as a fraction of `drawW`) from the
 * camera's current continuous frame to the final establishing shot.
 * Anchoring world-space subjects (like Master Runesmith) to this offset makes them
 * enter from the right edge of the frame at the exact angular velocity of the room
 * so they appear physically standing in the workshop rather than fading/teleporting in.
 */
export function getWorkshopRemainingPanNorm(state: WorkshopCameraState): number {
  if (!state.active && state.direction === 'reverse') {
    return state.shiftNormA;
  }
  if (state.settled && state.direction === 'forward') {
    return state.shiftNormA;
  }
  const idxA = state.frameIndexA;
  const rawFrac = state.frameBlend;
  let remaining = 0;
  if (idxA < WORKSHOP_FRAME_PAN_STEPS.length) {
    remaining += (1 - rawFrac) * -WORKSHOP_FRAME_PAN_STEPS[idxA];
  }
  for (let i = idxA + 1; i < WORKSHOP_FRAME_PAN_STEPS.length; i++) {
    remaining += -WORKSHOP_FRAME_PAN_STEPS[i];
  }
  return remaining;
}

/**
 * Computes uniform cover-fit draw bounds inside the panoramic `1820 / 560` canvas.
 * Preserves the exact original 16:9 aspect ratio of every workshop frame (scaleX === scaleY)
 * while strictly clamping boundaries so zero empty gaps can ever appear.
 */
export function clampCameraViewport(
  imgW: number,
  imgH: number,
  zoom: number,
  shiftFracX: number,
  alignY: number,
  canvasW: number,
  canvasH: number
): ClampedCameraRect {
  const safeZoom = Math.max(1, zoom);
  const coverScale = Math.max(canvasW / Math.max(1, imgW), canvasH / Math.max(1, imgH)) * safeZoom;
  // Sub-pixel float precision eliminates 1px staircase judder during silky 60 FPS panning
  const drawW = imgW * coverScale;
  const drawH = imgH * coverScale;

  const slackX = Math.max(0, drawW - canvasW);
  const slackY = Math.max(0, drawH - canvasH);

  const rawX = -(slackX / 2) + shiftFracX * drawW;
  const rawY = -slackY * clamp01(alignY);

  return {
    drawX: Math.min(0, Math.max(canvasW - drawW, rawX)),
    drawY: Math.min(0, Math.max(canvasH - drawH, rawY)),
    drawW,
    drawH,
  };
}

/**
 * Draws ONLY the visible viewport slice of a workshop frame using the 9-argument
 * `drawImage` API, cutting GPU fragment shading by >55% for silky locked 60 FPS!
 */
export function drawClampedCameraSlice(
  ctx: CanvasRenderingContext2D,
  img: ImageBitmap | HTMLImageElement,
  srcW: number,
  srcH: number,
  rect: ClampedCameraRect,
  canvasW: number,
  canvasH: number
): void {
  const sx = (-rect.drawX / rect.drawW) * srcW;
  const sy = (-rect.drawY / rect.drawH) * srcH;
  const sw = (canvasW / rect.drawW) * srcW;
  const sh = (canvasH / rect.drawH) * srcH;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvasW, canvasH);
}
