'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Flame,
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
import { CannonOperatorAvatar } from '@/components/game/CannonOperatorAvatar';
import {
  LABYRINTH_ASSETS,
  LABYRINTH_TIERS,
} from '@/lib/game-engine/looping-labyrinth-bank';
import { getEnemyCombatConfig } from '@/lib/game-engine/labyrinth-combat-config';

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

// ── 1. INTRO CUTSCENE: 4 CINEMATIC BEATS (SIEGE · CANNON · VANGUARD · EPIC BOSS) ──

export function LoopingLabyrinthIntroCutscene({
  tier,
  characterConfig,
  onStartBattle,
}: {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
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
      tag: `${tierCfg.atmosphereName.toUpperCase()} · ENEMY VANGUARD`,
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

  // Beat 1: Live repeating Chrono-Cannon cycle:
  // 0.00..0.52 = Hero actively WINDING/CRANKING the cannon (blue coil charge builds)
  // 0.52..0.68 = FIRING + recoil + muzzle flash
  // 0.52..0.92 = Chrono-Bolt streaks across Sanctuary into the Rift Portal
  // 0.85..1.00 = Impact burst on the Rift Portal
  const demoCycle = (t * 0.52) % 1;
  const isWinding = beat === 1 && demoCycle < 0.52;
  const chargePct = isWinding ? demoCycle / 0.52 : demoCycle < 0.68 ? 1 : 0;
  const demoCannonRecoil = beat === 1 && demoCycle >= 0.52 && demoCycle < 0.68;
  const demoBoltActive = beat === 1 && demoCycle >= 0.52 && demoCycle < 0.88;
  const demoBoltT = demoBoltActive ? (demoCycle - 0.52) / 0.36 : 0;
  const demoBoltX = 48 + demoBoltT * 36;
  const demoBoltY = 67 - Math.sin(Math.PI * demoBoltT) * 10;
  const demoImpactT = beat === 1 && demoCycle >= 0.84 ? (demoCycle - 0.84) / 0.16 : -1;

  return (
    <div className="overflow-hidden rounded-sm border-2 border-amber-500/80 bg-[#090d18] shadow-[0_8px_0_#04070e]">
      {/* Ultrawide 60 FPS Animated Cinematic Stage */}
      <div
        className="relative aspect-[1820/640] w-full overflow-hidden bg-[#0b101d]"
        style={{
          transform: `translate(${shakeX}px, ${shakeY}px)`,
        }}
      >
        {/* Backdrop: Sanctuary Attacked (Beat 0-1) -> Tier Map (Beat 2-3) */}
        <img
          src={beat >= 2 ? tierCfg.bgActive : LABYRINTH_ASSETS.sanctuaryAttacked}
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

        {/* Beat 0: Grounded Master Chrono + Seamless Towering Chrono-Rift Vortex */}
        {beat === 0 && (
          <>
            {/* Master Chrono with grounded floor shadow & warm firelight rim */}
            <div
              className="absolute bottom-[9%] left-[12%] z-30 flex flex-col items-center"
              style={{ transform: `translateY(${Math.sin(t * 3.0) * -2}px)` }}
            >
              <img
                src={LABYRINTH_ASSETS.masterChrono}
                alt="Master Chrono"
                className="h-32 sm:h-40 md:h-48 w-auto"
                style={{
                  filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.85)) brightness(0.96) contrast(1.06)',
                }}
              />
              <div className="-mt-2.5 h-3.5 w-24 rounded-full bg-black/70 blur-[3px]" />
            </div>

            {/* Towering Rift Vortex — feathered top so it merges into storm sky with ZERO cut edge! */}
            <div className="pointer-events-none absolute bottom-[8%] right-[10%] z-20 flex flex-col items-center">
              <div
                className="absolute bottom-0 h-10 w-44 rounded-full bg-purple-600/45 blur-md"
                style={{ transform: `scale(${0.92 + Math.sin(t * 5) * 0.1})` }}
              />
              <img
                src={LABYRINTH_ASSETS.vfxPortalSurge}
                alt="Chrono-Rift Surge"
                className="h-44 sm:h-56 md:h-68 w-auto mix-blend-screen"
                style={{
                  ...FEATHER_TOP_MASK,
                  transform: `scale(${0.96 + Math.sin(t * 4.8) * 0.05})`,
                  transformOrigin: 'bottom center',
                  filter: 'drop-shadow(0 0 24px rgba(168,85,247,0.9))',
                }}
              />
            </div>
          </>
        )}

        {/* Beat 1: Master Chrono + HERO DIRECTLY BEHIND & WINDING THE CHRONO-CANNON */}
        {beat === 1 && (
          <>
            {/* Master Chrono standing left */}
            <div
              className="absolute bottom-[9%] left-[7%] z-30 flex flex-col items-center"
              style={{ transform: `translateY(${Math.sin(t * 3) * -2}px)` }}
            >
              <img
                src={LABYRINTH_ASSETS.masterChrono}
                alt="Master Chrono"
                className="h-32 sm:h-40 md:h-44 w-auto"
                style={{ filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.85))' }}
              />
              <div className="-mt-2 h-3 w-22 rounded-full bg-black/70 blur-[3px]" />
            </div>

            {/* Unified Cannon Crew Station: Hero hands literally ON the cannon's rear crank! */}
            <div className="absolute bottom-[9%] left-[33%] z-30 flex items-end">
              {/* Shared floor shadow spanning both Hero boots & Cannon wheels */}
              <div
                className="pointer-events-none absolute -bottom-1.5 left-2 right-1 h-4 rounded-full bg-black/75 blur-[3px]"
                aria-hidden="true"
              />

              {/* Hero Operator tucked directly behind the cannon breech, actively winding! */}
              <div
                className="relative z-30 -mr-5 sm:-mr-6 mb-0.5 origin-bottom transition-transform duration-100"
                style={{
                  transform: `translateX(${demoCannonRecoil ? -5 : isWinding ? 2 : 0}px)`,
                }}
              >
                <CannonOperatorAvatar
                  config={characterConfig}
                  state={demoCannonRecoil ? 'firing' : 'operating'}
                  className="h-24 sm:h-28 md:h-32 w-auto"
                />
              </div>

              {/* Chrono-Cannon with live winding charge glow + recoil */}
              <div
                className="relative z-20 flex items-end"
                style={{
                  transform: `translateX(${demoCannonRecoil ? -7 : 0}px) rotate(${
                    demoCannonRecoil ? -5 : isWinding ? Math.sin(t * 24) * 0.8 : 0
                  }deg)`,
                  transformOrigin: 'bottom center',
                }}
              >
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
                <img
                  src={demoCannonRecoil ? LABYRINTH_ASSETS.cannonFire : LABYRINTH_ASSETS.cannonIdle}
                  alt="Chrono-Cannon"
                  className="h-24 sm:h-32 md:h-36 w-auto"
                  style={{
                    filter: `drop-shadow(0 0 ${12 + chargePct * 16}px rgba(56,189,248,${
                      0.45 + chargePct * 0.5
                    }))`,
                  }}
                />
              </div>
            </div>

            {/* Real Flying Screen-Blended Chrono-Bolt streaking from muzzle into the Rift Portal */}
            {demoBoltActive && (
              <img
                src={LABYRINTH_ASSETS.vfxBolt}
                alt=""
                className="pointer-events-none absolute z-30 h-10 sm:h-12 w-auto mix-blend-screen"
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
                className="pointer-events-none absolute right-[13%] top-[56%] z-30 h-24 w-auto mix-blend-screen"
                style={{
                  opacity: Math.max(0, 1 - demoImpactT),
                  transform: `scale(${0.8 + demoImpactT * 0.8})`,
                }}
              />
            )}

            {/* Grounded Rift Portal on the Right */}
            <div className="absolute bottom-[9%] right-[9%] z-20 flex flex-col items-center">
              <img
                src={LABYRINTH_ASSETS.portal}
                alt="Chrono-Rift Portal"
                className="h-36 sm:h-44 md:h-48 w-auto"
                style={{
                  transform: `scale(${0.96 + Math.sin(t * 4.5) * 0.04})`,
                  filter: 'drop-shadow(0 0 22px rgba(192,132,252,0.85))',
                }}
              />
              <div className="-mt-2 h-3.5 w-28 rounded-full bg-purple-950/80 blur-[3px]" />
            </div>
          </>
        )}

        {/* Beat 2: SMOOTH STAGED ENEMY VANGUARD ENTRANCE (Emerge from Rift -> March In -> Showcase Attacks!) */}
        {beat === 2 && (
          <>
            {/* Active Rift Portal on the far right that monsters visibly emerge from */}
            <div className="pointer-events-none absolute bottom-[12%] right-[2%] z-10 flex flex-col items-center opacity-85">
              <img
                src={LABYRINTH_ASSETS.portal}
                alt=""
                className="h-32 sm:h-40 w-auto mix-blend-screen"
                style={{
                  transform: `scale(${0.92 + Math.sin(beatT * 4.5) * 0.06})`,
                  filter: 'drop-shadow(0 0 20px rgba(168,85,247,0.85))',
                }}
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
              const targetLeftPct = 15 + idx * 20;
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
              const bobY = isFlying
                ? -14 - Math.sin(beatT * 7.5 + idx) * 5.5
                : isFloating
                  ? -8 - Math.sin(beatT * 4.2 + idx) * 3.5
                  : !hasArrived
                    ? Math.abs(Math.sin(beatT * 8.5 + idx)) * -3
                    : Math.sin(beatT * 2.6 + idx) * -1.2;
              const attackLungeX = isAttackShowcase ? -7 : 0;
              const labelOpacity = hasArrived ? Math.min(1, (rawTravel - 1) * 3 + 0.15) : 0;

              if (!hasSpawned) return null;

              return (
                <div
                  key={enemy.id}
                  className="absolute bottom-[12%] z-20 flex flex-col items-center"
                  style={{
                    left: `${currentLeftPct}%`,
                    transform: 'translateX(-50%)',
                    opacity: Math.min(1, rawTravel * 3.5),
                  }}
                >
                  <div className="relative flex flex-col items-center">
                    <img
                      src={sprite}
                      alt={enemy.name}
                      className="h-20 sm:h-24 md:h-28 w-auto drop-shadow-[0_6px_12px_rgba(0,0,0,0.9)]"
                      style={{
                        transform: `translate(${attackLungeX}px, ${bobY}px) scale(${
                          isAttackShowcase ? 1.06 : 1
                        })`,
                        transition: 'transform 120ms ease-out',
                      }}
                    />
                    <div
                      className="mt-0.5 h-2.5 w-16 rounded-full bg-black/65 blur-[2px]"
                      style={{
                        transform: `scale(${isFlying ? 0.72 : isFloating ? 0.85 : 1})`,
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

          // Smooth breathing & poise for idle, subtle lift on windup, forward thrust on smash
          const idleBreathScaleY = bossAnimMode === 'idle' ? 1 + Math.sin(beatT * 2.3) * 0.022 : 1;
          const idleBreathScaleX = bossAnimMode === 'idle' ? 1 - Math.sin(beatT * 2.3) * 0.012 : 1;
          const bossOffsetX = bossInWindup ? 8 : bossInSmash ? -16 : 0;
          const bossOffsetY = !bossArrived
            ? Math.abs(Math.sin(beatT * 4.5)) * -4.5
            : bossInWindup
              ? -5
              : 0;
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
      <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-slate-700 bg-[#0d1424] px-4 py-3.5">
        <div className="max-w-3xl">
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

        <div className="flex items-center gap-2">
          <div className="mr-2 flex items-center gap-1.5">
            {[0, 1, 2, 3].map((idx) => (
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

          {beat < 3 ? (
            <button
              type="button"
              onClick={() => setBeat((b) => (b + 1) as 0 | 1 | 2 | 3)}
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

// ── 2. VICTORY CUTSCENE: REAL TIME-REWIND SWEEP & SANCTUARY RESTORATION ──────

export function LoopingLabyrinthVictoryCutscene({
  tier,
  onContinue,
}: {
  tier: GameDifficultyTier;
  onContinue: () => void;
}) {
  const t = useCutsceneClock();
  const tierCfg = LABYRINTH_TIERS[tier];

  // 0.45s cast windup -> 3.6s smooth time-reversal sweep across the Sanctuary
  const rewindPct = Math.max(0, Math.min(100, ((t - 0.45) / 3.6) * 100));
  const isRestored = rewindPct >= 99;
  const relicDropY = isRestored ? Math.min(20, -15 + (t - 4.05) * 45) : -30;

  return (
    <div className="overflow-hidden rounded-sm border-2 border-emerald-400/90 bg-[#071512] shadow-[0_8px_0_#030b09]">
      <div className="relative aspect-[1820/640] w-full overflow-hidden bg-[#0a1518]">
        {/* Base Layer: Attacked Chrono Sanctuary */}
        <img
          src={LABYRINTH_ASSETS.sanctuaryAttacked}
          alt="Chrono Sanctuary Under Attack"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Residual fire embers (screen-blended) vanish as the reversal wave passes */}
        {!isRestored && (
          <img
            src={LABYRINTH_ASSETS.vfxEmbers}
            alt=""
            className="pointer-events-none absolute right-[12%] z-10 h-36 w-auto mix-blend-screen"
            style={{
              bottom: `${((t * 24) % 35)}%`,
              opacity: Math.max(0, 1 - rewindPct / 95),
            }}
          />
        )}

        {/* Rewind Reveal Layer: Pixel-Locked Restored Chrono Sanctuary sweeping left -> right */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            clipPath: `inset(0 ${Math.max(0, 100 - rewindPct)}% 0 0)`,
          }}
        >
          <img
            src={LABYRINTH_ASSETS.sanctuaryRestored}
            alt="Chrono Sanctuary Restored"
            className="h-full w-full object-cover"
          />
        </div>

        {/* Glowing Screen-Blended Reversal Wave Front riding the wipe edge */}
        {rewindPct > 1 && rewindPct < 99.5 && (
          <div
            className="pointer-events-none absolute inset-y-0 z-20 flex items-center"
            style={{ left: `${rewindPct}%`, transform: 'translateX(-50%)' }}
          >
            <div className="h-full w-2 bg-gradient-to-b from-cyan-200 via-amber-200 to-emerald-300 shadow-[0_0_32px_12px_rgba(56,189,248,0.9)]" />
            <img
              src={LABYRINTH_ASSETS.victoryReversalWave}
              alt=""
              className="absolute -left-24 h-52 w-auto max-w-none mix-blend-screen"
              style={{ transform: `scale(${0.95 + Math.sin(t * 10) * 0.08})` }}
            />
            <img
              src={LABYRINTH_ASSETS.victoryRestoration}
              alt=""
              className="absolute -left-16 bottom-[12%] h-36 w-auto max-w-none mix-blend-screen opacity-90"
            />
          </div>
        )}

        {/* Master Chrono Levitating & Casting Time-Reversal Spell */}
        <div
          className="absolute bottom-[8%] left-[7%] z-30 flex flex-col items-center"
          style={{ transform: `translateY(${Math.sin(t * 3.5) * -5}px)` }}
        >
          <img
            src={LABYRINTH_ASSETS.victoryChronoCast}
            alt="Master Chrono Casting Time Reversal"
            className="h-36 sm:h-44 w-auto drop-shadow-[0_0_24px_rgba(56,189,248,0.95)]"
          />
          <div className="mt-1 h-2.5 w-20 rounded-full bg-cyan-400/45 blur-[3px]" />
        </div>

        {/* Radiant Chrono Relic descending gently + screen-blended Purify Sparkles */}
        {isRestored && (
          <>
            {[0, 1, 2].map((i) => {
              const sp = (t * 0.42 + i * 0.33) % 1;
              return (
                <img
                  key={`sparkle-${i}`}
                  src={LABYRINTH_ASSETS.vfxPurify}
                  alt=""
                  className="pointer-events-none absolute z-20 h-32 w-auto mix-blend-screen"
                  style={{
                    left: `${28 + i * 22}%`,
                    bottom: `${10 + sp * 45}%`,
                    opacity: Math.sin(sp * Math.PI) * 0.9,
                  }}
                />
              );
            })}
            <img
              src={LABYRINTH_ASSETS.relic}
              alt="Purified Chrono Relic"
              className="absolute left-1/2 z-30 h-28 w-auto drop-shadow-[0_0_28px_rgba(250,204,21,0.95)]"
              style={{
                top: `${relicDropY + Math.sin(t * 3.2) * 2}%`,
                transform: 'translateX(-50%)',
              }}
            />
          </>
        )}

        {/* Top Banner */}
        <div className="absolute inset-x-3 top-3 z-30 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-cyan-400/80 bg-[#061820]/90 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-cyan-200">
            <Sparkles size={12} />{' '}
            {isRestored
              ? 'CHRONO SANCTUARY RESTORED · TIMELINE PURIFIED'
              : `REVERSING TIMELINE... ${Math.round(rewindPct)}%`}
          </span>
          <span className="rounded-sm border border-amber-400/70 bg-amber-950/90 px-2.5 py-1 text-[10px] font-black uppercase text-amber-200">
            {tierCfg.boss.name} VANQUISHED
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-emerald-700/70 bg-[#071a16] px-4 py-3.5">
        <div className="max-w-3xl">
          <div className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
            MASTER CHRONO · CHRONO REVERSAL COMPLETE
          </div>
          <p className="mt-1 text-xs sm:text-sm text-emerald-50">
            &ldquo;With {tierCfg.boss.name} defeated and the infinite loop broken, I rewind the Chrono Sanctuary back to its peaceful dawn—as if the siege never happened!&rdquo;
          </p>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition shadow-[0_3px_0_#78350f]"
        >
          <Trophy size={14} /> Claim Victory Rewards
        </button>
      </div>
    </div>
  );
}

// ── 3. DEFEAT CUTSCENE: LIVE SWARM MARCHING & MASSIVE BOSS SMASHING SANCTUARY ──

export function LoopingLabyrinthDefeatCutscene({
  tier,
  reason,
  outOfAmmo = false,
  onRetry,
  onExit,
}: {
  tier: GameDifficultyTier;
  reason: 'hearts' | 'timeout' | 'anticheat';
  outOfAmmo?: boolean;
  onRetry: () => void;
  onExit: () => void;
}) {
  const t = useCutsceneClock();
  const tierCfg = LABYRINTH_TIERS[tier];

  // Boss smash cycle (windup 0..0.48 -> smash impact 0.48..1.0)
  const bossCycle = (t * 0.85) % 1;
  const bossSmashHit = bossCycle >= 0.48 && bossCycle < 0.72;
  const smashAge = bossSmashHit ? (bossCycle - 0.48) / 0.24 : -1;

  // Lightning + boss slam camera shake
  const lightningOn = (t * 1.15) % 2.3 < 0.18;
  const shakeAmt = bossSmashHit ? 5.5 * (1 - smashAge) : lightningOn ? 3.0 : 0;
  const shakeX = shakeAmt ? Math.sin(t * 105) * shakeAmt : 0;
  const shakeY = shakeAmt ? Math.cos(t * 120) * (shakeAmt * 0.65) : 0;

  const blightScale = 0.88 + Math.min(0.35, t * 0.06) + Math.sin(t * 2) * 0.04;

  return (
    <div className="overflow-hidden rounded-sm border-2 border-rose-600/90 bg-[#14070c] shadow-[0_8px_0_#090205]">
      <div
        className="relative aspect-[1820/640] w-full overflow-hidden bg-[#12060a]"
        style={{ transform: `translate(${shakeX}px, ${shakeY}px)` }}
      >
        {/* Attacked Sanctuary darkened under Rift Breach */}
        <img
          src={LABYRINTH_ASSETS.sanctuaryAttacked}
          alt="Chrono Sanctuary Overrun"
          className="h-full w-full object-cover"
          style={{
            filter: lightningOn
              ? 'brightness(1.12) contrast(1.22) saturate(1.3)'
              : 'brightness(0.72) contrast(1.18) saturate(1.22)',
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#16050b] via-purple-950/25 to-rose-950/45" />

        {/* Spreading Blight creeping across the Sanctuary ground (feathered & screen-blended) */}
        <img
          src={LABYRINTH_ASSETS.defeatSpreadingBlight}
          alt=""
          className="pointer-events-none absolute bottom-[2%] left-[48%] z-10 h-[36%] w-auto opacity-85 mix-blend-screen"
          style={{
            transform: `translateX(-50%) scale(${blightScale})`,
            ...FEATHER_ALL_MASK,
          }}
        />

        {/* Pulsing Rift Explosion + Flickering Storm Lightning (screen-blended) */}
        <img
          src={LABYRINTH_ASSETS.defeatRiftExplosion}
          alt=""
          className="pointer-events-none absolute left-1/2 top-[12%] z-10 h-[48%] w-auto mix-blend-screen"
          style={{
            transform: `translateX(-50%) scale(${0.92 + Math.sin(t * 5.5) * 0.09})`,
            opacity: 0.85,
          }}
        />
        {lightningOn && (
          <img
            src={LABYRINTH_ASSETS.vfxLightning}
            alt=""
            className="pointer-events-none absolute left-[18%] top-0 z-10 h-[66%] w-auto mix-blend-screen"
            style={FEATHER_TOP_MASK}
          />
        )}

        {/* Falling Screen-Blended Fireball streaking into the courtyard */}
        {(() => {
          const fp = (t * 0.72) % 1;
          return (
            <img
              src={LABYRINTH_ASSETS.vfxFireball}
              alt=""
              className="pointer-events-none absolute z-10 h-14 w-auto mix-blend-screen"
              style={{
                left: `${86 - fp * 48}%`,
                top: `${-6 + fp * 76}%`,
                transform: 'translate(-50%, -50%) rotate(-30deg)',
                opacity: fp < 0.85 ? 0.95 : (1 - fp) / 0.15,
              }}
            />
          );
        })()}

        {/* Master Chrono Overwhelmed inside cracking barrier */}
        <div
          className="absolute bottom-[8%] left-[6%] z-20 flex flex-col items-center"
          style={{ transform: `translateX(${bossSmashHit ? -4 : 0}px)` }}
        >
          <img
            src={LABYRINTH_ASSETS.defeatMasterOverwhelmed}
            alt="Master Chrono Overwhelmed"
            className="h-32 sm:h-40 md:h-44 w-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.95)]"
          />
          <div className="-mt-2 h-3 w-24 rounded-full bg-black/75 blur-[3px]" />
        </div>

        {/* DIFFICULTY-SYNCED ANIMATED SWARM */}
        {tierCfg.enemies.map((enemy, idx) => {
          const combat = getEnemyCombatConfig(enemy.id);
          const surge = (t * (0.35 + idx * 0.05) + idx * 0.25) % 1;
          const isAttacking = surge > 0.72;
          const sprite = getAnimatedSprite(
            enemy.id,
            enemy.sprite,
            t + idx * 0.3,
            isAttacking ? 'attack' : 'move'
          );
          const baseLefts = [26, 38, 76, 88];
          const baseBottoms = [11, 16, 15, 10];
          const xShift = isAttacking ? -3 : Math.sin(t * 1.8 + idx) * 3;
          const yBob =
            combat.locomotion === 'fly'
              ? -12 - Math.sin(t * 9 + idx) * 5
              : combat.locomotion === 'float'
                ? -7 - Math.sin(t * 5 + idx) * 3.5
                : Math.abs(Math.sin(t * 8 + idx)) * -2.5;

          return (
            <div
              key={enemy.id}
              className="absolute z-20 flex flex-col items-center"
              style={{
                left: `${baseLefts[idx % 4] + xShift}%`,
                bottom: `${baseBottoms[idx % 4]}%`,
                transform: 'translateX(-50%)',
              }}
            >
              <img
                src={sprite}
                alt={enemy.name}
                className="h-18 sm:h-24 w-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.95)]"
                style={{ transform: `translateY(${yBob}px)` }}
              />
              <div className="-mt-1 h-2.5 w-14 rounded-full bg-black/65 blur-[2px]" />
            </div>
          );
        })}

        {/* MASSIVE DIFFICULTY-SYNCED FINAL BOSS + BOSS AURA slamming the Sanctuary! */}
        <div className="absolute bottom-[5%] left-[56%] z-30 flex h-[72%] -translate-x-1/2 flex-col items-center justify-end">
          {/* Crimson-Cyan Boss Aura Halo */}
          <div
            className="pointer-events-none absolute bottom-[12%] left-1/2 h-48 w-48 -translate-x-1/2 rounded-full mix-blend-screen blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(244,63,94,0.62) 0%, rgba(56,189,248,0.35) 50%, transparent 75%)',
            }}
          />
          {/* Ground Arcane Boss Ring */}
          <div className="pointer-events-none absolute bottom-[6%] left-1/2 h-8 w-44 -translate-x-1/2 rounded-full border-2 border-rose-500/80 shadow-[0_0_22px_rgba(244,63,94,0.85)]" />

          {/* Shockwave & Impact VFX erupting under Boss weapon on smash frame */}
          {bossSmashHit && (
            <>
              <img
                src={LABYRINTH_ASSETS.vfxShockwave}
                alt=""
                className="pointer-events-none absolute bottom-[6%] left-[12%] z-20 h-24 w-auto mix-blend-screen"
                style={{
                  opacity: Math.max(0, 1 - smashAge),
                  transform: `translate(-50%, 0) scale(${0.8 + smashAge * 1.4}, 0.45)`,
                }}
              />
              <img
                src={LABYRINTH_ASSETS.vfxImpact}
                alt=""
                className="pointer-events-none absolute bottom-[10%] left-[16%] z-30 h-24 w-auto mix-blend-screen"
                style={{
                  opacity: Math.max(0, 1 - smashAge * 1.1),
                  transform: `translate(-50%, 0) scale(${0.8 + smashAge * 0.65})`,
                }}
              />
            </>
          )}

          <img
            src={getAnimatedSprite(tierCfg.boss.id, tierCfg.boss.sprite, t, 'attack')}
            alt={tierCfg.boss.name}
            className="relative z-20 h-[86%] w-auto object-contain"
            style={{
              transform: `translateX(${bossSmashHit ? -8 : 0}px)`,
              filter:
                'drop-shadow(0 0 24px rgba(244,63,94,0.9)) drop-shadow(0 10px 14px rgba(0,0,0,0.95))',
            }}
          />
          <div className="-mt-2 h-4 w-36 rounded-full bg-black/80 blur-[3px]" />
          <span className="mt-1 rounded-sm border border-rose-500 bg-rose-950/95 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-100">
            {tierCfg.boss.name} · SANCTUARY OVERRUN
          </span>
        </div>

        {/* Top Alert Pill */}
        <div className="absolute inset-x-3 top-3 z-40 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-rose-500 bg-rose-950/90 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-rose-200">
            <ShieldAlert size={12} />{' '}
            {outOfAmmo
              ? 'AMMO DEPLETED · FORCED TO FLEE'
              : reason === 'timeout'
                ? 'TIME EXPIRED · INFINITE LOOP BREACH'
                : `SANCTUARY BREACHED · ${tier.toUpperCase()} SWARM`}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-rose-800/80 bg-[#18070e] px-4 py-3.5">
        <div className="max-w-2xl">
          <div className="text-[10px] font-black uppercase tracking-widest text-rose-400">
            {tierCfg.boss.name.toUpperCase()} · {tier.toUpperCase()} TIER BREACH
          </div>
          <p className="mt-1 text-xs sm:text-sm text-rose-100">
            {outOfAmmo ? (
              <>
                Even after loading the <strong>5 emergency reserve shells</strong>, your Chrono-Cannon ran dry and you were forced to flee the Watchtower—leaving{' '}
                <strong>{tierCfg.boss.name}</strong> and the {tier} swarm to trample the Chrono Sanctuary!
              </>
            ) : (
              <>
                The {tier} horde ({tierCfg.enemies.map((e) => e.name).join(', ')}) and{' '}
                <strong>{tierCfg.boss.name}</strong> trampled the Chrono Sanctuary! Rewind and reinforce your C++ loop logic to hold the line.
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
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
