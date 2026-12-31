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
    // 0-3: eye buildup & lightning | 4-11: full-lane beam firing & rings | 12-15: party impact blast & recovery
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
};

export const AZRAGOTH_HURT_CONFIG = {
  sheetSrc: '/images/boss-fight/azragoth/azragoth-hurt-4x2.webp',
  cols: 4,
  rows: 2,
  totalFrames: 8,
  // 0: eye impact flash | 1-2: heavy squint recoil & ichor burst | 3-4: tremor & glare | 5-7: settle back to idle
  frameDurationsMs: [70, 85, 95, 95, 85, 75, 75, 75] as readonly number[],
};

export interface AzragothBossAnimatorProps {
  /** Active attack ID (0-3) when Azragoth is attacking, or null when idle/hurt/defeat */
  activeAttackId: AzragothAttackId | null;
  /** Unique trigger counter incremented for each new attack */
  attackTriggerKey: number;
  /** Unique trigger counter incremented on every companion hit so the 8-frame hurt cycle plays cleanly */
  hurtTriggerKey?: number;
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
 * Exact integer-grid sprite-sheet frame renderer (4x4 = 16 cells of 336x189)
 * with optional clipPath & feathered CSS mask so sub-regions of the supplied
 * sprite sheet (beam continuation, tendril extension, traveling orb & party explosion)
 * render seamlessly at identical pixel scale with zero procedural substitution.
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
}: {
  src: string;
  alt: string;
  frameIndex: number;
  cols: number;
  rows: number;
  filter?: string;
  clipPath?: string;
  maskImage?: string;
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
    const hurtImg = new window.Image();
    hurtImg.src = AZRAGOTH_HURT_CONFIG.sheetSrc;
  }, []);
}

