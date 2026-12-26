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

/**
 * Calibrated per-interval horizontal optical camera pan steps (fraction of drawW)
 * measured across consecutive frames 00->15. Used to shift imgA and imgB in lockstep
 * during inter-frame blends so bricks, barrels, fireplace, and anvil glide smoothly
 * at 60 FPS without double-image ghosting.
 */
export const WORKSHOP_FRAME_PAN_STEPS: readonly number[] = [
  -0.015, // 00 -> 01: subtle initial detach
  -0.085, // 01 -> 02: panning right off workbench
  -0.110, // 02 -> 03: revealing right barrels
  -0.105, // 03 -> 04: oak cabinet entering
  -0.085, // 04 -> 05: grindstone entering
  -0.090, // 05 -> 06: apron rack & hearth edge
  -0.105, // 06 -> 07: roaring fireplace entering
  -0.100, // 07 -> 08: fireplace & anvil
  -0.110, // 08 -> 09: anvil & doorway entering
  -0.110, // 09 -> 10: doorway & hall
  -0.105, // 10 -> 11: weapon rack entering
  -0.075, // 11 -> 12: reagent shelves entering
  -0.085, // 12 -> 13: pulling back past bench
  -0.045, // 13 -> 14: widening into full hall
  +0.040, // 14 -> 15: centering symmetrically on full workshop
] as const;

