'use client';

import React, { useEffect, useState } from 'react';
import type { BossWeaponClass } from '@/lib/game-engine/boss-fight-data';

/**
 * 4x8 Sprite Sheet Layout (1408x704, 176x176 per cell):
 *   Row 0: Walk Cycle   (cols 0..7)
 *   Row 1: Run Cycle    (cols 0..7)
 *   Row 2: Jump Cycle   (cols 0..7)
 *   Row 3: Attack Cycle (cols 0..7)
 */
export type CompanionAnimRow = 0 | 1 | 2 | 3;
export type CompanionAnimMode = 'idle' | 'ready' | 'walk' | 'run' | 'jump' | 'attack' | 'choreo';

// Calibration for 176x176 4x8 action cells: visible humanoid height ~142px, foot bottom at y ~168px
export const SHEET_VISIBLE_HEIGHT_RATIO = 142 / 176;
export const SHEET_BOTTOM_PAD_PCT = (8 / 176) * 100;
// Calibration for 160x160 1x8 idle cells: foot bottom at y ~156px
export const IDLE_SHEET_BOTTOM_PAD_PCT = (4 / 160) * 100;

const IDLE_FRAME_DURATION_MS: Record<BossWeaponClass, number> = {
  sword: 175,
  staff: 195,
  bow: 155,
  dagger: 140,
  axe: 210,
};

export interface CycleSpec {
  row: CompanionAnimRow;
  frames: number[];
  durationsMs: number[];
}

export interface ChoreoStep {
  row: CompanionAnimRow;
  col: number;
  durationMs: number;
  /** World-space horizontal offset in px (positive = toward Azragoth on right) */
  dx: number;
  /** World-space vertical offset in px (negative = upward jump arc) */
  dy: number;
}

export interface WeaponAnimationProfile {
  weaponClass: BossWeaponClass;
  personalityLabel: string;
  walk: CycleSpec;
  run: CycleSpec;
  jump: CycleSpec;
  attack: CycleSpec;
  /** Exact millisecond into the attack choreography when the weapon strikes Azragoth */
  impactMs: number;
  /** Total millisecond duration of the full attack choreography (approach + strike + return) */
  totalChoreoMs: number;
  /** Multi-phase battle attack sequence reflecting this class's unique physical identity */
  choreography: ChoreoStep[];
}

function buildLinearApproach(
  row: CompanionAnimRow,
  frames: number[],
  durationsMs: number[],
  startDx: number,
  endDx: number,
  arcPeakDy = 0
): ChoreoStep[] {
  const n = frames.length;
  return frames.map((col, idx) => {
    const t = n <= 1 ? 1 : (idx + 1) / n;
    const dx = Math.round(startDx + (endDx - startDx) * t);
    // Smooth parabolic arc if jumping/hopping
    const arcT = n <= 1 ? 0 : Math.sin(Math.PI * ((idx + 0.5) / n));
    const dy = arcPeakDy !== 0 ? Math.round(arcPeakDy * arcT) : 0;
    return {
      row,
      col,
      durationMs: durationsMs[idx] ?? durationsMs[durationsMs.length - 1],
      dx,
      dy,
    };
  });
}

function buildAttackHold(
  frames: number[],
  durationsMs: number[],
  dxPerFrame: number[],
  dyPerFrame?: number[]
): ChoreoStep[] {
  return frames.map((col, idx) => ({
    row: 3 as CompanionAnimRow,
    col,
    durationMs: durationsMs[idx] ?? 80,
    dx: dxPerFrame[idx] ?? dxPerFrame[dxPerFrame.length - 1],
    dy: dyPerFrame ? (dyPerFrame[idx] ?? 0) : 0,
  }));
}

/**
 * UNIVERSAL ANIMATION PERSONALITY PROFILES
 * Each weapon class has its own distinct timing, anticipation, stride, momentum,
 * jump arc, strike cadence, and recovery — never sharing identical animation behavior.
 */
