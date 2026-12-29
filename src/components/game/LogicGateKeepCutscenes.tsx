'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, FastForward, Sparkles, Scale, ShieldAlert, Swords, Trophy } from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { BattlePixelHero } from '@/components/game/BattlePixelHero';
import { LOGIC_GATE_TIERS } from '@/lib/game-engine/logic-gate-keep-bank';
import {
  LOGIC_GATE_SETTINGS,
  normYToBottomPct,
  settingIdForTier,
} from '@/lib/game-engine/logic-gate-keep-settings';
import { LogicGateKeepStage } from '@/components/game/LogicGateKeepStage';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';

/** Shared responsive 1820x640 cutscene stage frame matching Realm 3's exact screen scale & ratio */
export function LogicGateCutsceneBackdrop({
  bgPath,
  alt,
  borderClass = 'border-amber-500/80 shadow-[0_6px_0_#070b14]',
  shaking = false,
  children,
}: {
  bgPath: string;
  alt: string;
  borderClass?: string;
  shaking?: boolean;
  children: (heroScaleForNormHeight: (heightNorm: number) => number) => React.ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [renderedHeight, setRenderedHeight] = useState(420);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.height > 0) setRenderedHeight(rect.height);
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const heroScaleForNormHeight = (heightNorm: number) => {
    const raw = (renderedHeight * heightNorm) / 60;
    return Math.max(0.75, Math.min(3.2, Number(raw.toFixed(2))));
  };

  return (
    <div
      className={`relative flex w-full justify-center overflow-hidden border-2 bg-[#060911] ${borderClass} ${
        shaking ? 'animate-[shake_0.35s_ease-in-out_1]' : ''
      }`}
    >
      <div
        ref={boxRef}
        className="relative aspect-[1820/640] w-full overflow-hidden select-none"
      >
        <img
          src={bgPath}
          alt={alt}
          className="absolute inset-0 z-0 h-full w-full object-cover object-center"
          style={{ imageRendering: 'pixelated' }}
        />
        {children(heroScaleForNormHeight)}
      </div>
    </div>
  );
}

/**
 * Wraps the live 1820x512 LogicGateKeepStage inside the exact 1820x640 Realm 3 cutscene
 * frame so every lever, gear, chain, portcullis, trapdoor, balcony, and bridge anchor
 * remains 100% pixel-locked while matching Realm 3's full cinematic scale & ratio.
 */
function LogicGateCutsceneKeepStageFrame({
  stage,
  overlay,
}: {
  stage: React.ReactNode;
  overlay?: React.ReactNode;
}) {
  return (
    <div className="relative aspect-[1820/640] w-full overflow-hidden bg-[#070d18] select-none">
      <div className="absolute left-1/2 top-0 h-full aspect-[1820/512] -translate-x-1/2">
        {stage}
      </div>
      {overlay && <div className="pointer-events-none absolute inset-0 z-30 [&_*]:pointer-events-auto">{overlay}</div>}
    </div>
  );
}

// ── 1. INTRO CUTSCENE: GRAND CITADEL TRIBUNAL COURTYARD + ARCANE LOGIC STAFF ──

interface LogicGateIntroCutsceneProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  isPurified?: boolean;
  onDone: () => void;
}

