'use client';

import React, { useEffect, useRef, useState } from 'react';

export type AzragothAttackId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type AzragothBossVisualState = 'idle' | 'windup' | 'attack' | 'hurt' | 'defeat';
export type AzragothTransitionType = 'p1_to_p2' | 'p2_to_p3';

export type AzragothAttackKey =
  | 'beam'
  | 'wave'
  | 'tendril'
  | 'detonation'
  | 'horn_rain'
  | 'bile_maw'
  | 'crimson_spine'
  | 'solar_crown'
  | 'claw_rend'
  | 'gravity_well'
  | 'thousand_eyes'
  | 'eclipse_cataclysm';

export interface AzragothAttackDefinition {
  id: AzragothAttackId;
  phase: 1 | 2 | 3;
  key: AzragothAttackKey;
  name: string;
  sheetSrc: string;
  cols: number;
  rows: number;
  totalFrames: number;
  /** Whether Azragoth himself is drawn inside every cell of this 4x4 sprite sheet */
  includesBossBody: boolean;
  /** Per-frame durations in ms */
  frameDurationsMs: readonly number[];
  /** Exact 0-indexed frame where party hit reaction & damage trigger */
  impactFrame: number;
}

export const AZRAGOTH_ATTACK_CONFIGS: Record<AzragothAttackId, AzragothAttackDefinition> = {
  // ── PHASE I (UNTOUCHED ESTABLISHED REFERENCE) ──
  0: {
    id: 0,
    phase: 1,
    key: 'beam',
    name: 'Corrupted Energy Beam',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-attack-beam-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: true,
    // 0-3: eye buildup & lightning | 4-11: full-lane beam firing & rings | 12-15: party impact blast & recovery
    frameDurationsMs: [95, 95, 95, 90, 75, 75, 75, 75, 85, 85, 85, 85, 90, 95, 95, 95],
    impactFrame: 8,
  },
  1: {
    id: 1,
    phase: 1,
    key: 'wave',
    name: 'Flesh Devouring Wave',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-attack-wave-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: false,
    // 0-3: wave rises | 4-8: surges across floor | 9-12: crashes across party | 13-15: dissipates
    frameDurationsMs: [85, 85, 85, 85, 80, 80, 80, 80, 80, 85, 85, 85, 90, 90, 90, 90],
    impactFrame: 9,
  },
  2: {
    id: 2,
    phase: 1,
    key: 'tendril',
    name: 'Aberrant Tendril Barrage',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-attack-tendril-vfx-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: false,
    // 0-3: tendrils emerge & coil behind Azragoth | 4-7: rapid barbed lash across arena | 8-11: party contact & splatter burst | 12-15: retraction
    frameDurationsMs: [90, 90, 105, 100, 75, 72, 72, 72, 85, 90, 90, 85, 88, 90, 92, 92],
    impactFrame: 8,
  },
  3: {
    id: 3,
    phase: 1,
    key: 'detonation',
    name: 'Corrupted Energy Detonation',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-attack-detonation-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: true,
    // 0-3: orb condenses in front of Azragoth | 4-7: supplied orb travels to party | 8-11: detonation on party | 12-15: smoke recovery
    frameDurationsMs: [95, 95, 95, 95, 80, 78, 78, 78, 90, 92, 95, 92, 90, 90, 90, 90],
    impactFrame: 8,
  },

  // ── PHASE II — MOLTEN / ACIDIC / FERAL (100% SUPPLIED 4x4 VFX SHEETS) ──
  4: {
    id: 4,
    phase: 2,
    key: 'horn_rain',
    name: 'Molten Horn Rain',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-p2-vfx-horn-rain-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 15, // Frame 15 is blank fade-out
    includesBossBody: false,
    // 0-3: flaming horns descend diagonally | 4-7: violent multi-point ground impacts | 8-14: magma flames & smoke settle
    frameDurationsMs: [80, 78, 75, 75, 75, 78, 88, 92, 90, 88, 85, 85, 82, 80, 75],
    impactFrame: 6,
  },
  5: {
    id: 5,
    phase: 2,
    key: 'bile_maw',
    name: 'Bile Maw Eruption',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-p2-vfx-bile-maw-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: false,
    // 0-3: pressurized acid jet fires from right | 4-7: towering toxic geyser erupts | 8-15: bubbling acid pools & fumes dissolve
    frameDurationsMs: [78, 75, 75, 78, 82, 85, 92, 92, 90, 88, 85, 82, 80, 78, 75, 65],
    impactFrame: 6,
  },
  6: {
    id: 6,
    phase: 2,
    key: 'crimson_spine',
    name: 'Crimson Spine Impale',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-p2-vfx-crimson-spine-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 15, // Frame 15 is blank fade-out
    includesBossBody: false,
    // 0-2: glowing crimson fissure opens | 3-7: colossal jagged bone spires impale upward | 8-14: bone shatters & crater smokes
    frameDurationsMs: [90, 90, 82, 76, 75, 92, 92, 88, 85, 82, 82, 80, 78, 75, 70],
    impactFrame: 5,
  },
  7: {
    id: 7,
    phase: 2,
    key: 'solar_crown',
    name: 'Solar Crown Nova',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-p2-vfx-solar-crown-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: false,
    // 0-3: spinning molten ring builds | 4-8: scorching cyclone flame-blades expand & detonate | 9-15: embers & heat haze fade
    frameDurationsMs: [80, 80, 78, 78, 80, 84, 92, 94, 88, 85, 82, 80, 78, 75, 72, 65],
    impactFrame: 6,
  },

  // ── PHASE III — COSMIC VOID HORROR (100% SUPPLIED 4x4 VFX SHEETS) ──
  8: {
    id: 8,
    phase: 3,
    key: 'claw_rend',
    name: 'Abyssal Claw Rend',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-p3-vfx-claw-rend-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 15, // Frame 15 is blank fade-out
    includesBossBody: false,
    // 0-3: first diagonal reality tear | 4-6: cross X-slash locks & blinding impact flash | 7-14: obsidian shard shatter & void static
    frameDurationsMs: [78, 76, 78, 76, 76, 82, 96, 92, 88, 85, 82, 80, 78, 75, 70],
    impactFrame: 6,
  },
  9: {
    id: 9,
    phase: 3,
    key: 'gravity_well',
    name: 'Singularity Gravity Well',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-p3-vfx-gravity-well-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: false,
    // 0-4: singularity vortex forms & pulls violet lightning inward | 5-8: core implosion & supernova shockwave | 9-15: ring & stardust dissipate
    frameDurationsMs: [82, 82, 84, 88, 92, 82, 96, 94, 88, 84, 82, 80, 76, 72, 68, 60],
    impactFrame: 6,
  },
  10: {
    id: 10,
    phase: 3,
    key: 'thousand_eyes',
    name: 'Gaze of a Thousand Eyes',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-p3-vfx-thousand-eyes-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: false,
    // 0-3: 6 disembodied eyes blink open & lock on | 4-7: crisscrossing crimson laser cage scorches party | 8-15: beams fade & eyes dissolve into smoke
    frameDurationsMs: [88, 88, 86, 86, 82, 86, 96, 94, 86, 84, 82, 80, 76, 74, 70, 62],
    impactFrame: 6,
  },
  11: {
    id: 11,
    phase: 3,
    key: 'eclipse_cataclysm',
    name: 'Eclipse Cataclysm',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-p3-vfx-eclipse-cataclysm-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: false,
    // 0-3: sky void portal tears open & target beam locks | 4-8: colossal vertical void pillar slams floor | 9-15: void lightning & dark nebula clear
    frameDurationsMs: [84, 84, 82, 82, 80, 94, 96, 94, 88, 84, 82, 80, 78, 74, 70, 62],
    impactFrame: 5,
  },
};

