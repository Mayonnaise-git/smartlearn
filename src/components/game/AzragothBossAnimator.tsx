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
  /** Whether Azragoth himself is drawn inside every cell of this 4x4 sheet */
  includesBossBody: boolean;
  /** Per-frame durations in ms (length 16) for fluid anticipation -> impact -> recovery */
  frameDurationsMs: readonly number[];
  /** Exact 0-indexed frame where visual contact & party damage MUST trigger */
  impactFrame: number;
  /** Accent glow color for boss lighting */
  glowColor: string;
  /** Full-party impact wash gradient */
  impactWashGradient: string;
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
    // 0-3: eye charge & lightning | 4-7: beam eruption | 8-12: full-party beam impact & blast | 13-15: smoke recovery
    frameDurationsMs: [95, 95, 95, 90, 75, 75, 75, 75, 85, 85, 85, 85, 90, 95, 95, 95],
    impactFrame: 8,
    glowColor: 'rgba(244, 63, 94, 0.92)',
    impactWashGradient:
      'radial-gradient(ellipse 92% 74% at 38% 66%, rgba(244,63,94,0.48) 0%, rgba(190,18,60,0.22) 54%, transparent 82%)',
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
    // 0-3: wave rises from Azragoth's base | 4-8: surges across floor | 9-12: crashes over whole party | 13-15: dissipates
    frameDurationsMs: [85, 85, 85, 85, 80, 80, 80, 80, 80, 85, 85, 85, 90, 90, 90, 90],
    impactFrame: 9,
    glowColor: 'rgba(190, 242, 100, 0.88)',
    impactWashGradient:
      'radial-gradient(ellipse 92% 70% at 36% 78%, rgba(190,242,100,0.44) 0%, rgba(132,204,22,0.2) 54%, transparent 82%)',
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
    // 0-3: eye squints & tendrils coil | 4-7: rapid barbed lash & lunge | 8-11: piercing impact burst | 12-15: smooth retraction
    frameDurationsMs: [90, 90, 105, 100, 75, 72, 72, 72, 85, 90, 90, 85, 88, 90, 92, 92],
    impactFrame: 8,
    glowColor: 'rgba(225, 29, 72, 0.9)',
    impactWashGradient:
      'radial-gradient(ellipse 90% 72% at 38% 68%, rgba(225,29,72,0.46) 0%, rgba(159,18,57,0.2) 54%, transparent 82%)',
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
    // 0-3: orb condenses | 4-7: orb launches with rings | 8-11: violent expanding detonation | 12-15: smoke & spore recovery
    frameDurationsMs: [95, 95, 95, 95, 80, 78, 78, 78, 90, 92, 95, 92, 90, 90, 90, 90],
    impactFrame: 8,
    glowColor: 'rgba(217, 70, 239, 0.9)',
    impactWashGradient:
      'radial-gradient(ellipse 92% 76% at 36% 64%, rgba(217,70,239,0.44) 0%, rgba(244,63,94,0.24) 52%, transparent 84%)',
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
 * Compute CSS background-position for a 4x4 sprite sheet cell with zero neighbor bleed.
 */
function getGridBgPos(frameIndex: number, cols = 4, rows = 4): string {
  const clamped = Math.max(0, Math.min(cols * rows - 1, frameIndex));
  const col = clamped % cols;
  const row = Math.floor(clamped / cols);
  const xPct = cols > 1 ? (col / (cols - 1)) * 100 : 0;
  const yPct = rows > 1 ? (row / (rows - 1)) * 100 : 0;
  return `${xPct}% ${yPct}%`;
}

