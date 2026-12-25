/**
 * State-controlled 2D Cinematic Camera Engine for Realm 04: Function Forge
 *
 * Drives both VICTORY and DEFEAT workshop pullback transitions through a
 * single continuous, delta-time-interpolated camera rig with strict 16:9
 * uniform scaling and zero empty-edge boundary clamping.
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
  /** Uniform camera scale (>= 1.0 so viewport never exposes empty gaps) */
  zoom: number;
  /** Normalized horizontal/vertical camera pan offset in [-1..1] of safe slack */
  panNormX: number;
  panNormY: number;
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

/** Default cinematic transition duration (ms) for both Victory and Defeat */
export const DEFAULT_CAMERA_DURATION_MS = 3400;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 4);
}

function smootherstep(t: number): number {
  const c = clamp01(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
}

/** Initializes a fresh camera state at the exact first-person workbench POV */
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
    zoom: 1.07,
    panNormX: 0,
    panNormY: 0.18,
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
  state.zoom = 1.07;
  state.panNormX = 0;
  state.panNormY = 0.18;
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
  state.panNormX = 0;
  state.panNormY = 0;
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
  state.elapsedMs = Math.min(state.durationMs, state.elapsedMs + safeDt);
  const p = clamp01(state.elapsedMs / state.durationMs);
  state.progress = p;

  // 4-phase physical camera choreography:
  //   Phase A (0.00..0.14): Initial POV hold & gentle detachment pullback
  //   Phase B (0.14..0.74): Smooth continuous workshop pan & pullback (frames 0 -> 13)
  //   Phase C (0.74..0.92): Tilt-up & wide reveal into symmetrical workshop (frames 13 -> 15)
  //   Phase D (0.92..1.00): Gentle ease-out settle onto the final establishing shot
  if (p < 0.14) {
    const u = smootherstep(p / 0.14);
    state.phase = 'pov';
    state.frameFloat = u * 0.65;
    state.zoom = 1.07 - 0.03 * u;
    state.panNormX = 0.12 * u;
    state.panNormY = 0.18 * (1 - u * 0.5);
  } else if (p < 0.74) {
    const u = easeInOutCubic((p - 0.14) / 0.60);
    state.phase = 'pullback';
    state.frameFloat = 0.65 + u * 12.35; // 0.65 -> 13.0
    // Maintain slight uniform zoom slack (1.04) for smooth sub-frame pan continuity
    state.zoom = 1.04;
    const subFrac = state.frameFloat - Math.floor(state.frameFloat);
    // Subtle forward-pan drift within each frame interval that resets seamlessly at blend midpoint
    state.panNormX = (subFrac - 0.5) * 0.42;
    state.panNormY = 0.09 * (1 - u) - 0.08 * u;
  } else if (p < 0.92) {
    const u = smootherstep((p - 0.74) / 0.18);
    state.phase = 'reveal';
    state.frameFloat = 13.0 + u * (LAST_FRAME_IDX - 13.0); // 13.0 -> 15.0
    state.zoom = 1.04 - 0.025 * u;
    state.panNormX = 0.15 * (1 - u);
    state.panNormY = -0.08 * (1 - u);
  } else {
    const u = easeOutQuart((p - 0.92) / 0.08);
    state.phase = 'establishing';
    state.frameFloat = LAST_FRAME_IDX;
    state.zoom = 1.015 * (1 - u) + 1.0 * u;
    state.panNormX = 0;
    state.panNormY = 0;
  }

  const idxA = Math.max(0, Math.min(LAST_FRAME_IDX, Math.floor(state.frameFloat)));
  const idxB = Math.max(0, Math.min(LAST_FRAME_IDX, idxA + 1));
  const rawFrac = state.frameFloat - idxA;

  state.frameIndexA = idxA;
  state.frameIndexB = idxB;
  // Smooth S-curve inter-frame blend keeps pixel art crisp while removing flipbook pop
  state.frameBlend = idxA === idxB ? 0 : smootherstep(rawFrac);

  const deltaFrame = state.frameFloat - prevFrameFloat;
  state.velocityX = safeDt > 0 ? (deltaFrame / safeDt) * 16.67 : 0;
  state.velocityY = state.phase === 'reveal' ? -0.15 : 0;

  if (p >= 1) {
    state.settled = true;
    state.phase = 'establishing';
    state.frameFloat = LAST_FRAME_IDX;
    state.frameIndexA = LAST_FRAME_IDX;
    state.frameIndexB = LAST_FRAME_IDX;
    state.frameBlend = 0;
    state.zoom = 1;
    state.panNormX = 0;
    state.panNormY = 0;
    state.velocityX = 0;
    state.velocityY = 0;
    return true;
  }

  return false;
}

/**
 * Computes integer-snapped, uniform-scaled draw bounds strictly clamped inside
 * the canvas so zero empty gaps or aspect-ratio distortions can ever appear.
 */
export function clampCameraViewport(
  zoom: number,
  panNormX: number,
  panNormY: number,
  canvasW: number,
  canvasH: number
): ClampedCameraRect {
  const safeZoom = Math.max(1, zoom);
  const drawW = Math.round(canvasW * safeZoom);
  const drawH = Math.round(canvasH * safeZoom);
  const maxSlackX = Math.max(0, (drawW - canvasW) / 2);
  const maxSlackY = Math.max(0, (drawH - canvasH) / 2);

  const clampedPanX = Math.max(-1, Math.min(1, panNormX)) * maxSlackX;
  const clampedPanY = Math.max(-1, Math.min(1, panNormY)) * maxSlackY;

  const drawX = Math.round((canvasW - drawW) / 2 - clampedPanX);
  const drawY = Math.round((canvasH - drawH) / 2 - clampedPanY);

  return { drawX, drawY, drawW, drawH };
}