export const PHASE_ATTACK_POOLS: Record<1 | 2 | 3, readonly AzragothAttackId[]> = {
  1: [0, 1, 2, 3],
  2: [4, 5, 6, 7],
  3: [8, 9, 10, 11],
};

interface SpriteCycleConfig {
  sheetSrc: string;
  cols: number;
  rows: number;
  totalFrames: number;
  frameDurationsMs: readonly number[];
  cellAspectRatio: string;
  heightPct: string;
  translateXPct?: string;
  translateYPct?: string;
}

export const AZRAGOTH_HURT_CONFIG = {
  sheetSrc: '/images/boss-fight/azragoth/azragoth-hurt-4x2.webp',
  cols: 4,
  rows: 2,
  totalFrames: 8,
  // 0: eye impact flash | 1-2: heavy squint recoil & ichor burst | 3-4: tremor & glare | 5-7: smooth recovery back to idle
  frameDurationsMs: [75, 95, 105, 105, 95, 90, 90, 90] as readonly number[],
  cellAspectRatio: '336 / 268',
  heightPct: '106.5%',
};

const PHASE_BODY_CYCLES: Record<
  2 | 3,
  {
    idle: SpriteCycleConfig;
    hurt: SpriteCycleConfig;
    cast: SpriteCycleConfig;
  }
> = {
  2: {
    idle: {
      sheetSrc: '/images/boss-fight/azragoth/azragoth-p2-idle-4x2.webp',
      cols: 4,
      rows: 2,
      totalFrames: 8,
      frameDurationsMs: [155, 145, 145, 150, 155, 155, 145, 150],
      // Upscaled HD 840x756 per cell (420/378 unsquished); fills full vertical frame cleanly clear of the party
      cellAspectRatio: '420 / 378',
      heightPct: '192%',
      translateXPct: '17%',
      translateYPct: '24%',
    },
    hurt: {
      sheetSrc: '/images/boss-fight/azragoth/azragoth-p2-hurt-4x2.webp',
      cols: 4,
      rows: 2,
      totalFrames: 8,
      // 0: flank spark | 1-2: heavy knockback & bile burst | 3-4: tremor & stagger | 5-7: furious recovery back to idle
      frameDurationsMs: [75, 95, 105, 100, 95, 90, 90, 90],
      cellAspectRatio: '420 / 378',
      heightPct: '192%',
      translateXPct: '17%',
      translateYPct: '24%',
    },
    cast: {
      sheetSrc: '/images/boss-fight/azragoth/azragoth-p2-cast-4x2.webp',
      cols: 4,
      rows: 2,
      totalFrames: 8,
      frameDurationsMs: [110, 130, 165, 195, 220, 180, 145, 135],
      cellAspectRatio: '420 / 378',
      heightPct: '192%',
      translateXPct: '17%',
      translateYPct: '24%',
    },
  },
  3: {
    idle: {
      sheetSrc: '/images/boss-fight/azragoth/azragoth-p3-idle-3x2.webp',
      cols: 3,
      rows: 2,
      totalFrames: 6,
      frameDurationsMs: [175, 165, 170, 175, 165, 170],
      // Upscaled HD 896x756 per cell; fills right-half vertical frame cleanly without overlapping Leader or companions
      cellAspectRatio: '448 / 378',
      heightPct: '165%',
      translateXPct: '13%',
      translateYPct: '22%',
    },
    hurt: {
      sheetSrc: '/images/boss-fight/azragoth/azragoth-p3-hurt-3x2.webp',
      cols: 3,
      rows: 2,
      totalFrames: 6,
      // 0: void impact flash | 1-2: heavy cosmic recoil | 3-5: re-condense & menacing recovery back to idle
      frameDurationsMs: [85, 115, 125, 115, 105, 100],
      cellAspectRatio: '448 / 378',
      heightPct: '165%',
      translateXPct: '13%',
      translateYPct: '22%',
    },
    cast: {
      sheetSrc: '/images/boss-fight/azragoth/azragoth-p3-cast-3x2.webp',
      cols: 3,
      rows: 2,
      totalFrames: 6,
      frameDurationsMs: [145, 210, 260, 260, 210, 195],
      cellAspectRatio: '448 / 378',
      heightPct: '165%',
      translateXPct: '13%',
      translateYPct: '22%',
    },
  },
};