/**
 * Preload all 4 Azragoth 4x4 attack sprite sheets once on mount so frame 0 never flickers.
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
  const [impactFlashActive, setImpactFlashActive] = useState<boolean>(false);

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
      setImpactFlashActive(false);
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
    setImpactFlashActive(false);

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
          setImpactFlashActive(true);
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
          setImpactFlashActive(false);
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
    : activeCfg
      ? `drop-shadow(0 12px 26px rgba(0,0,0,0.94)) drop-shadow(0 0 20px ${activeCfg.glowColor})`
      : bossPhaseNum === 3
        ? 'drop-shadow(0 12px 28px rgba(0,0,0,0.95)) drop-shadow(0 0 24px rgba(244,63,94,0.65)) saturate(1.18)'
        : bossPhaseNum === 2
          ? 'drop-shadow(0 12px 26px rgba(0,0,0,0.94)) drop-shadow(0 0 14px rgba(244,63,94,0.42))'
          : 'drop-shadow(0 12px 24px rgba(0,0,0,0.92))';

  // ── ATTACK 01 (CORRUPTED ENERGY BEAM): Seamless eye-aligned plasma beam continuation across party ──
  const showBeamExtension = activeCfg?.key === 'beam' && currentFrame >= 4 && currentFrame <= 12;
  const beamExtendScaleX =
    currentFrame === 4 ? 0.42 : currentFrame === 5 ? 0.85 : currentFrame <= 11 ? 1.0 : 0.7;
  const beamExtendOpacity = currentFrame === 12 ? 0.55 : 0.96;
  const beamPulseScaleY = currentFrame % 2 === 0 ? 1.06 : 0.94;

  // ── ATTACK 02 (FLESH DEVOURING WAVE): Continuous 60fps floor travel from Azragoth across entire party ──
  const waveEase = 1 - Math.pow(1 - Math.min(1, normalizedProgress / 0.82), 2.1);
  const waveRightPct = 24 + waveEase * 32; // surges from right: 24% -> 56%

  // ── ATTACK 03 (ABERRANT TENDRIL BARRAGE): Physical boss lunge so barbed tendrils reach the party directly ──
  const tendrilLungeXPct =
    activeCfg?.key === 'tendril'
      ? currentFrame <= 3
        ? 0
        : currentFrame <= 7
          ? -((currentFrame - 3) / 4) * 26 // rapid lunge forward (-26% of boss width)
          : currentFrame <= 11
            ? -26 // hold piercing strike in party zone
            : -26 * Math.max(0, 1 - (currentFrame - 11) / 4) // smooth retraction to 0
      : 0;

  // ── ATTACK 04 (CORRUPTED ENERGY DETONATION): Continuous orb flight -> expanding party detonation ──
  const detProjT = Math.max(0, Math.min(1, (normalizedProgress - 0.25) / 0.25));
  const detProjLeftPct = 49 - detProjT * 25; // launches from Azragoth's orb (49%) to party center (24%)
  const detProjTopPct = 48 + detProjT * 16;
  const showDetProjectile = activeCfg?.key === 'detonation' && currentFrame >= 4 && currentFrame <= 7;
  const showDetBlast = activeCfg?.key === 'detonation' && currentFrame >= 8 && currentFrame <= 13;
  const detBlastProgress = Math.max(0, Math.min(1, (currentFrame - 8) / 5));

  return (
    <>
      {/* ── AZRAGOTH BOSS BODY (SEAMLESS IDLE ↔ 16-FRAME ANIMATED ATTACK SHEETS) ── */}
      <div
        className="pointer-events-none absolute bottom-[-3%] right-[-2%] flex items-end justify-end"
        style={{
          width: '58.6%',
          maxWidth: '780px',
          aspectRatio: '336 / 189',
          zIndex: groundZIndex,
          transform: tendrilLungeXPct !== 0 ? `translateX(${tendrilLungeXPct.toFixed(1)}%)` : undefined,
          transition: activeCfg?.key === 'tendril' ? 'transform 75ms ease-out' : undefined,
        }}
      >
        {isPlayingFullBossSheet && activeCfg ? (
          <div
            role="img"
            aria-label={`Azragoth performing ${activeCfg.name}`}
            className="pixel-crisp h-full w-full"
            style={{
              backgroundImage: `url(${activeCfg.sheetSrc})`,
              backgroundSize: `${activeCfg.cols * 100}% ${activeCfg.rows * 100}%`,
              backgroundPosition: getGridBgPos(currentFrame, activeCfg.cols, activeCfg.rows),
              backgroundRepeat: 'no-repeat',
              filter: bossFilter,
            }}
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

      {/* ── ATTACK 01: SEAMLESS EYE-ALIGNED CORRUPTED ENERGY BEAM EXTENSION ACROSS WHOLE PARTY ── */}
      {showBeamExtension && (
        <div
          className="pointer-events-none absolute"
          style={{
            zIndex: 960,
            // Joins flush at left edge of Azragoth's 16-frame beam (left: 44%) and spans to left: 0%
            left: '0%',
            width: '45%',
            top: '39.5%',
            height: '15%',
            transformOrigin: 'right center',
            transform: `scaleX(${beamExtendScaleX}) scaleY(${beamPulseScaleY})`,
            opacity: beamExtendOpacity,
            transition: 'transform 65ms linear, opacity 75ms linear',
          }}
        >
          {/* Outer crimson plasma sheath */}
          <div
            className="absolute inset-x-0 top-[14%] h-[72%]"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, rgba(190,18,60,0.85) 18%, rgba(244,63,94,0.98) 38%, #fef08a 50%, rgba(244,63,94,0.98) 62%, rgba(190,18,60,0.85) 82%, transparent 100%)',
              boxShadow: '0 0 26px rgba(244,63,94,0.95), 0 0 12px rgba(254,240,138,0.85)',
            }}
          />
          {/* Rotating energy rings pulsing along the beam */}
          {[18, 46, 74].map((ringLeft, i) => (
            <div
              key={ringLeft}
              className="absolute top-[-35%] h-[170%] w-[6%] rounded-full border-[3px] border-amber-200/90"
              style={{
                left: `${(ringLeft - (currentFrame % 4) * 5 + 100) % 92}%`,
                boxShadow: '0 0 14px rgba(244,63,94,0.95), inset 0 0 8px rgba(254,240,138,0.8)',
                opacity: 0.9 - i * 0.12,
              }}
            />
          ))}
        </div>
      )}

      {/* ── ATTACK 02: 16-FRAME ANIMATED FLESH DEVOURING WAVE TRAVELING ACROSS THE FLOOR ── */}
      {isWaveAttack && activeCfg && (
        <div
          role="img"
          aria-label="Flesh Devouring Wave"
          className="pixel-crisp pointer-events-none absolute"
          style={{
            zIndex: 960,
            right: `${waveRightPct.toFixed(2)}%`,
            bottom: '-2%',
            width: '54%',
            aspectRatio: '336 / 189',
            backgroundImage: `url(${activeCfg.sheetSrc})`,
            backgroundSize: `${activeCfg.cols * 100}% ${activeCfg.rows * 100}%`,
            backgroundPosition: getGridBgPos(currentFrame, activeCfg.cols, activeCfg.rows),
            backgroundRepeat: 'no-repeat',
            filter: 'drop-shadow(0 8px 22px rgba(190, 242, 100, 0.72))',
          }}
        />
      )}

      {/* ── ATTACK 04: TRAVELING CORRUPTED ENERGY ORB & PARTY-CENTERED DETONATION SHOCKWAVE ── */}
      {showDetProjectile && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            zIndex: 962,
            left: `${detProjLeftPct.toFixed(2)}%`,
            top: `${detProjTopPct.toFixed(2)}%`,
            width: '11%',
            aspectRatio: '1 / 1',
            background:
              'radial-gradient(circle, #fef9c3 0%, #facc15 26%, #f43f5e 52%, rgba(162,28,175,0.82) 76%, transparent 100%)',
            boxShadow:
              '0 0 30px rgba(244, 63, 94, 0.95), 0 0 54px rgba(217, 70, 239, 0.8)',
          }}
        />
      )}

      {showDetBlast && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            zIndex: 962,
            left: '24%',
            top: '64%',
            width: `${(22 + detBlastProgress * 34).toFixed(1)}%`,
            aspectRatio: '1 / 1',
            background:
              'radial-gradient(circle, rgba(254,249,195,0.95) 0%, rgba(250,204,21,0.85) 22%, rgba(244,63,94,0.72) 48%, rgba(162,28,175,0.45) 70%, transparent 100%)',
            border: '4px solid rgba(254, 240, 138, 0.85)',
            boxShadow:
              '0 0 42px rgba(244, 63, 94, 0.95), 0 0 70px rgba(217, 70, 239, 0.85), inset 0 0 32px rgba(254, 240, 138, 0.9)',
            opacity: Math.max(0, 1 - detBlastProgress * 0.95),
            transition: 'width 85ms ease-out, opacity 90ms ease-out',
          }}
        />
      )}

      {/* ── SYNCHRONIZED FULL-PARTY IMPACT WASH (FIRES ON EXACT IMPACT FRAME) ── */}
      {impactFlashActive && activeCfg && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-[56%]"
          style={{
            zIndex: 955,
            background: activeCfg.impactWashGradient,
            animation: 'partyWideImpactFlash 0.56s ease-out forwards',
          }}
        />
      )}
    </>
  );
}