export function LogicGateIntroCutscene({
  tier,
  characterConfig,
  isPurified = false,
  onDone,
}: LogicGateIntroCutsceneProps) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [acceptStage, setAcceptStage] = useState<'idle' | 'walk' | 'reach' | 'equipped'>('idle');
  const tierInfo = LOGIC_GATE_TIERS[tier];
  const settingId = isPurified ? 'eden' : settingIdForTier(tier);
  const setting = LOGIC_GATE_SETTINGS[settingId];

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setStep(1);
      pixelSfx.playHintScroll();
    }, 3400);
    const t2 = window.setTimeout(() => {
      setStep(2);
      pixelSfx.playNpcHelp();
    }, 8200);
    const t3 = window.setTimeout(() => {
      onDone();
    }, 11800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onDone]);

  // Choreographed Staff Acceptance Animation during Act II: Walk forward -> Reach & Grip -> Equip with Arcane Flash!
  useEffect(() => {
    if (step !== 1) {
      setAcceptStage('idle');
      return;
    }
    setAcceptStage('walk');
    const tReach = window.setTimeout(() => {
      setAcceptStage('reach');
    }, 750);
    const tEquip = window.setTimeout(() => {
      setAcceptStage('equipped');
      pixelSfx.playNpcHelp();
    }, 1450);
    return () => {
      window.clearTimeout(tReach);
      window.clearTimeout(tEquip);
    };
  }, [step]);

  const captions = [
    `Grand Citadel Judge: "Gatekeeper! Disguised spies march toward Logic Gate Keep (${setting.name})."`,
    'Grand Citadel Judge: "Take this Arcane Logic Staff! Use the levers for travelers—and BLAST the towering Final Boss with this Staff!"',
    `You ascend behind the Guardhouse Balcony railing with your Arcane Logic Staff. Protect ${setting.name} from ${tierInfo.boss.name}!`,
  ];

  const heroLeft =
    step === 0
      ? '57%'
      : acceptStage === 'walk' || acceptStage === 'reach' || acceptStage === 'equipped'
        ? '50.5%'
        : '57%';
  const heroPose =
    step === 1 && acceptStage === 'walk'
      ? 'walk'
      : step === 1 && acceptStage === 'reach'
        ? 'inspect_pickup'
        : 'idle';
  const heroHasStaff = step === 1 && acceptStage === 'equipped';
  const showOfferedStaff = step === 0 || (step === 1 && acceptStage !== 'equipped');

  return (
    <div className="overflow-hidden rounded-sm border-2 border-amber-500/80 bg-[#090d18] shadow-[0_8px_0_#04070e]">
      {step < 2 ? (
        <LogicGateCutsceneBackdrop
          bgPath="/images/logic-gate-keep/bg-cutscene-intro.webp"
          alt="Grand Citadel Tribunal Courtyard"
          borderClass="border-0"
        >
          {(heroScale) => (
            <>
              {/* Subtle golden sunrise vignette */}
              <div
                className="pointer-events-none absolute inset-0 z-[5]"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, transparent 62%, rgba(10,8,20,0.34) 100%)',
                }}
              />

              {/* Grand Citadel Judge facing RIGHT directly toward the Student Adventurer */}
              <div
                className="absolute z-20 transition-all duration-700"
                style={{
                  left: '38%',
                  bottom: '10%',
                  height: '46%',
                  transform: 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.75))',
                }}
              >
                <img
                  src="/images/logic-gate-keep/npc-citadel-judge.webp"
                  alt="Grand Citadel Judge"
                  className="h-full w-auto -scale-x-100 object-contain object-bottom"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              {/* Full-size Arcane Logic Staff matching exact held scale (36% stage height), smoothly gliding into hero's hand on accept */}
              {showOfferedStaff && (
                <div
                  className="pointer-events-none absolute z-[25] transition-all duration-700 ease-out"
                  style={{
                    left: step === 1 && acceptStage === 'reach' ? '48.8%' : '45.2%',
                    bottom: step === 1 && acceptStage === 'reach' ? '11%' : '13%',
                    height: '36%',
                    transform:
                      step === 1 && acceptStage === 'reach'
                        ? 'translateX(-50%) rotate(0deg) scale(1.03)'
                        : 'translateX(-50%) rotate(10deg)',
                    transformOrigin: 'bottom center',
                    filter:
                      'drop-shadow(0 0 14px rgba(56,189,248,0.95)) drop-shadow(0 0 24px rgba(251,191,36,0.65))',
                  }}
                >
                  <img
                    src="/images/logic-gate-keep/prop-arcane-staff.webp"
                    alt="Arcane Logic Staff"
                    className="h-full w-auto object-contain object-bottom animate-pulse"
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
              )}

              {/* Arcane acceptance sparkle burst when hero grips & equips the Staff */}
              {step === 1 && (acceptStage === 'reach' || acceptStage === 'equipped') && (
                <div
                  className="pointer-events-none absolute z-[24] h-28 w-28 rounded-full transition-opacity duration-500 animate-ping"
                  style={{
                    left: '49.5%',
                    bottom: '22%',
                    transform: 'translateX(-50%)',
                    background:
                      'radial-gradient(circle, rgba(254,240,138,0.65) 0%, rgba(56,189,248,0.45) 45%, transparent 72%)',
                    opacity: acceptStage === 'reach' ? 0.9 : 0.45,
                  }}
                />
              )}

              {/* Student Adventurer walking forward, reaching out, and equipping the Arcane Logic Staff */}
              <div
                className="absolute z-20 transition-all duration-700 ease-out"
                style={{
                  left: heroLeft,
                  bottom: '10%',
                  transform: 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  filter: heroHasStaff
                    ? 'drop-shadow(0 0 12px rgba(56,189,248,0.75)) drop-shadow(0 6px 8px rgba(0,0,0,0.72))'
                    : 'drop-shadow(0 6px 8px rgba(0,0,0,0.72))',
                }}
              >
                <BattlePixelHero
                  config={characterConfig}
                  pose={heroPose}
                  facing={-1}
                  scale={heroScale(0.35)}
                  hasSword={false}
                  hasStaff={heroHasStaff}
                />
              </div>

              {/* Header Badge + Skip Button */}
              <div className="absolute left-3 top-3 z-30 flex items-center gap-2 border border-amber-400/75 bg-black/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-amber-200">
                <Sparkles size={13} className="text-amber-300" />
                <span>
                  {setting.name} ·{' '}
                  {step === 0 ? 'ACT I · THE CITADEL SUMMONS' : 'ACT II · THE ARCANE LOGIC STAFF'}
                </span>
              </div>

              <button
                type="button"
                onClick={onDone}
                className="absolute right-3 top-3 z-30 inline-flex items-center gap-1 rounded-sm border border-slate-600 bg-slate-900/85 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-200 hover:border-amber-400 hover:text-amber-300 transition"
              >
                <FastForward size={12} /> Skip Intro
              </button>
            </>
          )}
        </LogicGateCutsceneBackdrop>
      ) : (
        <LogicGateCutsceneKeepStageFrame
          stage={
            <LogicGateKeepStage
              settingId={settingId}
              borderClassOverride="border-0"
              balconyLayer={(metrics) => (
                <div
                  className="absolute transition-all duration-700"
                  style={{
                    left: `${(metrics.anchors.balcony.centerX * 100).toFixed(2)}%`,
                    bottom: `${normYToBottomPct(metrics.anchors.balcony.floorY).toFixed(2)}%`,
                    transform: 'translateX(-50%)',
                    transformOrigin: 'bottom center',
                  }}
                >
                  <BattlePixelHero
                    config={characterConfig}
                    pose="idle"
                    facing={-1}
                    scale={metrics.heroScaleForNormHeight(metrics.anchors.balcony.avatarHeightNorm)}
                    hasSword={false}
                    hasStaff
                  />
                </div>
              )}
            />
          }
          overlay={
            <>
              <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-sm border border-amber-400/70 bg-[#0b1220]/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
                <Sparkles size={12} />
                <span>{setting.name} · ACT III · MAN THE GATEHOUSE</span>
              </div>

              <button
                type="button"
                onClick={onDone}
                className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-sm border border-slate-600 bg-slate-900/85 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-200 hover:border-amber-400 hover:text-amber-300 transition"
              >
                <FastForward size={12} /> Skip Intro
              </button>
            </>
          }
        />
      )}

      {/* Story Dialogue & Navigation Footer matching Realm 3 Official Cutscene UI */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t-2 border-slate-700 bg-[#0d1424] px-4 py-3.5">
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
            {step < 2 ? 'GRAND CITADEL JUDGE · LOGIC GATE KEEP' : `GATEKEEPER · ${setting.name.toUpperCase()}`}
          </div>
          <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-100">
            {captions[step]}
          </p>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <div className="mr-2 flex items-center gap-1.5">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className={`h-2 w-5 rounded-sm transition ${
                  idx === step ? 'bg-amber-400' : 'bg-slate-700'
                }`}
              />
            ))}
          </div>
          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(2, s + 1) as 0 | 1 | 2)}
              className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition"
            >
              Next <ArrowRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onDone}
              className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-400 bg-emerald-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-emerald-950 hover:bg-emerald-300 transition shadow-[0_3px_0_#065f46]"
            >
              <Swords size={14} /> Man the Gatehouse
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── 2. DEFEAT CUTSCENE: EXECUTION COURTYARD — GRAND CITADEL JUDGE VERDICT ────

interface LogicGateDefeatCutsceneProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  reason: 'hearts' | 'timeout' | 'anticheat';
  onDone: () => void;
}