const PHASE_TRANSITION_CONFIGS: Record<AzragothTransitionType, SpriteCycleConfig> = {
  p1_to_p2: {
    sheetSrc: '/images/boss-fight/azragoth/azragoth-p1-to-p2-4x2.webp',
    cols: 4,
    rows: 2,
    totalFrames: 8,
    // Cinematic ~2.45s evolution with dramatic beats on horn eruption (f3) and awakened pose (f7)
    frameDurationsMs: [240, 260, 300, 380, 340, 290, 260, 380],
    cellAspectRatio: '420 / 378',
    heightPct: '190%',
    translateXPct: '17%',
    translateYPct: '24%',
  },
  p2_to_p3: {
    sheetSrc: '/images/boss-fight/azragoth/azragoth-p2-to-p3-4x2.webp',
    cols: 4,
    rows: 2,
    totalFrames: 8,
    // Cinematic ~2.61s evolution with dramatic beats on void rift (f2-f3) and towering final form (f7)
    frameDurationsMs: [250, 280, 340, 400, 340, 320, 280, 400],
    cellAspectRatio: '420 / 378',
    heightPct: '165%',
    translateXPct: '13%',
    translateYPct: '22%',
  },
};

export interface AzragothBossAnimatorProps {
  /** Active attack ID (0-11) when Azragoth is attacking, or null when idle/hurt/defeat */
  activeAttackId: AzragothAttackId | null;
  /** Unique trigger counter incremented for each new attack */
  attackTriggerKey: number;
  /** Unique trigger counter incremented on every companion hit so the hurt cycle plays cleanly */
  hurtTriggerKey?: number;
  /** Optional phase evolution transition currently playing (p1_to_p2 or p2_to_p3) */
  activeTransition?: AzragothTransitionType | null;
  /** Unique trigger counter for phase evolution transition */
  transitionTriggerKey?: number;
  /** Boss visual state for idle/hurt/defeat styling */
  bossState: AzragothBossVisualState;
  /** Boss combat phase (1-3) — selects Phase I, II, or III body cycles & aura */
  bossPhaseNum: 1 | 2 | 3;
  /** White hit-stop flash when struck by a companion */
  bossHitFlash: boolean;
  /** Ground-plane depth sorting z-index */
  groundZIndex: number;
  /** Fired ONCE on the exact impact frame of the active attack */
  onImpact?: () => void;
  /** Fired ONCE after the active attack finishes its final frame */
  onComplete?: () => void;
  /** Fired ONCE after a phase evolution transition finishes its final frame */
  onTransitionComplete?: () => void;
  /** Optional diagnostic callback for isolated per-attack testing */
  onFrameChange?: (frameIndex: number, attackId: AzragothAttackId) => void;
}

/**
 * Exact integer-grid sprite-sheet frame renderer with optional clipPath & feathered CSS mask
 * so every supplied frame renders at its exact native aspect ratio and pixel-art crispness.
 */
function SpriteSheetFrame({
  src,
  alt,
  frameIndex,
  cols,
  rows,
  filter,
  clipPath,
  maskImage,
  smooth = false,
}: {
  src: string;
  alt: string;
  frameIndex: number;
  cols: number;
  rows: number;
  filter?: string;
  clipPath?: string;
  maskImage?: string;
  smooth?: boolean;
}) {
  const clamped = Math.max(0, Math.min(cols * rows - 1, frameIndex));
  const col = clamped % cols;
  const row = Math.floor(clamped / cols);
  const shiftXPct = -(col * (100 / cols));
  const shiftYPct = -(row * (100 / rows));

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        filter,
        clipPath,
        WebkitMaskImage: maskImage,
        maskImage,
      }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={`${smooth ? '' : 'pixel-crisp '}block max-w-none select-none`}
        style={{
          width: `${cols * 100}%`,
          height: `${rows * 100}%`,
          transform: `translate3d(${shiftXPct}%, ${shiftYPct}%, 0)`,
          willChange: 'transform',
        }}
      />
    </div>
  );
}

/**
 * Preload all Phase I, II, and III Azragoth sprite sheets on mount so Frame 0 never flickers.
 */
function usePreloadAzragothSheets() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urls = new Set<string>([
      '/images/boss-fight/azragoth-idle.webp',
      AZRAGOTH_HURT_CONFIG.sheetSrc,
      PHASE_TRANSITION_CONFIGS.p1_to_p2.sheetSrc,
      PHASE_TRANSITION_CONFIGS.p2_to_p3.sheetSrc,
      PHASE_BODY_CYCLES[2].idle.sheetSrc,
      PHASE_BODY_CYCLES[2].hurt.sheetSrc,
      PHASE_BODY_CYCLES[2].cast.sheetSrc,
      PHASE_BODY_CYCLES[3].idle.sheetSrc,
      PHASE_BODY_CYCLES[3].hurt.sheetSrc,
      PHASE_BODY_CYCLES[3].cast.sheetSrc,
      ...Object.values(AZRAGOTH_ATTACK_CONFIGS).map((cfg) => cfg.sheetSrc),
    ]);
    urls.forEach((src) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = src;
      if (typeof img.decode === 'function') {
        void img.decode().catch(() => {});
      }
    });
  }, []);
}

