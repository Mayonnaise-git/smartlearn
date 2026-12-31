'use client';

import React, { useEffect, useRef, useState } from 'react';

export type AzragothAttackId = 0 | 1 | 2 | 3;
export type AzragothBossVisualState = 'idle' | 'windup' | 'attack' | 'hurt' | 'defeat';

export interface AzragothAttackDefinition {
  id: AzragothAttackId;
  key: 'beam' | 'wave' | 'tendril' | 'detonation';
  name: string;
  sheetSrc: string;
  cols: number;
  rows: number;
  totalFrames: number;
  /** Whether Azragoth himself is drawn inside every cell of this 4x4 sprite sheet */
  includesBossBody: boolean;
  /** Per-frame durations in ms (length 16) */
  frameDurationsMs: readonly number[];
  /** Exact 0-indexed frame where party hit reaction & damage trigger */
  impactFrame: number;
}

export const AZRAGOTH_ATTACK_CONFIGS: Record<AzragothAttackId, AzragothAttackDefinition> = {
  0: {
    id: 0,
    key: 'beam',
    name: 'Corrupted Energy Beam',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-attack-beam-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: true,
    // 0-3: eye buildup & lightning | 4-11: beam firing & rings | 12-15: impact blast & recovery
    frameDurationsMs: [95, 95, 95, 90, 75, 75, 75, 75, 85, 85, 85, 85, 90, 95, 95, 95],
    impactFrame: 8,
  },
  1: {
    id: 1,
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
    key: 'tendril',
    name: 'Aberrant Tendril Barrage',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-attack-tendril-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: true,
    // 0-3: eye squints & tendrils coil | 4-7: rapid barbed lash | 8-11: piercing impact burst | 12-15: retraction
    frameDurationsMs: [90, 90, 105, 100, 75, 72, 72, 72, 85, 90, 90, 85, 88, 90, 92, 92],
    impactFrame: 8,
  },
  3: {
    id: 3,
    key: 'detonation',
    name: 'Corrupted Energy Detonation',
    sheetSrc: '/images/boss-fight/azragoth/azragoth-attack-detonation-4x4.webp',
    cols: 4,
    rows: 4,
    totalFrames: 16,
    includesBossBody: true,
    // 0-3: orb condenses | 4-7: orb launches with rings | 8-11: violent detonation | 12-15: smoke recovery
    frameDurationsMs: [95, 95, 95, 95, 80, 78, 78, 78, 90, 92, 95, 92, 90, 90, 90, 90],
    impactFrame: 8,
  },
};

export interface AzragothBossAnimatorProps {
  /** Active attack ID (0-3) when Azragoth is attacking, or null when idle/hurt/defeat */
  activeAttackId: AzragothAttackId | null;
  /** Unique trigger counter incremented for each new attack */
  attackTriggerKey: number;
  /** Boss visual state for idle/hurt/defeat styling */
  bossState: AzragothBossVisualState;
  /** Boss combat phase (1-3) for subtle phase aura */
  bossPhaseNum: 1 | 2 | 3;
  /** White hit-stop flash when struck by a companion */
  bossHitFlash: boolean;
  /** Ground-plane depth sorting z-index */
  groundZIndex: number;
  /** Fired ONCE on the exact impact frame of the active attack */
  onImpact?: () => void;
  /** Fired ONCE after frame 15 completes recovery */
  onComplete?: () => void;
  /** Optional diagnostic callback for isolated per-attack testing */
  onFrameChange?: (frameIndex: number, attackId: AzragothAttackId) => void;
}

/**
 * Exact integer-grid sprite-sheet frame renderer (4x4 = 16 cells of 336x189).
 * Uses an overflow-hidden viewport + <img> translate3d(-col*25%, -row*25%, 0)
 * so every single frame renders directly from the supplied sprite sheet with
 * zero neighbor bleed, zero cropping, and zero procedural substitution.
 */
function SpriteSheetFrame({
  src,
  alt,
  frameIndex,
  cols,
  rows,
  filter,
}: {
  src: string;
  alt: string;
  frameIndex: number;
  cols: number;
  rows: number;
  filter?: string;
}) {
  const clamped = Math.max(0, Math.min(cols * rows - 1, frameIndex));
  const col = clamped % cols;
  const row = Math.floor(clamped / cols);
  const shiftXPct = -(col * (100 / cols));
  const shiftYPct = -(row * (100 / rows));

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ filter }}>
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="pixel-crisp block max-w-none select-none"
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
 * Preload all 4 supplied Azragoth 4x4 attack sprite sheets on mount so Frame 0 never flickers.
 */
