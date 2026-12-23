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

// ── 1. INTRO CUTSCENE: SANCTUARY UNDER SIEGE & CHRONO-CANNON PERMISSION ──────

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
  const tierCfg = LABYRINTH_TIERS[tier];

  const beats = [
    {
      tag: 'CHRONO SANCTUARY · UNDER ATTACK',
      speaker: 'MASTER CHRONO · TIMEKEEPER OF THE LABYRINTH',
      line: 'The Chrono Sanctuary is under siege! A corrupted infinite-loop anomaly has torn open the Rift Portal—monsters are pouring into the Looping Labyrinth in endless waves!',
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

  return (
    <div className="overflow-hidden rounded-sm border-2 border-amber-500/80 bg-[#090d18] shadow-[0_8px_0_#04070e]">
      {/* Ultrawide Cinematic Stage */}
      <div className="relative aspect-[1820/640] w-full overflow-hidden bg-[#0b101d]">
        {/* Backdrop switches to Tier Labyrinth preview on Beat 2 */}
        <img
          src={beat === 2 ? tierCfg.bgActive : LABYRINTH_ASSETS.sanctuaryAttacked}
          alt="Chrono Sanctuary Under Attack"
          className="h-full w-full object-cover transition-all duration-700"
          style={{
            filter: beat === 0 ? 'contrast(1.08) saturate(1.12)' : 'brightness(0.95)',
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070b14] via-transparent to-[#070b14]/55" />

        {/* Beat 0 & 1: Animated Chaos VFX */}
        {beat < 2 && (
          <>
            <img
              src={LABYRINTH_ASSETS.vfxLightning}
              alt=""
              className="pointer-events-none absolute left-[24%] top-0 h-[62%] w-auto animate-pulse opacity-90"
            />
            <img
              src={LABYRINTH_ASSETS.vfxLightning}
              alt=""
              className="pointer-events-none absolute right-[20%] top-0 h-[55%] w-auto animate-pulse opacity-85"
              style={{ animationDelay: '0.45s' }}
            />
            <img
              src={LABYRINTH_ASSETS.vfxFireball}
              alt=""
              className="pointer-events-none absolute left-[36%] top-[10%] h-20 w-auto animate-bounce opacity-90"
            />
            <img
              src={LABYRINTH_ASSETS.vfxDebris}
              alt=""
              className="pointer-events-none absolute right-[30%] top-[24%] h-24 w-auto animate-pulse opacity-85"
            />
            <img
              src={LABYRINTH_ASSETS.vfxSmoke}
              alt=""
              className="pointer-events-none absolute left-[10%] bottom-[16%] h-32 w-auto opacity-80"
            />
            <img
              src={LABYRINTH_ASSETS.vfxEmbers}
              alt=""
              className="pointer-events-none absolute inset-x-[20%] bottom-[10%] mx-auto h-36 w-auto animate-pulse opacity-85"
            />
            <img
              src={LABYRINTH_ASSETS.vfxTimeCrack}
              alt=""
              className="pointer-events-none absolute left-1/2 top-[34%] h-28 w-auto -translate-x-1/2 animate-ping opacity-45"
              style={{ animationDuration: '2.8s' }}
            />
          </>
        )}

        {/* Beat 0: Master Chrono rallying + Portal Surge */}
        {beat === 0 && (
          <>
            <img
              src={LABYRINTH_ASSETS.masterChrono}
              alt="Master Chrono"
              className="absolute bottom-[10%] left-[12%] h-[46%] w-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
            />
            <img
              src={LABYRINTH_ASSETS.vfxPortalSurge}
              alt=""
              className="absolute bottom-[12%] right-[14%] h-[56%] w-auto animate-pulse drop-shadow-[0_0_24px_rgba(168,85,247,0.85)]"
            />
          </>
        )}

        {/* Beat 1: Master Chrono handing Chrono-Cannon command to Hero */}
        {beat === 1 && (
          <>
            <img
              src={LABYRINTH_ASSETS.masterChrono}
              alt="Master Chrono"
              className="absolute bottom-[10%] left-[10%] h-[44%] w-auto drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
            />
            <div className="absolute bottom-[12%] left-[25%] origin-bottom">
              <CannonOperatorAvatar config={characterConfig} state="operating" className="h-24 w-auto" />
            </div>
            <img
              src={LABYRINTH_ASSETS.cannonFire}
              alt="Chrono-Cannon"
              className="absolute bottom-[12%] left-[37%] h-[36%] w-auto drop-shadow-[0_0_22px_rgba(56,189,248,0.85)]"
            />
            <img
              src={LABYRINTH_ASSETS.vfxBolt}
              alt=""
              className="absolute bottom-[25%] left-[56%] h-14 w-auto animate-pulse"
            />
            <img
              src={LABYRINTH_ASSETS.portal}
              alt="Chrono-Rift Portal"
              className="absolute bottom-[12%] right-[10%] h-[50%] w-auto animate-pulse drop-shadow-[0_0_24px_rgba(192,132,252,0.85)]"
            />
          </>
        )}

        {/* Beat 2: Difficulty-Synced Wave Roster + Final Boss Reveal */}
        {beat === 2 && (
          <>
            <div className="absolute bottom-[10%] left-[6%] flex items-end gap-2 sm:gap-4">
              {tierCfg.enemies.map((enemy, idx) => (
                <div
                  key={enemy.id}
                  className="flex flex-col items-center animate-bounce"
                  style={{ animationDuration: `${2.1 + idx * 0.25}s` }}
                >
                  <img
                    src={enemy.sprite}
                    alt={enemy.name}
                    className="h-16 sm:h-20 w-auto drop-shadow-[0_6px_12px_rgba(0,0,0,0.9)]"
                  />
                  <span className="mt-1 rounded-sm bg-black/75 px-1.5 py-0.5 text-[9px] font-bold text-slate-200">
                    {enemy.name}
                  </span>
                </div>
              ))}
            </div>

            <div className="absolute bottom-[8%] right-[8%] flex flex-col items-center">
              <img
                src={tierCfg.boss.sprite}
                alt={tierCfg.boss.name}
                className="h-28 sm:h-36 w-auto drop-shadow-[0_0_26px_rgba(244,63,94,0.8)]"
              />
              <span className="mt-1 rounded-sm border border-rose-500/80 bg-rose-950/90 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-200">
                FINAL BOSS · {tierCfg.boss.name}
              </span>
            </div>
          </>
        )}

        {/* Top Bar: Beat Tag + Skip */}
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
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

// ── 2. VICTORY CUTSCENE: MASTER CHRONO REWINDS SANCTUARY TO PRE-ATTACK STATE ─

export function LoopingLabyrinthVictoryCutscene({
  tier,
  onContinue,
}: {
  tier: GameDifficultyTier;
  onContinue: () => void;
}) {
  const [rewindPct, setRewindPct] = useState(0);
  const tierCfg = LABYRINTH_TIERS[tier];

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 3400; // smooth 3.4s time-reversal sweep across the entire sanctuary
    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setRewindPct(pct);
      if (pct < 100) {
        frame = requestAnimationFrame(tick);
      }
    };
    const delay = setTimeout(() => {
      frame = requestAnimationFrame(tick);
    }, 550);
    return () => {
      clearTimeout(delay);
      cancelAnimationFrame(frame);
    };
  }, []);

  const isRestored = rewindPct >= 98;

  return (
    <div className="overflow-hidden rounded-sm border-2 border-emerald-400/90 bg-[#071512] shadow-[0_8px_0_#030b09]">
      <div className="relative aspect-[1820/640] w-full overflow-hidden bg-[#0a1518]">
        {/* Base Layer: Attacked Chrono Sanctuary */}
        <img
          src={LABYRINTH_ASSETS.sanctuaryAttacked}
          alt="Chrono Sanctuary Under Attack"
          className="absolute inset-0 h-full w-full object-cover"
        />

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

        {/* Glowing Reversal Wave Front riding the exact wipe edge */}
        {rewindPct > 2 && rewindPct < 99 && (
          <div
            className="pointer-events-none absolute inset-y-0 z-20 flex items-center"
            style={{ left: `${rewindPct}%`, transform: 'translateX(-50%)' }}
          >
            <div className="h-full w-1.5 bg-gradient-to-b from-cyan-300 via-amber-200 to-emerald-300 shadow-[0_0_28px_10px_rgba(56,189,248,0.85)]" />
            <img
              src={LABYRINTH_ASSETS.victoryReversalWave}
              alt=""
              className="absolute -left-24 h-48 w-auto max-w-none drop-shadow-[0_0_24px_rgba(250,204,21,0.9)]"
            />
          </div>
        )}

        {/* Master Chrono Casting Time-Reversal Spell */}
        <img
          src={LABYRINTH_ASSETS.victoryChronoCast}
          alt="Master Chrono Casting Time Reversal"
          className="absolute bottom-[8%] left-[8%] z-30 h-[48%] w-auto drop-shadow-[0_0_20px_rgba(56,189,248,0.9)]"
        />

        {/* Radiant Chrono Relic + Purify Sparkles once restored */}
        {isRestored && (
          <>
            <img
              src={LABYRINTH_ASSETS.relic}
              alt="Purified Chrono Relic"
              className="absolute left-1/2 top-[22%] z-30 h-28 w-auto -translate-x-1/2 animate-bounce drop-shadow-[0_0_28px_rgba(250,204,21,0.95)]"
            />
            <img
              src={LABYRINTH_ASSETS.vfxPurify}
              alt=""
              className="pointer-events-none absolute left-1/2 top-[16%] z-20 h-40 w-auto -translate-x-1/2 animate-pulse"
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

// ── 3. DEFEAT CUTSCENE: DIFFICULTY-SYNCED MONSTER SWARM & BOSS TRAMPLING ─────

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
  const tierCfg = LABYRINTH_TIERS[tier];

  return (
    <div className="overflow-hidden rounded-sm border-2 border-rose-600/90 bg-[#14070c] shadow-[0_8px_0_#090205]">
      <div className="relative aspect-[1820/640] w-full overflow-hidden bg-[#12060a]">
        {/* Attacked Sanctuary darkened under Rift Breach */}
        <img
          src={LABYRINTH_ASSETS.sanctuaryAttacked}
          alt="Chrono Sanctuary Overrun"
          className="h-full w-full object-cover"
          style={{ filter: 'brightness(0.75) contrast(1.18) saturate(1.25)' }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#16050b] via-purple-950/25 to-rose-950/45" />

        {/* Rift Explosion + Storm Lightning + Chaos Fireballs */}
        <img
          src={LABYRINTH_ASSETS.defeatRiftExplosion}
          alt=""
          className="pointer-events-none absolute left-1/2 top-[16%] h-[52%] w-auto -translate-x-1/2 animate-pulse opacity-90"
        />
        <img
          src={LABYRINTH_ASSETS.vfxLightning}
          alt=""
          className="pointer-events-none absolute left-[18%] top-0 h-[62%] w-auto animate-pulse"
        />
        <img
          src={LABYRINTH_ASSETS.vfxFireball}
          alt=""
          className="pointer-events-none absolute right-[16%] top-[10%] h-20 w-auto animate-bounce"
        />

        {/* Master Chrono Overwhelmed inside cracking barrier on the left */}
        <img
          src={LABYRINTH_ASSETS.defeatMasterOverwhelmed}
          alt="Master Chrono Overwhelmed"
          className="absolute bottom-[8%] left-[5%] z-20 h-[44%] w-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.95)]"
        />

        {/* DIFFICULTY-SYNCED SWARM: All 4 wave monsters of this tier trampling the Sanctuary! */}
        {tierCfg.enemies.map((enemy, idx) => {
          const positions = [
            { left: '28%', bottom: '12%' },
            { left: '42%', bottom: '18%' },
            { left: '72%', bottom: '15%' },
            { left: '84%', bottom: '10%' },
          ];
          const pos = positions[idx % positions.length];
          return (
            <img
              key={enemy.id}
              src={enemy.sprite}
              alt={enemy.name}
              className="absolute z-20 h-[28%] w-auto animate-bounce drop-shadow-[0_6px_14px_rgba(0,0,0,0.95)]"
              style={{
                left: pos.left,
                bottom: pos.bottom,
                animationDuration: `${1.2 + idx * 0.22}s`,
              }}
            />
          );
        })}

        {/* DIFFICULTY-SYNCED FINAL BOSS trampling the center courtyard! */}
        <div className="absolute bottom-[6%] left-[55%] z-30 -translate-x-1/2 flex flex-col items-center">
          <img
            src={tierCfg.boss.sprite}
            alt={tierCfg.boss.name}
            className="h-36 sm:h-44 w-auto animate-pulse drop-shadow-[0_0_28px_rgba(244,63,94,0.95)]"
          />
          <span className="mt-1 rounded-sm border border-rose-500 bg-rose-950/95 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-100">
            {tierCfg.boss.name} · SANCTUARY OVERRUN
          </span>
        </div>

        {/* Top Alert Pill */}
        <div className="absolute inset-x-3 top-3 z-30 flex items-center justify-between">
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