export function AzragothBossAnimator({
  activeAttackId,
  attackTriggerKey,
  hurtTriggerKey = 0,
  activeTransition = null,
  transitionTriggerKey = 0,
  bossState,
  bossPhaseNum,
  bossHitFlash,
  groundZIndex,
  onImpact,
  onComplete,
  onTransitionComplete,
  onFrameChange,
}: AzragothBossAnimatorProps) {
  usePreloadAzragothSheets();

  const [currentFrame, setCurrentFrame] = useState<number>(0);
  const [normalizedProgress, setNormalizedProgress] = useState<number>(0);
  const [isPlayingHurt, setIsPlayingHurt] = useState<boolean>(false);
  const [hurtPhase, setHurtPhase] = useState<1 | 2 | 3>(1);
  const [hurtFrame, setHurtFrame] = useState<number>(0);
  const [idleFrame, setIdleFrame] = useState<number>(0);
  const [transitionFrame, setTransitionFrame] = useState<number>(0);
  const lastHurtKeyRef = useRef<number>(0);
  const bossPhaseNumRef = useRef<1 | 2 | 3>(bossPhaseNum);
  bossPhaseNumRef.current = bossPhaseNum;

  const onImpactRef = useRef(onImpact);
  const onCompleteRef = useRef(onComplete);
  const onTransitionCompleteRef = useRef(onTransitionComplete);
  const onFrameChangeRef = useRef(onFrameChange);
  onImpactRef.current = onImpact;
  onCompleteRef.current = onComplete;
  onTransitionCompleteRef.current = onTransitionComplete;
  onFrameChangeRef.current = onFrameChange;

  // ── 1) ACTIVE ATTACK PLAYBACK (PHASE I, II, AND III — EXACT FRAME TIMING & CLEANUP) ──
  useEffect(() => {
    if (activeAttackId === null) {
      setCurrentFrame(0);
      setNormalizedProgress(0);
      return;
    }

    const cfg = AZRAGOTH_ATTACK_CONFIGS[activeAttackId];
    const totalDuration = cfg.frameDurationsMs.reduce((sum, d) => sum + d, 0);

    let rafId = 0;
    let startTime = 0;
    let lastReportedFrame = -1;
    let impactFired = false;
    let completed = false;

    setCurrentFrame(0);
    setNormalizedProgress(0);

    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalDuration);
      setNormalizedProgress(progress);

      let acc = 0;
      let frameIdx = cfg.totalFrames - 1;
      for (let i = 0; i < cfg.totalFrames; i++) {
        acc += cfg.frameDurationsMs[i];
        if (elapsed < acc) {
          frameIdx = i;
          break;
        }
      }

      if (frameIdx !== lastReportedFrame) {
        lastReportedFrame = frameIdx;
        setCurrentFrame(frameIdx);
        onFrameChangeRef.current?.(frameIdx, activeAttackId);

        if (!impactFired && frameIdx >= cfg.impactFrame) {
          impactFired = true;
          onImpactRef.current?.();
        }
      }

      if (elapsed >= totalDuration) {
        if (!impactFired) {
          impactFired = true;
          onImpactRef.current?.();
        }
        if (!completed) {
          completed = true;
          onCompleteRef.current?.();
        }
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [activeAttackId, attackTriggerKey]);

  // ── 2) PHASE EVOLUTION TRANSITION PLAYBACK (I -> II, II -> III) ──
  useEffect(() => {
    if (!activeTransition) {
      setTransitionFrame(0);
      return;
    }

    const cfg = PHASE_TRANSITION_CONFIGS[activeTransition];
    const totalDuration = cfg.frameDurationsMs.reduce((sum, d) => sum + d, 0);
    let rafId = 0;
    let startTime = 0;
    let lastFrame = -1;
    let completed = false;

    setTransitionFrame(0);

    const tickTransition = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;

      let acc = 0;
      let frameIdx = cfg.totalFrames - 1;
      for (let i = 0; i < cfg.totalFrames; i++) {
        acc += cfg.frameDurationsMs[i];
        if (elapsed < acc) {
          frameIdx = i;
          break;
        }
      }

      if (frameIdx !== lastFrame) {
        lastFrame = frameIdx;
        setTransitionFrame(frameIdx);
      }

      if (elapsed >= totalDuration) {
        if (!completed) {
          completed = true;
          onTransitionCompleteRef.current?.();
        }
        return;
      }

      rafId = window.requestAnimationFrame(tickTransition);
    };

    rafId = window.requestAnimationFrame(tickTransition);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [activeTransition, transitionTriggerKey]);

  // ── 3) PHASE II (4x2) & PHASE III (3x2) CONTINUOUS IDLE LOOP ──
  useEffect(() => {
    if (bossPhaseNum === 1 || activeTransition || activeAttackId !== null || isPlayingHurt || bossState === 'defeat') {
      return;
    }

    const cfg = PHASE_BODY_CYCLES[bossPhaseNum].idle;
    const totalDuration = cfg.frameDurationsMs.reduce((sum, d) => sum + d, 0);
    let rafId = 0;
    let startTime = 0;
    let lastFrame = -1;

    const tickIdle = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = (now - startTime) % totalDuration;

      let acc = 0;
      let frameIdx = 0;
      for (let i = 0; i < cfg.totalFrames; i++) {
        acc += cfg.frameDurationsMs[i];
        if (elapsed < acc) {
          frameIdx = i;
          break;
        }
      }

      if (frameIdx !== lastFrame) {
        lastFrame = frameIdx;
        setIdleFrame(frameIdx);
      }

      rafId = window.requestAnimationFrame(tickIdle);
    };

    rafId = window.requestAnimationFrame(tickIdle);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [bossPhaseNum, activeTransition, activeAttackId, isPlayingHurt, bossState]);

  // ── 4) HURT + RECOVERY CYCLE PLAYBACK (PHASE I 4x2, PHASE II 4x2, PHASE III 3x2) ──
  // Abort hurt only if an actual boss attack, evolution transition, or defeat interrupts it.
  useEffect(() => {
    if (activeAttackId !== null || activeTransition !== null || bossState === 'defeat') {
      setIsPlayingHurt(false);
      setHurtFrame(0);
    }
  }, [activeAttackId, activeTransition, bossState]);

  // Play the ENTIRE hurt + recovery cycle uninterrupted on every hit (never cancelled by bossState returning to 'idle')
  useEffect(() => {
    if (hurtTriggerKey <= 0 || hurtTriggerKey === lastHurtKeyRef.current) {
      return;
    }
    if (activeAttackId !== null || activeTransition !== null || bossState === 'defeat') {
      lastHurtKeyRef.current = hurtTriggerKey;
      return;
    }
    lastHurtKeyRef.current = hurtTriggerKey;

    const lockedPhase = bossPhaseNumRef.current;
    const hurtCfg = lockedPhase === 1 ? AZRAGOTH_HURT_CONFIG : PHASE_BODY_CYCLES[lockedPhase].hurt;
    const totalHurtMs = hurtCfg.frameDurationsMs.reduce((sum, d) => sum + d, 0);
    let rafId = 0;
    let startTime = 0;
    let lastFrame = -1;

    setHurtPhase(lockedPhase);
    setIsPlayingHurt(true);
    setHurtFrame(0);

    const tickHurt = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;

      if (elapsed >= totalHurtMs) {
        setIsPlayingHurt(false);
        setHurtFrame(0);
        return;
      }

      let acc = 0;
      let frameIdx = hurtCfg.totalFrames - 1;
      for (let i = 0; i < hurtCfg.totalFrames; i++) {
        acc += hurtCfg.frameDurationsMs[i];
        if (elapsed < acc) {
          frameIdx = i;
          break;
        }
      }

      if (frameIdx !== lastFrame) {
        lastFrame = frameIdx;
        setHurtFrame(frameIdx);
      }

      rafId = window.requestAnimationFrame(tickHurt);
    };

    rafId = window.requestAnimationFrame(tickHurt);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [hurtTriggerKey, activeAttackId, activeTransition]);

  const activeCfg = activeAttackId !== null ? AZRAGOTH_ATTACK_CONFIGS[activeAttackId] : null;
  const activeKey = activeCfg?.key ?? null;

  // Phase I flags
  const isBeamAttack = activeKey === 'beam';
  const isWaveAttack = activeKey === 'wave';
  const isTendrilAttack = activeKey === 'tendril';
  const isDetonationAttack = activeKey === 'detonation';

  // Phase II flags
  const isHornRainAttack = activeKey === 'horn_rain';
  const isBileMawAttack = activeKey === 'bile_maw';
  const isCrimsonSpineAttack = activeKey === 'crimson_spine';
  const isSolarCrownAttack = activeKey === 'solar_crown';

  // Phase III flags
  const isClawRendAttack = activeKey === 'claw_rend';
  const isGravityWellAttack = activeKey === 'gravity_well';
  const isThousandEyesAttack = activeKey === 'thousand_eyes';
  const isEclipseCataclysmAttack = activeKey === 'eclipse_cataclysm';

  // Determine which body sheet is rendered on Azragoth himself
  const effectiveBodyPhase: 1 | 2 | 3 = activeCfg ? activeCfg.phase : bossPhaseNum;
  const showPhase1BossSheetOnBody = Boolean(
    !activeTransition &&
      activeCfg?.includesBossBody &&
      !(isDetonationAttack && currentFrame >= 4 && currentFrame <= 14)
  );
  const showPhase2Or3CastOnBody = Boolean(
    !activeTransition && activeCfg && activeCfg.phase >= 2
  );
  const showHurtSheetOnBody =
    !activeTransition &&
    !showPhase1BossSheetOnBody &&
    !showPhase2Or3CastOnBody &&
    isPlayingHurt &&
    bossState !== 'defeat';

  // Map attack progress (0..1) directly onto the Phase II (8-frame) or Phase III (6-frame) Cast Cycle
  const activeCastCycle =
    showPhase2Or3CastOnBody && activeCfg
      ? activeCfg.phase === 2
        ? PHASE_BODY_CYCLES[2].cast
        : activeCfg.phase === 3
          ? PHASE_BODY_CYCLES[3].cast
          : null
      : null;
  const castFrameIdx = activeCastCycle
    ? Math.min(activeCastCycle.totalFrames - 1, Math.floor(normalizedProgress * activeCastCycle.totalFrames))
    : 0;

  const bossFilter = bossHitFlash
    ? 'brightness(1.42) contrast(1.08) drop-shadow(0 0 22px rgba(254,240,138,0.85))'
    : effectiveBodyPhase === 3
      ? 'drop-shadow(0 12px 28px rgba(0,0,0,0.95)) drop-shadow(0 0 24px rgba(192,38,211,0.62)) saturate(1.12)'
      : effectiveBodyPhase === 2
        ? 'drop-shadow(0 12px 26px rgba(0,0,0,0.94)) drop-shadow(0 0 16px rgba(249,115,22,0.45))'
        : 'drop-shadow(0 12px 24px rgba(0,0,0,0.92))';

  // Phase I Beam boss-body clip/mask during impact frames (untouched)
  const bossBodyClipPath =
    isBeamAttack && currentFrame >= 12 && currentFrame <= 14
      ? 'inset(0% 0% 0% 36%)'
      : undefined;
  const bossBodyMask =
    isBeamAttack && currentFrame >= 12 && currentFrame <= 14
      ? 'linear-gradient(to right, transparent 36%, black 46%, black 100%)'
      : undefined;

  // Phase I Wave & Detonation kinematics (untouched)
  const waveEase = 1 - Math.pow(1 - Math.min(1, normalizedProgress / 0.82), 2.1);
  const waveRightPct = 22 + waveEase * 32;
  const detTravelT = Math.min(1, Math.max(0, (normalizedProgress - 0.22) / 0.28));
  const detShiftRightPct = -2 + detTravelT * 34;
  const detShiftBottomPct = -3 - detTravelT * 7;

  // Pure stage-percentage boss-frame dimensions (exact 336:189 ratio)
  const bossBoxBaseStyle: React.CSSProperties = {
    width: '58.6%',
    aspectRatio: '336 / 189',
  };

  // Helper to render any Phase II/III body cycle or transition with its exact native cell aspect ratio & head-focused framing
  const renderPhaseBodyCycle = (
    cfg: SpriteCycleConfig,
    frameIdx: number,
    alt: string,
    visible = true,
    layerClass = ''
  ) => (
    <div
      className={`shrink-0 ${layerClass} ${
        bossState === 'defeat' ? 'opacity-20 grayscale translate-y-6 scale-90 transition-all duration-700' : ''
      }`}
      style={{
        height: cfg.heightPct,
        aspectRatio: cfg.cellAspectRatio,
        transform:
          cfg.translateXPct || cfg.translateYPct
            ? `translate(${cfg.translateXPct ?? '0%'}, ${cfg.translateYPct ?? '0%'})`
            : undefined,
        opacity: visible ? (bossState === 'defeat' ? 0.2 : 1) : 0,
      }}
    >
      <SpriteSheetFrame
        src={cfg.sheetSrc}
        alt={alt}
        frameIndex={frameIdx}
        cols={cfg.cols}
        rows={cfg.rows}
        filter={bossFilter}
        smooth
      />
    </div>
  );

  // Keep the active phase's Idle + Hurt + Cast layers permanently mounted (opacity-swapped)
  // so switching into or out of Hurt NEVER triggers a browser image-decode blank frame.
  const activeBodyMode: 'transition' | 'p1_attack' | 'cast' | 'hurt' | 'idle' = activeTransition
    ? 'transition'
    : showPhase1BossSheetOnBody && activeCfg
      ? 'p1_attack'
      : showPhase2Or3CastOnBody && activeCastCycle && activeCfg
        ? 'cast'
        : showHurtSheetOnBody
          ? 'hurt'
          : 'idle';

  const displayPhase: 1 | 2 | 3 = activeBodyMode === 'hurt' ? hurtPhase : effectiveBodyPhase;

  return (
    <>
      {/* ── AZRAGOTH BOSS BODY (PHASE I / II / III IDLE, HURT, CAST & EVOLUTION TRANSITIONS) ── */}
      <div
        className="pointer-events-none absolute bottom-[-3%] right-[-2%] flex items-end justify-end"
        style={{
          ...bossBoxBaseStyle,
          zIndex: groundZIndex,
        }}
      >
        {/* Phase Evolution Transition Overlay (p1_to_p2 or p2_to_p3) + pre-warmed target phase Idle for 0ms handoff */}
        {activeTransition && (
          <>
            {renderPhaseBodyCycle(
              PHASE_TRANSITION_CONFIGS[activeTransition],
              transitionFrame,
              activeTransition === 'p1_to_p2'
                ? 'Azragoth — Phase II Awakening'
                : 'Azragoth — Phase III Cataclysm',
              true,
              'absolute bottom-0 right-0 z-30'
            )}
            {renderPhaseBodyCycle(
              PHASE_BODY_CYCLES[activeTransition === 'p1_to_p2' ? 2 : 3].idle,
              0,
              'Azragoth — Target Phase Preload',
              false,
              'absolute bottom-0 right-0 z-0'
            )}
          </>
        )}

        {/* Phase I Integrated Attack Body Sheet (Beam / Detonation) */}
        {activeBodyMode === 'p1_attack' && activeCfg && (
          <div className="absolute inset-0 z-20">
            <SpriteSheetFrame
              src={activeCfg.sheetSrc}
              alt={`Azragoth — ${activeCfg.name}`}
              frameIndex={currentFrame}
              cols={activeCfg.cols}
              rows={activeCfg.rows}
              filter={bossFilter}
              clipPath={bossBodyClipPath}
              maskImage={bossBodyMask}
            />
          </div>
        )}

        {/* Phase I Persistent Layers (Idle + Hurt kept hot in GPU memory — zero invisible blink) */}
        {displayPhase === 1 && (
          <>
            <img
              src="/images/boss-fight/azragoth-idle.webp"
              alt="Azragoth, the Primordial Decay"
              style={{
                height: '100%',
                width: 'auto',
                maxWidth: 'none',
                transformOrigin: 'bottom center',
                filter: bossFilter,
                opacity: activeBodyMode === 'idle' ? (bossState === 'defeat' ? 0.2 : 1) : 0,
              }}
              className={`pixel-crisp absolute bottom-0 right-0 block ${
                isWaveAttack || isTendrilAttack
                  ? currentFrame < 4
                    ? 'azragoth-windup'
                    : currentFrame < 12
                      ? 'azragoth-attack'
                      : 'azragoth-breathe'
                  : bossState === 'windup'
                    ? 'azragoth-windup'
                    : bossState === 'attack'
                      ? 'azragoth-attack'
                      : bossState === 'defeat'
                        ? 'grayscale translate-y-6 scale-90 transition-all duration-700'
                        : 'azragoth-breathe'
              }`}
              draggable={false}
            />
            <div
              className="absolute bottom-0 right-0 shrink-0"
              style={{
                height: AZRAGOTH_HURT_CONFIG.heightPct,
                aspectRatio: AZRAGOTH_HURT_CONFIG.cellAspectRatio,
                opacity: activeBodyMode === 'hurt' ? 1 : 0,
              }}
            >
              <SpriteSheetFrame
                src={AZRAGOTH_HURT_CONFIG.sheetSrc}
                alt="Azragoth — Hurt"
                frameIndex={hurtFrame}
                cols={AZRAGOTH_HURT_CONFIG.cols}
                rows={AZRAGOTH_HURT_CONFIG.rows}
                filter={bossFilter}
              />
            </div>
          </>
        )}

        {/* Phase II & Phase III Persistent Layers (Idle + Hurt + Cast kept hot in GPU memory — zero invisible blink) */}
        {(displayPhase === 2 || displayPhase === 3) && (
          <>
            {renderPhaseBodyCycle(
              PHASE_BODY_CYCLES[displayPhase].idle,
              idleFrame,
              `Azragoth Phase ${displayPhase} — Idle`,
              activeBodyMode === 'idle',
              'absolute bottom-0 right-0'
            )}
            {renderPhaseBodyCycle(
              PHASE_BODY_CYCLES[displayPhase].hurt,
              hurtFrame,
              `Azragoth Phase ${displayPhase} — Hurt`,
              activeBodyMode === 'hurt',
              'absolute bottom-0 right-0'
            )}
            {renderPhaseBodyCycle(
              PHASE_BODY_CYCLES[displayPhase].cast,
              castFrameIdx,
              `Azragoth Phase ${displayPhase} — Cast`,
              activeBodyMode === 'cast',
              'absolute bottom-0 right-0'
            )}
          </>
        )}
      </div>

      {/* ===================================================================== */}
      {/* PHASE I ATTACK VFX OVERLAYS (UNTOUCHED ESTABLISHED REFERENCE)         */}
      {/* ===================================================================== */}

      {/* ── ATTACK 00 (CORRUPTED ENERGY BEAM) ── */}
      {isBeamAttack && activeCfg && currentFrame >= 4 && currentFrame <= 11 && (
        <>
          {[15, 32, 43].map((rightPct) => (
            <div
              key={rightPct}
              className="pointer-events-none absolute bottom-[-3%]"
              style={{
                ...bossBoxBaseStyle,
                right: `${rightPct}%`,
                zIndex: 960,
              }}
            >
              <SpriteSheetFrame
                src={activeCfg.sheetSrc}
                alt="Corrupted Energy Beam Continuation"
                frameIndex={currentFrame}
                cols={activeCfg.cols}
                rows={activeCfg.rows}
                clipPath="inset(14% 64% 32% 0%)"
                maskImage="linear-gradient(to right, black 0%, black 27%, transparent 36%)"
              />
            </div>
          ))}
        </>
      )}

      {isBeamAttack && activeCfg && [7, 11, 12, 13, 14].includes(currentFrame) && (
        <div
          className="pointer-events-none absolute bottom-[-3%]"
          style={{
            ...bossBoxBaseStyle,
            right: '30%',
            zIndex: 962,
          }}
        >
          <SpriteSheetFrame
            src={activeCfg.sheetSrc}
            alt="Corrupted Energy Beam Party Impact"
            frameIndex={currentFrame}
            cols={activeCfg.cols}
            rows={activeCfg.rows}
            clipPath="inset(0% 58% 16% 0%)"
            maskImage="radial-gradient(ellipse 21% 42% at 20% 42%, black 60%, transparent 100%)"
          />
        </div>
      )}

      {/* ── ATTACK 01 (FLESH DEVOURING WAVE) ── */}
      {isWaveAttack && activeCfg && (
        <div
          className="pointer-events-none absolute"
          style={{
            zIndex: 960,
            right: `${waveRightPct.toFixed(2)}%`,
            bottom: '-2%',
            width: '56%',
            aspectRatio: '336 / 189',
          }}
        >
          <SpriteSheetFrame
            src={activeCfg.sheetSrc}
            alt="Flesh Devouring Wave"
            frameIndex={currentFrame}
            cols={activeCfg.cols}
            rows={activeCfg.rows}
            filter="drop-shadow(0 8px 18px rgba(0,0,0,0.65))"
          />
        </div>
      )}

      {/* ── ATTACK 02 (ABERRANT TENDRIL BARRAGE) ── */}
      {isTendrilAttack && activeCfg && (
        <div
          className="pointer-events-none absolute"
          style={{
            zIndex: groundZIndex - 1,
            right: '22%',
            bottom: '-4%',
            width: '66%',
            aspectRatio: '336 / 189',
          }}
        >
          <SpriteSheetFrame
            src={activeCfg.sheetSrc}
            alt="Aberrant Tendril Barrage"
            frameIndex={currentFrame}
            cols={activeCfg.cols}
            rows={activeCfg.rows}
            filter="drop-shadow(0 8px 16px rgba(0,0,0,0.72))"
          />
        </div>
      )}

      {/* ── ATTACK 03 (CORRUPTED ENERGY DETONATION) ── */}
      {isDetonationAttack && activeCfg && currentFrame >= 4 && currentFrame <= 14 && (
        <div
          className="pointer-events-none absolute"
          style={{
            ...bossBoxBaseStyle,
            right: `${detShiftRightPct.toFixed(2)}%`,
            bottom: `${detShiftBottomPct.toFixed(2)}%`,
            zIndex: 962,
          }}
        >
          <SpriteSheetFrame
            src={activeCfg.sheetSrc}
            alt="Corrupted Energy Detonation Projectile and Blast"
            frameIndex={currentFrame}
            cols={activeCfg.cols}
            rows={activeCfg.rows}
            clipPath="inset(0% 56% 25% 0%)"
            maskImage="radial-gradient(ellipse 22% 37% at 21% 37%, black 64%, transparent 100%)"
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* PHASE II ATTACK VFX OVERLAYS — FULL-PARTY COVERAGE (SUPPLIED 4x4)     */}
      {/* ===================================================================== */}

      {/* ── ATTACK 04 (MOLTEN HORN RAIN): Staggered diagonal meteor barrage across full party ── */}
      {isHornRainAttack && activeCfg && (
        <>
          {/* Upper/Rear Party Impact Zone (Top Wing, Upper Flank & Leader) */}
          <div
            className="pointer-events-none absolute"
            style={{
              zIndex: 760,
              left: '13%',
              bottom: '18%',
              width: '45%',
              aspectRatio: '336 / 189',
            }}
          >
            <SpriteSheetFrame
              src={activeCfg.sheetSrc}
              alt="Molten Horn Rain — Upper Formation"
              frameIndex={currentFrame}
              cols={activeCfg.cols}
              rows={activeCfg.rows}
              filter="drop-shadow(0 6px 14px rgba(234,88,12,0.55))"
            />
          </div>
          {/* Lower/Front Party Impact Zone (Lower Flank & Bottom Wing — staggered 2 frames for wide barrage feel) */}
          {currentFrame >= 2 && (
            <div
              className="pointer-events-none absolute"
              style={{
                zIndex: 962,
                left: '-2%',
                bottom: '1%',
                width: '49%',
                aspectRatio: '336 / 189',
              }}
            >
              <SpriteSheetFrame
                src={activeCfg.sheetSrc}
                alt="Molten Horn Rain — Lower Formation"
                frameIndex={Math.max(0, currentFrame - 2)}
                cols={activeCfg.cols}
                rows={activeCfg.rows}
                filter="drop-shadow(0 8px 18px rgba(234,88,12,0.65))"
              />
            </div>
          )}
        </>
      )}

      {/* ── ATTACK 05 (BILE MAW ERUPTION): Seamless pressurized acid spray from Azragoth's maw across entire party floor ── */}
      {isBileMawAttack && activeCfg && (
        <div
          className="pointer-events-none absolute"
          style={{
            zIndex: 960,
            right: '24%',
            bottom: '2%',
            width: '72%',
            aspectRatio: '336 / 189',
          }}
        >
          <SpriteSheetFrame
            src={activeCfg.sheetSrc}
            alt="Bile Maw Eruption"
            frameIndex={currentFrame}
            cols={activeCfg.cols}
            rows={activeCfg.rows}
            maskImage="linear-gradient(to right, black 0%, black 92%, transparent 100%)"
            filter="drop-shadow(0 6px 16px rgba(132,204,22,0.52))"
          />
        </div>
      )}

      {/* ── ATTACK 06 (CRIMSON SPINE IMPALE): Dual floor fissures & vertically erupting bone spires across full party ── */}
      {isCrimsonSpineAttack && activeCfg && (
        <>
          {/* Rear Formation Floor Fissure (Top Wing, Upper Flank & Leader) */}
          <div
            className="pointer-events-none absolute"
            style={{
              zIndex: 750,
              left: '12%',
              bottom: '18%',
              width: '43%',
              aspectRatio: '336 / 189',
            }}
          >
            <SpriteSheetFrame
              src={activeCfg.sheetSrc}
              alt="Crimson Spine Impale — Rear Formation"
              frameIndex={currentFrame}
              cols={activeCfg.cols}
              rows={activeCfg.rows}
              filter="drop-shadow(0 8px 16px rgba(225,29,72,0.5))"
            />
          </div>
          {/* Front Formation Floor Fissure (Lower Flank & Bottom Wing — staggered 1 frame) */}
          {currentFrame >= 1 && (
            <div
              className="pointer-events-none absolute"
              style={{
                zIndex: 962,
                left: '-2%',
                bottom: '1%',
                width: '49%',
                aspectRatio: '336 / 189',
              }}
            >
              <SpriteSheetFrame
                src={activeCfg.sheetSrc}
                alt="Crimson Spine Impale — Front Formation"
                frameIndex={Math.max(0, currentFrame - 1)}
                cols={activeCfg.cols}
                rows={activeCfg.rows}
                filter="drop-shadow(0 10px 18px rgba(225,29,72,0.62))"
              />
            </div>
          )}
        </>
      )}

      {/* ── ATTACK 07 (SOLAR CROWN NOVA): Spinning fiery blade ring & scorching cyclone engulfing entire party ── */}
      {isSolarCrownAttack && activeCfg && (
        <div
          className="pointer-events-none absolute"
          style={{
            zIndex: 960,
            left: '-3%',
            bottom: '3%',
            width: '58%',
            aspectRatio: '336 / 189',
          }}
        >
          <SpriteSheetFrame
            src={activeCfg.sheetSrc}
            alt="Solar Crown Nova"
            frameIndex={currentFrame}
            cols={activeCfg.cols}
            rows={activeCfg.rows}
            filter="drop-shadow(0 0 18px rgba(249,115,22,0.55))"
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* PHASE III ATTACK VFX OVERLAYS — FULL-PARTY COVERAGE (SUPPLIED 4x4)    */}
      {/* ===================================================================== */}

      {/* ── ATTACK 08 (ABYSSAL CLAW REND): Dimensional X-slash rifts tearing across the entire party formation ── */}
      {isClawRendAttack && activeCfg && (
        <>
          {/* Secondary Back-Flank Rift (Top Wing & Upper Flank) */}
          {currentFrame >= 2 && (
            <div
              className="pointer-events-none absolute"
              style={{
                zIndex: 770,
                left: '14%',
                bottom: '19%',
                width: '39%',
                aspectRatio: '336 / 189',
              }}
            >
              <SpriteSheetFrame
                src={activeCfg.sheetSrc}
                alt="Abyssal Claw Rend — Upper Dimensional Rift"
                frameIndex={Math.max(0, currentFrame - 2)}
                cols={activeCfg.cols}
                rows={activeCfg.rows}
                filter="drop-shadow(0 0 16px rgba(192,38,211,0.65))"
              />
            </div>
          )}
          {/* Primary Full-Party Dimensional X-Rift */}
          <div
            className="pointer-events-none absolute"
            style={{
              zIndex: 962,
              left: '-2%',
              bottom: '4%',
              width: '56%',
              aspectRatio: '336 / 189',
            }}
          >
            <SpriteSheetFrame
              src={activeCfg.sheetSrc}
              alt="Abyssal Claw Rend"
              frameIndex={currentFrame}
              cols={activeCfg.cols}
              rows={activeCfg.rows}
              filter="drop-shadow(0 0 22px rgba(192,38,211,0.75))"
            />
          </div>
        </>
      )}

      {/* ── ATTACK 09 (SINGULARITY GRAVITY WELL): Centered cosmic black hole & supernova implosion over full party ── */}
      {isGravityWellAttack && activeCfg && (
        <div
          className="pointer-events-none absolute"
          style={{
            zIndex: 962,
            left: '-3%',
            bottom: '4%',
            width: '59%',
            aspectRatio: '336 / 189',
          }}
        >
          <SpriteSheetFrame
            src={activeCfg.sheetSrc}
            alt="Singularity Gravity Well"
            frameIndex={currentFrame}
            cols={activeCfg.cols}
            rows={activeCfg.rows}
            filter="drop-shadow(0 0 22px rgba(168,85,247,0.72))"
          />
        </div>
      )}

      {/* ── ATTACK 10 (GAZE OF A THOUSAND EYES): 6 floating crimson eyes & crisscrossing laser cage framing entire party ── */}
      {isThousandEyesAttack && activeCfg && (
        <div
          className="pointer-events-none absolute"
          style={{
            zIndex: 962,
            left: '-2%',
            bottom: '4%',
            width: '58%',
            aspectRatio: '336 / 189',
          }}
        >
          <SpriteSheetFrame
            src={activeCfg.sheetSrc}
            alt="Gaze of a Thousand Eyes"
            frameIndex={currentFrame}
            cols={activeCfg.cols}
            rows={activeCfg.rows}
            filter="drop-shadow(0 0 18px rgba(244,63,94,0.68))"
          />
        </div>
      )}

      {/* ── ATTACK 11 (ECLIPSE CATACLYSM): Top-down sky void portal & colossal vertical energy pillar over full party ── */}
      {isEclipseCataclysmAttack && activeCfg && (
        <div
          className="pointer-events-none absolute"
          style={{
            zIndex: 962,
            left: '-4%',
            bottom: '2%',
            width: '61%',
            aspectRatio: '336 / 189',
          }}
        >
          <SpriteSheetFrame
            src={activeCfg.sheetSrc}
            alt="Eclipse Cataclysm"
            frameIndex={currentFrame}
            cols={activeCfg.cols}
            rows={activeCfg.rows}
            filter="drop-shadow(0 0 24px rgba(192,38,211,0.75))"
          />
        </div>
      )}
    </>
  );
}