export const WEAPON_ANIMATION_PROFILES: Record<BossWeaponClass, WeaponAnimationProfile> = {
  // ── 1. SWORDSMAN: Disciplined, Balanced, Combat-Trained ──────────────────
  sword: (() => {
    const approach = buildLinearApproach(
      1,
      [0, 1, 2, 3, 4],
      [64, 58, 60, 62, 60],
      0,
      185
    );
    const strike = buildAttackHold(
      [0, 1, 2, 3, 4, 5, 6, 7],
      // Deliberate high-guard anticipation (f1=115ms), crisp crescent cleave (f3=95ms), disciplined recovery
      [65, 115, 55, 95, 72, 80, 95, 75],
      [185, 180, 194, 210, 214, 206, 195, 185]
    );
    const retreat = buildLinearApproach(
      0,
      [0, 1, 2, 3, 4],
      [74, 70, 72, 70, 74],
      185,
      0
    );
    const choreography = [...approach, ...strike, ...retreat];
    const impactMs =
      approach.reduce((s, x) => s + x.durationMs, 0) + 65 + 115 + 55;
    const totalChoreoMs = choreography.reduce((s, x) => s + x.durationMs, 0);
    return {
      weaponClass: 'sword',
      personalityLabel: 'Disciplined & Balanced',
      walk: {
        row: 0,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [115, 110, 115, 110, 115, 110, 115, 110],
      },
      run: {
        row: 1,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [65, 60, 62, 65, 65, 60, 62, 65],
      },
      jump: {
        row: 2,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [95, 75, 70, 80, 80, 75, 95, 85],
      },
      attack: {
        row: 3,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [70, 120, 58, 95, 75, 82, 95, 80],
      },
      impactMs,
      totalChoreoMs,
      choreography,
    };
  })(),

  // ── 2. STAFF USER: Graceful, Fluid, Deliberate Spellcaster ───────────────
  staff: (() => {
    const approach = buildLinearApproach(
      0,
      [0, 1, 2, 3],
      [84, 80, 82, 80],
      0,
      36
    );
    const strike = buildAttackHold(
      [0, 1, 2, 3, 4, 5, 6, 7],
      // Elegant raise (f1=110ms), clear crystal charge preparation (f2=160ms), fluid surge (f3=105ms), composed follow-through
      [80, 110, 160, 105, 100, 90, 85, 80],
      [36, 34, 34, 44, 46, 40, 38, 36]
    );
    const retreat = buildLinearApproach(
      0,
      [4, 5, 6, 7],
      [85, 82, 82, 85],
      36,
      0
    );
    const choreography = [...approach, ...strike, ...retreat];
    const impactMs =
      approach.reduce((s, x) => s + x.durationMs, 0) + 80 + 110 + 160;
    const totalChoreoMs = choreography.reduce((s, x) => s + x.durationMs, 0);
    return {
      weaponClass: 'staff',
      personalityLabel: 'Graceful & Fluid',
      walk: {
        row: 0,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [135, 128, 130, 128, 135, 128, 130, 128],
      },
      run: {
        row: 1,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [84, 80, 78, 82, 84, 80, 78, 82],
      },
      jump: {
        row: 2,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [100, 88, 85, 95, 95, 88, 95, 90],
      },
      attack: {
        row: 3,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [85, 115, 165, 110, 105, 95, 90, 85],
      },
      impactMs,
      totalChoreoMs,
      choreography,
    };
  })(),

  // ── 3. BOW USER: Light, Alert, Agile, Precision Archery ──────────────────
  bow: (() => {
    // Agile tactical hop forward into firing line
    const approach = buildLinearApproach(
      2,
      [0, 1, 2, 6, 7],
      [52, 50, 50, 54, 50],
      0,
      46,
      -18
    );
    const strike = buildAttackHold(
      [0, 1, 2, 3, 4, 5, 6, 7],
      // Nock (f1=88ms) -> raise (f2=68ms) -> draw (f3=82ms) -> string tension (f4=115ms) -> aim hold (f5=140ms) -> clean release (f6=90ms)
      [60, 88, 68, 82, 115, 140, 90, 75],
      [46, 46, 46, 44, 42, 42, 36, 42]
    );
    const retreat = buildLinearApproach(
      1,
      [0, 1, 2, 3],
      [58, 54, 56, 56],
      42,
      0
    );
    const choreography = [...approach, ...strike, ...retreat];
    const impactMs =
      approach.reduce((s, x) => s + x.durationMs, 0) + 60 + 88 + 68 + 82 + 115 + 140;
    const totalChoreoMs = choreography.reduce((s, x) => s + x.durationMs, 0);
    return {
      weaponClass: 'bow',
      personalityLabel: 'Light & Agile',
      walk: {
        row: 0,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [100, 96, 98, 96, 100, 96, 98, 96],
      },
      run: {
        row: 1,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [58, 54, 56, 54, 58, 54, 56, 54],
      },
      jump: {
        row: 2,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [75, 62, 58, 65, 65, 62, 72, 65],
      },
      attack: {
        row: 3,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [65, 92, 72, 85, 118, 145, 92, 80],
      },
      impactMs,
      totalChoreoMs,
      choreography,
    };
  })(),

  // ── 4. DAGGER WIELDER: Nimble, Fast, Unpredictable Dual-Wielder ──────────
  dagger: (() => {
    // Blistering sprint into close-quarters range
    const approach = buildLinearApproach(
      1,
      [0, 1, 2, 3, 4, 5],
      [44, 42, 42, 44, 42, 44],
      0,
      245
    );
    const strike = buildAttackHold(
      [0, 1, 2, 3, 4, 5, 6, 7],
      // Rapid alternating dual-dagger slashes + twin cross-slash climax (f4)
      [42, 60, 48, 48, 84, 68, 56, 50],
      [245, 240, 255, 260, 268, 264, 248, 240]
    );
    // Compact acrobatic back-vault to formation slot
    const retreat = buildLinearApproach(
      2,
      [1, 2, 3, 4, 6, 7],
      [54, 50, 52, 52, 56, 52],
      240,
      0,
      -34
    );
    const choreography = [...approach, ...strike, ...retreat];
    const impactMs =
      approach.reduce((s, x) => s + x.durationMs, 0) + 42 + 60 + 48 + 48;
    const totalChoreoMs = choreography.reduce((s, x) => s + x.durationMs, 0);
    return {
      weaponClass: 'dagger',
      personalityLabel: 'Nimble & Unpredictable',
      walk: {
        row: 0,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [92, 86, 88, 86, 92, 86, 88, 86],
      },
      run: {
        row: 1,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [48, 44, 46, 44, 48, 44, 46, 44],
      },
      jump: {
        row: 2,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [62, 50, 48, 52, 52, 50, 58, 52],
      },
      attack: {
        row: 3,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [45, 62, 50, 50, 85, 68, 58, 52],
      },
      impactMs,
      totalChoreoMs,
      choreography,
    };
  })(),

  // ── 5. WARAXE WIELDER: Heavy, Powerful, Grounded, High-Inertia ───────────
  axe: (() => {
    // Powerful momentum charge (skipping col 2 so waraxe stays firmly in both hands every frame)
    const approach = buildLinearApproach(
      1,
      [0, 1, 3, 4, 5],
      [84, 78, 80, 78, 82],
      0,
      172
    );
    const strike = buildAttackHold(
      [0, 1, 2, 3, 4, 5, 6, 7],
      // Heavy brace (f0) -> haul-back (f1=125ms) -> high overhead wind-up hold (f2=175ms) -> fast drop (f3=66ms) -> seismic smash (f4=125ms) -> inertia hold (f5=120ms) -> heavy recovery
      [80, 125, 175, 66, 125, 120, 110, 90],
      [172, 166, 162, 182, 198, 200, 188, 176]
    );
    // Weight-bearing deliberate march back to formation
    const retreat = buildLinearApproach(
      0,
      [0, 1, 2, 3],
      [96, 92, 94, 96],
      176,
      0
    );
    const choreography = [...approach, ...strike, ...retreat];
    const impactMs =
      approach.reduce((s, x) => s + x.durationMs, 0) + 80 + 125 + 175 + 66;
    const totalChoreoMs = choreography.reduce((s, x) => s + x.durationMs, 0);
    return {
      weaponClass: 'axe',
      personalityLabel: 'Heavy & Powerful',
      walk: {
        row: 0,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [148, 140, 145, 140, 148, 140, 145, 140],
      },
      run: {
        row: 1,
        // Skip col 2 in run cycle so the waraxe remains gripped in both hands continuously
        frames: [0, 1, 3, 4, 5, 6, 7],
        durationsMs: [92, 86, 88, 86, 90, 86, 92],
      },
      jump: {
        row: 2,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [135, 95, 88, 92, 92, 95, 135, 115],
      },
      attack: {
        row: 3,
        frames: [0, 1, 2, 3, 4, 5, 6, 7],
        durationsMs: [85, 130, 180, 68, 125, 125, 115, 95],
      },
      impactMs,
      totalChoreoMs,
      choreography,
    };
  })(),
};