function usePreloadAzragothSheets() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    Object.values(AZRAGOTH_ATTACK_CONFIGS).forEach((cfg) => {
      const img = new window.Image();
      img.src = cfg.sheetSrc;
    });
  }, []);
}

export function AzragothBossAnimator({
  activeAttackId,
  attackTriggerKey,
  bossState,
  bossPhaseNum,
  bossHitFlash,
  groundZIndex,
  onImpact,
  onComplete,
  onFrameChange,
}: AzragothBossAnimatorProps) {
  usePreloadAzragothSheets();

  const [currentFrame, setCurrentFrame] = useState<number>(0);
  const [normalizedProgress, setNormalizedProgress] = useState<number>(0);

  const onImpactRef = useRef(onImpact);
  const onCompleteRef = useRef(onComplete);
  const onFrameChangeRef = useRef(onFrameChange);
  onImpactRef.current = onImpact;
  onCompleteRef.current = onComplete;
  onFrameChangeRef.current = onFrameChange;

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

  const activeCfg = activeAttackId !== null ? AZRAGOTH_ATTACK_CONFIGS[activeAttackId] : null;
  const isPlayingFullBossSheet = Boolean(activeCfg?.includesBossBody);
  const isWaveAttack = activeCfg?.key === 'wave';

  const bossFilter = bossHitFlash
    ? 'brightness(4) saturate(0) drop-shadow(0 0 28px #ffffff)'
    : bossPhaseNum === 3
      ? 'drop-shadow(0 12px 28px rgba(0,0,0,0.95)) drop-shadow(0 0 24px rgba(244,63,94,0.65)) saturate(1.18)'
      : bossPhaseNum === 2
        ? 'drop-shadow(0 12px 26px rgba(0,0,0,0.94)) drop-shadow(0 0 14px rgba(244,63,94,0.42))'
        : 'drop-shadow(0 12px 24px rgba(0,0,0,0.92))';

  // Continuous floor travel for Attack 02 (Flesh Devouring Wave) using the supplied 16-frame wave sheet
  const waveEase = 1 - Math.pow(1 - Math.min(1, normalizedProgress / 0.82), 2.1);
  const waveRightPct = 22 + waveEase * 32; // emerges from Azragoth's base (22%) and surges across the party (54%)

  return (
    <>
      {/* ── AZRAGOTH BOSS SPRITE (IDLE ↔ SUPPLIED 16-FRAME 4x4 ATTACK SPRITE SHEETS) ── */}
      <div
        className="pointer-events-none absolute bottom-[-3%] right-[-2%] flex items-end justify-end"
        style={{
          width: '58.6%',
          maxWidth: '780px',
          aspectRatio: '336 / 189',
          zIndex: groundZIndex,
        }}
      >
        {isPlayingFullBossSheet && activeCfg ? (
          <SpriteSheetFrame
            src={activeCfg.sheetSrc}
            alt={`Azragoth — ${activeCfg.name}`}
            frameIndex={currentFrame}
            cols={activeCfg.cols}
            rows={activeCfg.rows}
            filter={bossFilter}
          />
        ) : (
          <img
            src="/images/boss-fight/azragoth-idle.webp"
            alt="Azragoth, the Primordial Decay"
            style={{
              height: '100%',
              width: 'auto',
              maxWidth: 'none',
              transformOrigin: 'bottom center',
              filter: bossFilter,
            }}
            className={`pixel-crisp block transition-opacity duration-700 ${
              isWaveAttack
                ? currentFrame < 4
                  ? 'azragoth-windup'
                  : currentFrame < 12
                    ? 'azragoth-attack'
                    : 'azragoth-breathe'
                : bossState === 'windup'
                  ? 'azragoth-windup'
                  : bossState === 'attack'
                    ? 'azragoth-attack'
                    : bossState === 'hurt'
                      ? 'azragoth-hurt'
                      : bossState === 'defeat'
                        ? 'opacity-20 grayscale translate-y-6 scale-90 transition-all duration-700'
                        : 'azragoth-breathe'
            }`}
            draggable={false}
          />
        )}
      </div>

      {/* ── ATTACK 02: SUPPLIED 16-FRAME 4x4 FLESH DEVOURING WAVE SPRITE SHEET ── */}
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
    </>
  );
}
