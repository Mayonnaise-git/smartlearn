'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Flame,
  Music,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  Skull,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { BattlePixelHero } from '@/components/game/BattlePixelHero';
import { CannonOperatorAvatar } from '@/components/game/CannonOperatorAvatar';
import {
  LABYRINTH_ASSETS,
  LABYRINTH_TIERS,
} from '@/lib/game-engine/looping-labyrinth-bank';
import { getEnemyCombatConfig } from '@/lib/game-engine/labyrinth-combat-config';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';

/**
 * Shared 60 FPS animation clock hook for real choreographed cutscene motion.
 * Optionally resets cleanly to 0 whenever `resetKey` changes (e.g. per intro beat).
 */
function useCutsceneClock(resetKey?: number | string): number {
  const [elapsedSec, setElapsedSec] = useState(0);
  useEffect(() => {
    setElapsedSec(0);
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsedSec((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [resetKey]);
  return elapsedSec;
}

function easeOutCubic(x: number): number {
  const clamped = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Resolves the active multi-frame animation sprite for any enemy/boss inside cutscenes.
 */
function getAnimatedSprite(
  enemyId: string,
  fallbackSprite: string,
  t: number,
  mode: 'move' | 'attack' | 'windup' | 'smash' | 'idle'
): string {
  const combat = getEnemyCombatConfig(enemyId);
  const frames = combat.animFrames;
  if (!frames) return fallbackSprite;

  if (mode === 'windup' && frames.attack.length > 0) {
    return frames.attack[0] || fallbackSprite;
  }

  if (mode === 'smash' && frames.attack.length > 0) {
    return frames.attack[frames.attack.length - 1] || fallbackSprite;
  }

  if (mode === 'idle') {
    // Planted menacing idle stance (mid-stride frame for titan/march, gentle hover/flap for fly/float)
    if (combat.locomotion === 'fly' || combat.locomotion === 'float') {
      const speed = combat.locomotion === 'fly' ? 6.5 : 3.5;
      const cycle = frames.move.length === 3 ? [0, 1, 2, 1] : frames.move.map((_, i) => i);
      return frames.move[cycle[Math.floor(t * speed) % cycle.length]] || fallbackSprite;
    }
    return frames.move[1] || frames.move[0] || fallbackSprite;
  }

  if (mode === 'attack' && frames.attack.length > 0) {
    if (frames.attack.length >= 2) {
      const phase = (t * 0.85) % 1;
      return phase < 0.48 ? frames.attack[0] : frames.attack[1];
    }
    return frames.attack[0];
  }

  if (frames.move.length > 0) {
    const speed =
      combat.locomotion === 'crawl'
        ? 10
        : combat.locomotion === 'fly'
          ? 9
          : combat.locomotion === 'titan'
            ? 3.8
            : 6.5;
    const cycle = frames.move.length === 3 ? [0, 1, 2, 1] : frames.move.map((_, i) => i);
    const idx = cycle[Math.floor(t * speed) % cycle.length];
    return frames.move[idx] || fallbackSprite;
  }

  return fallbackSprite;
}

function getEnemyRoleBadge(enemyId: string): { label: string; color: string } {
  const combat = getEnemyCombatConfig(enemyId);
  if (combat.locomotion === 'crawl') {
    return { label: 'FAST RUSHER', color: 'border-amber-400/70 bg-amber-950/90 text-amber-200' };
  }
  if (combat.locomotion === 'fly') {
    return { label: 'FAST FLYER', color: 'border-cyan-400/70 bg-cyan-950/90 text-cyan-200' };
  }
  if (combat.locomotion === 'float') {
    return { label: 'SPIRIT FLOATER', color: 'border-sky-400/70 bg-sky-950/90 text-sky-200' };
  }
  if (combat.knockbackResistance >= 0.6) {
    return { label: 'ARMORED TANK', color: 'border-purple-400/70 bg-purple-950/90 text-purple-200' };
  }
  return { label: 'VANGUARD', color: 'border-slate-400/70 bg-slate-900/90 text-slate-200' };
}

/** Soft top-and-bottom feather mask so tall vertical VFX never show hard rectangular crop edges. */
const FEATHER_TOP_MASK: React.CSSProperties = {
  WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 24%, black 92%, transparent 100%)',
  maskImage: 'linear-gradient(to bottom, transparent 0%, black 24%, black 92%, transparent 100%)',
};

const FEATHER_ALL_MASK: React.CSSProperties = {
  WebkitMaskImage: 'radial-gradient(ellipse 68% 68% at 50% 54%, black 42%, transparent 100%)',
  maskImage: 'radial-gradient(ellipse 68% 68% at 50% 54%, black 42%, transparent 100%)',
};

const PORTAL_SWIRL_SPARKS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  baseAngle: (i / 18) * Math.PI * 2,
  speed: 0.48 + (i % 5) * 0.1,
  phase: (i * 0.17) % 1,
  size: i % 4 === 0 ? 3 : 2,
  color: i % 3 === 0 ? '#f5d0fe' : i % 3 === 1 ? '#67e8f9' : '#c084fc',
}));

/**
 * Studio-grade Rift Portal powered by the hand-crafted pixel-art `vfx-portal-vortex-disc.png`.
 * The ornate portal frame stays rock-steady while the real pixel-art whirlpool disc rotates
 * smoothly inside the circular eye with zero flickering, zero seams, and gentle outward stardust.
 * Shared across Intro Beats 0–2 AND the live Gameplay Stage.
 */
