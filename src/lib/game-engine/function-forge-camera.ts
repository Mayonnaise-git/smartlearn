/**
 * State-controlled 2D Cinematic Camera Engine for Realm 04: Function Forge
 *
 * Drives both VICTORY and DEFEAT workshop pullback transitions through a
 * single continuous, delta-time-interpolated camera rig that retains the
 * exact panoramic `aspect-[1820/560]` (1365x420) stage viewport while using
 * uniform cover-fit scaling (zero stretching, zero empty gaps, zero sawtooth hitch).
 */

import {
  FORGE_WORKSHOP_CAMERA_FRAMES,
  type WorkshopCameraPhase,
} from './function-forge-assets';

export type ForgeCinematicOutcome = 'victory' | 'defeat';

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
  /** Uniform camera zoom multiplier (>= 1.0 so viewport never exposes empty gaps) */
  zoom: number;
  /**
   * Vertical cover-fit alignment [0 = top of workshop, 1 = bottom workbench].
   * Starts at 0.88 (matching FunctionForgeStage's exact workbench POV framing)
   * and smoothly tilts upward to 0.48 to reveal the full workshop + chandelier!
   */
  alignY: number;
  /** Normalized horizontal pan offset in [-1..1] of safe horizontal slack */
  panNormX: number;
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
const LAST_FRAME_IDX = FRAME_COUNT - 1;

/** Smooth, crisp cinematic duration (ms) for both Victory and Defeat */
export const DEFAULT_CAMERA_DURATION_MS = 2900;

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
    frameFloat: 0,
    frameIndexA: 0,
    frameIndexB: 0,
    frameBlend: 0,
    zoom: 1.06,
    alignY: 0.88,
    panNormX: 0,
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
  state.frameFloat = 0;
  state.frameIndexA = 0;
  state.frameIndexB = 0;
  state.frameBlend = 0;
  state.zoom = 1.06;
  state.alignY = 0.88;
  state.panNormX = 0;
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
  state.zoom = 1;
  state.alignY = 0.48;
  state.panNormX = 0;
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
 * Uses a single continuous monotonic ease across all 16 frames (zero sawtooth resets!)
 * paired with a smooth physical upward tilt (`alignY: 0.88 -> 0.48`) and pullback (`zoom: 1.06 -> 1.00`).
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
    state.velocityX = 0;
    state.velocityY = 0;
    return false;
  }

  const prevFrameFloat = state.frameFloat;
  const prevAlignY = state.alignY;
  state.elapsedMs = Math.min(state.durationMs, state.elapsedMs + safeDt);
  const p = clamp01(state.elapsedMs / state.durationMs);
  state.progress = p;

  // Determine cinematic phase for semantic state tracking
  if (p < 0.12) {
    state.phase = 'pov';
  } else if (p < 0.76) {
    state.phase = 'pullback';
  } else if (p < 0.92) {
    state.phase = 'reveal';
  } else {
    state.phase = 'establishing';
  }

  // Single silky continuous curve across all 16 frames (zero per-frame sawtooth hitch!)
  const travelT = easeInOutSine(clamp01((p - 0.04) / 0.88));
  state.frameFloat = travelT * LAST_FRAME_IDX;

  // Smooth continuous pullback zoom (1.06 -> 1.00) with gentle ease-out settle
  const zoomT = easeOutCubic(p);
  state.zoom = 1.06 - 0.06 * zoomT;

  // Smooth physical upward camera tilt from workbench POV (0.88) to centered wide workshop (0.48)
  const tiltT = smootherstep(clamp01((p - 0.08) / 0.86));
  state.alignY = 0.88 - 0.40 * tiltT;

  // Zero periodic sawtooth resets — gentle single arc horizontal drift that settles to 0
  state.panNormX = Math.sin(p * Math.PI) * 0.25;

  const idxA = Math.max(0, Math.min(LAST_FRAME_IDX, Math.floor(state.frameFloat)));
  const idxB = Math.max(0, Math.min(LAST_FRAME_IDX, idxA + 1));
  const rawFrac = state.frameFloat - idxA;

  state.frameIndexA = idxA;
  state.frameIndexB = idxB;
  state.frameBlend = idxA === idxB ? 0 : smootherstep(rawFrac);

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
    state.zoom = 1;
    state.alignY = 0.48;
    state.panNormX = 0;
    state.velocityX = 0;
    state.velocityY = 0;
    return true;
  }

  return false;
}

/**
 * Computes uniform cover-fit draw bounds inside the panoramic `aspect-[1820/560]` canvas.
 * Preserves the exact original 16:9 aspect ratio of every workshop frame (scaleX === scaleY)
 * while strictly clamping boundaries so zero empty gaps can ever appear.
 */
export function clampCameraViewport(
  imgW: number,
  imgH: number,
  zoom: number,
  panNormX: number,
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

  const clampedPanNormX = Math.max(-1, Math.min(1, panNormX));
  const clampedAlignY = clamp01(alignY);

  const drawX = Math.round(-(slackX / 2) - clampedPanNormX * (slackX / 2));
  const drawY = Math.round(-slackY * clampedAlignY);

  return {
    drawX: Math.min(0, Math.max(canvasW - drawW, drawX)),
    drawY: Math.min(0, Math.max(canvasH - drawH, drawY)),
    drawW,
    drawH,
  };
}
