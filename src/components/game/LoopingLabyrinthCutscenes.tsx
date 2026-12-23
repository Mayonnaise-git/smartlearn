'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Flame,
  RotateCcw,
  ShieldAlert,
  SkipForward,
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
 * Shared 60 FPS animation clock hook for real choreographed cutscene motion
 * (flying fireballs, falling debris, lightning strikes, camera shake,
 *  marching/flapping/stomping sprites, and boss slams).
 */
function useCutsceneClock(): number {
  const [elapsedSec, setElapsedSec] = useState(0);
  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsedSec((now - start) / 1000);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);
  return elapsedSec;
}

/**
 * Resolves the active multi-frame animation sprite for any enemy/boss inside cutscenes.
 */
function getAnimatedSprite(
  enemyId: string,
  fallbackSprite: string,
  t: number,
  mode: 'move' | 'attack'
): string {
  const combat = getEnemyCombatConfig(enemyId);
  const frames = combat.animFrames;
  if (!frames) return fallbackSprite;

  if (mode === 'attack' && frames.attack.length > 0) {
    if (frames.attack.length >= 2) {
      // 2-stage boss attack cycle (windup -> smash)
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

// ── 1. INTRO CUTSCENE: LIVE ANIMATED SIEGE, CANNON DEMO & WAVE ENTRANCE ──────

export function LoopingLabyrinthIntroCutscene({
  tier,
  characterConfig,
  onStartBattle,
}: {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  onStartBattle: () => void;
}) {
  const [beat, setBeat] = useState<0 | 1 | 2>(0);
  const t = useCutsceneClock();
  const tierCfg = LABYRINTH_TIERS[tier];

  const beats = [
    {
      tag: 'CHRONO SANCTUARY · UNDER ATTACK',
      speaker: 'MASTER CHRONO · TIMEKEEPER OF THE LABYRINTH',
      line: 'The Chrono Sanctuary is under siege! A corrupted infinite-loop anomaly has torn open the Rift Portal—firestorms and monsters are tearing into the Looping Labyrinth!',
    },
    {
      tag: 'ROYAL AUTHORIZATION · CHRONO-CANNON',
      speaker: 'MASTER CHRONO',
      line: 'Hero, I grant you full permission to command the Watchtower Chrono-Cannon! Trace every C++ loop, break every infinite trap, and blast the horde before they breach our gates!',
    },
    {
      tag: `${tierCfg.atmosphereName.toUpperCase()} · ${tier.toUpperCase()} TIER`,
      speaker: `${tierCfg.boss.name.toUpperCase()}`,
      line: tierCfg.boss.taunt,
    },
  ];

  const current = beats[beat];

  // ── Real-time Destruction Physics (Beat 0 & 1) ──
  // 3 staggered meteor fireballs arcing from top-right to plaza ground with real impacts
  const fireballs = [0, 1, 2].map((i) => {
    const cycle = (t * 0.72 + i * 0.34) % 1;
    const inFlight = cycle < 0.68;
    const f = Math.min(1, cycle / 0.68);
    const startX = 68 + i * 11;
    const endX = 24 + i * 21;
    const x = startX + (endX - startX) * f;
    const y = -8 + (78 + (i % 2) * 6) * f;
    const impactAge = !inFlight ? (cycle - 0.68) / 0.32 : -1;
    return { i, inFlight, x, y, endX, endY: 72 + (i % 2) * 6, impactAge };
  });

  // 4 falling stone debris chunks tumbling down with gravity
  const debrisList = [0, 1, 2, 3].map((i) => {
    const p = (t * (0.48 + i * 0.07) + i * 0.27) % 1;
    return {
      i,
      x: 18 + i * 19 + Math.sin(p * 4 + i) * 2.5,
      y: -10 + p * p * 105,
      rot: p * (i % 2 === 0 ? 320 : -280),
      opacity: p < 0.85 ? 0.92 : (1 - p) / 0.15,
    };
  });

  // Irregular lightning strikes + sky flash + camera shake on lightning/fireball impact
  const bolt1Active = (t * 1.1) % 2.4 < 0.22;
  const bolt2Active = ((t + 1.05) * 1.1) % 2.7 < 0.20;
  const anyFireballImpact = fireballs.some((fb) => fb.impactAge >= 0 && fb.impactAge < 0.45);
  const shakeIntensity = bolt1Active || bolt2Active ? 4.5 : anyFireballImpact ? 3.2 : 0;
  const shakeX = shakeIntensity ? Math.sin(t * 95) * shakeIntensity : 0;
  const shakeY = shakeIntensity ? Math.cos(t * 110) * (shakeIntensity * 0.6) : 0;

  // Beat 1: Live repeating Chrono-Cannon shot flying into the Rift Portal every 1.7s
  const demoCycle = (t * 0.62) % 1;
  const demoBoltActive = beat === 1 && demoCycle < 0.62;
  const demoBoltT = Math.min(1, demoCycle / 0.62);
  const demoBoltX = 44 + demoBoltT * 42;
  const demoBoltY = 67 - Math.sin(Math.PI * demoBoltT) * 12;
  const demoCannonRecoil = beat === 1 && demoCycle < 0.16;
  const demoImpactT = beat === 1 && demoCycle >= 0.62 ? (demoCycle - 0.62) / 0.38 : -1;

  // Beat 2: Boss stomp tremor
  const bossStompShake =
    beat === 2 && Math.abs(Math.sin(t * 3.8)) > 0.94 ? Math.sin(t * 80) * 2.2 : 0;

  return (
    <div className="overflow-hidden rounded-sm border-2 border-amber-500/80 bg-[#090d18] shadow-[0_8px_0_#04070e]">
      {/* Ultrawide 60 FPS Animated Cinematic Stage */}
      <div
        className="relative aspect-[1820/640] w-full overflow-hidden bg-[#0b101d]"
        style={{
          transform: `translate(${shakeX + bossStompShake}px, ${shakeY}px)`,
        }}
      >
        {/* Backdrop switches to Tier Labyrinth preview on Beat 2 */}
        <img
          src={beat === 2 ? tierCfg.bgActive : LABYRINTH_ASSETS.sanctuaryAttacked}
          alt="Chrono Sanctuary Under Attack"
          className="h-full w-full object-cover transition-all duration-500"
          style={{
            filter:
              beat < 2 && (bolt1Active || bolt2Active)
                ? 'brightness(1.38) contrast(1.18) saturate(1.2)'
                : beat === 0
                  ? 'contrast(1.1) saturate(1.15)'
                  : 'brightness(0.95)',
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-[#070b14]/55" />

        {/* Beat 0 & 1: REAL MOVING DESTRUCTION EFFECTS */}
        {beat < 2 && (
          <>
            {/* Flickering Rift Lightning Bolts */}
            {bolt1Active && (
              <img
                src={LABYRINTH_ASSETS.vfxLightning}
                alt=""
                className="pointer-events-none absolute left-[22%] top-0 z-10 h-[70%] w-auto drop-shadow-[0_0_24px_rgba(168,85,247,0.95)]"
              />
            )}
            {bolt2Active && (
              <img
                src={LABYRINTH_ASSETS.vfxLightning}
                alt=""
                className="pointer-events-none absolute right-[24%] top-0 z-10 h-[62%] w-auto drop-shadow-[0_0_24px_rgba(56,189,248,0.95)]"
              />
            )}

            {/* Rising Smoke Plumes drifting upward */}
            {[0, 1, 2].map((i) => {
              const sp = (t * 0.22 + i * 0.33) % 1;
              return (
                <img
                  key={`smoke-${i}`}
                  src={LABYRINTH_ASSETS.vfxSmoke}
                  alt=""
                  className="pointer-events-none absolute z-10 h-32 w-auto"
                  style={{
                    left: `${12 + i * 28 + Math.sin(t + i) * 3}%`,
                    bottom: `${4 + sp * 36}%`,
                    opacity: Math.sin(sp * Math.PI) * 0.72,
                    transform: `scale(${0.8 + sp * 0.55})`,
                  }}
                />
              );
            })}

            {/* Falling Debris tumbling down from crumbling arches */}
            {debrisList.map((d) => (
              <img
                key={`debris-${d.i}`}
                src={LABYRINTH_ASSETS.vfxDebris}
                alt=""
                className="pointer-events-none absolute z-20 h-16 sm:h-20 w-auto"
                style={{
                  left: `${d.x}%`,
                  top: `${d.y}%`,
                  opacity: d.opacity,
                  transform: `translate(-50%, -50%) rotate(${d.rot}deg)`,
                }}
              />
            ))}

            {/* Arcing Chaos Fireballs + Real Impact Explosions & Shockwaves */}
            {fireballs.map((fb) => (
              <React.Fragment key={`fb-${fb.i}`}>
                {fb.inFlight ? (
                  <img
                    src={LABYRINTH_ASSETS.vfxFireball}
                    alt=""
                    className="pointer-events-none absolute z-20 h-16 sm:h-20 w-auto drop-shadow-[0_0_18px_rgba(249,115,22,0.95)]"
                    style={{
                      left: `${fb.x}%`,
                      top: `${fb.y}%`,
                      transform: 'translate(-50%, -50%) rotate(-32deg)',
                    }}
                  />
                ) : (
                  <>
                    <img
                      src={LABYRINTH_ASSETS.vfxShockwave}
                      alt=""
                      className="pointer-events-none absolute z-20 h-20 w-auto"
                      style={{
                        left: `${fb.endX}%`,
                        top: `${fb.endY}%`,
                        opacity: Math.max(0, 1 - fb.impactAge),
                        transform: `translate(-50%, -50%) scale(${0.6 + fb.impactAge * 1.4})`,
                      }}
                    />
                    <img
                      src={LABYRINTH_ASSETS.vfxImpact}
                      alt=""
                      className="pointer-events-none absolute z-20 h-24 w-auto drop-shadow-[0_0_20px_rgba(251,146,60,0.95)]"
                      style={{
                        left: `${fb.endX}%`,
                        top: `${fb.endY - 4}%`,
                        opacity: Math.max(0, 1 - fb.impactAge * 1.15),
                        transform: `translate(-50%, -50%) scale(${0.8 + fb.impactAge * 0.7})`,
                      }}
                    />
                  </>
                )}
              </React.Fragment>
            ))}

            {/* Rising Floating Embers */}
            {[0, 1].map((i) => {
              const ep = (t * 0.3 + i * 0.5) % 1;
              return (
                <img
                  key={`embers-${i}`}
                  src={LABYRINTH_ASSETS.vfxEmbers}
                  alt=""
                  className="pointer-events-none absolute z-20 h-36 w-auto"
                  style={{
                    left: `${24 + i * 38}%`,
                    bottom: `${-5 + ep * 42}%`,
                    opacity: Math.sin(ep * Math.PI) * 0.9,
                  }}
                />
              );
            })}

            {/* Shattering Time Crack in Center Sky */}
            <img
              src={LABYRINTH_ASSETS.vfxTimeCrack}
              alt=""
              className="pointer-events-none absolute left-1/2 top-[30%] z-10 h-28 w-auto"
              style={{
                transform: `translate(-50%, -50%) scale(${0.92 + Math.sin(t * 4.5) * 0.12})`,
                opacity: 0.65 + Math.sin(t * 6) * 0.25,
              }}
            />
          </>
        )}

        {/* Beat 0: Master Chrono Bracing + Surging Chrono-Rift Portal */}
        {beat === 0 && (
          <>
            <img
              src={LABYRINTH_ASSETS.masterChrono}
              alt="Master Chrono"
              className="absolute bottom-[9%] left-[11%] z-30 h-[48%] w-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
              style={{
                transform: `translateY(${Math.sin(t * 3.2) * -3}px)`,
              }}
            />
            <img
              src={LABYRINTH_ASSETS.vfxPortalSurge}
              alt="Chrono-Rift Surge"
              className="absolute bottom-[10%] right-[12%] z-30 h-[58%] w-auto drop-shadow-[0_0_28px_rgba(168,85,247,0.95)]"
              style={{
                transform: `scale(${0.95 + Math.sin(t * 5) * 0.08})`,
              }}
            />
          </>
        )}

        {/* Beat 1: Master Chrono Grants Command + LIVE Firing Chrono-Cannon Demo */}
        {beat === 1 && (
          <>
            <img
              src={LABYRINTH_ASSETS.masterChrono}
              alt="Master Chrono"
              className="absolute bottom-[9%] left-[8%] z-30 h-[46%] w-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
              style={{ transform: `translateY(${Math.sin(t * 3) * -2.5}px)` }}
            />
            <div className="absolute bottom-[11%] left-[24%] z-30 origin-bottom">
              <CannonOperatorAvatar
                config={characterConfig}
                state={demoCannonRecoil ? 'firing' : 'operating'}
                className="h-24 w-auto"
              />
            </div>
            <img
              src={demoCannonRecoil ? LABYRINTH_ASSETS.cannonFire : LABYRINTH_ASSETS.cannonIdle}
              alt="Chrono-Cannon"
              className="absolute bottom-[11%] left-[36%] z-30 h-[36%] w-auto drop-shadow-[0_0_22px_rgba(56,189,248,0.85)]"
              style={{
                transform: `translateX(${demoCannonRecoil ? -8 : 0}px) rotate(${
                  demoCannonRecoil ? -5 : 0
                }deg)`,
              }}
            />
            {/* Real Flying Chrono-Bolt streaking into the Rift Portal */}
            {demoBoltActive && (
              <img
                src={LABYRINTH_ASSETS.vfxBolt}
                alt=""
                className="pointer-events-none absolute z-30 h-11 sm:h-14 w-auto drop-shadow-[0_0_18px_rgba(250,204,21,0.95)]"
                style={{
                  left: `${demoBoltX}%`,
                  top: `${demoBoltY}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              />
            )}
            {demoImpactT >= 0 && (
              <img
                src={LABYRINTH_ASSETS.vfxImpact}
                alt=""
                className="pointer-events-none absolute right-[13%] top-[56%] z-30 h-24 w-auto drop-shadow-[0_0_22px_rgba(56,189,248,0.95)]"
                style={{
                  opacity: Math.max(0, 1 - demoImpactT),
                  transform: `scale(${0.8 + demoImpactT * 0.75})`,
                }}
              />
            )}
            <img
              src={LABYRINTH_ASSETS.portal}
              alt="Chrono-Rift Portal"
              className="absolute bottom-[10%] right-[9%] z-20 h-[52%] w-auto drop-shadow-[0_0_26px_rgba(192,132,252,0.9)]"
              style={{ transform: `scale(${0.96 + Math.sin(t * 4.5) * 0.05})` }}
            />
          </>
        )}

        {/* Beat 2: Difficulty-Synced Animated Wave Roster Marching In + Boss Stomp */}
        {beat === 2 && (
          <>
            {tierCfg.enemies.map((enemy, idx) => {
              const combat = getEnemyCombatConfig(enemy.id);
              const sprite = getAnimatedSprite(enemy.id, enemy.sprite, t + idx * 0.4, 'move');
              const isFlying = combat.locomotion === 'fly';
              const isFloating = combat.locomotion === 'float';
              const bobY = isFlying
                ? -14 - Math.sin(t * 8 + idx) * 6
                : isFloating
                  ? -8 - Math.sin(t * 4.5 + idx) * 4
                  : Math.abs(Math.sin(t * 7 + idx)) * -2.5;
              const leftPct = 10 + idx * 14 + Math.sin(t * 0.9 + idx) * 1.8;

              return (
                <div
                  key={enemy.id}
                  className="absolute bottom-[12%] z-20 flex flex-col items-center"
                  style={{ left: `${leftPct}%`, transform: 'translateX(-50%)' }}
                >
                  <div className="relative flex flex-col items-center">
                    <img
                      src={sprite}
                      alt={enemy.name}
                      className="h-16 sm:h-22 w-auto drop-shadow-[0_6px_12px_rgba(0,0,0,0.9)]"
                      style={{ transform: `translateY(${bobY}px)` }}
                    />
                    <div className="mt-0.5 h-2 w-12 rounded-full bg-black/55 blur-[1.5px]" />
                  </div>
                  <span className="mt-1 rounded-sm bg-black/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-200">
                    {enemy.name}
                  </span>
                </div>
              );
            })}

            {/* Final Boss Stomping Forward */}
            <div
              className="absolute bottom-[9%] right-[9%] z-30 flex flex-col items-center"
              style={{
                transform: `translateY(${Math.abs(Math.sin(t * 3.8)) * -3}px)`,
              }}
            >
              <img
                src={getAnimatedSprite(tierCfg.boss.id, tierCfg.boss.sprite, t, 'move')}
                alt={tierCfg.boss.name}
                className="h-32 sm:h-42 w-auto drop-shadow-[0_0_28px_rgba(244,63,94,0.85)]"
              />
              <div className="-mt-1 h-3 w-24 rounded-full bg-black/65 blur-[2px]" />
              <span className="mt-1 rounded-sm border border-rose-500/80 bg-rose-950/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-200">
                FINAL BOSS · {tierCfg.boss.name}
              </span>
            </div>
          </>
        )}

        {/* Top Bar: Beat Tag + Skip */}
        <div className="absolute inset-x-3 top-3 z-40 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400/70 bg-[#0b1220]/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
            <Flame size={12} /> {current.tag}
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
          <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
            {current.speaker}
          </div>
          <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-100">
            &ldquo;{current.line}&rdquo;
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="mr-2 flex items-center gap-1.5">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={`h-2 w-5 rounded-sm transition ${
                  idx === beat ? 'bg-amber-400' : 'bg-slate-700'
                }`}
              />
            ))}
          </div>

          {beat < 2 ? (
            <button
              type="button"
              onClick={() => setBeat((b) => (b + 1) as 0 | 1 | 2)}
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
  const relicDropY = isRestored ? Math.min(22, -15 + (t - 4.05) * 45) : -30;

  return (
    <div className="overflow-hidden rounded-sm border-2 border-emerald-400/90 bg-[#071512] shadow-[0_8px_0_#030b09]">
      <div className="relative aspect-[1820/640] w-full overflow-hidden bg-[#0a1518]">
        {/* Base Layer: Attacked Chrono Sanctuary (still smoking until wave passes!) */}
        <img
          src={LABYRINTH_ASSETS.sanctuaryAttacked}
          alt="Chrono Sanctuary Under Attack"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Residual fire embers on the UN-REVERSED right side disappear as the wave sweeps past */}
        {!isRestored && (
          <img
            src={LABYRINTH_ASSETS.vfxEmbers}
            alt=""
            className="pointer-events-none absolute right-[12%] z-10 h-36 w-auto"
            style={{
              bottom: `${((t * 25) % 35)}%`,
              opacity: Math.max(0, 1 - rewindPct / 95),
            }}
          />
        )}

        {/* Rewind Reveal Layer: Pixel-Locked Restored Chrono Sanctuary sweeping left -> right! */}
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

        {/* Glowing Reversal Wave Front + Restoration Beam riding the exact wipe edge */}
        {rewindPct > 1 && rewindPct < 99.5 && (
          <div
            className="pointer-events-none absolute inset-y-0 z-20 flex items-center"
            style={{ left: `${rewindPct}%`, transform: 'translateX(-50%)' }}
          >
            <div className="h-full w-2 bg-gradient-to-b from-cyan-200 via-amber-200 to-emerald-300 shadow-[0_0_32px_12px_rgba(56,189,248,0.9)]" />
            <img
              src={LABYRINTH_ASSETS.victoryReversalWave}
              alt=""
              className="absolute -left-24 h-52 w-auto max-w-none drop-shadow-[0_0_26px_rgba(250,204,21,0.95)]"
              style={{ transform: `scale(${0.95 + Math.sin(t * 10) * 0.08})` }}
            />
            <img
              src={LABYRINTH_ASSETS.victoryRestoration}
              alt=""
              className="absolute -left-16 bottom-[12%] h-36 w-auto max-w-none opacity-85"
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
          <div className="mt-1 h-2.5 w-20 rounded-full bg-cyan-400/40 blur-[3px]" />
        </div>

        {/* Radiant Chrono Relic descending gently + drifting Purify Sparkles once restored */}
        {isRestored && (
          <>
            {[0, 1, 2].map((i) => {
              const sp = (t * 0.45 + i * 0.33) % 1;
              return (
                <img
                  key={`sparkle-${i}`}
                  src={LABYRINTH_ASSETS.vfxPurify}
                  alt=""
                  className="pointer-events-none absolute z-20 h-32 w-auto"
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

// ── 3. DEFEAT CUTSCENE: LIVE SWARM MARCHING & BOSS SMASHING THE SANCTUARY ────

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
  const lightningOn = (t * 1.2) % 2.1 < 0.2;
  const shakeAmt = bossSmashHit ? 5.5 * (1 - smashAge) : lightningOn ? 3.0 : 0;
  const shakeX = shakeAmt ? Math.sin(t * 105) * shakeAmt : 0;
  const shakeY = shakeAmt ? Math.cos(t * 120) * (shakeAmt * 0.65) : 0;

  // Spreading blight creeping across the plaza floor
  const blightScale = 0.85 + Math.min(0.45, t * 0.08) + Math.sin(t * 2) * 0.04;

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
              ? 'brightness(1.15) contrast(1.25) saturate(1.35)'
              : 'brightness(0.74) contrast(1.18) saturate(1.25)',
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#16050b] via-purple-950/25 to-rose-950/45" />

        {/* Spreading Blight creeping across the Sanctuary ground */}
        <img
          src={LABYRINTH_ASSETS.defeatSpreadingBlight}
          alt=""
          className="pointer-events-none absolute bottom-[2%] left-[44%] z-10 h-[38%] w-auto opacity-80"
          style={{ transform: `translateX(-50%) scale(${blightScale})` }}
        />

        {/* Pulsing Rift Explosion + Flickering Storm Lightning */}
        <img
          src={LABYRINTH_ASSETS.defeatRiftExplosion}
          alt=""
          className="pointer-events-none absolute left-1/2 top-[14%] z-10 h-[52%] w-auto"
          style={{
            transform: `translateX(-50%) scale(${0.92 + Math.sin(t * 6) * 0.1})`,
            opacity: 0.85,
          }}
        />
        {lightningOn && (
          <img
            src={LABYRINTH_ASSETS.vfxLightning}
            alt=""
            className="pointer-events-none absolute left-[18%] top-0 z-10 h-[66%] w-auto drop-shadow-[0_0_24px_rgba(244,63,94,0.95)]"
          />
        )}

        {/* Falling Fireball streaking into the courtyard */}
        {(() => {
          const fp = (t * 0.8) % 1;
          return (
            <img
              src={LABYRINTH_ASSETS.vfxFireball}
              alt=""
              className="pointer-events-none absolute z-10 h-16 w-auto drop-shadow-[0_0_16px_rgba(249,115,22,0.9)]"
              style={{
                left: `${86 - fp * 48}%`,
                top: `${-6 + fp * 76}%`,
                transform: 'translate(-50%, -50%) rotate(-30deg)',
                opacity: fp < 0.85 ? 0.95 : (1 - fp) / 0.15,
              }}
            />
          );
        })()}

        {/* Master Chrono Overwhelmed inside cracking barrier (shuddering on boss slam!) */}
        <img
          src={LABYRINTH_ASSETS.defeatMasterOverwhelmed}
          alt="Master Chrono Overwhelmed"
          className="absolute bottom-[8%] left-[5%] z-20 h-[44%] w-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.95)]"
          style={{
            transform: `translateX(${bossSmashHit ? -4 : 0}px)`,
          }}
        />

        {/* DIFFICULTY-SYNCED ANIMATED SWARM: All 4 tier monsters actively trampling & attacking! */}
        {tierCfg.enemies.map((enemy, idx) => {
          const combat = getEnemyCombatConfig(enemy.id);
          // Monsters patrol/surge forward toward Master Chrono & attack periodically
          const surge = (t * (0.35 + idx * 0.05) + idx * 0.25) % 1;
          const isAttacking = surge > 0.72;
          const sprite = getAnimatedSprite(
            enemy.id,
            enemy.sprite,
            t + idx * 0.3,
            isAttacking ? 'attack' : 'move'
          );
          const baseLefts = [27, 40, 72, 85];
          const baseBottoms = [11, 17, 15, 10];
          const xShift = isAttacking ? -3.5 : Math.sin(t * 1.8 + idx) * 3.5;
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
                className="h-20 sm:h-24 w-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.95)]"
                style={{ transform: `translateY(${yBob}px)` }}
              />
              <div className="-mt-1 h-2 w-12 rounded-full bg-black/60 blur-[1.5px]" />
            </div>
          );
        })}

        {/* DIFFICULTY-SYNCED FINAL BOSS continuously slamming the Sanctuary plaza! */}
        <div className="absolute bottom-[6%] left-[55%] z-30 -translate-x-1/2 flex flex-col items-center">
          {/* Shockwave & Impact VFX erupting under Boss weapon on smash frame */}
          {bossSmashHit && (
            <>
              <img
                src={LABYRINTH_ASSETS.vfxShockwave}
                alt=""
                className="pointer-events-none absolute bottom-[8%] left-[12%] z-20 h-28 w-auto"
                style={{
                  opacity: Math.max(0, 1 - smashAge),
                  transform: `translate(-50%, 0) scale(${0.7 + smashAge * 1.4})`,
                }}
              />
              <img
                src={LABYRINTH_ASSETS.vfxImpact}
                alt=""
                className="pointer-events-none absolute bottom-[12%] left-[16%] z-30 h-24 w-auto drop-shadow-[0_0_24px_rgba(56,189,248,0.95)]"
                style={{
                  opacity: Math.max(0, 1 - smashAge * 1.1),
                  transform: `translate(-50%, 0) scale(${0.8 + smashAge * 0.6})`,
                }}
              />
            </>
          )}

          <img
            src={getAnimatedSprite(tierCfg.boss.id, tierCfg.boss.sprite, t, 'attack')}
            alt={tierCfg.boss.name}
            className="relative z-20 h-38 sm:h-46 w-auto drop-shadow-[0_0_28px_rgba(244,63,94,0.95)]"
            style={{
              transform: `translateX(${bossSmashHit ? -8 : 0}px)`,
            }}
          />
          <div className="-mt-1 h-3.5 w-28 rounded-full bg-black/70 blur-[2px]" />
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