export function SpinningRiftPortal({
  t,
  sizeClass = 'h-36 sm:h-44 md:h-48',
  outwardIntensity = 1,
  blendScreen = false,
}: {
  t: number;
  sizeClass?: string;
  outwardIntensity?: number;
  blendScreen?: boolean;
}) {
  return (
    <div className="relative flex flex-col items-center justify-center">
      {/* Still, anchored ornate portal frame (zero scale beating / zero floating) */}
      <div className="relative flex items-center justify-center">
        <img
          src={LABYRINTH_ASSETS.portal}
          alt="Chrono-Rift Portal"
          className={`relative z-10 ${sizeClass} w-auto origin-bottom ${blendScreen ? 'mix-blend-screen' : ''}`}
          style={{
            filter: 'drop-shadow(0 0 14px rgba(139,92,246,0.75))',
          }}
        />

        {/* Real Pixel-Art Whirlpool Disc rotating smoothly inside the portal eye */}
        <img
          src={LABYRINTH_ASSETS.portalVortexDisc}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[68%] w-auto mix-blend-screen"
          style={{
            transform: `translate(-50%, -50%) rotate(${t * 115}deg)`,
            filter: 'contrast(1.12) saturate(1.16)',
            willChange: 'transform',
          }}
        />
        {/* Subtle counter-rotating inner depth sheen */}
        <img
          src={LABYRINTH_ASSETS.portalVortexDisc}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[44%] w-auto mix-blend-screen opacity-55"
          style={{
            transform: `translate(-50%, -50%) rotate(${-t * 165}deg)`,
            willChange: 'transform',
          }}
        />

        {/* Subtle outward-spiraling pixel stardust wisps */}
        <svg
          viewBox="0 0 200 200"
          className="pointer-events-none absolute left-1/2 top-1/2 z-30 h-[84%] w-[84%] -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
          style={{ overflow: 'visible' }}
        >
          {PORTAL_SWIRL_SPARKS.slice(0, 12).map((sp) => {
            const p = (t * sp.speed + sp.phase) % 1;
            const easedP = 1 - Math.pow(1 - p, 1.7);
            const angle = sp.baseAngle + p * Math.PI * 1.35;
            const r = (22 + easedP * 72) * outwardIntensity;
            const cx = 100 + Math.cos(angle) * r;
            const cy = 100 + Math.sin(angle) * r * 0.94;
            const op = Math.sin(p * Math.PI) * 0.85;
            const rad = sp.size * 0.65 * (0.6 + Math.sin(p * Math.PI) * 0.5);
            return (
              <circle
                key={`portal-sp-${sp.id}`}
                cx={cx}
                cy={cy}
                r={rad}
                fill={sp.color}
                opacity={op}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/**
 * Studio-grade Whole Spherical Chrono Barrier powered by `vfx-chrono-barrier-intact.png`
 * (and `vfx-chrono-barrier-release.png` when releasing). Zero box artifacts, zero flickering,
 * with crisp elastic squash-and-stretch pop-in!
 */
export function IndividualChronoBarrier({
  t,
  phaseOffset = 0,
  sizeClass = 'h-24 w-24 sm:h-28 sm:w-28',
  appearProgress = 1,
  releaseProgress = -1,
}: {
  t: number;
  phaseOffset?: number;
  sizeClass?: string;
  appearProgress?: number;
  releaseProgress?: number;
}) {
  if (releaseProgress >= 0 && releaseProgress < 1) {
    const rEase = easeOutCubic(releaseProgress);
    return (
      <img
        src={LABYRINTH_ASSETS.barrierRelease}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-[52%] z-30 -translate-x-1/2 -translate-y-1/2 object-contain mix-blend-screen ${sizeClass}`}
        style={{
          opacity: Math.max(0, 1 - releaseProgress),
          transform: `translate(-50%, -50%) scale(${0.95 + rEase * 0.42})`,
          filter: 'contrast(1.12) drop-shadow(0 0 10px rgba(103,232,249,0.75))',
        }}
      />
    );
  }
  if (appearProgress <= 0.01) return null;
  const clamped = Math.max(0, Math.min(1, appearProgress));
  const eased = easeOutCubic(clamped);
  const elastic = clamped < 1 ? Math.sin(clamped * Math.PI) * 0.11 : 0;
  const scaleX = 0.68 + eased * 0.32 + elastic;
  const scaleY = 0.68 + eased * 0.32 - elastic * 0.6;
  const opacity = (0.92 + Math.sin(t * 2.2 + phaseOffset) * 0.04) * eased;

  return (
    <img
      src={LABYRINTH_ASSETS.barrierIntact}
      alt=""
      aria-hidden="true"
      className={`pointer-events-none absolute left-1/2 top-[52%] z-30 -translate-x-1/2 -translate-y-1/2 object-contain mix-blend-screen ${sizeClass}`}
      style={{
        opacity,
        transform: `translate(-50%, -50%) scale(${scaleX}, ${scaleY})`,
        filter: 'contrast(1.1) drop-shadow(0 0 10px rgba(56,189,248,0.6))',
        willChange: 'transform, opacity',
      }}
    />
  );
}

// ── 1. INTRO CUTSCENE: 4 CINEMATIC BEATS (SIEGE · CANNON · VANGUARD · EPIC BOSS) ──

export function LoopingLabyrinthIntroCutscene({
  tier,
  characterConfig,
  isPurified = false,
  onStartBattle,
}: {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  isPurified?: boolean;
  onStartBattle: () => void;
}) {
  const [beat, setBeat] = useState<0 | 1 | 2 | 3>(0);
  const t = useCutsceneClock();
  const beatT = useCutsceneClock(beat);
  const tierCfg = LABYRINTH_TIERS[tier];
  const bossCombat = getEnemyCombatConfig(tierCfg.boss.id);

  const beats = [
    {
      tag: 'CHRONO SANCTUARY · UNDER ATTACK',
      speaker: 'MASTER CHRONO · TIMEKEEPER OF THE LABYRINTH',
      line: 'The Chrono Sanctuary is under siege! A corrupted infinite-loop anomaly has torn open the Rift Portal—firestorms and monsters are tearing into the Looping Labyrinth!',
    },
    {
      tag: 'ROYAL AUTHORIZATION · CHRONO-CANNON',
      speaker: 'MASTER CHRONO',
      line: 'Hero, take the Watchtower Chrono-Cannon! Wind the temporal crank, trace every C++ loop, and blast the horde before they breach our gates!',
    },
    {
      tag: `${isPurified ? 'PURIFIED EDEN' : tierCfg.atmosphereName.toUpperCase()} · ENEMY VANGUARD`,
      speaker: 'MASTER CHRONO · TACTICAL BRIEFING',
      line: `Scout report: ${tierCfg.enemies.map((e) => e.name).join(', ')} are pouring through the Rift! Watch their speed and armor—every correct loop answer unleashes a barrage!`,
    },
    {
      tag: `FINAL BOSS REVEAL · ${tier.toUpperCase()} TIER`,
      speaker: `${tierCfg.boss.name.toUpperCase()}`,
      line: tierCfg.boss.taunt,
    },
  ];

  const current = beats[beat];
  // Advanced Tier hides Aeon Paradox from the Intro (he gets his own epic Wave 5 Galactic Descent cutscene!)
  const maxBeat: 2 | 3 = tier === 'advanced' ? 2 : 3;
  if (tier === 'advanced' && beat === 2) {
    current.line = `Scout report: ${tierCfg.enemies.map((e) => e.name).join(', ')} are swarming the split-ring lanes! Four dormant crystal pylons surround the central Beacon—pray they never all ignite...`;
  }

  // ── Real-time Destruction Physics (Beat 0 & 1) ──
  // 3 staggered meteor fireballs arcing cleanly onto the stone courtyard with grounded debris splash
  const fireballs = [0, 1, 2].map((i) => {
    const cycle = (t * 0.56 + i * 0.34) % 1;
    const inFlight = cycle < 0.62;
    const f = Math.min(1, cycle / 0.62);
    const startX = 62 + i * 11;
    const endX = 32 + i * 18;
    const endY = 74 + (i % 2) * 5;
    const x = startX + (endX - startX) * f;
    const y = -8 + (endY + 8) * f;
    const impactAge = !inFlight ? (cycle - 0.62) / 0.38 : -1;
    return { i, inFlight, x, y, endX, endY, impactAge };
  });

  // Irregular lightning strikes + sky flash + subtle camera shake
  const bolt1Active = (t * 1.05) % 2.9 < 0.18;
  const bolt2Active = ((t + 1.35) * 1.05) % 3.2 < 0.17;
  const anyFireballImpact = fireballs.some((fb) => fb.impactAge >= 0 && fb.impactAge < 0.35);

  // Beat 3 (Epic Boss Reveal): Smooth 3-phase choreography:
  //   0.00s..1.70s: Heavy entrance march from right into arena
  //   1.70s..2.55s: Signature attack WINDUP (raises pendulum/weapon high)
  //   2.55s..3.35s: Signature SMASH impact + shockwave + damped shake
  //   3.35s+      : Smooth breathing IDLE stance (with an occasional calm threat slam every 8.5s)
  const bossEntranceT = Math.min(1, beatT / 1.7);
  const bossArrived = beatT >= 1.7;
  const idleCycleT = beatT >= 3.35 ? (beatT - 3.35) % 8.5 : -1;
  const isInitialWindup = beat === 3 && beatT >= 1.7 && beatT < 2.55;
  const isInitialSmash = beat === 3 && beatT >= 2.55 && beatT < 3.35;
  const isPeriodicWindup = beat === 3 && idleCycleT >= 6.8 && idleCycleT < 7.6;
  const isPeriodicSmash = beat === 3 && idleCycleT >= 7.6 && idleCycleT < 8.35;
  const bossInWindup = isInitialWindup || isPeriodicWindup;
  const bossInSmash = isInitialSmash || isPeriodicSmash;
  const bossSmashAge = isInitialSmash
    ? (beatT - 2.55) / 0.8
    : isPeriodicSmash
      ? (idleCycleT - 7.6) / 0.75
      : -1;
  const bossStepTremor =
    beat === 3 && !bossArrived && Math.abs(Math.sin(beatT * 4.5)) > 0.92;
  const bossLightning =
    beat === 3 && ((beatT > 0.15 && beatT < 0.34) || (beatT > 2.55 && beatT < 2.75));

  const shakeIntensity =
    beat < 2
      ? bolt1Active || bolt2Active
        ? 3.8
        : anyFireballImpact
          ? 2.6
          : 0
      : beat === 3
        ? bossInSmash && bossSmashAge < 0.45
          ? 5.2 * (1 - bossSmashAge / 0.45)
          : bossStepTremor
            ? 2.0
            : 0
        : 0;
  const shakeX = shakeIntensity ? Math.sin(t * 95) * shakeIntensity : 0;
  const shakeY = shakeIntensity ? Math.cos(t * 110) * (shakeIntensity * 0.6) : 0;

  // Beat 1: Choreographed Hero pushing Chrono-Cannon from leftmost edge -> Master Chrono incants barrier -> Firing!
  // 0.00s..2.65s: Hero pushes the Chrono-Cannon from left edge (-12%) into firing position (33%) with spinning wheel
  // 0.35s..1.45s: Master Chrono chants protective incantation & casts a whole spherical barrier onto the Hero ONLY
  // 2.65s+      : Hero operates/winds the cannon and fires Chrono-Bolts into the Rift Portal
  const pushDuration = 2.65;
  const pushProgress = beat === 1 ? easeOutCubic(Math.min(1, beatT / pushDuration)) : 1;
  const isPushingCannon = beat === 1 && beatT < pushDuration;
  const cannonStationLeftPct = -12 + (33 - -12) * pushProgress;
  const pushWheelDeg = pushProgress * 540; // Working spoked wheel rolls 1.5 full turns across the stones!
  const pushWheelBounceY = isPushingCannon ? Math.abs(Math.sin(beatT * 16)) * -1.5 : 0;
  const heroBarrierAppear = beat === 1 ? Math.max(0, Math.min(1, (beatT - 0.95) / 0.55)) : 0;
  const chronoIncantBeat1 = beat === 1 && beatT >= 0.2 && beatT < 1.75;

  const postPushT = Math.max(0, beatT - pushDuration);
  const demoCycle = (postPushT * 0.56) % 1;
  const isWinding = beat === 1 && !isPushingCannon && demoCycle < 0.52;
  const chargePct =
    !isPushingCannon && beat === 1
      ? isWinding
        ? demoCycle / 0.52
        : demoCycle < 0.68
          ? 1
          : 0
      : 0;
  const demoCannonRecoil = beat === 1 && !isPushingCannon && demoCycle >= 0.52 && demoCycle < 0.68;
  const demoBoltActive = beat === 1 && !isPushingCannon && demoCycle >= 0.52 && demoCycle < 0.88;
  const demoBoltT = demoBoltActive ? (demoCycle - 0.52) / 0.36 : 0;
  const demoBoltX = 50 + demoBoltT * 32;
  const demoBoltY = 66 - Math.sin(Math.PI * demoBoltT) * 9;
  const demoImpactT =
    beat === 1 && !isPushingCannon && demoCycle >= 0.84 ? (demoCycle - 0.84) / 0.16 : -1;

  return (
    <div className="overflow-hidden rounded-sm border-2 border-amber-500/80 bg-[#090d18] shadow-[0_8px_0_#04070e]">
      {/* Ultrawide 60 FPS Animated Cinematic Stage */}
      <div
        className="relative aspect-[1820/640] w-full overflow-hidden bg-[#0b101d]"
        style={{
          transform: `translate(${shakeX}px, ${shakeY}px)`,
        }}
      >
        {/* Backdrop: Sanctuary Attacked (Beat 0-1) -> Tier Map (Beat 2-3, Eden when purified) */}
        <img
          src={
            beat >= 2
              ? isPurified
                ? tierCfg.bgEden
                : tierCfg.bgActive
              : LABYRINTH_ASSETS.sanctuaryAttacked
          }
          alt="Chrono Sanctuary Stage"
          className="h-full w-full object-cover transition-all duration-500"
          style={{
            filter:
              beat < 2 && (bolt1Active || bolt2Active)
                ? 'brightness(1.32) contrast(1.14) saturate(1.18)'
                : beat === 3
                  ? bossLightning
                    ? 'brightness(0.82) contrast(1.3) saturate(1.25)'
                    : 'brightness(0.46) contrast(1.25) saturate(1.18)'
                  : beat === 2
                    ? 'brightness(0.84) contrast(1.06)'
                    : 'contrast(1.06) saturate(1.1)',
          }}
        />
        <div
          className={`pointer-events-none absolute inset-0 ${
            beat === 3
              ? 'bg-[radial-gradient(ellipse_at_68%_55%,rgba(244,63,94,0.16)_0%,rgba(7,11,20,0.68)_58%,rgba(3,5,12,0.92)_100%)]'
              : 'bg-gradient-to-t from-[#070b14] via-transparent to-[#070b14]/50'
          }`}
        />

        {/* Beat 0 & 1: SEAMLESSLY EMBEDDED SANCTUARY SIEGE VFX (Screen-blended & Ground-anchored) */}
        {beat < 2 && (
          <>
            {/* Flickering Rift Lightning Bolts (screen-blended into storm sky) */}
            {bolt1Active && (
              <img
                src={LABYRINTH_ASSETS.vfxLightning}
                alt=""
                className="pointer-events-none absolute left-[24%] top-0 z-10 h-[68%] w-auto mix-blend-screen"
                style={{
                  ...FEATHER_TOP_MASK,
                  filter: 'drop-shadow(0 0 16px rgba(168,85,247,0.9))',
                }}
              />
            )}
            {bolt2Active && (
              <img
                src={LABYRINTH_ASSETS.vfxLightning}
                alt=""
                className="pointer-events-none absolute right-[22%] top-0 z-10 h-[62%] w-auto mix-blend-screen"
                style={{
                  ...FEATHER_TOP_MASK,
                  filter: 'drop-shadow(0 0 16px rgba(56,189,248,0.9))',
                }}
              />
            )}

            {/* Grounded Billowing Smoke Plumes (anchored to burning ruins, feathered edges — NO floating boxes!) */}
            {[
              { left: 5, bottom: 8, h: 'h-[42%]', phase: 0 },
              { left: 60, bottom: 14, h: 'h-[36%]', phase: 1.7 },
            ].map((s, idx) => (
              <img
                key={`smoke-${idx}`}
                src={LABYRINTH_ASSETS.vfxSmoke}
                alt=""
                className={`pointer-events-none absolute z-10 ${s.h} w-auto`}
                style={{
                  left: `${s.left}%`,
                  bottom: `${s.bottom}%`,
                  opacity: 0.42 + Math.sin(t * 1.4 + s.phase) * 0.1,
                  transform: `scale(${0.95 + Math.sin(t * 1.1 + s.phase) * 0.06}) skewX(${
                    Math.sin(t * 0.9 + s.phase) * 3
                  }deg)`,
                  transformOrigin: 'bottom center',
                  ...FEATHER_ALL_MASK,
                }}
              />
            ))}

            {/* Arcing Chaos Fireballs + Grounded Upright Debris Splash + Screen-Blended Explosions */}
            {fireballs.map((fb) => (
              <React.Fragment key={`fb-${fb.i}`}>
                {fb.inFlight ? (
                  <img
                    src={LABYRINTH_ASSETS.vfxFireball}
                    alt=""
                    className="pointer-events-none absolute z-20 h-14 sm:h-16 w-auto mix-blend-screen"
                    style={{
                      left: `${fb.x}%`,
                      top: `${fb.y}%`,
                      transform: 'translate(-50%, -50%) rotate(-32deg)',
                      filter: 'drop-shadow(0 0 14px rgba(249,115,22,0.95))',
                    }}
                  />
                ) : (
                  <>
                    {/* Ground-contact upright crumbling debris splash (never rotated sideways!) */}
                    <img
                      src={LABYRINTH_ASSETS.vfxDebris}
                      alt=""
                      className="pointer-events-none absolute z-20 h-16 sm:h-20 w-auto"
                      style={{
                        left: `${fb.endX}%`,
                        top: `${fb.endY}%`,
                        opacity: Math.max(0, 0.85 * (1 - fb.impactAge)),
                        transform: `translate(-50%, -85%) scale(${0.75 + fb.impactAge * 0.35})`,
                      }}
                    />
                    <img
                      src={LABYRINTH_ASSETS.vfxShockwave}
                      alt=""
                      className="pointer-events-none absolute z-20 h-16 w-auto mix-blend-screen"
                      style={{
                        left: `${fb.endX}%`,
                        top: `${fb.endY}%`,
                        opacity: Math.max(0, 1 - fb.impactAge),
                        transform: `translate(-50%, -50%) scale(${0.6 + fb.impactAge * 1.35}, ${
                          0.3 + fb.impactAge * 0.55
                        })`,
                      }}
                    />
                    <img
                      src={LABYRINTH_ASSETS.vfxImpact}
                      alt=""
                      className="pointer-events-none absolute z-20 h-20 w-auto mix-blend-screen"
                      style={{
                        left: `${fb.endX}%`,
                        top: `${fb.endY - 4}%`,
                        opacity: Math.max(0, 1 - fb.impactAge * 1.2),
                        transform: `translate(-50%, -50%) scale(${0.8 + fb.impactAge * 0.65})`,
                      }}
                    />
                  </>
                )}
              </React.Fragment>
            ))}

            {/* Rising Glowing Embers — mix-blend-screen erases all dark blobs! */}
            {[0, 1].map((i) => {
              const ep = (t * 0.24 + i * 0.5) % 1;
              return (
                <img
                  key={`embers-${i}`}
                  src={LABYRINTH_ASSETS.vfxEmbers}
                  alt=""
                  className="pointer-events-none absolute z-20 h-32 w-auto mix-blend-screen"
                  style={{
                    left: `${22 + i * 44}%`,
                    bottom: `${4 + ep * 38}%`,
                    opacity: Math.sin(ep * Math.PI) * 0.85,
                  }}
                />
              );
            })}
          </>
        )}

        {/* Beat 0: ONE-SHOT NARRATIVE — Civilians scared with Master Chrono -> Portal spawns -> Incantation & Whole Barriers -> Exact 4 Civilians flee once! */}
        {beat === 0 && (() => {
          // 0.0s..1.6s: Portal tears open; Master Chrono & the 4 Victory Civilians stand gathered in shock processing it
          // 1.6s..3.4s: Master Chrono chants barrier incantation ("RUN! GET TO SAFETY!") & casts whole spherical barriers onto all 4 civilians
          // 3.4s..7.4s: All 4 shielded civilians flee ONCE leftward off-screen to safety (NO infinite loop!)
          const portalOpenScale = easeOutCubic(Math.min(1, beatT / 0.95));
          const isIncanting = beatT >= 1.55 && beatT < 3.6;
          const isFleePhase = beatT >= 3.35;
          const startPositions = [33, 41, 49, 57];

          return (
            <>
              {/* Master Chrono standing firmly on the courtyard stones: stunned (0..1.55s) -> incanting barriers (1.55s+) */}
              <div className="absolute bottom-[6%] left-[19%] z-30 flex flex-col items-center">
                {/* Incantation bubble & C++ protective spell chant while casting barriers */}
                {isIncanting && (
                  <div className="mb-1.5 whitespace-nowrap rounded-sm border border-cyan-300/90 bg-[#061826]/92 px-2.5 py-1 text-center shadow-[0_0_16px_rgba(56,189,248,0.65)]">
                    <div className="text-[8px] font-black uppercase tracking-[0.2em] text-amber-300">
                      &ldquo;RUN! GET TO SAFETY!&rdquo;
                    </div>
                    <div className="font-mono text-[9px] font-bold text-cyan-200">
                      for (auto&amp; c : citizens) castBarrier(c);
                    </div>
                  </div>
                )}
                <div className="relative flex flex-col items-center">
                  <div className="absolute -bottom-0.5 left-1/2 h-2.5 w-22 -translate-x-1/2 rounded-full bg-black/75 blur-[3px]" />
                  {isIncanting && (
                    <div
                      className="pointer-events-none absolute right-[6%] top-[28%] z-20 h-10 w-10 rounded-full mix-blend-screen blur-sm"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(56,189,248,0.85) 52%, transparent 80%)',
                        opacity: 0.75 + Math.sin(t * 9) * 0.2,
                      }}
                    />
                  )}
                  <img
                    src={
                      beatT < 1.55
                        ? LABYRINTH_ASSETS.chronoShocked
                        : beatT < 2.25
                          ? LABYRINTH_ASSETS.chronoIncantation
                          : LABYRINTH_ASSETS.chronoCastBarrier
                    }
                    alt="Master Chrono"
                    className="relative z-10 h-28 sm:h-36 md:h-42 w-auto origin-bottom"
                    style={{
                      transform: `scaleY(${1 + Math.sin(t * 2.4) * 0.01})`,
                      filter:
                        beatT >= 1.55
                          ? 'drop-shadow(0 6px 9px rgba(0,0,0,0.85)) drop-shadow(0 0 12px rgba(56,189,248,0.55))'
                          : 'drop-shadow(0 6px 9px rgba(0,0,0,0.85))',
                    }}
                  />
                </div>
              </div>

              {/* Arcane Barrier-Casting Beams arcing from Master Chrono onto each of the 4 civilians during incantation */}
              {isIncanting && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 z-25 h-full w-full"
                >
                  {startPositions.map((cx, idx) => {
                    const beamStart = 1.7 + idx * 0.28;
                    const beamAge = beatT - beamStart;
                    if (beamAge < 0 || beamAge > 0.95) return null;
                    const beamOp = Math.sin((beamAge / 0.95) * Math.PI);
                    return (
                      <line
                        key={`incant-beam-${idx}`}
                        x1={24}
                        y1={64}
                        x2={cx}
                        y2={74}
                        stroke="#67e8f9"
                        strokeWidth="0.45"
                        strokeDasharray="1.8 1.2"
                        strokeDashoffset={-t * 18}
                        opacity={beamOp * 0.92}
                      />
                    );
                  })}
                </svg>
              )}

              {/* The EXACT 4 Sanctuary Civilians from the Victory Cutscene:
                  Scared & shocked -> Receive whole spherical barriers -> Flee ONCE leftward to safety! */}
              {SANCTUARY_BYSTANDERS.map((civ, idx) => {
                const startX = startPositions[idx];
                const barrierStartT = 1.85 + idx * 0.28;
                const barrierAppear = Math.max(0, Math.min(1, (beatT - barrierStartT) / 0.55));
                const fleeStartT = 3.35 + idx * 0.24;
                const fleeRaw = Math.max(0, (beatT - fleeStartT) / 2.65);
                if (fleeRaw >= 1) return null; // Safely evacuated off-screen — never loops back!

                const fleeLeftPct = startX - easeOutCubic(fleeRaw) * (startX + 10);
                const isRunning = beatT >= fleeStartT;
                const edgeFade = fleeRaw > 0.82 ? Math.max(0, (1 - fleeRaw) / 0.18) : 1;
                const scaredJitterX =
                  !isRunning && beatT > 0.35 && beatT < barrierStartT
                    ? Math.sin(t * 28 + idx * 2) * 1.4
                    : 0;

                return (
                  <div
                    key={`intro-civ-${civ.id}`}
                    className="pointer-events-none absolute z-20 flex flex-col items-center"
                    style={{
                      left: `${fleeLeftPct}%`,
                      bottom: `${6.5 + (idx % 2) * 2.2}%`,
                      transform: `translateX(calc(-50% + ${scaredJitterX}px))`,
                      opacity: edgeFade,
                    }}
                  >
                    {/* Small scared reaction cue before they flee */}
                    {!isRunning && beatT > 0.45 && beatT < 2.2 && idx % 2 === 0 && (
                      <div className="-mb-7 z-20 rounded-sm border border-rose-400/80 bg-rose-950/90 px-1.5 py-0.5 text-[8px] font-black text-rose-200">
                        {idx === 0 ? 'W-WHAT IS THAT?!' : 'HELP!!'}
                      </div>
                    )}
                    <div className="relative flex flex-col items-center">
                      <div className="absolute bottom-0.5 left-1/2 h-2 w-14 -translate-x-1/2 rounded-full bg-black/70 blur-[2px]" />
                      <BattlePixelHero
                        config={civ.config}
                        pose={isRunning ? 'run' : 'shocked'}
                        facing={isRunning ? -1 : 1}
                        hasSword={false}
                        scale={2.45}
                        className="relative z-10"
                      />
                      {/* Whole intact spherical Chrono Barrier enclosing the ENTIRE student body from head to boots! */}
                      <IndividualChronoBarrier
                        t={t}
                        phaseOffset={idx * 1.3}
                        sizeClass="h-36 w-36 sm:h-40 sm:w-40"
                        appearProgress={barrierAppear}
                      />
                    </div>
                  </div>
                );
              })}

              {/* Beat 0: Keep the crackling Portal Spawn Rift tearing open continuously in Scene 1
                  (the full Rift Portal doesn't materialize until Beat 1 so Beat 0 -> Beat 1 connects as one continuous scene!) */}
              <div
                className="pointer-events-none absolute bottom-[6%] right-[8%] z-20 flex items-center justify-center"
                style={{
                  opacity: Math.min(1, beatT / 0.55),
                  transform: `scale(${0.65 + portalOpenScale * 0.35})`,
                }}
              >
                <img
                  src={LABYRINTH_ASSETS.portalSpawnFlare}
                  alt="Chrono-Rift Tearing Open"
                  className="h-44 sm:h-52 md:h-56 w-auto mix-blend-screen"
                  style={{
                    filter: 'contrast(1.14) saturate(1.18) drop-shadow(0 0 22px rgba(168,85,247,0.9))',
                    transform: `rotate(${Math.sin(t * 2.1) * 3.5}deg)`,
                  }}
                />
              </div>
            </>
          );
        })()}

        {/* Beat 1: Master Chrono incants whole spherical barrier onto Hero BEFORE arrival; Hero literally pushes cannon with spinning wheel! */}
        {beat === 1 && (
          <>
            {/* Master Chrono standing firmly on the courtyard stones, incanting barrier onto the Hero */}
            <div className="absolute bottom-[6%] left-[6%] z-30 flex flex-col items-center">
              {chronoIncantBeat1 && (
                <div className="mb-1 whitespace-nowrap rounded-sm border border-cyan-300/90 bg-[#061826]/92 px-2 py-0.5 text-center shadow-[0_0_14px_rgba(56,189,248,0.65)]">
                  <div className="font-mono text-[8.5px] font-bold text-cyan-200">
                    castBarrier(hero);
                  </div>
                </div>
              )}
              <div className="relative flex flex-col items-center">
                <div className="absolute -bottom-0.5 left-1/2 h-2.5 w-20 -translate-x-1/2 rounded-full bg-black/75 blur-[3px]" />
                {chronoIncantBeat1 && (
                  <div
                    className="pointer-events-none absolute right-[8%] top-[30%] z-20 h-9 w-9 rounded-full mix-blend-screen blur-sm"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(56,189,248,0.8) 55%, transparent 80%)',
                      opacity: 0.7 + Math.sin(t * 8) * 0.2,
                    }}
                  />
                )}
                <img
                  src={
                    beatT >= 0.2 && beatT < 0.85
                      ? LABYRINTH_ASSETS.chronoIncantation
                      : beatT >= 0.85 && beatT < 1.75
                        ? LABYRINTH_ASSETS.chronoCastBarrier
                        : LABYRINTH_ASSETS.masterChrono
                  }
                  alt="Master Chrono"
                  className="relative z-10 h-28 sm:h-34 md:h-38 w-auto origin-bottom"
                  style={{
                    transform: `scaleY(${1 + Math.sin(t * 2.4) * 0.01})`,
                    filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.8))',
                  }}
                />
              </div>
            </div>

            {/* Incantation Beam from Master Chrono hitting Hero before he reaches firing position */}
            {beatT >= 0.45 && beatT < 1.55 && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-25 h-full w-full"
              >
                <line
                  x1={12}
                  y1={68}
                  x2={Math.max(14, cannonStationLeftPct + 4)}
                  y2={74}
                  stroke="#67e8f9"
                  strokeWidth="0.45"
                  strokeDasharray="1.8 1.2"
                  strokeDashoffset={-t * 20}
                  opacity={Math.sin(((beatT - 0.45) / 1.1) * Math.PI)}
                />
              </svg>
            )}

            {/* Unified Cannon Crew Station (camera-accurate sizing matching Master Chrono's perspective!):
                Hero leans in & literally pushes Chrono-Cannon from left edge (-12% -> 33%) with working spinning wheel! */}
            <div
              className="absolute bottom-[6%] z-30 flex items-end"
              style={{ left: `${cannonStationLeftPct}%` }}
            >
              {/* Shared floor shadow spanning both Hero boots & Cannon wheels */}
              <div
                className="pointer-events-none absolute -bottom-1 left-2 right-2 h-3.5 rounded-full bg-black/75 blur-[3px]"
                aria-hidden="true"
              />

              {/* Hero Operator (protected by Master Chrono's WHOLE spherical barrier — ONLY around the Hero, NOT the cannon!) */}
              <div
                className="relative z-30 -mr-5 sm:-mr-6 mb-0.5 origin-bottom"
                style={{
                  transform: `translateX(${demoCannonRecoil ? -5 : isWinding ? 2 : 0}px)`,
                }}
              >
                {isPushingCannon ? (
                  <div
                    className="relative flex items-end origin-bottom"
                    style={{
                      transform: `translateX(5px) rotate(${8 + Math.sin(beatT * 14) * 2}deg)`,
                    }}
                  >
                    <BattlePixelHero
                      config={characterConfig}
                      pose="walk"
                      facing={1}
                      hasSword={false}
                      scale={2.35}
                      className="relative z-10"
                    />
                  </div>
                ) : (
                  <CannonOperatorAvatar
                    config={characterConfig}
                    state={demoCannonRecoil ? 'firing' : 'operating'}
                    className="relative z-10 h-24 sm:h-30 md:h-34 w-auto"
                  />
                )}
                {/* Whole spherical Chrono Barrier tightly wrapping ONLY the Hero (never overlapping the cannon!) */}
                <IndividualChronoBarrier
                  t={t}
                  phaseOffset={0.6}
                  sizeClass="h-26 w-26 sm:h-30 sm:w-30 md:h-32 md:w-32"
                  appearProgress={heroBarrierAppear}
                />
              </div>

              {/* Chrono-Cannon (camera-accurate size + working spinning spoked wheel + recoil squash-and-stretch!) */}
              <div
                className="relative z-20 flex items-end"
                style={{
                  transform: `translate(${demoCannonRecoil ? -7 : 0}px, ${pushWheelBounceY}px) scale(${
                    demoCannonRecoil ? 0.93 : 1
                  }, ${demoCannonRecoil ? 1.08 : 1}) rotate(${
                    demoCannonRecoil ? -5 : isWinding ? Math.sin(t * 24) * 0.8 : 0
                  }deg)`,
                  transformOrigin: 'bottom center',
                }}
              >
                {/* Crisp wheel dust puffs kicking behind the rolling wheel while pushed */}
                {isPushingCannon && (
                  <>
                    <div
                      className="pointer-events-none absolute -bottom-0.5 left-[28%] h-2.5 w-2.5 bg-amber-200/80"
                      style={{
                        transform: `translate(${-((beatT * 32) % 18)}px, ${-((beatT * 14) % 6)}px)`,
                        opacity: 0.72,
                        imageRendering: 'pixelated',
                      }}
                    />
                    <div
                      className="pointer-events-none absolute -bottom-0.5 left-[22%] h-2 w-2 bg-slate-200/75"
                      style={{
                        transform: `translate(${-((beatT * 24 + 8) % 16)}px, ${-((beatT * 10 + 3) % 5)}px)`,
                        opacity: 0.6,
                        imageRendering: 'pixelated',
                      }}
                    />
                  </>
                )}

                {/* Glowing cyan temporal charge pulsing at the breech while Hero winds the crank */}
                {chargePct > 0.08 && (
                  <div
                    className="pointer-events-none absolute bottom-[38%] left-[12%] h-10 w-10 rounded-full bg-cyan-400/70 blur-md mix-blend-screen"
                    style={{
                      opacity: chargePct * 0.9,
                      transform: `scale(${0.6 + chargePct * 0.8})`,
                    }}
                  />
                )}
                {/* While pushing: real wheel-less cannon body + real spinning spoked cannon wheel mounted on the axle! */}
                {isPushingCannon ? (
                  <div className="relative flex items-end">
                    <img
                      src={LABYRINTH_ASSETS.cannonBodyNoWheels}
                      alt="Chrono-Cannon Carriage"
                      className="h-22 sm:h-26 md:h-[124px] w-auto"
                      style={{
                        filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.75))',
                      }}
                    />
                    <img
                      src={LABYRINTH_ASSETS.cannonWheel}
                      alt="Spinning Cannon Wheel"
                      className="pointer-events-none absolute bottom-[-4%] left-[44%] z-30 h-[56%] w-auto"
                      style={{
                        transform: `translateX(-50%) rotate(${pushWheelDeg}deg)`,
                        filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.75))',
                        willChange: 'transform',
                      }}
                    />
                  </div>
                ) : (
                  <img
                    src={demoCannonRecoil ? LABYRINTH_ASSETS.cannonFire : LABYRINTH_ASSETS.cannonIdle}
                    alt="Chrono-Cannon"
                    className="h-22 sm:h-26 md:h-[124px] w-auto"
                    style={{
                      filter: `drop-shadow(0 0 ${10 + chargePct * 14}px rgba(56,189,248,${
                        0.45 + chargePct * 0.5
                      }))`,
                    }}
                  />
                )}
              </div>
            </div>

            {/* Real Flying Screen-Blended Chrono-Bolt streaking from muzzle into the Rift Portal */}
            {demoBoltActive && (
              <img
                src={LABYRINTH_ASSETS.vfxBolt}
                alt=""
                className="pointer-events-none absolute z-30 h-9 sm:h-11 w-auto mix-blend-screen"
                style={{
                  left: `${demoBoltX}%`,
                  top: `${demoBoltY}%`,
                  transform: 'translate(-50%, -50%)',
                  filter: 'drop-shadow(0 0 16px rgba(56,189,248,0.95))',
                }}
              />
            )}
            {demoImpactT >= 0 && (
              <img
                src={LABYRINTH_ASSETS.vfxImpact}
                alt=""
                className="pointer-events-none absolute right-[13%] top-[58%] z-30 h-22 w-auto mix-blend-screen"
                style={{
                  opacity: Math.max(0, 1 - demoImpactT),
                  transform: `scale(${0.8 + demoImpactT * 0.8})`,
                }}
              />
            )}

            {/* Continuous Beat 0 -> Beat 1 Transition:
                The Portal Spawn Rift stays crackling for 1.35s, then smoothly erupts into the full SpinningRiftPortal! */}
            {beatT < 1.55 && (
              <div
                className="pointer-events-none absolute bottom-[6%] right-[8%] z-25 flex items-center justify-center"
                style={{
                  opacity: beatT < 1.05 ? 1 : Math.max(0, 1 - (beatT - 1.05) / 0.5),
                  transform: `scale(${beatT < 1.05 ? 1 + (beatT / 1.05) * 0.12 : 1.12 + ((beatT - 1.05) / 0.5) * 0.28})`,
                }}
              >
                <img
                  src={LABYRINTH_ASSETS.portalSpawnFlare}
                  alt="Rift Materializing into Portal"
                  className="h-44 sm:h-52 md:h-56 w-auto mix-blend-screen"
                  style={{
                    filter: 'contrast(1.16) saturate(1.2) drop-shadow(0 0 24px rgba(168,85,247,0.95))',
                  }}
                />
              </div>
            )}

            {/* Still, Grounded Rift Portal materializing cleanly out of the Spawn Rift at 0.95s..1.45s */}
            {beatT >= 0.9 && (
              <div
                className="absolute bottom-[6%] right-[9%] z-20 flex flex-col items-center"
                style={{
                  opacity: Math.min(1, (beatT - 0.9) / 0.5),
                  transform: `scale(${0.72 + easeOutCubic(Math.min(1, (beatT - 0.9) / 0.55)) * 0.28})`,
                }}
              >
                <SpinningRiftPortal t={t} sizeClass="h-36 sm:h-44 md:h-48" outwardIntensity={1.1} />
              </div>
            )}
          </>
        )}

        {/* Beat 2: SMOOTH STAGED ENEMY VANGUARD ENTRANCE (Emerge from Spinning Rift -> March In -> Showcase Attacks!) */}
        {beat === 2 && (
          <>
            {/* Still, Active Spinning Rift Portal on the far right (matching Beat 1's outward-swirling vortex!) */}
            <div className="pointer-events-none absolute bottom-[12%] right-[2%] z-10 flex flex-col items-center opacity-95">
              <SpinningRiftPortal
                t={beatT}
                sizeClass="h-32 sm:h-40 w-auto"
                outwardIntensity={1.05}
                blendScreen
              />
            </div>

            <div
              className="pointer-events-none absolute inset-x-0 top-[14%] z-20 flex justify-center transition-opacity duration-500"
              style={{ opacity: Math.min(1, beatT / 0.5) }}
            >
              <div className="rounded-sm border border-amber-400/60 bg-[#080d19]/85 px-4 py-1 text-center backdrop-blur-[2px]">
                <span className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-300">
                  INCOMING WAVE HORDE · {tierCfg.enemies.length} ENEMY CLASSES
                </span>
              </div>
            </div>

            {tierCfg.enemies.map((enemy, idx) => {
              const combat = getEnemyCombatConfig(enemy.id);
              const role = getEnemyRoleBadge(enemy.id);
              const targetLeftPct =
                tier === 'advanced'
                  ? [13, 30, 51, 74][idx] ?? 15 + idx * 20
                  : 15 + idx * 20;
              // True lore-accurate Vanguard silhouette sizing:
              // Chronosaur & Relic Devourer tower like Aion the Timekeeper; Riftstalker Scourge is a compact scorpion!
              const vanguardHeightClass =
                enemy.id === 'chronosaur'
                  ? 'h-36 sm:h-44 md:h-52'
                  : enemy.id === 'relic_devourer'
                    ? 'h-32 sm:h-40 md:h-48'
                    : enemy.id === 'riftstalker_scourge'
                      ? 'h-11 sm:h-14 md:h-16'
                      : 'h-20 sm:h-24 md:h-28';
              // Staggered emergence from the Rift Portal on the right (92% -> targetLeftPct)
              const spawnDelay = idx * 0.42;
              const travelDuration = 1.25;
              const rawTravel = (beatT - spawnDelay) / travelDuration;
              const hasSpawned = beatT >= spawnDelay;
              const hasArrived = rawTravel >= 1;
              const eased = easeOutCubic(rawTravel);
              const currentLeftPct = 92 + (targetLeftPct - 92) * eased;

              // After all enemies arrive, take turns smoothly demonstrating their attack animation!
              const postArriveT = Math.max(0, beatT - 2.6);
              const showcaseSlot = Math.floor(postArriveT / 1.9) % tierCfg.enemies.length;
              const slotLocalT = postArriveT % 1.9;
              const isAttackShowcase =
                hasArrived && beatT >= 2.6 && showcaseSlot === idx && slotLocalT < 0.72;

              const animMode: 'move' | 'attack' | 'idle' = !hasArrived
                ? 'move'
                : isAttackShowcase
                  ? 'attack'
                  : 'idle';
              const sprite = getAnimatedSprite(enemy.id, enemy.sprite, beatT + idx * 0.35, animMode);

              const isFlying = combat.locomotion === 'fly';
              const isFloating = combat.locomotion === 'float';
              // Only genuine flyers/spirit-floaters hover; ground enemies stay firmly planted on the courtyard!
              const bobY = isFlying
                ? -14 - Math.sin(beatT * 7.5 + idx) * 5.5
                : isFloating
                  ? -8 - Math.sin(beatT * 4.2 + idx) * 3.5
                  : 0;
              const groundBreathY =
                !isFlying && !isFloating
                  ? !hasArrived
                    ? 1 + Math.abs(Math.sin(beatT * 8.5 + idx)) * 0.03
                    : 1 + Math.sin(beatT * 2.4 + idx) * 0.015
                  : 1;
              const attackLungeX = isAttackShowcase ? -7 : 0;
              const labelOpacity = hasArrived ? Math.min(1, (rawTravel - 1) * 3 + 0.15) : 0;

              if (!hasSpawned) return null;

              return (
                <div
                  key={enemy.id}
                  className="absolute bottom-[11%] z-20 flex flex-col items-center"
                  style={{
                    left: `${currentLeftPct}%`,
                    transform: 'translateX(-50%)',
                    opacity: Math.min(1, rawTravel * 3.5),
                  }}
                >
                  <div className="relative flex flex-col items-center">
                    <div
                      className="absolute -bottom-0.5 left-1/2 h-2.5 w-16 -translate-x-1/2 rounded-full bg-black/70 blur-[2px]"
                      style={{
                        transform: `translateX(-50%) scale(${
                          enemy.id === 'chronosaur' || enemy.id === 'relic_devourer'
                            ? 1.5
                            : enemy.id === 'riftstalker_scourge'
                              ? 0.65
                              : isFlying
                                ? 0.72
                                : isFloating
                                  ? 0.85
                                  : 1
                        })`,
                      }}
                    />
                    <img
                      src={sprite}
                      alt={enemy.name}
                      className={`relative z-10 ${vanguardHeightClass} w-auto origin-bottom drop-shadow-[0_6px_12px_rgba(0,0,0,0.9)]`}
                      style={{
                        transform: `translate(${attackLungeX}px, ${bobY}px) scale(${
                          isAttackShowcase ? 1.06 : 1
                        }, ${(isAttackShowcase ? 1.06 : 1) * groundBreathY})`,
                        transition: 'transform 120ms ease-out',
                      }}
                    />
                  </div>
                  <div
                    className="flex flex-col items-center transition-opacity duration-300"
                    style={{ opacity: labelOpacity }}
                  >
                    <span className="mt-1.5 rounded-sm bg-[#070b14]/90 px-2 py-0.5 text-[10px] font-black text-slate-100 border border-slate-700">
                      {enemy.name}
                    </span>
                    <span
                      className={`mt-1 rounded-sm border px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider ${role.color}`}
                    >
                      {isAttackShowcase ? 'ATTACKING!' : role.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* Beat 3: SMOOTH EPIC FINAL BOSS REVEAL (Entrance March -> Signature Smash -> Breathing Idle) */}
        {beat === 3 && (() => {
          const easedEntrance = easeOutCubic(bossEntranceT);
          // Smoothly marches in from off-screen right (-24%) to commanding showcase spot (8%)
          const bossRightPct = -24 + (8 - -24) * easedEntrance;
          const bossAnimMode: 'move' | 'windup' | 'smash' | 'idle' = !bossArrived
            ? 'move'
            : bossInWindup
              ? 'windup'
              : bossInSmash
                ? 'smash'
                : 'idle';

          // Smooth grounded breathing & poise for idle (feet stay firmly planted on the courtyard)
          const idleBreathScaleY =
            bossAnimMode === 'idle'
              ? 1 + Math.sin(beatT * 2.3) * 0.018
              : !bossArrived
                ? 1 + Math.abs(Math.sin(beatT * 4.5)) * 0.028
                : bossInWindup
                  ? 1.035
                  : 1;
          const idleBreathScaleX = bossAnimMode === 'idle' ? 1 - Math.sin(beatT * 2.3) * 0.01 : 1;
          const bossIsFlying = bossCombat.locomotion === 'fly';
          const bossOffsetX = bossInWindup ? 8 : bossInSmash ? -16 : 0;
          const bossOffsetY = bossIsFlying ? -12 - Math.sin(beatT * 4.6) * 7 : 0;
          const titleOpacity = easeOutCubic((beatT - 0.35) / 0.75);
          const titleSlideX = (1 - titleOpacity) * -28;

          return (
            <>
              {/* Dramatic Crimson/Cyan Storm Lightning */}
              {bossLightning && (
                <img
                  src={LABYRINTH_ASSETS.vfxLightning}
                  alt=""
                  className="pointer-events-none absolute right-[20%] top-0 z-10 h-[72%] w-auto mix-blend-screen"
                  style={FEATHER_TOP_MASK}
                />
              )}

              {/* Rising Temporal Embers behind the Boss */}
              <img
                src={LABYRINTH_ASSETS.vfxEmbers}
                alt=""
                className="pointer-events-none absolute right-[12%] z-10 h-44 w-auto mix-blend-screen"
                style={{
                  bottom: `${((beatT * 16) % 36)}%`,
                  opacity: 0.72 * easedEntrance,
                }}
              />

              {/* Left Theatrical Boss Title Card sliding in cleanly */}
              <div
                className="pointer-events-none absolute left-[5%] top-1/2 z-30 max-w-[46%]"
                style={{
                  opacity: titleOpacity,
                  transform: `translate(${titleSlideX}px, -50%)`,
                }}
              >
                <div className="inline-flex items-center gap-1.5 rounded-sm border border-rose-500/80 bg-rose-950/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.24em] text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.5)]">
                  <Skull size={12} className="text-rose-400" />
                  <span>FINAL BOSS · {tier.toUpperCase()} REALM</span>
                </div>

                <h2 className="mt-2.5 font-mono text-xl sm:text-3xl md:text-4xl font-black uppercase leading-none tracking-tight text-amber-100 drop-shadow-[0_4px_18px_rgba(244,63,94,0.85)]">
                  {tierCfg.boss.name}
                </h2>

                <div className="mt-2 h-0.5 w-36 bg-gradient-to-r from-rose-500 via-amber-400 to-transparent" />

                <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-mono font-black uppercase">
                  <span className="rounded-sm border border-rose-500/70 bg-[#1a070e]/90 px-2 py-1 text-rose-200">
                    HP · {bossCombat.maxHp}
                  </span>
                  <span className="rounded-sm border border-amber-500/70 bg-[#1a1204]/90 px-2 py-1 text-amber-200">
                    GATE DMG · {bossCombat.bastionDamage}
                  </span>
                  <span className="rounded-sm border border-cyan-500/70 bg-[#061822]/90 px-2 py-1 text-cyan-200">
                    {bossInWindup
                      ? 'CHARGING SMASH...'
                      : bossInSmash
                        ? 'TEMPORAL SLAM!'
                        : !bossArrived
                          ? 'APPROACHING...'
                          : 'TITAN CLASS'}
                  </span>
                </div>
              </div>

              {/* Right-Center MASSIVE TOWERING FINAL BOSS + MULTI-LAYERED BOSS AURA */}
              <div
                className="pointer-events-none absolute bottom-[6%] z-30 flex h-[80%] flex-col items-center justify-end"
                style={{ right: `${bossRightPct}%` }}
              >
                {/* Pulsing Crimson-Cyan Energy Aura Halo directly behind Boss */}
                <div
                  className="absolute bottom-[14%] left-1/2 h-56 w-56 sm:h-64 sm:w-64 -translate-x-1/2 rounded-full mix-blend-screen blur-2xl"
                  style={{
                    background: bossInWindup
                      ? 'radial-gradient(circle, rgba(56,189,248,0.8) 0%, rgba(244,63,94,0.6) 50%, transparent 76%)'
                      : 'radial-gradient(circle, rgba(244,63,94,0.65) 0%, rgba(56,189,248,0.42) 48%, transparent 74%)',
                    transform: `translateX(-50%) scale(${
                      bossInWindup ? 1.18 : 0.94 + Math.sin(beatT * 2.8) * 0.1
                    })`,
                    transition: 'transform 220ms ease-out',
                  }}
                />

                {/* Ground-Projected Isometric Pulsing Boss Magic Ring */}
                <div
                  className="absolute bottom-[1%] left-1/2 h-10 w-52 sm:w-64 -translate-x-1/2 rounded-full border-2 border-rose-400/80 shadow-[0_0_26px_rgba(244,63,94,0.85),inset_0_0_16px_rgba(56,189,248,0.65)]"
                  style={{
                    transform: `translateX(-50%) scale(${0.95 + Math.sin(beatT * 2.8) * 0.06})`,
                  }}
                />

                {/* Signature Smash Impact VFX (Shockwave + Temporal Burst + Ground Debris) */}
                {bossInSmash && bossSmashAge >= 0 && (
                  <>
                    <img
                      src={LABYRINTH_ASSETS.vfxShockwave}
                      alt=""
                      className="absolute bottom-[0%] left-[22%] z-10 h-24 w-auto mix-blend-screen"
                      style={{
                        opacity: Math.max(0, 1 - bossSmashAge),
                        transform: `translateX(-50%) scale(${0.9 + bossSmashAge * 1.9}, 0.48)`,
                      }}
                    />
                    <img
                      src={LABYRINTH_ASSETS.vfxImpact}
                      alt=""
                      className="absolute bottom-[8%] left-[18%] z-30 h-28 w-auto mix-blend-screen"
                      style={{
                        opacity: Math.max(0, 1 - bossSmashAge * 1.15),
                        transform: `translateX(-50%) scale(${0.85 + bossSmashAge * 0.7})`,
                      }}
                    />
                    <img
                      src={LABYRINTH_ASSETS.vfxDebris}
                      alt=""
                      className="absolute bottom-[2%] left-[20%] z-20 h-20 w-auto"
                      style={{
                        opacity: Math.max(0, 0.85 * (1 - bossSmashAge)),
                        transform: `translateX(-50%) scale(${0.8 + bossSmashAge * 0.35})`,
                      }}
                    />
                  </>
                )}

                {/* Massive Final Boss Sprite with Smooth Entrance -> Attack -> Breathing Idle */}
                <img
                  src={getAnimatedSprite(
                    tierCfg.boss.id,
                    tierCfg.boss.sprite,
                    beatT,
                    bossAnimMode
                  )}
                  alt={tierCfg.boss.name}
                  className="relative z-20 h-[92%] w-auto object-contain origin-bottom"
                  style={{
                    transform: `translate(${bossOffsetX}px, ${bossOffsetY}px) scale(${idleBreathScaleX}, ${idleBreathScaleY})`,
                    transition: 'transform 140ms ease-out',
                    filter: bossInWindup
                      ? 'drop-shadow(0 0 30px rgba(56,189,248,0.95)) drop-shadow(0 12px 14px rgba(0,0,0,0.92)) brightness(1.12)'
                      : 'drop-shadow(0 0 24px rgba(244,63,94,0.85)) drop-shadow(0 12px 14px rgba(0,0,0,0.92))',
                  }}
                />
                <div className="-mt-2 h-4 w-44 rounded-full bg-black/80 blur-[3px]" />
              </div>
            </>
          );
        })()}

        {/* Top Bar: Beat Tag + Skip */}
        <div className="absolute inset-x-3 top-3 z-40 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[10px] font-black uppercase tracking-widest ${
              beat === 3
                ? 'border-rose-500/80 bg-rose-950/90 text-rose-200'
                : 'border-amber-400/70 bg-[#0b1220]/90 text-amber-300'
            }`}
          >
            {beat === 3 ? <Skull size={12} /> : <Flame size={12} />} {current.tag}
          </span>
          <button
            type="button"
            onClick={onStartBattle}
            className="inline-flex items-center gap-1 rounded-sm border border-slate-600 bg-slate-900/85 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-200 hover:border-amber-400 hover:text-amber-300 transition"
          >
            <SkipForward size={12} /> Skip Intro
          </button>
        </div>
      </div>

      {/* Story Dialogue & Navigation Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t-2 border-slate-700 bg-[#0d1424] px-4 py-3.5">
        <div className="min-w-0 flex-1">
          <div
            className={`text-[10px] font-black uppercase tracking-widest ${
              beat === 3 ? 'text-rose-400' : 'text-amber-300'
            }`}
          >
            {current.speaker}
          </div>
          <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-100">
            &ldquo;{current.line}&rdquo;
          </p>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <div className="mr-2 flex items-center gap-1.5">
            {(maxBeat === 2 ? [0, 1, 2] : [0, 1, 2, 3]).map((idx) => (
              <span
                key={idx}
                className={`h-2 w-5 rounded-sm transition ${
                  idx === beat
                    ? beat === 3
                      ? 'bg-rose-500'
                      : 'bg-amber-400'
                    : 'bg-slate-700'
                }`}
              />
            ))}
          </div>

          {beat < maxBeat ? (
            <button
              type="button"
              onClick={() => setBeat((b) => Math.min(maxBeat, b + 1) as 0 | 1 | 2 | 3)}
              className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition"
            >
              Next <ArrowRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartBattle}
              className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-400 bg-emerald-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-emerald-950 hover:bg-emerald-300 transition shadow-[0_3px_0_#065f46]"
            >
              <Swords size={14} /> Man the Chrono-Cannon
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── 1B. POST-BOSS DEFEAT & MASTER CHRONO TIME RELIC RETRIEVAL CUTSCENE (ALL 3 TIERS!) ──

export function LoopingLabyrinthBossDefeatCutscene({
  tier,
  characterConfig,
  bossDeathPos = null,
  sfxEnabled = true,
  onContinue,
}: {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  bossDeathPos?: { x: number; y: number } | null;
  sfxEnabled?: boolean;
  onContinue: () => void;
}) {
  const t = useCutsceneClock();
  const tierCfg = LABYRINTH_TIERS[tier];
  const isAdvanced = tier === 'advanced';
  const sfxRef = useRef({ shatter: false, relic: false, teleport: false, done: false });

  // Unrushed 16.5s dramatic Boss Defeat -> Relic Drop -> Master Chrono Retrieval sequence!
  useEffect(() => {
    if (t >= 16.5 && !sfxRef.current.done) {
      sfxRef.current.done = true;
      onContinue();
    }
  }, [t, onContinue]);

  useEffect(() => {
    if (!sfxEnabled) return;
    if (t >= 3.2 && !sfxRef.current.shatter) {
      sfxRef.current.shatter = true;
      pixelSfx.playShieldBreak();
    }
    if (t >= 9.0 && !sfxRef.current.relic) {
      sfxRef.current.relic = true;
      pixelSfx.playSanctuaryRestoreChord();
    }
    if (t >= 11.8 && !sfxRef.current.teleport) {
      sfxRef.current.teleport = true;
      pixelSfx.playCriticalSlash();
    }
  }, [t, sfxEnabled]);

  // Exact battlefield coordinates where the final boss actually died (clamped safely onto the stone path)
  const bossX = Math.max(30, Math.min(84, bossDeathPos?.x ?? 72));
  const bossY = Math.max(56, Math.min(84, bossDeathPos?.y ?? 72));
  const relicX = bossX;
  const chronoStandX = bossX > 46 ? bossX - 8.5 : bossX + 8.5;

  // 0.0s .. 3.0s: Stage 1 (Aeon Cracking — still, grounded, zero beating!)
  // 3.0s .. 6.2s: Stage 2 (Aeon Shattering — halo & blade fracture in slow dramatic burst)
  // 6.2s .. 9.2s: Stage 3 (Aeon Dissolving slowly into drifting stardust)
  // 9.0s .. 11.8s: Chrono Time Relic descends right at the exact spot where the boss fell!
  // 11.8s .. 16.5s: Professor Chrono (exact camera-distance size h-13 sm:h-[58px], still & grounded!)
  //                 teleports right beside the Relic and retrieves it!
  const relicDropT = t >= 9.0 ? easeOutCubic(Math.min(1, (t - 9.0) / 1.4)) : 0;
  const relicPickedUpT = t >= 13.8 ? easeOutCubic(Math.min(1, (t - 13.8) / 1.2)) : 0;
  // Drops dead-center above the Chrono Relic Aura's golden ground ring (bossY - 3.5%) with a smooth hover once landed
  const relicHoverY =
    t >= 10.4 ? Math.sin((t - 10.4) * 2.8) * 0.45 * (1 - relicPickedUpT) : 0;
  const relicTopPct = bossY - 19 + relicDropT * 15.5 + relicHoverY - relicPickedUpT * 6;
  const relicLeftPct = relicX + (chronoStandX - relicX) * relicPickedUpT * 0.72;

  const chronoOnWatchtower = isAdvanced && t < 11.95;
  const chronoDepartFlashT = isAdvanced && t >= 11.65 && t < 12.35 ? (t - 11.65) / 0.7 : -1;
  const chronoArriveFlashT = t >= 11.85 && t < 12.65 ? (t - 11.85) / 0.8 : -1;
  const chronoAtRelic = t >= 12.1;

  // Slow, smooth crossfade weights for Advanced Demigod Aeon's 3-frame death sequence (0.0s .. 9.3s)
  const aeonW1 = isAdvanced
    ? t < 2.6
      ? 1
      : Math.max(0, 1 - (t - 2.6) / 1.0)
    : 0;
  const aeonW2 = isAdvanced
    ? t < 2.6
      ? 0
      : t < 3.5
        ? (t - 2.6) / 0.9
        : t < 5.7
          ? 1
          : Math.max(0, 1 - (t - 5.7) / 1.0)
    : 0;
  const aeonW3 = isAdvanced
    ? t < 5.7
      ? 0
      : t < 6.6
        ? (t - 5.7) / 0.9
        : t < 8.1
          ? 1
          : Math.max(0, 1 - (t - 8.1) / 1.2)
    : 0;

  // Easy / Intermediate slow dramatic boss defeat dissolve (0.0s .. 9.0s, still & grounded)
  const regularBossOpacity = !isAdvanced ? Math.max(0, 1 - Math.max(0, (t - 3.0) / 5.2)) : 0;
  const bossShatterBurstT = t >= 3.2 && t < 4.7 ? (t - 3.2) / 1.5 : -1;
  const backdrop = isAdvanced ? LABYRINTH_ASSETS.advancedCrater : tierCfg.bgActive;

  const caption =
    t < 3.2
      ? {
          speaker: isAdvanced
            ? 'AEON, THE ETERNAL PARADOX · FALLING'
            : `${tierCfg.boss.name.toUpperCase()} · DEFEATED`,
          line: isAdvanced
            ? '“Impossible… even an infinite loop… can break…”'
            : `“No…! My cycle is broken!”`,
        }
      : t < 9.0
        ? {
            speaker: isAdvanced
              ? 'AEON, THE ETERNAL PARADOX · UNRAVELING'
              : `${tierCfg.boss.name.toUpperCase()} · DISSOLVING`,
            line: isAdvanced
              ? '“My cosmic form… shatters into stardust… Remember this paradox, mortal…”'
              : '“The Chrono Relic slips from my grasp as time reclaims me…!”',
          }
        : t < 11.8
          ? {
              speaker: 'CHRONO TIME RELIC · RECOVERED',
              line: 'Out of the vanquished boss’s fading core, the sacred Chrono Time Relic descends onto the Labyrinth stones!',
            }
          : {
              speaker: 'PROFESSOR CHRONO · RETRIEVING THE RELIC',
              line: isAdvanced
                ? '“I have the Chrono Relic! Come, Champion—let us return to the Sanctuary and rewind every scar Aeon left behind!”'
                : '“I’ve secured the Chrono Relic! Now let us return to the Sanctuary and reverse the siege!”',
            };

  return (
    <div className="overflow-hidden rounded-sm border-2 border-amber-400/90 bg-[#090d18] shadow-[0_8px_0_#04070e]">
      <div className="relative aspect-[1820/560] w-full overflow-hidden bg-[#0a101d] select-none">
        {/* Actual Tier Battlefield Backdrop */}
        <img
          src={backdrop}
          alt={tierCfg.realmLabel}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: 'brightness(0.86) contrast(1.06)' }}
        />

        {/* Shattered Portal on Advanced */}
        {isAdvanced && (
          <img
            src={LABYRINTH_ASSETS.portalBroken}
            alt="Shattered Rift Portal"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full h-24 sm:h-28 w-auto opacity-90"
            style={{ left: '94%', top: '55.5%' }}
          />
        )}

        {/* Watchtower Hero & Cannon watching the boss fall */}
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
          style={{ left: '17.6%', top: '34.4%', zIndex: 355 }}
        >
          <CannonOperatorAvatar
            config={characterConfig}
            state="idle"
            frozen
            className="h-15 sm:h-[66px] w-auto"
          />
        </div>
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
          style={{ left: isAdvanced ? '21.9%' : '20.8%', top: '34.5%', zIndex: 345 }}
        >
          <img
            src={isAdvanced ? LABYRINTH_ASSETS.godCannonIdle : LABYRINTH_ASSETS.cannonIdle}
            alt="Chrono-Cannon"
            className="h-14 sm:h-[74px] w-auto drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]"
          />
        </div>

        {/* Advanced ONLY: Professor Chrono starts on the Watchtower, then teleports directly down beside the dropped Time Relic! */}
        {chronoOnWatchtower && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
            style={{ left: '12.6%', top: '34.7%', zIndex: 350 }}
          >
            <img
              src={LABYRINTH_ASSETS.masterChrono}
              alt="Professor Chrono on Watchtower"
              className="h-13 sm:h-[58px] w-auto drop-shadow-[0_0_8px_rgba(250,204,21,0.55)]"
            />
          </div>
        )}
        {chronoDepartFlashT >= 0 && (
          <img
            src={LABYRINTH_ASSETS.cosmicTeleportFlash}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-36 w-auto mix-blend-screen z-[450]"
            style={{
              left: '12.6%',
              top: '28%',
              opacity: Math.sin(chronoDepartFlashT * Math.PI),
            }}
          />
        )}

        {/* PHASE 1 (0.0s..9.3s): SLOW, DRAMATIC, STILL & GROUNDED BOSS DEATH RIGHT WHERE THE BOSS FELL (exact same size as live boss!) */}
        {t < 9.4 && (
          <div
            className="pointer-events-none absolute flex items-end justify-center"
            style={{
              left: `${bossX}%`,
              top: `${bossY}%`,
              height: `${getEnemyCombatConfig(tierCfg.boss.id).heightPct}%`,
              transform: 'translate(-50%, -100%)',
              zIndex: Math.round(bossY * 10),
            }}
          >
            <div className="relative flex h-full items-end justify-center">
              {/* Grounded elliptical shadow */}
              <svg
                viewBox="0 0 180 44"
                className="pointer-events-none absolute bottom-[-4px] left-1/2 h-[24px] w-[132px] -translate-x-1/2"
                style={{ opacity: isAdvanced ? Math.max(aeonW1, aeonW2, aeonW3) : regularBossOpacity }}
              >
                <defs>
                  <radialGradient id="defeat-boss-shadow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#000000" stopOpacity="0.78" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <ellipse cx="90" cy="22" rx="82" ry="18" fill="url(#defeat-boss-shadow)" />
              </svg>

              {isAdvanced ? (
                <>
                  {/* Invisible sizing anchor matching Demigod Aeon's exact live silhouette width/height */}
                  <img
                    src={LABYRINTH_ASSETS.aeonDeathFrames[0]}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-auto opacity-0"
                  />
                  {[
                    { src: LABYRINTH_ASSETS.aeonDeathFrames[0], op: aeonW1, screen: false },
                    { src: LABYRINTH_ASSETS.aeonDeathFrames[1], op: aeonW2, screen: false },
                    { src: LABYRINTH_ASSETS.aeonDeathFrames[2], op: aeonW3, screen: true },
                  ].map((frame, idx) =>
                    frame.op > 0.01 ? (
                      <img
                        key={`aeon-death-stage-${idx}`}
                        src={frame.src}
                        alt="Aeon Paradox Defeated"
                        className={`absolute bottom-0 left-1/2 h-full w-auto -translate-x-1/2 object-contain ${
                          frame.screen ? 'mix-blend-screen' : ''
                        }`}
                        style={{
                          opacity: frame.op,
                          filter:
                            'contrast(1.08) drop-shadow(0 6px 10px rgba(0,0,0,0.85))',
                        }}
                      />
                    ) : null
                  )}
                </>
              ) : (
                <img
                  src={tierCfg.boss.sprite}
                  alt={tierCfg.boss.name}
                  className="h-full w-auto object-contain"
                  style={{
                    opacity: regularBossOpacity,
                    filter: `brightness(${1 + (1 - regularBossOpacity) * 1.4}) drop-shadow(0 6px 10px rgba(0,0,0,0.85))`,
                  }}
                />
              )}
            </div>
          </div>
        )}

        {/* Boss Shatter Shockwave Burst at 3.2s */}
        {bossShatterBurstT >= 0 && (
          <img
            src={LABYRINTH_ASSETS.portalShatterExplosion}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-48 w-auto mix-blend-screen z-[850]"
            style={{
              left: `${bossX}%`,
              top: `${bossY - 16}%`,
              opacity: Math.sin(bossShatterBurstT * Math.PI) * 0.85,
              transform: `translate(-50%, -50%) scale(${0.6 + bossShatterBurstT * 0.7})`,
            }}
          />
        )}

        {/* PHASE 2 (9.0s+): CHRONO TIME RELIC LOCKED DEAD-CENTER ABOVE THE CHRONO RELIC AURA WITH RAZOR-SHARP RISING PARTICLES */}
        {t >= 9.0 && (
          <>
            <img
              src={LABYRINTH_ASSETS.chronoRelicAura}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full h-24 sm:h-28 w-auto mix-blend-screen"
              style={{
                left: `${relicX}%`,
                top: `${bossY + 3.5}%`,
                zIndex: Math.round(bossY * 10) + 1,
                opacity: Math.min(0.95, (t - 9.0) / 0.75) * (1 - relicPickedUpT * 0.72),
                imageRendering: 'pixelated',
                filter: 'contrast(1.12) saturate(1.14)',
              }}
            />

            {/* Crisp 60 FPS rising temporal particles & golden/cyan motes locked to the aura & relic */}
            <svg
              viewBox="0 0 140 140"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full h-28 sm:h-32 w-28 sm:w-32 overflow-visible"
              style={{
                left: `${relicX}%`,
                top: `${bossY + 3.5}%`,
                zIndex: Math.round(bossY * 10) + 7,
                opacity: Math.min(1, (t - 9.0) / 0.6) * (1 - relicPickedUpT * 0.8),
              }}
              aria-hidden="true"
            >
              {Array.from({ length: 22 }, (_, i) => {
                const speed = 0.24 + ((i * 7) % 5) * 0.045;
                const phase = (i * 0.37) % 1;
                const p = ((t - 9.0) * speed + phase) % 1;
                const angle = (i * 137.5 * Math.PI) / 180;
                const baseRadius = 10 + (i % 5) * 8.5;
                const sway = Math.sin(p * Math.PI * 2 + i) * 3.8;
                const cx = 70 + Math.cos(angle) * baseRadius * (1 - p * 0.28) + sway;
                const cy = 122 - p * 104;
                const alpha = Math.min(1, p / 0.16) * Math.min(1, (1 - p) / 0.28);
                const isStar = i % 3 === 0;
                const isCyan = i % 3 === 1;
                const r = isStar ? 3.2 : isCyan ? 2.1 : 1.5;
                const fill = isCyan ? '#7dd3fc' : i % 4 === 0 ? '#ffffff' : '#fde047';

                return isStar ? (
                  <path
                    key={`relic-spark-${i}`}
                    d={`M ${cx} ${cy - r * 1.45} L ${cx + r * 0.38} ${cy - r * 0.38} L ${cx + r * 1.45} ${cy} L ${cx + r * 0.38} ${cy + r * 0.38} L ${cx} ${cy + r * 1.45} L ${cx - r * 0.38} ${cy + r * 0.38} L ${cx - r * 1.45} ${cy} L ${cx - r * 0.38} ${cy - r * 0.38} Z`}
                    fill={fill}
                    opacity={alpha * 0.95}
                  />
                ) : (
                  <polygon
                    key={`relic-mote-${i}`}
                    points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`}
                    fill={fill}
                    opacity={alpha * 0.9}
                  />
                );
              })}
            </svg>

            <img
              src={LABYRINTH_ASSETS.relic}
              alt="Chrono Time Relic"
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-11 sm:h-13 w-auto"
              style={{
                left: `${relicLeftPct}%`,
                top: `${relicTopPct}%`,
                zIndex: Math.round(bossY * 10) + 6,
                opacity: Math.min(1, (t - 9.0) / 0.55),
                imageRendering: 'pixelated',
                filter:
                  'contrast(1.1) saturate(1.12) drop-shadow(0 0 12px rgba(253,224,71,0.92)) drop-shadow(0 4px 6px rgba(0,0,0,0.85))',
              }}
            />
          </>
        )}

        {/* PHASE 3 (11.85s+): PROFESSOR CHRONO (EXACT CAMERA-DISTANCE SIZE h-13 sm:h-[58px], ZERO BEATING!) TELEPORTS BESIDE RELIC & RETRIEVES IT */}
        {chronoArriveFlashT >= 0 && (
          <img
            src={LABYRINTH_ASSETS.cosmicTeleportFlash}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full h-36 sm:h-42 w-auto mix-blend-screen z-[880]"
            style={{
              left: `${chronoStandX}%`,
              top: `${bossY + 2}%`,
              opacity: Math.sin(chronoArriveFlashT * Math.PI),
            }}
          />
        )}
        {chronoAtRelic && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
            style={{
              left: `${chronoStandX}%`,
              top: `${bossY + 1}%`,
              zIndex: Math.round(bossY * 10) + 4,
              opacity: Math.min(1, (t - 12.1) / 0.4),
            }}
          >
            <div className="relative flex flex-col items-center">
              <div className="absolute -bottom-0.5 left-1/2 h-1.5 w-9 -translate-x-1/2 rounded-full bg-black/70 blur-[2px]" />
              <img
                src={
                  t < 13.6
                    ? LABYRINTH_ASSETS.chronoIncantation
                    : LABYRINTH_ASSETS.chronoCastBarrier
                }
                alt="Professor Chrono Retrieving Time Relic"
                className="relative z-10 h-13 sm:h-[58px] w-auto origin-bottom"
                style={{
                  transform: chronoStandX > relicX ? 'scaleX(-1)' : undefined,
                  filter:
                    'drop-shadow(0 4px 7px rgba(0,0,0,0.85)) drop-shadow(0 0 10px rgba(253,224,71,0.45))',
                }}
              />
            </div>
          </div>
        )}

        {/* Top Bar Tag + Skip */}
        <div className="absolute inset-x-3 top-3 z-[900] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400/80 bg-[#0b1220]/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
            <Sparkles size={12} />
            {t < 9.0
              ? 'FINAL BOSS DEFEATED'
              : t < 11.8
                ? 'CHRONO TIME RELIC DROPPED'
                : 'RELIC RETRIEVED · RETURNING TO SANCTUARY'}
          </span>
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center gap-1 rounded-sm border border-amber-400/80 bg-slate-900/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-950 transition"
          >
            Continue <ArrowRight size={12} />
          </button>
        </div>
      </div>

      {/* Story Dialogue Footer */}
      <div className="border-t-2 border-amber-500/40 bg-[#0d1424] px-4 py-3">
        <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
          {caption.speaker}
        </div>
        <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-100">{caption.line}</p>
      </div>
    </div>
  );
}

// ── 2. VICTORY CUTSCENE: EMBEDDED TIME-REWIND & MAJESTIC RELIC PURIFICATION ──

const VICTORY_WAVE_PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  yBase: 8 + ((i * 37) % 82),
  xJitter: ((i * 29) % 100) / 100 - 0.5,
  size: i % 3 === 0 ? 3 : 2,
  speed: 0.55 + ((i * 19) % 10) * 0.06,
  phase: i * 0.71,
  color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#67e8f9' : '#ffffff',
}));

const VICTORY_AMBIENT_MOTES = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  xPct: 6 + ((i * 41) % 88),
  yOffset: (i * 0.17) % 1,
  speed: 0.09 + ((i * 13) % 7) * 0.014,
  swayAmp: 6 + ((i * 11) % 10),
  swayFreq: 1.1 + ((i * 7) % 5) * 0.25,
  size: i % 4 === 0 ? 3.5 : i % 2 === 0 ? 2.5 : 2,
  phase: i * 1.13,
  isCross: i % 5 === 0,
  color: i % 3 === 0 ? '#fde68a' : i % 3 === 1 ? '#a5f3fc' : '#fffbeb',
}));

const RELIC_ORBIT_SPARKS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  angleOffset: (i / 14) * Math.PI * 2,
  radiusX: 46 + (i % 3) * 18,
  radiusY: 36 + ((i + 1) % 3) * 14,
  speed: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 4) * 0.12),
  size: i % 3 === 0 ? 3.5 : 2.2,
  isCross: i % 3 === 0,
  phase: i * 0.9,
  color: i % 2 === 0 ? '#fef08a' : '#67e8f9',
}));

interface SanctuaryBystander {
  id: string;
  leftPct: number;
  bottomPct: number;
  facing: 1 | -1;
  cheerText: string;
  celebratePose: 'dance' | 'cheer';
  scale: number;
  config: CharacterConfig;
}

const SANCTUARY_BYSTANDERS: SanctuaryBystander[] = [
  {
    id: 'civ-1',
    leftPct: 33,
    bottomPct: 5.5,
    facing: -1,
    cheerText: 'HUZZAH! ♪',
    celebratePose: 'dance',
    scale: 3.15,
    config: { gender: 'female', skinTone: 'light', hairColor: 'blonde', hairStyle: 'long', eyeColor: 'blue' },
  },
  {
    id: 'civ-2',
    leftPct: 66,
    bottomPct: 6.5,
    facing: -1,
    cheerText: 'SAVED!',
    celebratePose: 'cheer',
    scale: 3.1,
    config: { gender: 'male', skinTone: 'medium', hairColor: 'black', hairStyle: 'short', eyeColor: 'dark' },
  },
  {
    id: 'civ-3',
    leftPct: 78,
    bottomPct: 5.0,
    facing: -1,
    cheerText: 'THANK YOU! ♪',
    celebratePose: 'dance',
    scale: 3.2,
    config: { gender: 'female', skinTone: 'tan', hairColor: 'auburn', hairStyle: 'ponytail', eyeColor: 'emerald' },
  },
  {
    id: 'civ-4',
    leftPct: 90,
    bottomPct: 6.0,
    facing: -1,
    cheerText: 'BRAVO! ♪',
    celebratePose: 'cheer',
    scale: 3.12,
    config: { gender: 'male', skinTone: 'medium_light', hairColor: 'brown', hairStyle: 'swept', eyeColor: 'amber' },
  },
];

export function LoopingLabyrinthVictoryCutscene({
  tier,
  characterConfig,
  sfxEnabled = true,
  onContinue,
}: {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  sfxEnabled?: boolean;
  onContinue: () => void;
}) {
  const t = useCutsceneClock();
  const tierCfg = LABYRINTH_TIERS[tier];
  const audioFiredRef = useRef({ examine: false, chant: false, celebrate: false });

  // ── 4-Phase Respectful & Magical Victory Choreography ──
  // Phase 0 (0.0s .. 2.6s): Professor Chrono examines the damaged Sanctuary surroundings (Avatar & Bystanders stand behavedly)
  // Phase 1 (2.6s .. 5.3s): Professor Chrono touches the Chrono Relic & chants the Looping Spell (Avatar & Bystanders watch quietly)
  // Phase 2 (5.3s .. 8.9s): Time-Reversal Wave sweeps left-to-right restoring the Sanctuary (everyone watches in awe)
  // Phase 3 (8.9s+):        Sanctuary restored! Victory Music plays, Avatar & Bystanders dance & celebrate, Relic sways!
  const phase: 'examine' | 'chant' | 'rewind' | 'celebrate' =
    t < 2.6 ? 'examine' : t < 5.3 ? 'chant' : t < 8.9 ? 'rewind' : 'celebrate';

  // Sync Sanctuary-themed SFX & Victory Music to each phase cleanly
  useEffect(() => {
    if (!sfxEnabled) return;
    if (phase === 'examine' && !audioFiredRef.current.examine) {
      audioFiredRef.current.examine = true;
      pixelSfx.playSanctuaryExamine();
    } else if (phase === 'chant' && !audioFiredRef.current.chant) {
      audioFiredRef.current.chant = true;
      pixelSfx.playLoopSpellChant();
    } else if (phase === 'celebrate' && !audioFiredRef.current.celebrate) {
      audioFiredRef.current.celebrate = true;
      pixelSfx.playSanctuaryRestoreChord();
      pixelSfx.startBgm('sanctuary_victory');
    }
  }, [phase, sfxEnabled]);

  useEffect(() => {
    return () => {
      pixelSfx.stopBgm();
    };
  }, []);

  // Rewind sweep runs smoothly during Phase 2 (5.3s -> 8.9s)
  const rawSweep = Math.max(0, Math.min(1, (t - 5.3) / 3.6));
  const easedSweep =
    rawSweep < 0.5
      ? 2 * rawSweep * rawSweep
      : 1 - Math.pow(-2 * rawSweep + 2, 2) / 2;
  const rewindPct = easedSweep * 100;
  const isWaveActive = rewindPct > 0.5 && rewindPct < 99.5;
  const isRestored = phase === 'celebrate' || rewindPct >= 98.5;

  // Professor Chrono position & look-around examination before touching the Relic:
  // During 'examine', she inspects left/right on the courtyard stones (zero floating!).
  // At 2.6s ('chant'), she steps smoothly right beside the Relic to touch it and chant the looping spell.
  const examineLookFlip = phase === 'examine' && t > 1.0 && t < 1.95 ? -1 : 1;
  const chronoStepToRelic = phase === 'examine' ? 0 : easeOutCubic((t - 2.6) / 0.65);
  const chronoLeftPct = 11 + chronoStepToRelic * 4.5;
  const isTouchingRelic = phase === 'chant' && t >= 3.05;

  // Chrono Relic trajectory & majestic pendulum SWAYING animation:
  // - Phase 0 (examine): rests at reachable height in front of Professor Chrono (left 25%, top 52%), dormant glow
  // - Phase 1 (chant):   touched by Professor Chrono -> awakens & rises smoothly to mid-height (top 36%)
  // - Phase 2-3 (rewind/celebrate): glides majestically to the Sanctuary archway center (left 50%, top 26%)
  const chantLift = easeOutCubic((t - 3.2) / 1.9);
  const archGlide = easeOutCubic((t - 5.3) / 2.6);
  const relicLeftPct = 25 + archGlide * 25;
  const relicTopPct = 52 - chantLift * 15 - archGlide * 11;
  const relicAwakened = phase === 'examine' ? 0.22 : Math.min(1, 0.22 + chantLift * 0.78);

  // Graceful pendulum swaying animation for the Relic (tilt + gentle horizontal & vertical sway)
  const swayStrength = phase === 'examine' ? 0.45 : 1;
  const relicSwayDeg = Math.sin(t * 1.75) * 6.5 * swayStrength;
  const relicSwayX = Math.sin(t * 1.35) * 6 * swayStrength;
  const relicSwayY = Math.cos(t * 1.75) * 3.5 * swayStrength;

  // Gentle expanding purification pulse ring once the Relic is awakened
  const pulseCycle = t >= 3.8 ? ((t - 3.8) * 0.34) % 1 : -1;

  // Soft dawn flash right as restoration completes (8.7s .. 9.9s)
  const dawnFlashOpacity =
    t >= 8.7 && t <= 9.9 ? Math.sin(((t - 8.7) / 1.2) * Math.PI) * 0.34 : 0;

  // Subtle rooted breathing for Professor Chrono (feet stay 100% locked to the courtyard stones!)
  const castBreathY = 1 + Math.sin(t * 2.4) * 0.012;
  const castGlow =
    phase === 'chant' || isWaveActive
      ? 0.85 + Math.sin(t * 7) * 0.15
      : phase === 'celebrate'
        ? 0.5 + Math.sin(t * 2.5) * 0.12
        : 0.2;

  // Soft feathered mask for the restored Sanctuary so there is zero hard sticker edge
  const featherHalf = 3.8;
  const maskSolidStop = Math.max(0, rewindPct - featherHalf);
  const maskFadeStop = Math.min(100, rewindPct + featherHalf);
  const restoredMaskStyle: React.CSSProperties =
    rewindPct >= 99.5
      ? {}
      : {
          WebkitMaskImage: `linear-gradient(to right, #000 0%, #000 ${maskSolidStop}%, transparent ${maskFadeStop}%)`,
          maskImage: `linear-gradient(to right, #000 0%, #000 ${maskSolidStop}%, transparent ${maskFadeStop}%)`,
        };

  const phaseDialogue =
    phase === 'examine'
      ? {
          speaker: 'PROFESSOR CHRONO · EXAMINING THE SANCTUARY',
          line: 'Let me examine the courtyard... The siege left deep fractures across our stones, yet the Chrono Relic still hums. Stand steady, everyone.',
        }
      : phase === 'chant'
        ? {
            speaker: 'PROFESSOR CHRONO · CHANTING THE LOOPING SPELL',
            line: 'while (sanctuary.isScarred()) { rewindTimeline(); } — By the sacred Chrono Relic, I bind this loop to reverse the siege!',
          }
        : phase === 'rewind'
          ? {
              speaker: 'PROFESSOR CHRONO · CHRONO REVERSAL ACTIVE',
              line: `With ${tierCfg.boss.name} vanquished, watch as the looping spell rewinds every shattered stone back to its peaceful dawn...`,
            }
          : {
              speaker: 'PROFESSOR CHRONO · CHRONO SANCTUARY RESTORED',
              line: `The Chrono Sanctuary is whole once more! Rejoice, citizens—celebrate our Champion who mastered the Looping Labyrinth! ♪`,
            };

  return (
    <div className="overflow-hidden rounded-sm border-2 border-emerald-400/90 bg-[#071512] shadow-[0_8px_0_#030b09]">
      <div className="relative aspect-[1820/640] w-full overflow-hidden bg-[#0a1518]">
        {/* Base Layer: Attacked Chrono Sanctuary */}
        <img
          src={LABYRINTH_ASSETS.sanctuaryAttacked}
          alt="Chrono Sanctuary Under Attack"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Residual fire embers on the still-attacked right side vanish as the wave sweeps past */}
        {!isRestored && (
          <img
            src={LABYRINTH_ASSETS.vfxEmbers}
            alt=""
            className="pointer-events-none absolute right-[10%] z-10 h-32 w-auto mix-blend-screen"
            style={{
              bottom: `${(t * 22) % 34}%`,
              opacity: Math.max(0, (1 - rewindPct / 92) * 0.7),
            }}
          />
        )}

        {/* Rewind Reveal Layer: Restored Chrono Sanctuary melting smoothly over the attacked scene */}
        <div className="absolute inset-0 overflow-hidden" style={restoredMaskStyle}>
          <img
            src={LABYRINTH_ASSETS.sanctuaryRestored}
            alt="Chrono Sanctuary Restored"
            className="h-full w-full object-cover"
          />
          {isWaveActive && (
            <div
              className="pointer-events-none absolute inset-y-0 w-44 mix-blend-screen"
              style={{
                left: `${Math.max(0, rewindPct - 16)}%`,
                background:
                  'linear-gradient(to right, transparent 0%, rgba(253,224,71,0.16) 55%, rgba(103,232,249,0.28) 100%)',
              }}
            />
          )}
        </div>

        {/* Embedded Atmospheric Reversal Wave Frontier */}
        {isWaveActive && (
          <div
            className="pointer-events-none absolute inset-y-0 z-20"
            style={{ left: `${rewindPct}%`, transform: 'translateX(-50%)' }}
          >
            <div
              className="absolute inset-y-0 left-1/2 w-28 -translate-x-1/2 mix-blend-screen"
              style={{
                background:
                  'linear-gradient(to right, transparent 0%, rgba(253,224,71,0.22) 32%, rgba(165,243,252,0.52) 50%, rgba(56,189,248,0.2) 68%, transparent 100%)',
                filter: 'blur(6px)',
              }}
            />
            <div
              className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 mix-blend-screen"
              style={{
                background:
                  'linear-gradient(to bottom, transparent 0%, rgba(165,243,252,0.85) 18%, rgba(254,249,195,0.95) 50%, rgba(103,232,249,0.85) 82%, transparent 100%)',
                boxShadow: '0 0 18px 4px rgba(103,232,249,0.65)',
              }}
            />
            {VICTORY_WAVE_PARTICLES.map((p) => {
              const drift = (t * p.speed + p.phase) % 1;
              const yPct = (p.yBase - drift * 18 + 100) % 100;
              const xPx = p.xJitter * 38 + Math.sin(t * 4 + p.phase) * 7;
              const alpha = Math.sin(drift * Math.PI) * 0.9;
              return (
                <span
                  key={`wave-p-${p.id}`}
                  className="absolute rounded-full mix-blend-screen"
                  style={{
                    left: `calc(50% + ${xPx}px)`,
                    top: `${yPct}%`,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    backgroundColor: p.color,
                    opacity: alpha,
                    boxShadow: `0 0 ${p.size * 2.5}px ${p.color}`,
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Warm dawn light wash when restoration finishes */}
        {dawnFlashOpacity > 0 && (
          <div
            className="pointer-events-none absolute inset-0 z-20 mix-blend-screen"
            style={{
              opacity: dawnFlashOpacity,
              background:
                'radial-gradient(circle at 50% 38%, rgba(254,249,195,0.9) 0%, rgba(165,243,252,0.45) 45%, transparent 78%)',
            }}
          />
        )}

        {/* Professor Chrono: FIRMLY STANDING on the courtyard flagstones (examining -> touching relic & chanting -> restoring!) */}
        <div
          className="pointer-events-none absolute bottom-[5.5%] z-30 flex flex-col items-center"
          style={{ left: `${chronoLeftPct}%` }}
        >
          {/* Flat perspective arcane casting sigil resting directly on the stone tiles */}
          {phase !== 'examine' && (
            <div
              className="absolute -bottom-1.5 left-1/2 h-5 w-28 -translate-x-1/2 rounded-full border border-cyan-300/60 mix-blend-screen"
              style={{
                opacity: castGlow * 0.65,
                boxShadow: '0 0 14px rgba(103,232,249,0.45), inset 0 0 10px rgba(253,224,71,0.35)',
                transform: `translateX(-50%) scale(${0.96 + Math.sin(t * 3) * 0.04})`,
              }}
            />
          )}
          {/* Natural dark grounded contact shadow directly under Professor Chrono's boots */}
          <div className="absolute -bottom-0.5 left-1/2 h-2.5 w-20 -translate-x-1/2 rounded-full bg-black/75 blur-[3px]" />

          {/* Glowing arcane hand touch aura when touching the Relic & chanting */}
          {phase !== 'examine' && (
            <div
              className="absolute right-[8%] top-[24%] h-10 w-10 rounded-full mix-blend-screen blur-md"
              style={{
                opacity: castGlow * 0.8,
                background:
                  'radial-gradient(circle, rgba(254,249,195,0.95) 0%, rgba(56,189,248,0.6) 55%, transparent 80%)',
              }}
            />
          )}

          {/* Luminous touch-channel beam connecting Professor Chrono's hand to the Relic during chanting */}
          {isTouchingRelic && (
            <div
              className="absolute left-[76%] top-[34%] h-1.5 w-24 origin-left rounded-full mix-blend-screen"
              style={{
                background:
                  'linear-gradient(to right, rgba(254,249,195,0.95), rgba(103,232,249,0.85), transparent)',
                boxShadow: '0 0 12px rgba(103,232,249,0.8)',
                transform: `rotate(${-14 - chantLift * 14}deg)`,
                opacity: 0.75 + Math.sin(t * 12) * 0.2,
              }}
            />
          )}

          <img
            src={
              phase === 'examine'
                ? LABYRINTH_ASSETS.masterChrono
                : LABYRINTH_ASSETS.victoryChronoCast
            }
            alt="Professor Chrono"
            className="relative z-10 h-32 sm:h-40 md:h-44 w-auto origin-bottom"
            style={{
              transform: `scaleX(${examineLookFlip}) scaleY(${castBreathY})`,
              filter:
                phase === 'examine'
                  ? 'drop-shadow(0 4px 8px rgba(0,0,0,0.8))'
                  : 'drop-shadow(0 4px 8px rgba(0,0,0,0.75)) drop-shadow(0 0 12px rgba(56,189,248,0.45))',
            }}
          />
        </div>

        {/* Glowing C++ Looping Spell Incantation Runes while Professor Chrono chants */}
        {phase === 'chant' && (
          <div
            className="pointer-events-none absolute left-[28%] top-[18%] z-35 rounded-sm border border-cyan-300/75 bg-[#061824]/88 px-3 py-1.5 shadow-[0_0_24px_rgba(56,189,248,0.45)] backdrop-blur-[2px]"
            style={{
              opacity: Math.min(1, (t - 2.75) / 0.45),
              transform: `translateY(${Math.sin(t * 3) * -2}px)`,
            }}
          >
            <div className="text-[8px] font-black uppercase tracking-[0.22em] text-amber-300">
              LOOPING RESTORATION SPELL
            </div>
            <div className="mt-0.5 font-mono text-[10px] sm:text-xs font-bold text-cyan-200">
              while (sanctuary.isScarred()) &#123; rewindTime(); &#125;
            </div>
          </div>
        )}

        {/* PLAYER AVATAR: Same height as Professor Chrono! Stands behavedly ('casual') -> DANCES ('dance') once restored! */}
        <div
          className="pointer-events-none absolute bottom-[5.5%] left-[50%] z-30 flex flex-col items-center"
          style={{ transform: 'translateX(-50%)' }}
        >
          {phase === 'celebrate' && (
            <div
              className="-mb-11 z-20 whitespace-nowrap rounded-sm border border-amber-300/90 bg-amber-950/92 px-2 py-0.5 text-[9px] font-black tracking-wide text-amber-200 shadow-md"
              style={{ transform: `translateY(${Math.sin(t * 5.2) * -3}px)` }}
            >
              WE DID IT! ♪
            </div>
          )}
          <div className="relative flex flex-col items-center">
            <div className="absolute bottom-0.5 left-1/2 h-3 w-24 -translate-x-1/2 rounded-full bg-black/70 blur-[2.5px]" />
            <BattlePixelHero
              config={characterConfig}
              pose={phase === 'celebrate' ? 'dance' : 'casual'}
              facing={phase === 'celebrate' ? 1 : -1}
              hasSword={false}
              scale={3.25}
              className="relative z-10"
            />
          </div>
        </div>

        {/* SANCTUARY CIVILIAN BYSTANDERS: Same height as Professor Chrono! Stand behavedly -> Dance & Cheer after restoration! */}
        {SANCTUARY_BYSTANDERS.map((civ, idx) => (
          <div
            key={civ.id}
            className="pointer-events-none absolute z-25 flex flex-col items-center"
            style={{
              left: `${civ.leftPct}%`,
              bottom: `${civ.bottomPct}%`,
              transform: 'translateX(-50%)',
            }}
          >
            {phase === 'celebrate' && (
              <div
                className="-mb-11 z-20 whitespace-nowrap rounded-sm border border-amber-300/85 bg-[#0b192c]/90 px-1.5 py-0.5 text-[8px] font-black tracking-wide text-amber-200 shadow"
                style={{ transform: `translateY(${Math.sin(t * 5 + idx * 1.1) * -3}px)` }}
              >
                {civ.cheerText}
              </div>
            )}
            <div className="relative flex flex-col items-center">
              <div className="absolute bottom-0.5 left-1/2 h-2.5 w-20 -translate-x-1/2 rounded-full bg-black/65 blur-[2.5px]" />
              <BattlePixelHero
                config={civ.config}
                pose={phase === 'celebrate' ? civ.celebratePose : 'casual'}
                facing={civ.facing}
                hasSword={false}
                scale={civ.scale}
                className="relative z-10"
              />
            </div>
          </div>
        ))}

        {/* Fine, Small Magical Purification Motes rising across the restored Sanctuary */}
        {isRestored && (
          <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
            {VICTORY_AMBIENT_MOTES.map((m) => {
              const cycle = (t * m.speed + m.yOffset) % 1;
              const bottomPct = 4 + cycle * 88;
              const swayPx = Math.sin(t * m.swayFreq + m.phase) * m.swayAmp;
              const twinkle = 0.45 + 0.55 * Math.sin(t * 4.5 + m.phase);
              const edgeFade = Math.sin(cycle * Math.PI);
              const opacity = Math.min(1, edgeFade * twinkle * 0.92);

              return (
                <div
                  key={`mote-${m.id}`}
                  className="absolute mix-blend-screen"
                  style={{
                    left: `${m.xPct}%`,
                    bottom: `${bottomPct}%`,
                    transform: `translateX(${swayPx}px)`,
                    opacity,
                  }}
                >
                  {m.isCross ? (
                    <div className="relative flex items-center justify-center">
                      <span
                        className="block rounded-full"
                        style={{
                          width: `${m.size * 2.2}px`,
                          height: '1.5px',
                          backgroundColor: m.color,
                          boxShadow: `0 0 5px ${m.color}`,
                        }}
                      />
                      <span
                        className="absolute block rounded-full"
                        style={{
                          width: '1.5px',
                          height: `${m.size * 2.2}px`,
                          backgroundColor: m.color,
                          boxShadow: `0 0 5px ${m.color}`,
                        }}
                      />
                    </div>
                  ) : (
                    <span
                      className="block rounded-full"
                      style={{
                        width: `${m.size}px`,
                        height: `${m.size}px`,
                        backgroundColor: m.color,
                        boxShadow: `0 0 ${m.size * 2.4}px ${m.color}`,
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* MAJESTIC SWAYING CHRONO RELIC with God-Rays, Arcane Clockwork Rings & Fine Orbiting Sparks */}
        <div
          className="pointer-events-none absolute z-35 flex items-center justify-center"
          style={{
            left: `${relicLeftPct}%`,
            top: `${relicTopPct}%`,
            transform: `translate(calc(-50% + ${relicSwayX}px), ${relicSwayY}px)`,
          }}
        >
          {/* 1. Warm Golden-Cyan Celestial Bloom Aura */}
          <div
            className="absolute h-44 w-44 sm:h-52 sm:w-52 rounded-full mix-blend-screen blur-2xl"
            style={{
              opacity: relicAwakened,
              background:
                'radial-gradient(circle, rgba(254,240,138,0.72) 0%, rgba(103,232,249,0.36) 44%, transparent 74%)',
              transform: `scale(${0.88 + Math.sin(t * 2.4) * 0.08})`,
            }}
          />

          {/* 2. Soft Rotating Sunlit God-Rays behind the Relic */}
          <svg
            viewBox="0 0 240 240"
            className="absolute h-52 w-52 sm:h-64 sm:w-64 mix-blend-screen"
            style={{
              transform: `rotate(${t * 8}deg)`,
              opacity: 0.58 * relicAwakened,
            }}
          >
            <defs>
              <radialGradient id="relicRayGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#fde047" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#67e8f9" stopOpacity="0" />
              </radialGradient>
            </defs>
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, idx) => (
              <polygon
                key={`ray-${deg}`}
                points="120,120 113,10 127,10"
                fill="url(#relicRayGrad)"
                opacity={idx % 2 === 0 ? 0.65 : 0.35}
                transform={`rotate(${deg} 120 120)`}
              />
            ))}
          </svg>

          {/* 3. Counter-Rotating Delicate Arcane Clockwork Astrolabe Halo */}
          <svg
            viewBox="0 0 220 220"
            className="absolute h-40 w-40 sm:h-48 sm:w-48 mix-blend-screen"
            style={{ opacity: 0.82 * relicAwakened }}
          >
            <g transform={`rotate(${t * 14} 110 110)`}>
              <circle
                cx="110"
                cy="110"
                r="86"
                fill="none"
                stroke="#fde68a"
                strokeWidth="1.2"
                strokeDasharray="10 6 2 6"
                opacity="0.85"
              />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <rect
                  key={`tick-${deg}`}
                  x="108.8"
                  y="19"
                  width="2.4"
                  height="6"
                  rx="1"
                  fill="#fef08a"
                  transform={`rotate(${deg} 110 110)`}
                />
              ))}
            </g>
            <g transform={`rotate(${-t * 22} 110 110)`}>
              <circle
                cx="110"
                cy="110"
                r="64"
                fill="none"
                stroke="#67e8f9"
                strokeWidth="1"
                strokeDasharray="4 5"
                opacity="0.75"
              />
              {[0, 90, 180, 270].map((deg) => (
                <polygon
                  key={`node-${deg}`}
                  points="110,42 113,46 110,50 107,46"
                  fill="#a5f3fc"
                  transform={`rotate(${deg} 110 110)`}
                />
              ))}
            </g>
          </svg>

          {/* 4. Gentle Expanding Purification Wave Ring */}
          {pulseCycle >= 0 && (
            <div
              className="absolute h-28 w-28 rounded-full border border-amber-200/80 mix-blend-screen"
              style={{
                transform: `scale(${0.75 + pulseCycle * 1.65})`,
                opacity: Math.max(0, (1 - pulseCycle) * 0.65) * relicAwakened,
                boxShadow: '0 0 14px rgba(103,232,249,0.55)',
              }}
            />
          )}

          {/* 5. Fine Small Orbiting Relic Micro-Sparks (2px-3.5px) */}
          {RELIC_ORBIT_SPARKS.map((sp) => {
            const angle = sp.angleOffset + t * sp.speed;
            const x = Math.cos(angle) * sp.radiusX;
            const y = Math.sin(angle) * sp.radiusY;
            const twinkle = 0.4 + 0.6 * Math.sin(t * 5.2 + sp.phase);
            return (
              <div
                key={`orb-${sp.id}`}
                className="absolute mix-blend-screen"
                style={{
                  transform: `translate(${x}px, ${y}px)`,
                  opacity: twinkle * relicAwakened,
                }}
              >
                {sp.isCross ? (
                  <div className="relative flex items-center justify-center">
                    <span
                      className="block rounded-full"
                      style={{
                        width: `${sp.size * 2.2}px`,
                        height: '1.5px',
                        backgroundColor: sp.color,
                        boxShadow: `0 0 6px ${sp.color}`,
                      }}
                    />
                    <span
                      className="absolute block rounded-full"
                      style={{
                        width: '1.5px',
                        height: `${sp.size * 2.2}px`,
                        backgroundColor: sp.color,
                        boxShadow: `0 0 6px ${sp.color}`,
                      }}
                    />
                  </div>
                ) : (
                  <span
                    className="block rounded-full"
                    style={{
                      width: `${sp.size}px`,
                      height: `${sp.size}px`,
                      backgroundColor: sp.color,
                      boxShadow: `0 0 ${sp.size * 2.5}px ${sp.color}`,
                    }}
                  />
                )}
              </div>
            );
          })}

          {/* 6. The Purified Chrono Relic Hourglass with graceful pendulum SWAYING animation */}
          <img
            src={LABYRINTH_ASSETS.relic}
            alt="Purified Chrono Relic"
            className="relative z-10 h-20 sm:h-24 md:h-28 w-auto origin-top"
            style={{
              transform: `rotate(${relicSwayDeg}deg)`,
              filter:
                phase === 'examine'
                  ? 'drop-shadow(0 0 10px rgba(253,224,71,0.45)) brightness(0.88)'
                  : 'drop-shadow(0 0 18px rgba(253,224,71,0.92)) drop-shadow(0 0 34px rgba(103,232,249,0.55))',
            }}
          />
        </div>

        {/* Top Banner */}
        <div className="absolute inset-x-3 top-3 z-40 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-cyan-400/80 bg-[#061820]/90 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-cyan-200">
            <Sparkles size={12} />{' '}
            {phase === 'examine'
              ? 'EXAMINING THE CHRONO SANCTUARY...'
              : phase === 'chant'
                ? 'CHANTING THE LOOPING SPELL...'
                : phase === 'rewind'
                  ? `REVERSING TIMELINE... ${Math.round(rewindPct)}%`
                  : 'CHRONO SANCTUARY RESTORED · CELEBRATION!'}
          </span>
          <div className="flex items-center gap-2">
            {phase === 'celebrate' && sfxEnabled && (
              <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-400/70 bg-emerald-950/90 px-2 py-1 text-[10px] font-black uppercase text-emerald-200">
                <Music size={11} /> Sanctuary Victory Theme ♪
              </span>
            )}
            <span className="rounded-sm border border-amber-400/70 bg-amber-950/90 px-2.5 py-1 text-[10px] font-black uppercase text-amber-200">
              {tierCfg.boss.name} VANQUISHED
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t-2 border-emerald-700/70 bg-[#071a16] px-4 py-3.5">
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
            {phaseDialogue.speaker}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-emerald-50">
            &ldquo;{phaseDialogue.line}&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            pixelSfx.stopBgm();
            onContinue();
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition shadow-[0_3px_0_#78350f]"
        >
          <Trophy size={14} /> Claim Victory Rewards
        </button>
      </div>
    </div>
  );
}

// ── 2B. LIVE VICTORY SUMMARY BACKDROP (Professor Chrono, Swaying Relic, Full-Height Avatar & Civilians) ──

export function LoopingLabyrinthVictoryBackdrop({
  tier,
  characterConfig,
}: {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
}) {
  const t = useCutsceneClock();
  const relicSwayDeg = Math.sin(t * 1.75) * 6.5;
  const relicSwayX = Math.sin(t * 1.35) * 6;
  const relicSwayY = Math.cos(t * 1.75) * 3.5;
  const pulseCycle = (t * 0.34) % 1;
  const castBreathY = 1 + Math.sin(t * 2.4) * 0.012;

  return (
    <div className="relative aspect-[1820/560] w-full overflow-hidden bg-[#0a1518]">
      {/* Sunlit Restored Chrono Sanctuary */}
      <img
        src={LABYRINTH_ASSETS.sanctuaryRestored}
        alt="Restored Chrono Sanctuary"
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Gentle bottom & top readability vignette (keeps characters & Relic bright and clear!) */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071512]/80 via-transparent to-[#071512]/40" />

      {/* Rising Fine Purification Motes */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {VICTORY_AMBIENT_MOTES.map((m) => {
          const cycle = (t * m.speed + m.yOffset) % 1;
          const bottomPct = 4 + cycle * 88;
          const swayPx = Math.sin(t * m.swayFreq + m.phase) * m.swayAmp;
          const twinkle = 0.45 + 0.55 * Math.sin(t * 4.5 + m.phase);
          const edgeFade = Math.sin(cycle * Math.PI);
          const opacity = Math.min(1, edgeFade * twinkle * 0.9);
          return (
            <span
              key={`summary-mote-${m.id}`}
              className="absolute rounded-full mix-blend-screen"
              style={{
                left: `${m.xPct}%`,
                bottom: `${bottomPct}%`,
                width: `${m.size}px`,
                height: `${m.size}px`,
                backgroundColor: m.color,
                boxShadow: `0 0 ${m.size * 2.4}px ${m.color}`,
                transform: `translateX(${swayPx}px)`,
                opacity,
              }}
            />
          );
        })}
      </div>

      {/* Swaying Purified Chrono Relic in the Sanctuary Archway */}
      <div
        className="pointer-events-none absolute left-1/2 top-[22%] z-20 flex items-center justify-center"
        style={{ transform: `translate(calc(-50% + ${relicSwayX}px), ${relicSwayY}px)` }}
      >
        <div
          className="absolute h-40 w-40 sm:h-48 sm:w-48 rounded-full mix-blend-screen blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(254,240,138,0.72) 0%, rgba(103,232,249,0.36) 44%, transparent 74%)',
            transform: `scale(${0.88 + Math.sin(t * 2.4) * 0.08})`,
          }}
        />
        <svg
          viewBox="0 0 240 240"
          className="absolute h-48 w-48 sm:h-56 sm:w-56 mix-blend-screen"
          style={{ transform: `rotate(${t * 8}deg)`, opacity: 0.56 }}
        >
          <defs>
            <radialGradient id="summaryRelicRayGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.9" />
              <stop offset="55%" stopColor="#fde047" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#67e8f9" stopOpacity="0" />
            </radialGradient>
          </defs>
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg, idx) => (
            <polygon
              key={`sray-${deg}`}
              points="120,120 113,10 127,10"
              fill="url(#summaryRelicRayGrad)"
              opacity={idx % 2 === 0 ? 0.65 : 0.35}
              transform={`rotate(${deg} 120 120)`}
            />
          ))}
        </svg>
        <svg
          viewBox="0 0 220 220"
          className="absolute h-36 w-36 sm:h-44 sm:w-44 mix-blend-screen"
          style={{ opacity: 0.8 }}
        >
          <g transform={`rotate(${t * 14} 110 110)`}>
            <circle
              cx="110"
              cy="110"
              r="86"
              fill="none"
              stroke="#fde68a"
              strokeWidth="1.2"
              strokeDasharray="10 6 2 6"
              opacity="0.85"
            />
          </g>
          <g transform={`rotate(${-t * 22} 110 110)`}>
            <circle
              cx="110"
              cy="110"
              r="64"
              fill="none"
              stroke="#67e8f9"
              strokeWidth="1"
              strokeDasharray="4 5"
              opacity="0.75"
            />
          </g>
        </svg>
        <div
          className="absolute h-24 w-24 rounded-full border border-amber-200/75 mix-blend-screen"
          style={{
            transform: `scale(${0.75 + pulseCycle * 1.6})`,
            opacity: Math.max(0, (1 - pulseCycle) * 0.6),
            boxShadow: '0 0 12px rgba(103,232,249,0.5)',
          }}
        />
        {RELIC_ORBIT_SPARKS.map((sp) => {
          const angle = sp.angleOffset + t * sp.speed;
          const x = Math.cos(angle) * sp.radiusX;
          const y = Math.sin(angle) * sp.radiusY;
          const twinkle = 0.4 + 0.6 * Math.sin(t * 5.2 + sp.phase);
          return (
            <span
              key={`sorb-${sp.id}`}
              className="absolute rounded-full mix-blend-screen"
              style={{
                width: `${sp.size}px`,
                height: `${sp.size}px`,
                backgroundColor: sp.color,
                boxShadow: `0 0 ${sp.size * 2.5}px ${sp.color}`,
                transform: `translate(${x}px, ${y}px)`,
                opacity: twinkle,
              }}
            />
          );
        })}
        <img
          src={LABYRINTH_ASSETS.relic}
          alt="Purified Chrono Relic"
          className="relative z-10 h-18 sm:h-22 md:h-24 w-auto origin-top"
          style={{
            transform: `rotate(${relicSwayDeg}deg)`,
            filter:
              'drop-shadow(0 0 18px rgba(253,224,71,0.92)) drop-shadow(0 0 32px rgba(103,232,249,0.55))',
          }}
        />
      </div>

      {/* Grounded Professor Chrono celebrating on the left courtyard stones */}
      <div className="pointer-events-none absolute bottom-[5%] left-[12%] z-25 flex flex-col items-center">
        <div
          className="absolute -bottom-1.5 left-1/2 h-5 w-28 -translate-x-1/2 rounded-full border border-cyan-300/50 mix-blend-screen"
          style={{
            opacity: 0.5 + Math.sin(t * 2.5) * 0.15,
            boxShadow: '0 0 12px rgba(103,232,249,0.4)',
          }}
        />
        <div className="absolute -bottom-0.5 left-1/2 h-2.5 w-20 -translate-x-1/2 rounded-full bg-black/75 blur-[3px]" />
        <img
          src={LABYRINTH_ASSETS.victoryChronoCast}
          alt="Professor Chrono"
          className="relative z-10 h-32 sm:h-40 md:h-44 w-auto origin-bottom"
          style={{
            transform: `scaleY(${castBreathY})`,
            filter:
              'drop-shadow(0 4px 8px rgba(0,0,0,0.75)) drop-shadow(0 0 10px rgba(56,189,248,0.4))',
          }}
        />
      </div>

      {/* Full-Height Player Avatar dancing joyfully in the courtyard */}
      <div
        className="pointer-events-none absolute bottom-[5%] left-[50%] z-25 flex flex-col items-center"
        style={{ transform: 'translateX(-50%)' }}
      >
        <div className="relative flex flex-col items-center">
          <div className="absolute bottom-0.5 left-1/2 h-3 w-24 -translate-x-1/2 rounded-full bg-black/70 blur-[2.5px]" />
          <BattlePixelHero
            config={characterConfig}
            pose="dance"
            facing={1}
            hasSword={false}
            scale={3.25}
            className="relative z-10"
          />
        </div>
      </div>

      {/* Full-Height Sanctuary Civilian Students dancing & cheering */}
      {SANCTUARY_BYSTANDERS.map((civ) => (
        <div
          key={`summary-${civ.id}`}
          className="pointer-events-none absolute z-20 flex flex-col items-center"
          style={{
            left: `${civ.leftPct}%`,
            bottom: `${civ.bottomPct}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <div className="relative flex flex-col items-center">
            <div className="absolute bottom-0.5 left-1/2 h-2.5 w-20 -translate-x-1/2 rounded-full bg-black/65 blur-[2.5px]" />
            <BattlePixelHero
              config={civ.config}
              pose={civ.celebratePose}
              facing={civ.facing}
              hasSword={false}
              scale={civ.scale}
              className="relative z-10"
            />
          </div>
        </div>
      ))}

      {/* Clean Top-Center Victory Title Overlay (leaves Professor Chrono, Relic, Avatar & Civilians clearly visible!) */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-35 flex flex-col items-center px-4 text-center">
        <span className="rounded-sm border border-emerald-400/85 bg-emerald-950/90 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-emerald-200 shadow-lg">
          REALM 03 PURIFIED · {tier.toUpperCase()} TIER COMPLETE
        </span>
        <h2 className="mt-1 text-xl sm:text-2xl md:text-3xl font-black text-amber-200 drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)]">
          Chrono Sanctuary Restored!
        </h2>
      </div>
    </div>
  );
}

// ── 3. DEFEAT CUTSCENE: SURROUNDED -> FINAL ACT WHITE WIPE -> DESTROYED SANCTUARY OUTRO ──

const DEFEAT_BARRIER_SHARDS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  angle: (i / 14) * Math.PI * 2 + 0.15,
  dist: 75 + (i % 3) * 38,
  size: 7 + (i % 4) * 3,
  rot: (i * 47) % 360,
}));

const DEFEAT_FINAL_ACT_MOTES = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  angle: (i / 16) * Math.PI * 2,
  radius: 54 + (i % 3) * 26,
  size: i % 3 === 0 ? 3.2 : 2.2,
  speed: 1.4 + (i % 4) * 0.25,
  color: i % 2 === 0 ? '#ffffff' : '#67e8f9',
}));

const DEFEAT_ASH_MOTES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  xPct: 4 + ((i * 37) % 92),
  yOffset: (i * 0.13) % 1,
  speed: 0.055 + ((i * 11) % 7) * 0.01,
  swayAmp: 8 + ((i * 9) % 12),
  size: i % 4 === 0 ? 3.2 : i % 2 === 0 ? 2.4 : 1.8,
  phase: i * 0.87,
  isEmber: i % 7 === 0,
}));

export function LoopingLabyrinthDefeatCutscene({
  tier,
  characterConfig,
  reason,
  outOfAmmo = false,
  sfxEnabled = true,
  onRetry,
  onExit,
}: {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  reason: 'hearts' | 'timeout' | 'anticheat';
  outOfAmmo?: boolean;
  sfxEnabled?: boolean;
  onRetry: () => void;
  onExit: () => void;
}) {
  const t = useCutsceneClock();
  const tierCfg = LABYRINTH_TIERS[tier];
  const audioFiredRef = useRef({ shatter: false, blast: false });

  // Preload all defeat animation frames (front-facing boss + tier monsters + aftermath backdrop)
  useEffect(() => {
    const urls = new Set<string>([
      LABYRINTH_ASSETS.sanctuaryDestroyed,
      LABYRINTH_ASSETS.victoryChronoCast,
      ...LABYRINTH_ASSETS.aionFrontIdle,
      ...LABYRINTH_ASSETS.aionFrontAttack,
      ...LABYRINTH_ASSETS.veydrakFrontIdle,
      ...LABYRINTH_ASSETS.veydrakFrontAttack,
    ]);
    for (const spec of [...tierCfg.enemies, tierCfg.boss]) {
      const cfg = getEnemyCombatConfig(spec.id);
      if (cfg.animFrames) {
        cfg.animFrames.move.forEach((u) => urls.add(u));
        cfg.animFrames.attack.forEach((u) => urls.add(u));
      }
    }
    urls.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [tierCfg]);

  // ── 4-Phase Cinematic Defeat + Destroyed Sanctuary Outro ──
  // Phase 0 (0.0s .. 4.6s): SURROUNDED — Professor Chrono in CENTER holding her cracking barrier;
  //                         4 monsters surround her (2 Left, 2 Right) + Final Boss BEHIND her hammering the shield!
  // Phase 1 (4.6s .. 6.4s): FINAL ACT — Barrier shatters into cyan shards; Professor Chrono unleashes
  //                         her final Chrono Wiping Spell to purge the entire Sanctuary!
  // Phase 2 (6.4s .. 8.8s): WHITE BLAST — Blinding white nova engulfs the entire screen (peaks 6.9s..7.45s),
  //                         wiping out the horde & switching seamlessly to the Destroyed Sanctuary as white fades!
  // Phase 3 (7.2s+):        AFTERMATH OUTRO — Silent destroyed Sanctuary; Professor Chrono's shattered hourglass
  //                         lies broken on the cracked floor; Player Avatar pops out from the ruins & weeps for her!
  const isAftermathBackdrop = t >= 7.15;
  const phase: 'surrounded' | 'final_act' | 'white_blast' | 'aftermath' =
    t < 4.6 ? 'surrounded' : t < 6.4 ? 'final_act' : t < 8.6 ? 'white_blast' : 'aftermath';

  useEffect(() => {
    if (!sfxEnabled) return;
    if (t >= 4.6 && !audioFiredRef.current.shatter) {
      audioFiredRef.current.shatter = true;
      pixelSfx.playShieldBreak();
    }
    if (t >= 6.4 && !audioFiredRef.current.blast) {
      audioFiredRef.current.blast = true;
      pixelSfx.playCriticalSlash();
    }
  }, [t, sfxEnabled]);

  // Front-facing Final Boss attack animation behind Professor Chrono (punchy 6-frame cycle for Aion & Veydrak!)
  const bossAtkCycle = (t * 0.98) % 1;
  const frontAtkIdx = Math.min(5, Math.floor(bossAtkCycle * 6));
  const bossImpactHit = !isAftermathBackdrop && phase === 'surrounded' && (frontAtkIdx === 3 || frontAtkIdx === 4);
  const isVeydrak = tierCfg.boss.id === 'veydrak_sovereign';
  const bossBehindSprite =
    tierCfg.boss.id === 'aion_timekeeper'
      ? phase === 'surrounded'
        ? LABYRINTH_ASSETS.aionFrontAttack[frontAtkIdx]
        : LABYRINTH_ASSETS.aionFrontIdle[Math.floor(t * 4.5) % 4]
      : isVeydrak
        ? phase === 'surrounded'
          ? LABYRINTH_ASSETS.veydrakFrontAttack[frontAtkIdx]
          : LABYRINTH_ASSETS.veydrakFrontIdle[Math.floor(t * 5) % 4]
        : getAnimatedSprite(tierCfg.boss.id, tierCfg.boss.sprite, t, 'attack');
  const veydrakHoverY = isVeydrak ? -10 - Math.sin(t * 5.2) * 7 : 0;

  // Barrier damage progression (0 -> 1 across Phase 0) & shatter burst at 4.6s
  const barrierStress = Math.min(1, t / 4.5);
  const shatterAge = t >= 4.6 ? Math.min(1, (t - 4.6) / 0.85) : -1;

  // Final Act charge (4.6s .. 6.4s) & full-screen blinding WHITE WIPE (6.4s .. 8.8s)
  const finalCharge = phase === 'final_act' ? Math.min(1, (t - 4.6) / 1.8) : t >= 6.4 ? 1 : 0;
  let whiteBlastOpacity = 0;
  if (t >= 6.35 && t < 6.95) {
    whiteBlastOpacity = easeOutCubic((t - 6.35) / 0.6);
  } else if (t >= 6.95 && t < 7.45) {
    whiteBlastOpacity = 1;
  } else if (t >= 7.45 && t < 8.95) {
    whiteBlastOpacity = 1 - easeOutCubic((t - 7.45) / 1.5);
  }

  // Camera tremor (intense during barrier impacts & wiping spell charge, completely still in silent aftermath)
  const lightningOn = !isAftermathBackdrop && (t * 1.15) % 2.4 < 0.16;
  const shakeAmt = isAftermathBackdrop
    ? 0
    : phase === 'final_act'
      ? 2.2 + finalCharge * 4.5
      : bossImpactHit
        ? 4.6
        : lightningOn
          ? 2.2
          : 0;
  const shakeX = shakeAmt ? Math.sin(t * 105) * shakeAmt : 0;
  const shakeY = shakeAmt ? Math.cos(t * 120) * (shakeAmt * 0.65) : 0;

  // Aftermath Avatar emergence (pops out from left ruins at 8.3s -> walks to Chrono's shattered hourglass -> shocked -> kneels & weeps!)
  const avatarVisible = t >= 8.25;
  const avatarWalkT = Math.max(0, Math.min(1, (t - 8.25) / 2.25));
  const avatarLeftPct = 7 + (43.5 - 7) * easeOutCubic(avatarWalkT);
  const avatarArrived = avatarWalkT >= 1;
  const avatarShocked = avatarArrived && t < 11.25;
  const avatarWeeping = avatarArrived && t >= 11.25;

  const phaseDialogue =
    phase === 'surrounded'
      ? {
          speaker: 'PROFESSOR CHRONO · BARRIER CRITICAL',
          line: outOfAmmo
            ? `With the Chrono-Cannon dry, ${tierCfg.boss.name} and the ${tier} swarm have surrounded my shield from every side! My barrier... it can't hold much longer!`
            : `They've breached the Sanctuary! ${tierCfg.boss.name} is striking from behind while the swarm tears at my shield—hold on!`,
        }
      : phase === 'final_act' || phase === 'white_blast'
        ? {
            speaker: 'PROFESSOR CHRONO · FINAL ACT — CHRONO WIPE',
            line: 'My barrier is gone... Forgive me, Champion. break; // CHRONO NOVA — I will expend my last temporal core to wipe this horde from the Sanctuary!!',
          }
        : avatarWeeping
          ? {
              speaker: 'CHAMPION · SANCTUARY AFTERMATH',
              line: 'Professor Chrono... no... Only her shattered hourglass remains on the stones. I have to rewind this timeline and save the Sanctuary!',
            }
          : {
              speaker: 'CHRONO SANCTUARY · SILENT RUINS',
              line: 'As the blinding white blast fades, the monsters and the Final Boss are gone—leaving only the ruined Sanctuary and Professor Chrono’s broken hourglass on the floor...',
            };

  return (
    <div className="overflow-hidden rounded-sm border-2 border-rose-600/90 bg-[#14070c] shadow-[0_8px_0_#090205]">
      <div
        className="relative aspect-[1820/640] w-full overflow-hidden bg-[#12060a]"
        style={{ transform: `translate(${shakeX}px, ${shakeY}px)` }}
      >
        {/* Backdrop: Attacked Sanctuary (Phases 0-2) -> Seamlessly Replaced by Destroyed Sanctuary Aftermath once White Blast peaks! */}
        <img
          src={
            isAftermathBackdrop
              ? LABYRINTH_ASSETS.sanctuaryDestroyed
              : LABYRINTH_ASSETS.sanctuaryAttacked
          }
          alt={isAftermathBackdrop ? 'Destroyed Chrono Sanctuary Aftermath' : 'Chrono Sanctuary Overrun'}
          className="h-full w-full object-cover"
          style={{
            filter: isAftermathBackdrop
              ? 'brightness(0.9) contrast(1.06) saturate(0.88)'
              : lightningOn
                ? 'brightness(1.12) contrast(1.18) saturate(1.22)'
                : 'brightness(0.72) contrast(1.15) saturate(1.16)',
          }}
        />
        <div
          className={`pointer-events-none absolute inset-0 ${
            isAftermathBackdrop
              ? 'bg-gradient-to-t from-[#0d0c10]/85 via-transparent to-[#0d0c10]/35'
              : 'bg-gradient-to-t from-[#16050b] via-purple-950/20 to-rose-950/45'
          }`}
        />

        {/* ── PRE-BLAST SCENE: PROFESSOR CHRONO IN CENTER SURROUNDED BY 4 MONSTERS + BOSS BEHIND HER ── */}
        {!isAftermathBackdrop && (
          <>
            {/* Clean screen-blended storm lightning & falling fireball (ZERO boxy blight/explosion overlays!) */}
            {lightningOn && (
              <img
                src={LABYRINTH_ASSETS.vfxLightning}
                alt=""
                className="pointer-events-none absolute left-[18%] top-0 z-10 h-[66%] w-auto mix-blend-screen"
                style={FEATHER_TOP_MASK}
              />
            )}
            {(() => {
              const fp = (t * 0.68) % 1;
              return (
                <img
                  src={LABYRINTH_ASSETS.vfxFireball}
                  alt=""
                  className="pointer-events-none absolute z-10 h-14 w-auto mix-blend-screen"
                  style={{
                    left: `${86 - fp * 48}%`,
                    top: `${-6 + fp * 72}%`,
                    transform: 'translate(-50%, -50%) rotate(-30deg)',
                    opacity: fp < 0.85 ? 0.9 : (1 - fp) / 0.15,
                  }}
                />
              );
            })()}

            {/* FINAL BOSS DIRECTLY BEHIND PROFESSOR CHRONO (Center-Back, towering & hammering her barrier — Veydrak flies COLOSSAL!) */}
            <div
              className={`pointer-events-none absolute left-1/2 z-15 flex -translate-x-1/2 flex-col items-center justify-end ${
                isVeydrak ? 'bottom-[6%] h-[106%]' : 'bottom-[15%] h-[66%]'
              }`}
              style={{
                transform: `translateX(-50%) scale(${phase === 'final_act' ? 0.96 : 1})`,
                opacity: phase === 'final_act' ? Math.max(0.25, 1 - finalCharge * 0.6) : 1,
              }}
            >
              {/* Crimson-Cyan / Violet Boss Aura Halo behind the Boss */}
              <div
                className={`pointer-events-none absolute bottom-[16%] left-1/2 -translate-x-1/2 rounded-full mix-blend-screen blur-2xl ${
                  isVeydrak ? 'h-72 w-96' : 'h-44 w-44'
                }`}
                style={{
                  background: isVeydrak
                    ? 'radial-gradient(circle, rgba(168,85,247,0.62) 0%, rgba(56,189,248,0.44) 52%, transparent 76%)'
                    : 'radial-gradient(circle, rgba(56,189,248,0.45) 0%, rgba(244,63,94,0.48) 52%, transparent 76%)',
                }}
              />
              <img
                src={bossBehindSprite}
                alt={tierCfg.boss.name}
                className={`relative z-10 w-auto origin-bottom object-contain ${
                  isVeydrak ? 'h-full' : 'h-[92%]'
                }`}
                style={{
                  transform: `translateY(${(bossImpactHit ? 5 : 0) + veydrakHoverY}px) scale(${
                    isVeydrak ? (bossImpactHit ? 1.26 : 1.2) : bossImpactHit ? 1.04 : 1
                  })`,
                  filter: bossImpactHit
                    ? 'drop-shadow(0 0 24px rgba(56,189,248,0.95)) drop-shadow(0 10px 14px rgba(0,0,0,0.9)) brightness(1.12)'
                    : isVeydrak
                      ? 'drop-shadow(0 0 24px rgba(168,85,247,0.9)) drop-shadow(0 10px 14px rgba(0,0,0,0.9))'
                      : 'drop-shadow(0 0 18px rgba(244,63,94,0.75)) drop-shadow(0 10px 14px rgba(0,0,0,0.9))',
                }}
              />
              <div
                className="-mt-2 h-3.5 w-36 rounded-full bg-black/75 blur-[3px]"
                style={{ transform: `scale(${isVeydrak ? 0.85 : 1})` }}
              />
            </div>

            {/* 4 TIER MONSTERS CROWDED RIGHT AGAINST PROFESSOR CHRONO'S SHIELD (2 Left facing Right, 2 Right facing Left!) */}
            {tierCfg.enemies.slice(0, 4).map((enemy, idx) => {
              const combat = getEnemyCombatConfig(enemy.id);
              const isLeftSide = idx < 2;
              // Tightly surrounding Professor Chrono's center barrier (50%) so every monster actively strikes her dome!
              const baseLefts = [33.5, 40.5, 59.5, 66.5];
              const baseBottoms = [7.5, 11.5, 11.5, 7.5];
              const surge = (t * (0.82 + idx * 0.08) + idx * 0.24) % 1;
              const isAttacking = phase === 'surrounded' && surge > 0.28;
              const sprite = getAnimatedSprite(
                enemy.id,
                enemy.sprite,
                t + idx * 0.3,
                isAttacking ? 'attack' : 'move'
              );
              const lungeInward = isAttacking ? (isLeftSide ? 14 : -14) : 0;
              const pushBack = phase === 'final_act' ? (isLeftSide ? -22 * finalCharge : 22 * finalCharge) : 0;
              const isFlying = combat.locomotion === 'fly';
              const isFloating = combat.locomotion === 'float';
              const yBob = isFlying
                ? -14 - Math.sin(t * 9.5 + idx) * 5
                : isFloating
                  ? -8 - Math.sin(t * 5.2 + idx) * 3.5
                  : 0;
              const strideScaleY = !isFlying && !isFloating ? 1 + Math.abs(Math.sin(t * 7.5 + idx)) * 0.035 : 1;
              // Regular enemy sprites natively face LEFT -> flip Left-side monsters horizontally to face RIGHT toward Chrono!
              const flipX = isLeftSide ? -1 : 1;

              return (
                <div
                  key={enemy.id}
                  className={`pointer-events-none absolute flex flex-col items-center ${
                    idx === 1 || idx === 2 ? 'z-28' : 'z-22'
                  }`}
                  style={{
                    left: `${baseLefts[idx]}%`,
                    bottom: `${baseBottoms[idx]}%`,
                    transform: `translateX(calc(-50% + ${lungeInward + pushBack}px))`,
                    opacity: phase === 'final_act' ? Math.max(0.2, 1 - finalCharge * 0.7) : 1,
                  }}
                >
                  <div className="absolute -bottom-0.5 left-1/2 h-2.5 w-14 -translate-x-1/2 rounded-full bg-black/70 blur-[2px]" />
                  <img
                    src={sprite}
                    alt={enemy.name}
                    className="relative z-10 h-18 sm:h-22 md:h-24 w-auto origin-bottom drop-shadow-[0_6px_12px_rgba(0,0,0,0.92)]"
                    style={{
                      transform: `translateY(${yBob}px) scaleX(${flipX}) scaleY(${strideScaleY})`,
                    }}
                  />
                </div>
              );
            })}

            {/* Screen-blended Barrier Strike Sparks flashing right on the left & right rim of Professor Chrono's shield */}
            {phase === 'surrounded' && (
              <>
                <img
                  src={LABYRINTH_ASSETS.vfxImpact}
                  alt=""
                  className="pointer-events-none absolute bottom-[14%] left-[44.5%] z-32 h-14 w-auto -translate-x-1/2 mix-blend-screen"
                  style={{
                    opacity: (t * 2.1) % 1 < 0.35 ? 0.88 : 0,
                    transform: `translateX(-50%) scale(${0.75 + ((t * 2.1) % 0.35)})`,
                  }}
                />
                <img
                  src={LABYRINTH_ASSETS.vfxImpact}
                  alt=""
                  className="pointer-events-none absolute bottom-[15%] left-[55.5%] z-32 h-14 w-auto -translate-x-1/2 mix-blend-screen"
                  style={{
                    opacity: ((t + 0.45) * 2.1) % 1 < 0.35 ? 0.88 : 0,
                    transform: `translateX(-50%) scale(${0.75 + (((t + 0.45) * 2.1) % 0.35)})`,
                  }}
                />
              </>
            )}

            {/* PROFESSOR CHRONO IN THE MIDDLE: Holding Cracking Shield -> Shatters -> Casts Blinding Chrono Wipe! */}
            <div
              className="pointer-events-none absolute bottom-[6%] left-1/2 z-25 flex -translate-x-1/2 flex-col items-center"
              style={{
                transform: `translateX(calc(-50% + ${bossImpactHit ? Math.sin(t * 75) * 2.5 : 0}px))`,
              }}
            >
              {/* Grounded contact shadow aligned directly under her kneeling robe/boots */}
              <div
                className="absolute -bottom-0.5 h-3 w-28 -translate-x-1/2 rounded-full bg-black/80 blur-[3px]"
                style={{ left: phase === 'surrounded' ? '43%' : '50%' }}
              />

              {/* Animated SVG Barrier Crack Overlay aligned precisely to her cyan shield dome */}
              {phase === 'surrounded' && (
                <svg
                  viewBox="0 0 180 180"
                  className="pointer-events-none absolute left-[41%] top-[54%] z-30 h-32 w-32 sm:h-40 sm:w-40 -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
                  style={{ opacity: 0.32 + barrierStress * 0.65 }}
                >
                  <circle
                    cx="90"
                    cy="92"
                    r="68"
                    fill="none"
                    stroke={bossImpactHit ? '#f43f5e' : '#67e8f9'}
                    strokeWidth={bossImpactHit ? '2.5' : '1.4'}
                    strokeDasharray="12 6 4 6"
                  />
                  {/* Spreading glass fracture cracks across her dome */}
                  <path
                    d="M90 26 L83 52 L95 70 L80 94"
                    fill="none"
                    stroke="#e0f2fe"
                    strokeWidth="2"
                    opacity={barrierStress > 0.15 ? 0.92 : 0}
                  />
                  <path
                    d="M36 74 L58 84 L52 108 L70 124"
                    fill="none"
                    stroke="#7dd3fc"
                    strokeWidth="1.8"
                    opacity={barrierStress > 0.4 ? 0.92 : 0}
                  />
                  <path
                    d="M142 70 L118 82 L126 106 L106 120"
                    fill="none"
                    stroke="#f472b6"
                    strokeWidth="1.8"
                    opacity={barrierStress > 0.65 ? 0.92 : 0}
                  />
                </svg>
              )}

              {/* Shattering Barrier Shards bursting outward directly from her dome center at t = 4.6s */}
              {shatterAge >= 0 && shatterAge < 1 && (
                <div className="pointer-events-none absolute left-[41%] top-[54%] z-30">
                  {DEFEAT_BARRIER_SHARDS.map((sh) => {
                    const sx = Math.cos(sh.angle) * sh.dist * easeOutCubic(shatterAge);
                    const sy = Math.sin(sh.angle) * sh.dist * easeOutCubic(shatterAge) + shatterAge * 24;
                    return (
                      <span
                        key={`shard-${sh.id}`}
                        className="absolute block bg-cyan-200 mix-blend-screen"
                        style={{
                          width: `${sh.size}px`,
                          height: `${sh.size * 0.55}px`,
                          clipPath: 'polygon(50% 0%, 100% 55%, 35% 100%, 0% 45%)',
                          transform: `translate(${sx}px, ${sy}px) rotate(${sh.rot + shatterAge * 240}deg)`,
                          opacity: Math.max(0, 1 - shatterAge),
                          boxShadow: '0 0 8px #67e8f9',
                        }}
                      />
                    );
                  })}
                </div>
              )}

              {/* Final Act: Aligned White-Cyan Chrono Wipe Spell Sphere, Ground Sigil & Spiraling Motes */}
              {phase !== 'surrounded' && (
                <>
                  {/* Ground casting sigil planted under her feet */}
                  <div
                    className="pointer-events-none absolute -bottom-1 left-[48%] z-10 h-6 w-36 -translate-x-1/2 rounded-full border border-cyan-200/80 mix-blend-screen"
                    style={{
                      transform: `translateX(-50%) scale(${0.85 + finalCharge * 0.45})`,
                      boxShadow: '0 0 18px rgba(103,232,249,0.75), inset 0 0 12px rgba(255,255,255,0.65)',
                    }}
                  />
                  {/* Radiant white-cyan core sphere aligned directly over Professor Chrono's casting hands/chest */}
                  <div
                    className="pointer-events-none absolute left-[48%] top-[46%] z-20 -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen blur-xl"
                    style={{
                      width: `${96 + finalCharge * 250}px`,
                      height: `${96 + finalCharge * 250}px`,
                      background:
                        'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(186,230,253,0.82) 40%, rgba(56,189,248,0.35) 68%, transparent 100%)',
                      opacity: 0.72 + finalCharge * 0.28,
                    }}
                  />
                  {/* Expanding crisp arcane shock-ring centered on her */}
                  <div
                    className="pointer-events-none absolute left-[48%] top-[46%] z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/85 mix-blend-screen"
                    style={{
                      width: `${76 + finalCharge * 310}px`,
                      height: `${76 + finalCharge * 310}px`,
                      opacity: Math.max(0.18, 1 - finalCharge * 0.45),
                      boxShadow: '0 0 24px rgba(255,255,255,0.9)',
                    }}
                  />
                  {/* Fine glowing temporal particles spiraling inward into her wiping spell */}
                  <div className="pointer-events-none absolute left-[48%] top-[46%] z-30">
                    {DEFEAT_FINAL_ACT_MOTES.map((m) => {
                      const a = m.angle + t * m.speed * 2.2;
                      const r = m.radius * (1 - finalCharge * 0.65);
                      return (
                        <span
                          key={`final-mote-${m.id}`}
                          className="absolute rounded-full mix-blend-screen"
                          style={{
                            width: `${m.size}px`,
                            height: `${m.size}px`,
                            backgroundColor: m.color,
                            boxShadow: `0 0 ${m.size * 2.6}px ${m.color}`,
                            transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px)`,
                            opacity: 0.85,
                          }}
                        />
                      );
                    })}
                  </div>
                </>
              )}

              <img
                src={
                  phase === 'surrounded'
                    ? LABYRINTH_ASSETS.defeatMasterOverwhelmed
                    : LABYRINTH_ASSETS.victoryChronoCast
                }
                alt="Professor Chrono"
                className="relative z-25 h-32 sm:h-40 md:h-44 w-auto origin-bottom"
                style={{
                  transform: `scaleY(${1 + Math.sin(t * 2.8) * 0.01})`,
                  filter:
                    phase === 'surrounded'
                      ? 'drop-shadow(0 6px 14px rgba(0,0,0,0.9))'
                      : 'drop-shadow(0 0 20px rgba(255,255,255,0.9)) brightness(1.18)',
                }}
              />
            </div>

            {/* Final Act Spell Incantation Pill */}
            {phase === 'final_act' && (
              <div className="pointer-events-none absolute left-1/2 top-[15%] z-35 -translate-x-1/2 rounded-sm border border-white/85 bg-[#071824]/90 px-4 py-1.5 text-center shadow-[0_0_28px_rgba(255,255,255,0.75)]">
                <div className="text-[9px] font-black uppercase tracking-[0.24em] text-cyan-200">
                  FINAL ACT · CHRONO WIPING SPELL
                </div>
                <div className="mt-0.5 font-mono text-xs font-black text-white">
                  break; // CHRONO_NOVA_PURGE_ALL()
                </div>
              </div>
            )}
          </>
        )}

        {/* ── POST-BLAST OUTRO: DESTROYED SANCTUARY, SHATTERED HOURGLASS ON FLOOR & WEEPING AVATAR ── */}
        {isAftermathBackdrop && (
          <>
            {/* Quiet drifting ash & dying embers across the ruined Sanctuary */}
            <div className="pointer-events-none absolute inset-0 z-15 overflow-hidden">
              {DEFEAT_ASH_MOTES.map((m) => {
                const cyc = (t * m.speed + m.yOffset) % 1;
                const topPct = cyc * 95;
                const sway = Math.sin(t * 1.4 + m.phase) * m.swayAmp;
                return (
                  <span
                    key={`ash-${m.id}`}
                    className="absolute rounded-full"
                    style={{
                      left: `${m.xPct}%`,
                      top: `${topPct}%`,
                      width: `${m.size}px`,
                      height: `${m.size}px`,
                      backgroundColor: m.isEmber ? '#fb923c' : '#cbd5e1',
                      opacity: Math.sin(cyc * Math.PI) * (m.isEmber ? 0.7 : 0.45),
                      transform: `translateX(${sway}px)`,
                      boxShadow: m.isEmber ? '0 0 6px #fb923c' : undefined,
                    }}
                  />
                );
              })}
            </div>

            {/* Professor Chrono's BROKEN / SHATTERED Chrono-Hourglass lying tilted on the cracked courtyard floor */}
            <div className="pointer-events-none absolute bottom-[6.5%] left-[53%] z-20 flex -translate-x-1/2 flex-col items-center">
              <div className="absolute -bottom-1 left-1/2 h-3.5 w-24 -translate-x-1/2 rounded-full bg-black/80 blur-[3px]" />
              {/* Faint dying temporal spark flickering weakly from the shattered glass */}
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen blur-md"
                style={{
                  background:
                    'radial-gradient(circle, rgba(103,232,249,0.5) 0%, transparent 72%)',
                  opacity: 0.25 + Math.abs(Math.sin(t * 3.8)) * 0.4,
                }}
              />
              <div className="relative">
                <img
                  src={LABYRINTH_ASSETS.relic}
                  alt="Professor Chrono's Shattered Hourglass"
                  className="h-14 sm:h-16 md:h-18 w-auto"
                  style={{
                    transform: 'rotate(66deg)',
                    filter: 'brightness(0.62) saturate(0.45) contrast(1.15) drop-shadow(0 4px 6px rgba(0,0,0,0.9))',
                  }}
                />
                {/* Crisp dark fracture cracks & scattered glass shards around the broken hourglass */}
                <svg
                  viewBox="0 0 80 60"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <path
                    d="M28 18 L40 30 L34 42 M40 30 L56 26 M44 33 L52 46"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="2.2"
                  />
                  <polygon points="14,48 20,45 18,52" fill="#94a3b8" opacity="0.85" />
                  <polygon points="62,44 69,48 63,51" fill="#67e8f9" opacity="0.7" />
                  <polygon points="50,52 55,55 48,56" fill="#cbd5e1" opacity="0.8" />
                </svg>
              </div>
            </div>

            {/* PLAYER AVATAR pops out from the ruined left archway, walks to Chrono's shattered hourglass, & KNEELS WEEPING solidly on the ground! */}
            {avatarVisible && (
              <div
                className="pointer-events-none absolute bottom-[5.5%] z-25 flex flex-col items-center"
                style={{
                  left: `${avatarLeftPct}%`,
                  transform: 'translateX(-50%)',
                }}
              >
                {/* Heartfelt Sorrow Callout tucked cleanly above the Avatar's head */}
                {avatarShocked && (
                  <div className="-mb-11 z-30 whitespace-nowrap rounded-sm border border-slate-400/80 bg-[#0d111a]/92 px-2.5 py-0.5 text-[10px] font-black text-slate-100 shadow-lg">
                    Professor Chrono...?!
                  </div>
                )}
                {avatarWeeping && (
                  <div className="-mb-16 z-30 whitespace-nowrap rounded-sm border border-sky-400/70 bg-[#0b1322]/92 px-2.5 py-0.5 text-[10px] font-bold italic text-sky-200 shadow-lg">
                    *sobbing* ...I&apos;m so sorry, Professor Chrono...
                  </div>
                )}

                <div className="relative flex flex-col items-center">
                  <div className="absolute bottom-0.5 left-1/2 h-3 w-24 -translate-x-1/2 rounded-full bg-black/75 blur-[2.5px]" />

                  <BattlePixelHero
                    config={characterConfig}
                    pose={!avatarArrived ? 'walk' : avatarShocked ? 'shocked' : 'kneel_weep'}
                    facing={1}
                    hasSword={false}
                    scale={3.15}
                    className="relative z-10"
                  />
                </div>
              </div>
            )}
          </>
        )}

        {/* FULL-SCREEN BLINDING WHITE WIPING-SPELL BLAST OVERLAY */}
        {whiteBlastOpacity > 0.005 && (
          <div
            className="pointer-events-none absolute inset-0 z-50 bg-white"
            style={{ opacity: whiteBlastOpacity }}
          />
        )}

        {/* Top Alert Pill */}
        <div className="absolute inset-x-3 top-3 z-40 flex items-center justify-between">
          <span
            className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
              isAftermathBackdrop
                ? 'border-slate-500/80 bg-[#0d1017]/90 text-slate-200'
                : 'border-rose-500 bg-rose-950/90 text-rose-200'
            }`}
          >
            <ShieldAlert size={12} />{' '}
            {isAftermathBackdrop
              ? 'CHRONO SANCTUARY · DESTROYED AFTERMATH'
              : phase === 'final_act' || phase === 'white_blast'
                ? 'PROFESSOR CHRONO · FINAL WIPING SPELL'
                : outOfAmmo
                  ? 'AMMO DEPLETED · BARRIER SURROUNDED'
                  : reason === 'timeout'
                    ? 'TIME EXPIRED · BARRIER SURROUNDED'
                    : `SANCTUARY BREACHED · ${tier.toUpperCase()} SWARM`}
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t-2 border-rose-800/80 bg-[#18070e] px-4 py-3.5">
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-black uppercase tracking-widest text-rose-400">
            {phaseDialogue.speaker}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-rose-100">
            &ldquo;{phaseDialogue.line}&rdquo;
          </p>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            onClick={onExit}
            className="rounded-sm border border-slate-600 bg-slate-900 px-3.5 py-2 text-xs font-black uppercase text-slate-200 hover:border-slate-400 transition"
          >
            Return to Hub
          </button>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition shadow-[0_3px_0_#78350f]"
          >
            <RotateCcw size={14} /> Rewind &amp; Retry
          </button>
        </div>
      </div>
    </div>
  );
}