export function AzragothBossAnimator({
  activeAttackId,
  attackTriggerKey,
  hurtTriggerKey = 0,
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
  const [isPlayingHurt, setIsPlayingHurt] = useState<boolean>(false);
  const [hurtFrame, setHurtFrame] = useState<number>(0);
  const lastHurtKeyRef = useRef<number>(0);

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

  // ── 8-FRAME HURT CYCLE PLAYBACK (plays cleanly on every companion hit & restarts on chained Overdrive hits) ──
  useEffect(() => {
    if (activeAttackId !== null || bossState === 'defeat') {
      setIsPlayingHurt(false);
      setHurtFrame(0);
      return;
    }
    if (hurtTriggerKey <= 0 || hurtTriggerKey === lastHurtKeyRef.current) {
      return;
    }
    lastHurtKeyRef.current = hurtTriggerKey;

    const totalHurtMs = AZRAGOTH_HURT_CONFIG.frameDurationsMs.reduce((sum, d) => sum + d, 0);
    let rafId = 0;
    let startTime = 0;
    let lastFrame = -1;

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
      let frameIdx = AZRAGOTH_HURT_CONFIG.totalFrames - 1;
      for (let i = 0; i < AZRAGOTH_HURT_CONFIG.totalFrames; i++) {
        acc += AZRAGOTH_HURT_CONFIG.frameDurationsMs[i];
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
  }, [hurtTriggerKey, activeAttackId, bossState]);

  const activeCfg = activeAttackId !== null ? AZRAGOTH_ATTACK_CONFIGS[activeAttackId] : null;
  const isBeamAttack = activeCfg?.key === 'beam';
  const isWaveAttack = activeCfg?.key === 'wave';
  const isTendrilAttack = activeCfg?.key === 'tendril';
  const isDetonationAttack = activeCfg?.key === 'detonation';

  // For Detonation frames 4..14, Azragoth's body stays clean on idle while the supplied orb travels & detonates on the party
  const showBossSheetOnBody = Boolean(
    activeCfg?.includesBossBody && !(isDetonationAttack && currentFrame >= 4 && currentFrame <= 14)
  );
  const showHurtSheetOnBody = !showBossSheetOnBody && isPlayingHurt && bossState !== 'defeat';

  const bossFilter = bossHitFlash
    ? showHurtSheetOnBody
      ? 'brightness(1.45) contrast(1.08) drop-shadow(0 0 22px rgba(254,240,138,0.85))'
      : 'brightness(4) saturate(0) drop-shadow(0 0 28px #ffffff)'
    : bossPhaseNum === 3
      ? 'drop-shadow(0 12px 28px rgba(0,0,0,0.95)) drop-shadow(0 0 24px rgba(244,63,94,0.65)) saturate(1.18)'
      : bossPhaseNum === 2
        ? 'drop-shadow(0 12px 26px rgba(0,0,0,0.94)) drop-shadow(0 0 14px rgba(244,63,94,0.42))'
        : 'drop-shadow(0 12px 24px rgba(0,0,0,0.92))';

  // Boss-body clip/mask during impact frames so mid-arena impact bursts are cleanly shifted onto the party
  const bossBodyClipPath =
    isBeamAttack && currentFrame >= 12 && currentFrame <= 14
      ? 'inset(0% 0% 0% 36%)'
      : undefined;
  const bossBodyMask =
    isBeamAttack && currentFrame >= 12 && currentFrame <= 14
      ? 'linear-gradient(to right, transparent 36%, black 46%, black 100%)'
      : undefined;

  // ── ATTACK 02 (FLESH DEVOURING WAVE): Continuous floor travel across entire party ──
  const waveEase = 1 - Math.pow(1 - Math.min(1, normalizedProgress / 0.82), 2.1);
  const waveRightPct = 22 + waveEase * 32; // emerges from Azragoth (22%) -> crashes over party (54%)

  // ── ATTACK 04 (CORRUPTED ENERGY DETONATION): Smooth 60fps flight of supplied orb -> detonation on party ──
  // Frames 4..7 correspond to normalizedProgress ~0.25..0.52; arrives at party exactly on Frame 8!
  const detTravelT = Math.min(1, Math.max(0, (normalizedProgress - 0.22) / 0.28));
  const detShiftRightPct = -2 + detTravelT * 34; // travels from right: -2% (Azragoth) -> right: 32% (party center)
  const detShiftBottomPct = -3 - detTravelT * 7; // descends slightly from eye level into party torso level

  // Pure stage-percentage boss-frame dimensions (exact 336:189 ratio) so every slice aligns pixel-for-pixel at any viewport width
  const bossBoxBaseStyle: React.CSSProperties = {
    width: '58.6%',
    aspectRatio: '336 / 189',
  };

  return (
    <>
      {/* ── AZRAGOTH BOSS BODY (IDLE ↔ SUPPLIED 16-FRAME 4x4 ATTACK SPRITE SHEETS) ── */}
      <div
        className="pointer-events-none absolute bottom-[-3%] right-[-2%] flex items-end justify-end"
        style={{
          ...bossBoxBaseStyle,
          zIndex: groundZIndex,
        }}
      >
        {showBossSheetOnBody && activeCfg ? (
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
        ) : showHurtSheetOnBody ? (
          <div
            className="relative shrink-0"
            style={{
              height: '106.5%',
              aspectRatio: '336 / 268',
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

      {/* ── ATTACK 01 (CORRUPTED ENERGY BEAM): FULL-LANE SUPPLIED BEAM CONTINUATION + PARTY IMPACT ── */}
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

      {/* ── ATTACK 02 (FLESH DEVOURING WAVE): SUPPLIED 16-FRAME WAVE TRAVELING ACROSS PARTY ── */}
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

      {/* ── ATTACK 03 (ABERRANT TENDRIL BARRAGE): STANDALONE 16-FRAME TENDRIL VFX EMERGING FROM BEHIND AZRAGOTH ── */}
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

      {/* ── ATTACK 04 (CORRUPTED ENERGY DETONATION): SUPPLIED ORB TRAVEL -> DETONATION ON PARTY ── */}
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
    </>
  );
}