interface CompanionSheetSpriteProps {
  sheetSrc: string;
  /** Optional 1x8 dedicated idle breathing sprite sheet (1280x160) */
  idleSheetSrc?: string;
  alt: string;
  weaponClass: BossWeaponClass;
  mode: CompanionAnimMode;
  /** Incrementing key to restart a one-shot choreography cleanly */
  animKey?: number;
  /** Optional width multiplier (e.g. 1.16 for Waraxe heavy build) */
  widthMult?: number;
  /** Optional filter string */
  filter?: string;
  className?: string;
}

export function CompanionSheetSprite({
  sheetSrc,
  idleSheetSrc,
  alt,
  weaponClass,
  mode,
  animKey = 0,
  widthMult = 1,
  filter,
  className = '',
}: CompanionSheetSpriteProps) {
  const profile = WEAPON_ANIMATION_PROFILES[weaponClass];
  const useIdleSheet = mode === 'idle' && Boolean(idleSheetSrc);
  const [frameState, setFrameState] = useState<{
    row: CompanionAnimRow;
    col: number;
    dx: number;
    dy: number;
  }>({
    row: mode === 'ready' ? 3 : 0,
    col: 0,
    dx: 0,
    dy: 0,
  });

  useEffect(() => {
    // Calm grounded 8-frame idle breathing sheet (when provided) or static grounded stance
    if (mode === 'idle') {
      if (!idleSheetSrc) {
        setFrameState({ row: 0, col: 0, dx: 0, dy: 0 });
        return;
      }
      let cancelled = false;
      let colIdx = 0;
      const frameMs = IDLE_FRAME_DURATION_MS[weaponClass];
      setFrameState({ row: 0, col: 0, dx: 0, dy: 0 });
      const intervalId = window.setInterval(() => {
        if (cancelled) return;
        colIdx = (colIdx + 1) % 8;
        setFrameState({ row: 0, col: colIdx, dx: 0, dy: 0 });
      }, frameMs);
      return () => {
        cancelled = true;
        window.clearInterval(intervalId);
      };
    }
    // Grounded weapon-ready combat stance on hover
    if (mode === 'ready') {
      setFrameState({ row: 3, col: 0, dx: 0, dy: 0 });
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;

    if (mode === 'choreo') {
      const steps = profile.choreography;
      let idx = 0;

      const tick = () => {
        if (cancelled) return;
        const step = steps[idx];
        if (!step) {
          setFrameState({ row: 0, col: 0, dx: 0, dy: 0 });
          return;
        }
        setFrameState({
          row: step.row,
          col: step.col,
          dx: step.dx,
          dy: step.dy,
        });
        idx += 1;
        if (idx < steps.length) {
          timerId = window.setTimeout(tick, step.durationMs);
        } else {
          timerId = window.setTimeout(() => {
            if (!cancelled) {
              setFrameState({ row: 0, col: 0, dx: 0, dy: 0 });
            }
          }, step.durationMs);
        }
      };

      tick();
      return () => {
        cancelled = true;
        if (timerId !== null) window.clearTimeout(timerId);
      };
    }

    // Looping cycle modes ('walk' | 'run' | 'jump' | 'attack')
    const cycle = profile[mode];
    let idx = 0;

    const tickLoop = () => {
      if (cancelled) return;
      const col = cycle.frames[idx % cycle.frames.length];
      const dur = cycle.durationsMs[idx % cycle.durationsMs.length] ?? 100;
      setFrameState({ row: cycle.row, col, dx: 0, dy: 0 });
      idx += 1;
      timerId = window.setTimeout(tickLoop, dur);
    };

    tickLoop();
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [mode, profile, animKey, idleSheetSrc, weaponClass]);

  const { row, col, dx, dy } = frameState;
  const activeSrc = useIdleSheet && idleSheetSrc ? idleSheetSrc : sheetSrc;
  const bottomPadPct = useIdleSheet ? IDLE_SHEET_BOTTOM_PAD_PCT : SHEET_BOTTOM_PAD_PCT;

  return (
    <div
      className={`relative aspect-square h-full overflow-hidden ${className}`}
      style={{
        transform: `translate(${dx}px, ${dy}px) translateY(${bottomPadPct.toFixed(2)}%)${
          widthMult !== 1 ? ` scaleX(${widthMult})` : ''
        }`,
        transformOrigin: 'bottom center',
        transition:
          mode === 'choreo'
            ? 'transform 65ms linear, filter 120ms ease-out'
            : 'filter 150ms ease-out',
        filter,
      }}
    >
      <img
        src={activeSrc}
        alt={alt}
        draggable={false}
        className="pixel-crisp pointer-events-none block max-w-none select-none"
        style={{
          width: '800%',
          height: useIdleSheet ? '100%' : '400%',
          transform: useIdleSheet
            ? `translate(-${(col * 100) / 8}%, 0%)`
            : `translate(-${(col * 100) / 8}%, -${(row * 100) / 4}%)`,
        }}
      />
    </div>
  );
}