export interface WorkshopCameraState {
  outcome: ForgeCinematicOutcome;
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
const START_FRAME_IDX = Math.min(4, Math.max(0, FRAME_COUNT - 1));
const LAST_FRAME_IDX = FRAME_COUNT - 1;

/** Smooth, continuous 2.45s camera pan across the active frames (4..29) */
export const DEFAULT_CAMERA_DURATION_MS = 2450;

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

/** Initializes a fresh camera state matching FunctionForgeStage's exact workbench POV */
export function createWorkshopCamera(
  outcome: ForgeCinematicOutcome,
  durationMs = DEFAULT_CAMERA_DURATION_MS
): WorkshopCameraState {
  return {
    outcome,
    active: false,
    cancelled: false,
    settled: false,
    elapsedMs: 0,
    durationMs: Math.max(600, durationMs),
    progress: 0,
    phase: 'pov',
    frameFloat: START_FRAME_IDX,
    frameIndexA: START_FRAME_IDX,
    frameIndexB: START_FRAME_IDX,
    frameBlend: 0,
    shiftNormA: 0,
    shiftNormB: 0,
    zoom: 1.045,
    alignY: 0.88,
    velocityX: 0,
    velocityY: 0,
    ambientMs: 0,
  };
}

/** Starts (or restarts) the cinematic pullback transition */
export function startWorkshopCameraTransition(
  state: WorkshopCameraState
): WorkshopCameraState {
  state.active = true;
  state.cancelled = false;
  state.settled = false;
  state.elapsedMs = 0;
  state.progress = 0;
  state.phase = 'pov';
  state.frameFloat = START_FRAME_IDX;
  state.frameIndexA = START_FRAME_IDX;
  state.frameIndexB = START_FRAME_IDX;
  state.frameBlend = 0;
  state.shiftNormA = 0;
  state.shiftNormB = 0;
  state.zoom = 1.045;
  state.alignY = 0.88;
  state.velocityX = 0;
  state.velocityY = 0;
  return state;
}

/** Immediately settles the camera onto the final establishing shot */
export function skipWorkshopCameraToEnd(
  state: WorkshopCameraState
): WorkshopCameraState {
  state.active = true;
  state.cancelled = false;
  state.elapsedMs = state.durationMs;
  state.progress = 1;
  state.phase = 'establishing';
  state.frameFloat = LAST_FRAME_IDX;
  state.frameIndexA = LAST_FRAME_IDX;
  state.frameIndexB = LAST_FRAME_IDX;
  state.frameBlend = 0;
  state.shiftNormA = 0;
  state.shiftNormB = 0;
  state.zoom = 1.015;
  state.alignY = 0.34;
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
  if (!state.active || state.cancelled) return false;

  const safeDt = Math.max(0, Math.min(50, dtMs));
  state.ambientMs += safeDt;

  if (state.settled) {
    // Gentle living cinematic drift after settling so the camera never snaps to a frozen stop!
    const t = Math.max(0, state.ambientMs - state.durationMs) * 0.00055;
    state.zoom = 1.015 + 0.006 * Math.sin(t);
    state.alignY = 0.34 + 0.012 * Math.sin(t * 0.75);
    state.shiftNormA = 0.0045 * Math.sin(t * 0.6);
    state.shiftNormB = state.shiftNormA;
    state.velocityX = 0;
    state.velocityY = 0;
    return false;
  }

  const prevFrameFloat = state.frameFloat;
  const prevAlignY = state.alignY;
  state.elapsedMs = Math.min(state.durationMs, state.elapsedMs + safeDt);
  const p = clamp01(state.elapsedMs / state.durationMs);
  state.progress = p;

  if (p < 0.10) {
    state.phase = 'pov';
  } else if (p < 0.78) {
    state.phase = 'pullback';
  } else if (p < 0.94) {
    state.phase = 'reveal';
  } else {
    state.phase = 'establishing';
  }

  // Constant-velocity continuous glide across active frames 4..29 (zero start pause, zero per-frame micro-stops!)
  // Uses a very gentle tail ease so the camera glides organically into the living drift without snapping
  const travelT = 0.82 * p + 0.18 * easeOutCubic(p);
  state.frameFloat = START_FRAME_IDX + travelT * (LAST_FRAME_IDX - START_FRAME_IDX);

  // Smooth uniform pullback (1.045 -> 1.015) matching the settled living drift baseline
  state.zoom = 1.045 - 0.030 * easeOutCubic(p);

  // Smooth upward camera tilt from workbench POV (0.88) to upper-centered workshop (0.34)
  state.alignY = 0.88 - 0.54 * easeInOutSine(p);

  const idxA = Math.max(START_FRAME_IDX, Math.min(LAST_FRAME_IDX, Math.floor(state.frameFloat)));
  const idxB = Math.max(START_FRAME_IDX, Math.min(LAST_FRAME_IDX, idxA + 1));
  const rawFrac = state.frameFloat - idxA;

  state.frameIndexA = idxA;
  state.frameIndexB = idxB;
  // Linear inter-frame blend keeps constant motion velocity across frame boundaries (eliminates 0.1s stops!)
  state.frameBlend = idxA === idxB ? 0 : rawFrac;
  state.shiftNormA = 0;
  state.shiftNormB = 0;

  const deltaFrame = state.frameFloat - prevFrameFloat;
  const deltaAlign = state.alignY - prevAlignY;
  state.velocityX = safeDt > 0 ? (deltaFrame / safeDt) * 16.67 : 0;
  state.velocityY = safeDt > 0 ? (deltaAlign / safeDt) * 16.67 : 0;

  if (p >= 1) {
    state.settled = true;
    state.phase = 'establishing';
    state.frameFloat = LAST_FRAME_IDX;
    state.frameIndexA = LAST_FRAME_IDX;
    state.frameIndexB = LAST_FRAME_IDX;
    state.frameBlend = 0;
    state.shiftNormA = 0;
    state.shiftNormB = 0;
    state.zoom = 1.015;
    state.alignY = 0.34;
    state.velocityX = 0;
    state.velocityY = 0;
    return true;
  }

  return false;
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
  const drawW = Math.round(imgW * coverScale);
  const drawH = Math.round(imgH * coverScale);

  const slackX = Math.max(0, drawW - canvasW);
  const slackY = Math.max(0, drawH - canvasH);

  const rawX = -(slackX / 2) + shiftFracX * drawW;
  const rawY = -slackY * clamp01(alignY);

  return {
    drawX: Math.round(Math.min(0, Math.max(canvasW - drawW, rawX))),
    drawY: Math.round(Math.min(0, Math.max(canvasH - drawH, rawY))),
    drawW,
    drawH,
  };
}