export function LogicGateDefeatCutscene({
  tier,
  characterConfig,
  reason,
  onDone,
}: LogicGateDefeatCutsceneProps) {
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0);
  const settingId = settingIdForTier(tier);
  const setting = LOGIC_GATE_SETTINGS[settingId];

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setPhase(1);
      pixelSfx.playBossWarning();
    }, 2000);
    const t2 = window.setTimeout(() => {
      setPhase(2);
    }, 4200);
    const t3 = window.setTimeout(() => {
      setPhase(3);
      pixelSfx.playShieldBreak();
    }, 5600);
    const t4 = window.setTimeout(() => {
      onDone();
    }, 8800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [onDone]);

  const reasonText =
    reason === 'timeout'
      ? 'TIME EXPIRED — THE KEEP FELL BEFORE DAWN!'
      : 'THE CASTLE WAS BREACHED — ALL LIVES LOST!';

  return (
    <div className="overflow-hidden rounded-sm border-2 border-rose-600/85 bg-[#18070e] shadow-[0_8px_0_#04070e]">
      {phase === 0 ? (
        <LogicGateCutsceneKeepStageFrame
          stage={<LogicGateKeepStage settingId={settingId} borderClassOverride="border-0" />}
          overlay={
            <>
              <div className="absolute left-3 top-3 flex items-center gap-2 border border-red-500/80 bg-red-950/90 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-red-200">
                <Scale size={13} className="text-amber-300" />
                <span>{setting.name} · KINGDOM BREACHED</span>
              </div>

              <button
                type="button"
                onClick={onDone}
                className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-red-400/70 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-red-200 hover:bg-red-600 hover:text-white transition"
              >
                <FastForward size={12} /> Skip
              </button>

              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 px-6 text-center">
                <ShieldAlert size={44} className="text-red-500" />
                <p className="mt-2 text-base sm:text-xl font-black uppercase tracking-widest text-red-300 drop-shadow-[0_3px_0_#000]">
                  {reasonText}
                </p>
                <p className="mt-1.5 font-mono text-xs text-red-100/85">
                  Escorting you to the Citadel Execution Courtyard...
                </p>
              </div>
            </>
          }
        />
      ) : (
        <LogicGateCutsceneBackdrop
          bgPath="/images/logic-gate-keep/bg-cutscene-defeat.webp"
          alt="Grand Citadel Execution Courtyard"
          borderClass="border-0"
          shaking={phase === 3}
        >
          {(heroScale) => (
            <>
              {/* Crimson dramatic spotlight on the wooden execution scaffold */}
              <div
                className="pointer-events-none absolute inset-0 z-[5]"
                style={{
                  background:
                    phase === 3
                      ? 'radial-gradient(circle at 50% 55%, rgba(220,38,38,0.28) 0%, rgba(10,2,4,0.62) 100%)'
                      : 'radial-gradient(circle at 50% 55%, transparent 45%, rgba(8,2,5,0.48) 100%)',
                }}
              />

              {/* Defeated Student Adventurer kneeling on the wooden execution scaffold */}
              <div
                className="absolute z-20 transition-all duration-300"
                style={{
                  left: '44.5%',
                  bottom: '28%',
                  transform: phase === 3 ? 'translateX(-50%) scaleY(0.92)' : 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  opacity: phase === 3 ? 0.5 : 1,
                  filter:
                    phase === 3
                      ? 'grayscale(0.8) brightness(0.6)'
                      : 'drop-shadow(0 6px 8px rgba(0,0,0,0.9))',
                }}
              >
                <BattlePixelHero
                  config={characterConfig}
                  pose={phase === 1 ? 'kneel_weep' : phase === 2 ? 'shocked' : 'hurt'}
                  facing={1}
                  scale={heroScale(0.32)}
                  hasSword={false}
                />
              </div>

              {/* Grand Citadel Judge 3-Stage Execution Animation: Verdict -> Raise Gavel High -> Slam Down! */}
              <div
                className="absolute z-20 transition-all duration-300"
                style={{
                  left: phase === 3 ? '53.5%' : phase === 2 ? '56%' : '58.5%',
                  bottom: '28%',
                  height: phase === 2 ? '48%' : '45%',
                  transform:
                    phase === 3
                      ? 'translateX(-50%) scale(1.06)'
                      : 'translateX(-50%) scale(1)',
                  transformOrigin: 'bottom center',
                  filter:
                    phase === 3
                      ? 'drop-shadow(0 0 18px rgba(239,68,68,0.95)) drop-shadow(0 6px 8px rgba(0,0,0,0.9))'
                      : 'drop-shadow(0 6px 8px rgba(0,0,0,0.9))',
                }}
              >
                <img
                  src={
                    phase === 1
                      ? '/images/logic-gate-keep/judge-verdict.webp'
                      : phase === 2
                        ? '/images/logic-gate-keep/judge-raise.webp'
                        : '/images/logic-gate-keep/judge-slam.webp'
                  }
                  alt="Grand Citadel Judge executing verdict"
                  className="h-full w-auto object-contain object-bottom"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              {/* 3-Layer Medieval Public Execution Gathering — Back Courtyard Guards, Mid-Ground Villagers & Foreground Framing Crowd (100% full heads visible, clear center view of scaffold & Judge!) */}
              {[
                // Back Courtyard Layer (flanking the wooden execution scaffold at smaller perspective scale)
                { src: 'guard-left-1.webp', left: '15%', bottom: '18%', h: '42%', z: 14, filter: 'brightness(0.74)', dur: '4.1s', delay: '0s' },
                { src: 'guard-right-2.webp', left: '85%', bottom: '18%', h: '42%', z: 14, filter: 'brightness(0.74)', dur: '4.4s', delay: '0.7s' },
                { src: 'peasant-hood-1.webp', left: '25%', bottom: '16%', h: '36%', z: 15, filter: 'brightness(0.78)', dur: '3.6s', delay: '1.1s' },
                { src: 'peasant-hood-2.webp', left: '75%', bottom: '16%', h: '36%', z: 15, filter: 'brightness(0.78)', dur: '3.9s', delay: '0.4s' },
                // Mid-Ground Courtyard Gathering (natural staggered spacing & shoulder overlap, clear center channel)
                { src: 'guard-left-2.webp', left: '7%', bottom: '5%', h: '44%', z: 22, filter: 'brightness(0.86)', dur: '4.3s', delay: '0.2s' },
                { src: 'villager-green-point.webp', left: '20%', bottom: '4%', h: '36%', z: 23, filter: 'brightness(0.88)', dur: '3.4s', delay: '1.5s' },
                { src: 'villager-dark-hood.webp', left: '31%', bottom: '2%', h: '34%', z: 24, filter: 'brightness(0.86)', dur: '3.8s', delay: '0.9s' },
                { src: 'villager-torch.webp', left: '69%', bottom: '3%', h: '42%', z: 24, filter: 'brightness(0.92) drop-shadow(0 0 8px rgba(251,146,60,0.45))', dur: '3.2s', delay: '0.3s' },
                { src: 'guard-right-1.webp', left: '92%', bottom: '5%', h: '44%', z: 22, filter: 'brightness(0.86)', dur: '4.5s', delay: '1.2s' },
                // Foreground Framing Spectators (closest to camera on outer flanks, zero obstruction of scaffold!)
                { src: 'noble-crimson.webp', left: '12%', bottom: '-4%', h: '42%', z: 30, filter: 'brightness(0.95) drop-shadow(0 -2px 6px rgba(0,0,0,0.8))', dur: '4.0s', delay: '0.6s' },
                { src: 'peasant-hood-2.webp', left: '82%', bottom: '-4%', h: '46%', z: 30, filter: 'brightness(0.90) drop-shadow(0 -2px 6px rgba(0,0,0,0.8))', dur: '3.7s', delay: '1.8s' },
              ].map((spec, idx) => (
                <div
                  key={`${spec.src}-${idx}`}
                  className="pointer-events-none absolute flex items-end justify-center"
                  style={{
                    left: spec.left,
                    bottom: spec.bottom,
                    height: spec.h,
                    zIndex: spec.z,
                    transform: 'translateX(-50%)',
                    transformOrigin: 'bottom center',
                    filter: spec.filter,
                  }}
                >
                  <img
                    src={`/images/logic-gate-keep/spectators/${spec.src}`}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-auto object-contain object-bottom"
                    style={{
                      imageRendering: 'pixelated',
                      animation: `lgkCrowdBreath ${spec.dur} ease-in-out ${spec.delay} infinite`,
                      transformOrigin: 'bottom center',
                    }}
                  />
                </div>
              ))}
              <style>{`
                @keyframes lgkCrowdBreath {
                  0%, 100% { transform: scale(1, 1); }
                  50% { transform: scale(0.992, 1.012); }
                }
              `}</style>

              {/* Verdict Impact Strike VFX */}
              {phase === 3 && (
                <>
                  <div
                    className="pointer-events-none absolute z-30"
                    style={{
                      left: '44.5%',
                      bottom: '34%',
                      width: '9.5%',
                      transform: 'translateX(-50%)',
                    }}
                  >
                    <img
                      src="/images/logic-gate-keep/vfx-impact-smash.png"
                      alt="Judgment Strike"
                      className="h-auto w-full"
                      style={{
                        imageRendering: 'pixelated',
                        filter: 'drop-shadow(0 0 16px rgba(239,68,68,0.95))',
                      }}
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-0 z-25 animate-pulse bg-red-600/18" />
                </>
              )}

              {/* Header Badge + Skip Button */}
              <div className="absolute left-3 top-3 z-30 flex items-center gap-2 border border-red-500/80 bg-red-950/90 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-red-200">
                <Scale size={13} className="text-amber-300" />
                <span>
                  {phase === 1 ? 'GRAND CITADEL TRIBUNAL' : 'VERDICT: DEATH SENTENCE'}
                </span>
              </div>

              <button
                type="button"
                onClick={onDone}
                className="absolute right-3 top-3 z-30 inline-flex items-center gap-1.5 border border-red-400/70 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-red-200 hover:bg-red-600 hover:text-white transition"
              >
                <FastForward size={12} /> Skip
              </button>
            </>
          )}
        </LogicGateCutsceneBackdrop>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t-2 border-rose-800/80 bg-[#18070e] px-4 py-3.5">
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-black uppercase tracking-widest text-rose-400">
            {phase === 0 ? `${setting.name.toUpperCase()} · BREACH REPORT` : 'GRAND CITADEL JUDGE · TRIBUNAL VERDICT'}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-rose-100">
            {phase === 0 &&
              `The defenses of ${setting.name} have failed! Monsters slipped past your watch, and the Grand Citadel Judge summons you...`}
            {phase === 1 &&
              '“You swore to guard Logic Gate Keep by the Laws of Control Structures, yet you let threats walk straight inside!”'}
            {phase === 2 &&
              '“GUILTY OF BROKEN LOGIC! BY GRAND CITADEL DECREE — YOU ARE SENTENCED TO DEATH!”'}
          </p>
        </div>
        <button
          type="button"
          onClick={onDone}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition shadow-[0_3px_0_#78350f]"
        >
          Continue <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

// ── 3. VICTORY CUTSCENE: DESCEND FOR THE GEM, INCANTATION & ROYAL CELEBRATION ─

interface LogicGateVictoryCutsceneProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  onDone: () => void;
}

const INCANTATION_LINES = [
  'if (gateSecured && bossDefeated) {',
  '  switch (realm) { case LOGIC_KEEP: purifyGem(); break; }',
  '  return EDEN_DAWN; // Logic Gate Keep is purified!',
];

export function LogicGateVictoryCutscene({
  tier,
  characterConfig,
  onDone,
}: LogicGateVictoryCutsceneProps) {
  const [phase, setPhase] = useState<'descend' | 'chant1' | 'chant2' | 'chant3' | 'purified'>(
    'descend'
  );
  const startSettingId = settingIdForTier(tier);
  const isPurified = phase === 'purified';
  const activeSetting = LOGIC_GATE_SETTINGS[startSettingId];

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setPhase('chant1');
      pixelSfx.playHintScroll();
    }, 2000);
    const t2 = window.setTimeout(() => {
      setPhase('chant2');
      pixelSfx.playCriticalSlash();
    }, 4000);
    const t3 = window.setTimeout(() => {
      setPhase('chant3');
      pixelSfx.playCriticalSlash();
    }, 6000);
    const t4 = window.setTimeout(() => {
      setPhase('purified');
      pixelSfx.playPurifyVictory();
    }, 8000);
    const t5 = window.setTimeout(() => {
      onDone();
    }, 11800);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
    };
  }, [onDone]);

  const chantIndex =
    phase === 'chant1' ? 0 : phase === 'chant2' ? 1 : phase === 'chant3' ? 2 : -1;

  return (
    <div className="overflow-hidden rounded-sm border-2 border-emerald-500/80 bg-[#071a16] shadow-[0_8px_0_#04070e]">
      {!isPurified ? (
        <LogicGateCutsceneKeepStageFrame
          stage={
            <LogicGateKeepStage
              settingId={startSettingId}
              borderClassOverride="border-0"
              balconyLayer={(metrics) =>
                phase === 'descend' ? (
                  <div
                    className="absolute transition-all duration-700"
                    style={{
                      left: `${(metrics.anchors.balcony.centerX * 100).toFixed(2)}%`,
                      bottom: `${normYToBottomPct(metrics.anchors.balcony.floorY).toFixed(2)}%`,
                      transform: 'translateX(-50%)',
                      transformOrigin: 'bottom center',
                    }}
                  >
                    <BattlePixelHero
                      config={characterConfig}
                      pose="run"
                      facing={1}
                      scale={metrics.heroScaleForNormHeight(metrics.anchors.balcony.avatarHeightNorm)}
                      hasSword={false}
                      hasStaff
                    />
                  </div>
                ) : null
              }
              bridgeLayer={(metrics) => (
                <>
                  <div
                    className="absolute transition-all duration-700"
                    style={{
                      left: `${(metrics.anchors.bridge.gemX * 100).toFixed(2)}%`,
                      bottom: `${normYToBottomPct(metrics.anchors.bridge.gemY).toFixed(2)}%`,
                      width: '4.4%',
                      transform: 'translateX(-50%)',
                      filter:
                        chantIndex >= 0
                          ? 'drop-shadow(0 0 16px rgba(56,189,248,0.95))'
                          : 'brightness(0.85)',
                    }}
                  >
                    <img
                      src="/images/logic-gate-keep/relic-royal-gem.png"
                      alt="Logic Gate Keep Gem"
                      className="h-auto w-full animate-pulse"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  </div>

                  {phase !== 'descend' && (
                    <div
                      className="absolute transition-all duration-700"
                      style={{
                        left: `${(metrics.anchors.bridge.heroCutsceneX * 100).toFixed(2)}%`,
                        bottom: `${normYToBottomPct(metrics.anchors.bridge.groundY).toFixed(2)}%`,
                        transform: 'translateX(-50%)',
                        transformOrigin: 'bottom center',
                        filter: activeSetting.spriteFilter,
                      }}
                    >
                      <BattlePixelHero
                        config={characterConfig}
                        pose={chantIndex >= 0 ? 'chant' : 'dance'}
                        facing={1}
                        scale={metrics.heroScaleForNormHeight(metrics.anchors.bridge.heroCutsceneHeightNorm)}
                        hasSword={false}
                        hasStaff={false}
                      />
                    </div>
                  )}

                  {/* Dedicated Flying C++ Control-Structure Syntax Tokens & Arcane Beam streaming from Hero's Chanting Hands -> Royal Logic Gem! */}
                  {chantIndex >= 0 && (
                    <>
                      <svg
                        viewBox="0 0 1000 320"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                        aria-hidden="true"
                      >
                        <line
                          x1={Math.round(metrics.anchors.bridge.heroCutsceneX * 1000 + 22)}
                          y1={Math.round(metrics.anchors.bridge.groundY * 320 - 38)}
                          x2={Math.round(metrics.anchors.bridge.gemX * 1000)}
                          y2={Math.round(metrics.anchors.bridge.gemY * 320 - 16)}
                          stroke="#38bdf8"
                          strokeWidth={4 + chantIndex * 2}
                          strokeDasharray="10 7"
                          opacity={0.78}
                        />
                        <line
                          x1={Math.round(metrics.anchors.bridge.heroCutsceneX * 1000 + 22)}
                          y1={Math.round(metrics.anchors.bridge.groundY * 320 - 38)}
                          x2={Math.round(metrics.anchors.bridge.gemX * 1000)}
                          y2={Math.round(metrics.anchors.bridge.gemY * 320 - 16)}
                          stroke="#fef08a"
                          strokeWidth={2 + chantIndex}
                          opacity={0.85}
                        />
                      </svg>
                      {['if (true)', 'else', 'switch', 'case:', 'break;', '&&', '||'].map((tok, i) => (
                        <span
                          key={tok}
                          className="pointer-events-none absolute z-30 whitespace-nowrap rounded-sm border border-sky-300/85 bg-[#071a2f]/90 px-1.5 py-0.5 font-mono text-[9px] font-black text-amber-200 shadow-[0_0_10px_rgba(56,189,248,0.85)]"
                          style={{
                            left: `${(metrics.anchors.bridge.heroCutsceneX * 100 + 2).toFixed(1)}%`,
                            bottom: `${(normYToBottomPct(metrics.anchors.bridge.groundY) + 10).toFixed(1)}%`,
                            animation: `lgkSyntaxFly 1.5s ease-in-out ${(i * 0.22).toFixed(2)}s infinite`,
                          }}
                        >
                          {tok}
                        </span>
                      ))}
                      <style>{`
                        @keyframes lgkSyntaxFly {
                          0%   { transform: translate(0px, 0px) scale(0.8); opacity: 0; }
                          18%  { opacity: 1; }
                          55%  { transform: translate(62px, -22px) scale(1.08); opacity: 1; }
                          100% { transform: translate(128px, -10px) scale(0.7); opacity: 0; }
                        }
                      `}</style>
                    </>
                  )}
                </>
              )}
            />
          }
          overlay={
            <>
              <div className="absolute left-3 top-3 flex items-center gap-2 border border-amber-400/80 bg-black/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-amber-200">
                <Sparkles size={13} className="text-sky-300" />
                <span>
                  {phase === 'descend'
                    ? 'DESCENDING TO THE LOGIC GEM'
                    : 'INCANTATION OF LOGIC GATE KEEP'}
                </span>
              </div>

              <button
                type="button"
                onClick={onDone}
                className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-amber-400/80 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition"
              >
                <FastForward size={12} /> Skip
              </button>
            </>
          }
        />
      ) : (
        <LogicGateVictoryCelebrationStage
          characterConfig={characterConfig}
          headerLabel="ROYAL CELEBRATION · LOGIC GATE KEEP PURIFIED!"
          onSkip={onDone}
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t-2 border-emerald-700/70 bg-[#071a16] px-4 py-3.5">
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
            {phase === 'descend'
              ? 'LOGIC GATE KEEP · CLAIMING THE RELIC'
              : chantIndex >= 0
                ? `CHANTING THE INCANTATION (${chantIndex + 1}/3)`
                : 'GRAND CITADEL JUDGE · REALM PURIFIED'}
          </div>
          <p className={`mt-1 text-xs sm:text-sm ${chantIndex >= 0 ? 'font-mono font-bold text-amber-200' : 'text-emerald-50'}`}>
            {phase === 'descend' &&
              'You descend from the Guardhouse Balcony to claim the Royal Logic Gate Gem!'}
            {chantIndex >= 0 && INCANTATION_LINES[chantIndex]}
            {isPurified &&
              '“Hmph... Splendid logic, Gatekeeper. Ha! The entire Citadel celebrates your triumph!” ♪'}
          </p>
        </div>

        <button
          type="button"
          onClick={onDone}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition shadow-[0_3px_0_#78350f]"
        >
          <Trophy size={14} /> Claim Victory Rewards
        </button>
      </div>
    </div>
  );
}

/**
 * Shared Victory Celebration Courtyard Scene used in both the Victory Cutscene finale
 * and the Victory Summary screen: dancing avatar, glowing Gem, dignified chuckling Judge,
 * and joyful jumping/cheering NPCs in the crowd.
 */
export function LogicGateVictoryCelebrationStage({
  characterConfig,
  headerLabel,
  centerBanner,
  onSkip,
}: {
  characterConfig: CharacterConfig;
  headerLabel?: string;
  centerBanner?: React.ReactNode;
  onSkip?: () => void;
}) {
  const crowdCheers = [
    { id: 'ch-1', left: '10%', bottom: '32%', text: 'HUZZAH!', delay: '0s' },
    { id: 'ch-2', left: '24%', bottom: '36%', text: 'OUR HERO! ♪', delay: '0.35s' },
    { id: 'ch-3', left: '75%', bottom: '35%', text: 'BRAVO!', delay: '0.18s' },
    { id: 'ch-4', left: '89%', bottom: '31%', text: 'CHEERS! ♪', delay: '0.48s' },
  ];

  const confettiPieces = [
    { left: '8%', delay: '0s', dur: '2.6s', color: '#facc15' },
    { left: '15%', delay: '0.7s', dur: '2.9s', color: '#38bdf8' },
    { left: '22%', delay: '0.3s', dur: '2.4s', color: '#f87171' },
    { left: '30%', delay: '1.1s', dur: '2.7s', color: '#34d399' },
    { left: '38%', delay: '0.5s', dur: '2.5s', color: '#fbbf24' },
    { left: '62%', delay: '0.2s', dur: '2.8s', color: '#c084fc' },
    { left: '70%', delay: '0.9s', dur: '2.5s', color: '#38bdf8' },
    { left: '78%', delay: '0.4s', dur: '2.7s', color: '#facc15' },
    { left: '85%', delay: '1.2s', dur: '2.4s', color: '#f87171' },
    { left: '92%', delay: '0.6s', dur: '2.9s', color: '#34d399' },
  ];

  return (
    <LogicGateCutsceneBackdrop
      bgPath="/images/logic-gate-keep/bg-cutscene-victory.webp"
      alt="Royal Celebration Courtyard Victory"
      borderClass="border-amber-400 shadow-[0_6px_0_#0b1d28]"
    >
      {(heroScale) => (
        <>
          <style jsx>{`
            @keyframes lgkCheerBubbleBob {
              0%, 100% {
                transform: translateX(-50%) translateY(0px);
                opacity: 0.94;
              }
              50% {
                transform: translateX(-50%) translateY(-6px);
                opacity: 1;
              }
            }
            @keyframes lgkConfettiFall {
              0% {
                top: -6%;
                transform: translateX(0px) rotate(0deg);
                opacity: 0;
              }
              10% {
                opacity: 0.95;
              }
              90% {
                opacity: 0.9;
              }
              100% {
                top: 96%;
                transform: translateX(18px) rotate(320deg);
                opacity: 0;
              }
            }
            @keyframes lgkJudgeChuckle {
              0%, 60%, 100% {
                transform: translateX(-50%) translateY(0px);
              }
              68%, 82% {
                transform: translateX(-50%) translateY(-2px);
              }
              75%, 90% {
                transform: translateX(-50%) translateY(1px);
              }
            }
          `}</style>

          {/* Golden celebration glow */}
          <div className="pointer-events-none absolute inset-0 z-[5] animate-pulse bg-gradient-to-t from-amber-300/12 via-transparent to-sky-200/10" />

          {/* Drifting celebration confetti over the courtyard & cheering crowd */}
          {confettiPieces.map((p, idx) => (
            <span
              key={`conf-${idx}`}
              className="pointer-events-none absolute z-[17] h-2 w-1.5 rounded-[1px]"
              style={{
                left: p.left,
                top: '-6%',
                backgroundColor: p.color,
                animation: `lgkConfettiFall ${p.dur} linear ${p.delay} infinite`,
              }}
            />
          ))}

          {/* Floating cheer callouts rising from the bystander crowds */}
          {crowdCheers.map((c) => (
            <div
              key={c.id}
              className="pointer-events-none absolute z-[19] w-max whitespace-nowrap rounded-sm border border-amber-300/85 bg-[#0b192c]/92 px-2 py-0.5 text-[9px] font-black tracking-wide text-amber-200 shadow-md"
              style={{
                left: c.left,
                bottom: c.bottom,
                animation: `lgkCheerBubbleBob 1.15s ease-in-out ${c.delay} infinite`,
              }}
            >
              {c.text}
            </div>
          ))}

          {/* Activated Royal Logic Gate Gem floating between the hero and the Judge */}
          <div
            className="pointer-events-none absolute z-20 animate-pulse"
            style={{
              left: '51.5%',
              bottom: '24%',
              width: '4.6%',
              transform: 'translateX(-50%)',
              filter:
                'drop-shadow(0 0 20px rgba(56,189,248,1)) drop-shadow(0 0 32px rgba(251,191,36,0.95))',
            }}
          >
            <img
              src="/images/logic-gate-keep/relic-royal-gem.png"
              alt="Activated Logic Gate Gem"
              className="h-auto w-full"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Victorious Dancing Student Avatar in the center promenade */}
          <div
            className="pointer-events-none absolute z-[22]"
            style={{
              left: '44.5%',
              bottom: '9.5%',
              transform: 'translateX(-50%)',
              transformOrigin: 'bottom center',
              filter: 'drop-shadow(0 5px 6px rgba(15,23,42,0.75))',
            }}
          >
            <div className="relative">
              <div className="pointer-events-none absolute -top-7 left-1/2 w-max -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-300 bg-amber-950/95 px-2.5 py-0.5 text-[10px] font-black text-amber-200 shadow">
                GREAT JOB! ♪
              </div>
              <BattlePixelHero
                config={characterConfig}
                pose="dance"
                facing={1}
                scale={heroScale(0.35)}
                hasSword={false}
              />
            </div>
          </div>

          {/* Grand Citadel Judge congratulating & giving a dignified, restrained chuckle */}
          <div
            className="pointer-events-none absolute z-[21] flex items-end justify-center"
            style={{
              left: '60.5%',
              bottom: '9.5%',
              height: '41%',
              transformOrigin: 'bottom center',
              filter: 'drop-shadow(0 6px 7px rgba(15,23,42,0.78))',
              animation: 'lgkJudgeChuckle 2.4s ease-in-out infinite',
            }}
          >
            <div className="pointer-events-none absolute -top-11 left-1/2 w-max max-w-[195px] -translate-x-1/2 rounded-sm border-2 border-amber-400 bg-[#18080e]/95 px-2.5 py-1 text-center shadow-lg">
              <div className="text-[8px] font-black uppercase tracking-wider text-amber-300">
                Grand Citadel Judge
              </div>
              <div className="text-[9px] font-bold leading-tight text-amber-100">
                &ldquo;Hmph… Ha! Well done, Gatekeeper!&rdquo;
              </div>
            </div>
            <img
              src="/images/logic-gate-keep/npc-citadel-judge.webp"
              alt="Grand Citadel Judge congratulating"
              className="h-full w-auto max-w-none object-contain object-bottom"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {headerLabel && (
            <div className="absolute left-3 top-3 z-30 flex items-center gap-2 border border-amber-400/80 bg-black/80 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-amber-200">
              <Sparkles size={13} className="text-sky-300" />
              <span>{headerLabel}</span>
            </div>
          )}

          {centerBanner && (
            <div className="absolute inset-x-0 top-3 z-30 flex justify-center">
              {centerBanner}
            </div>
          )}

          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="absolute right-3 top-3 z-30 inline-flex items-center gap-1.5 border border-amber-400/80 bg-black/85 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition"
            >
              <FastForward size={12} /> Skip
            </button>
          )}
        </>
      )}
    </LogicGateCutsceneBackdrop>
  );
}
