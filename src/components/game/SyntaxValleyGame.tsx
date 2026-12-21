'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
  Clock,
  ShieldAlert,
  Sword,
  MessageSquare,
  Code2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  LogOut,
  FastForward,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import {
  GeneratedSyntaxEncounter,
  SYNTAX_VALLEY_MONSTERS,
  evaluateSyntaxCodingAnswer,
  generateSyntaxValleyRun,
} from '@/lib/game-engine/syntax-valley-bank';
import {
  PixelCharacter,
  CharacterConfig,
} from '@/components/character/PixelCharacter';
import {
  AnimePixelSprite,
  PixelArcaneBlade,
  PixelForestStageBackdrop,
  PixelSlashVfx,
} from './PixelBattleSprites';

interface SyntaxValleyGameProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  characterReady: boolean;
  timerSeconds: number | null;
  onComplete: (correctCount: number, totalEncounters: number) => Promise<void> | void;
  onFailed: (
    correctCount: number,
    totalEncounters: number,
    reason: 'hearts' | 'timeout' | 'anticheat'
  ) => Promise<void> | void;
  onExit: () => void;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Compact RPG-style Horizontal Health / Status Bar matching SmartLearn's pixel-art language */
function CompactRpgStatusBar({
  name,
  levelTag,
  current,
  max,
  barColor,
  statusPill,
  align = 'left',
}: {
  name: string;
  levelTag: string;
  current: number;
  max: number;
  barColor: 'emerald' | 'rose' | 'sky';
  statusPill?: string;
  align?: 'left' | 'right';
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((current / max) * 100))) : 0;
  const fillClass =
    barColor === 'rose'
      ? 'bg-gradient-to-r from-rose-600 to-rose-400'
      : barColor === 'sky'
        ? 'bg-gradient-to-r from-sky-600 to-cyan-300'
        : 'bg-gradient-to-r from-emerald-600 to-lime-400';

  return (
    <div
      className={`w-44 sm:w-52 border-2 border-[#3c2d1f] bg-[#0b0e12]/90 px-2.5 py-1.5 shadow-[0_3px_0_#000] ${
        align === 'right' ? 'text-right' : 'text-left'
      }`}
    >
      <div className={`flex items-center justify-between gap-1.5 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        <span className="truncate text-[10px] font-black uppercase tracking-wide text-amber-100">
          {name}
        </span>
        <span className="shrink-0 border border-amber-500/40 bg-amber-950/80 px-1 py-0.5 text-[8px] font-black text-amber-300">
          {levelTag}
        </span>
      </div>
      {/* Pixel HP Bar Track */}
      <div className="mt-1.5 h-2.5 w-full border border-black bg-[#1b1f26] p-[1px]">
        <div
          className={`h-full transition-all duration-300 ${fillClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className={`mt-1 flex items-center justify-between text-[9px] font-mono ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        <span className="font-bold text-stone-200">
          {barColor === 'sky' ? `TRUST ${current}/${max}` : `HP ${current}/${max}`}
        </span>
        {statusPill && (
          <span className="px-1 bg-white/10 text-[8px] font-bold uppercase text-amber-200">
            {statusPill}
          </span>
        )}
      </div>
    </div>
  );
}

export function SyntaxValleyGame({
  tier,
  characterConfig,
  characterReady,
  timerSeconds,
  onComplete,
  onFailed,
  onExit,
}: SyntaxValleyGameProps) {
  const monsterMeta = SYNTAX_VALLEY_MONSTERS[tier];
  const monsterMaxHp = tier === 'easy' ? 100 : tier === 'intermediate' ? 250 : 500;
  const monsterLv = tier === 'easy' ? 'LV.2' : tier === 'intermediate' ? 'LV.6' : 'BOSS LV.10';

  const [encounters, setEncounters] = useState<GeneratedSyntaxEncounter[]>(() =>
    generateSyntaxValleyRun(tier)
  );
  const [cutsceneStep, setCutsceneStep] = useState<0 | 1 | 2 | 3>(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(timerSeconds);

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [studentCode, setStudentCode] = useState('');
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    explanation: string;
    sampleSolution?: string;
  } | null>(null);

  const [avatarAction, setAvatarAction] = useState<'idle' | 'running' | 'attacking' | 'hurt' | 'cheering'>('idle');
  const [vfxType, setVfxType] = useState<'none' | 'attack' | 'heal' | 'hurt'>('none');
  const [floatingText, setFloatingText] = useState<{ text: string; color: string; id: number } | null>(null);
  const [hitFlash, setHitFlash] = useState(false);

  const [tabSwitches, setTabSwitches] = useState(0);
  const [antiCheatWarning, setAntiCheatWarning] = useState<string | null>(null);
  const [runEnded, setRunEnded] = useState<'none' | 'hearts' | 'timeout' | 'anticheat' | 'completed'>('none');
  const endedRef = useRef(false);

  const currentEncounter = encounters[currentIndex] || null;

  useEffect(() => {
    if (currentEncounter?.mode === 'coding') {
      setStudentCode(currentEncounter.question.codingChallenge.starterCode);
    } else {
      setStudentCode('');
    }
    setSelectedOptionId(null);
    setFeedback(null);
    setHitFlash(false);
    setVfxType('none');
    setFloatingText(null);
  }, [currentIndex, currentEncounter]);

  // Cutscene smooth auto-advance
  useEffect(() => {
    if (cutsceneStep >= 3) return;
    const t = window.setTimeout(() => {
      setCutsceneStep((prev) => (prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 3));
    }, 3800);
    return () => window.clearTimeout(t);
  }, [cutsceneStep]);

  // Whole-Realm Countdown Timer
  useEffect(() => {
    if (cutsceneStep < 3 || runEnded !== 'none' || remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      if (!endedRef.current) {
        endedRef.current = true;
        setRunEnded('timeout');
        void onFailed(score, encounters.length, 'timeout');
      }
      return;
    }
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [cutsceneStep, runEnded, remainingSeconds, score, encounters.length, onFailed]);

  // Anti-Cheat Tab-Switch Guard
  useEffect(() => {
    if (cutsceneStep < 3 || runEnded !== 'none') return;

    const handleVisibilityChange = () => {
      if (!document.hidden || endedRef.current) return;
      setTabSwitches((prevCount) => {
        const nextCount = prevCount + 1;
        setHearts((prevHearts) => {
          const nextHearts = Math.max(0, prevHearts - 1);
          if (nextHearts === 0) {
            endedRef.current = true;
            setRunEnded('anticheat');
            setAntiCheatWarning(
              'Anti-Cheat Triggered: You switched tabs and lost your final shield. This run has ended.'
            );
            void onFailed(score, encounters.length, 'anticheat');
          } else {
            setAntiCheatWarning(
              `Anti-Cheat Warning (${nextCount}): Tab switching is prohibited during Syntax Valley! (-1 Shield)`
            );
          }
          return nextHearts;
        });
        return nextCount;
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [cutsceneStep, runEnded, score, encounters.length, onFailed]);

  const frameBorder = useMemo(() => {
    if (tier === 'advanced') return 'border-rose-600/80';
    if (tier === 'intermediate') return 'border-purple-500/80';
    return 'border-emerald-600/80';
  }, [tier]);

  const handleSubmitAnswer = () => {
    if (!currentEncounter || feedback || runEnded !== 'none') return;

    let isCorrect = false;
    let message = '';
    let sampleSolution: string | undefined;

    if (currentEncounter.mode === 'coding') {
      const result = evaluateSyntaxCodingAnswer(currentEncounter.question, studentCode);
      isCorrect = result.isCorrect;
      message = result.feedback;
      sampleSolution = currentEncounter.question.codingChallenge.sampleSolution;
    } else {
      if (!selectedOptionId) return;
      const chosen = currentEncounter.shuffledOptions.find((o) => o.id === selectedOptionId);
      if (!chosen) return;
      isCorrect = chosen.isCorrect;
      message = isCorrect
        ? `${currentEncounter.npcName}: "Thank you, adventurer! That fixed our C++ issue!"`
        : `${currentEncounter.npcName}: "Hmm, that doesn't compile right..." (-1 Shield)`;
    }

    const nextScore = isCorrect ? score + 1 : score;
    const nextHearts = isCorrect ? hearts : Math.max(0, hearts - 1);

    setScore(nextScore);
    setHearts(nextHearts);

    if (isCorrect) {
      setAvatarAction(currentEncounter.kind === 'monster' ? 'attacking' : 'cheering');
      setVfxType(currentEncounter.kind === 'monster' ? 'attack' : 'heal');
      setHitFlash(true);
      setFloatingText({
        text: currentEncounter.kind === 'monster' ? `-${monsterMaxHp} CRIT!` : '+TRUST UP!',
        color: currentEncounter.kind === 'monster' ? 'text-amber-300' : 'text-emerald-300',
        id: Date.now(),
      });
    } else {
      setAvatarAction('hurt');
      setVfxType('hurt');
      setFloatingText({
        text: '-1 SHIELD',
        color: 'text-rose-400',
        id: Date.now(),
      });
    }

    window.setTimeout(() => {
      setAvatarAction('idle');
      setVfxType('none');
    }, 650);

    setFeedback({
      isCorrect,
      message,
      explanation: currentEncounter.question.explanation,
      sampleSolution,
    });

    if (nextHearts === 0 && !endedRef.current) {
      endedRef.current = true;
      setRunEnded('hearts');
      void onFailed(nextScore, encounters.length, 'hearts');
    }
  };

  const handleNextEncounter = () => {
    if (runEnded !== 'none') return;
    const nextIdx = currentIndex + 1;
    if (nextIdx >= encounters.length) {
      if (!endedRef.current) {
        endedRef.current = true;
        setRunEnded('completed');
        void onComplete(score, encounters.length);
      }
    } else {
      setAvatarAction('running');
      window.setTimeout(() => {
        setAvatarAction('idle');
        setCurrentIndex(nextIdx);
      }, 520);
    }
  };

  const handleRestart = () => {
    endedRef.current = false;
    setEncounters(generateSyntaxValleyRun(tier));
    setCutsceneStep(3);
    setCurrentIndex(0);
    setHearts(3);
    setScore(0);
    setRemainingSeconds(timerSeconds);
    setTabSwitches(0);
    setAntiCheatWarning(null);
    setRunEnded('none');
    setFeedback(null);
    setAvatarAction('idle');
    setVfxType('none');
  };

  // ── ANIMATED ANIME PIXEL-ART CUTSCENE ──────────────────────────────────────
  if (cutsceneStep < 3) {
    const scenes = [
      {
        chapter: 'SCENE 1 / 3 · THE CHASE',
        speaker: 'NARRATOR',
        text: `Branches snap behind you! A ${monsterMeta.name} stalks through the pines as you sprint down the Syntax Valley trail...`,
      },
      {
        chapter: 'SCENE 2 / 3 · THE SYNTAX BLADE',
        speaker: 'DISCOVERY',
        text: 'You skid to a halt before a mossy rune stone—the Arcane Syntax Blade gleams inside! You pull it free in a burst of cyan light!',
      },
      {
        chapter: 'SCENE 3 / 3 · STAND YOUR GROUND',
        speaker: 'SYNTAX VALLEY',
        text: `Monsters challenge you to LIVE C++ CODING duels; villagers ask MULTIPLE-CHOICE help. Survive ${monsterMeta.encounterCount} random encounters!`,
      },
    ];
    const scene = scenes[cutsceneStep];

    return (
      <div className={`overflow-hidden border-2 ${frameBorder} bg-[#070d0a] shadow-2xl`}>
        <div className="flex items-center justify-between bg-black px-4 py-2.5 border-b border-white/10">
          <span
            className="text-[9px] font-bold uppercase tracking-widest text-amber-300"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            {scene.chapter}
          </span>
          <button
            type="button"
            onClick={() => setCutsceneStep(3)}
            className="inline-flex items-center gap-1 border border-stone-700 bg-stone-900 px-2.5 py-1 text-[9px] font-bold uppercase text-stone-200 hover:border-amber-400 hover:text-amber-300"
          >
            Skip <FastForward size={11} />
          </button>
        </div>

        <div className="relative h-60 w-full overflow-hidden">
          <PixelForestStageBackdrop tier={tier} scrolling={cutsceneStep === 0} />

          {cutsceneStep === 0 && (
            <div className="relative z-10 flex h-full w-full items-end justify-between px-10 sm:px-24 pb-4">
              <div className="pixel-stalk-lunge opacity-95">
                <AnimePixelSprite kind="monster" tier={tier} hitFlash={false} />
              </div>
              <div className="relative flex items-end">
                <span className="pixel-dust absolute -left-4 bottom-2 h-2.5 w-2.5 bg-amber-200/70" />
                <span className="pixel-dust absolute -left-7 bottom-1 h-2 w-2 bg-stone-300/60" style={{ animationDelay: '0.25s' }} />
                <div className="pixel-run-stride">
                  {characterReady && <PixelCharacter config={characterConfig} size={0.24} animate={true} />}
                </div>
              </div>
            </div>
          )}

          {cutsceneStep === 1 && (
            <div className="relative z-10 flex h-full w-full items-end justify-center gap-6 pb-4">
              <div className="pixel-idle-breathe">
                {characterReady && <PixelCharacter config={characterConfig} size={0.25} animate={true} />}
              </div>
              <div className="flex flex-col items-center">
                <PixelArcaneBlade className="h-14 w-14 pixel-sword-draw" />
                <div className="mt-1 h-5 w-14 border-2 border-stone-500 bg-stone-700 shadow-inner" />
              </div>
            </div>
          )}

          {cutsceneStep === 2 && (
            <div className="relative z-10 flex h-full w-full items-end justify-between px-12 sm:px-28 pb-4">
              <div className="flex items-end gap-0.5 pixel-idle-breathe">
                {characterReady && <PixelCharacter config={characterConfig} size={0.24} animate={true} />}
                <PixelArcaneBlade className="h-11 w-11 mb-4" />
              </div>
              <AnimePixelSprite kind="monster" tier={tier} hitFlash={false} />
            </div>
          )}
        </div>

        <div className="border-t-2 border-amber-500/70 bg-[#0b1116] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span
              className="inline-block bg-amber-400 px-2 py-0.5 text-[8px] font-black uppercase text-amber-950"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              {scene.speaker}
            </span>
            <p className="text-xs sm:text-sm leading-6 text-emerald-50">{scene.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setCutsceneStep((prev) => ((prev + 1) as 0 | 1 | 2 | 3))}
            className="shrink-0 inline-flex items-center justify-center gap-2 border-2 border-amber-400 bg-amber-400 px-4 py-2.5 text-[10px] font-black uppercase text-amber-950 hover:bg-amber-300"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            {cutsceneStep === 2 ? 'Start' : 'Next'} <ArrowRight size={13} />
          </button>
        </div>
      </div>
    );
  }

  // ── FAILED RUN SCREEN ──────────────────────────────────────────────────────
  if (runEnded === 'hearts' || runEnded === 'timeout' || runEnded === 'anticheat') {
    const title =
      runEnded === 'timeout'
        ? 'Time Expired!'
        : runEnded === 'anticheat'
          ? 'Run Terminated (Anti-Cheat)'
          : 'Defeated in Syntax Valley!';
    const detail =
      runEnded === 'timeout'
        ? 'The whole-realm countdown reached 00:00. Your prior personal best remains safe.'
        : runEnded === 'anticheat'
          ? 'Tab switching drained your remaining shields. Stay on this tab to complete timed realms.'
          : `You ran out of shield hearts against the ${monsterMeta.name}. Your prior personal best remains preserved.`;

    return (
      <div className="border-2 border-rose-700 bg-[#180a0d] p-8 text-center space-y-4">
        <ShieldAlert size={44} className="mx-auto text-rose-400" />
        <h2 className="text-xl font-black text-rose-200">{title}</h2>
        <p className="mx-auto max-w-lg text-xs leading-6 text-stone-300">{detail}</p>
        <p className="text-xs font-mono text-amber-300">
          Encounters Cleared: {score} / {encounters.length}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-5 py-2.5 text-xs font-black uppercase text-amber-950 hover:bg-amber-300"
          >
            <RotateCcw size={14} /> Retry (New Random Run)
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 border border-stone-600 bg-stone-900 px-5 py-2.5 text-xs font-bold uppercase text-stone-200 hover:border-stone-400"
          >
            <LogOut size={14} /> Exit to Realms
          </button>
        </div>
      </div>
    );
  }

  if (!currentEncounter) return null;

  const isLowTime = remainingSeconds !== null && remainingSeconds <= 60;
  const isMidTime = remainingSeconds !== null && remainingSeconds <= 120 && remainingSeconds > 60;
  const enemyHpCurrent = feedback?.isCorrect ? 0 : monsterMaxHp;
  const npcTrustCurrent = feedback?.isCorrect ? 100 : 25;

  const avatarMotionClass =
    avatarAction === 'running'
      ? 'pixel-run-stride'
      : avatarAction === 'attacking'
        ? 'pixel-dash-anim'
        : avatarAction === 'hurt'
          ? 'pixel-hurt-anim'
          : avatarAction === 'cheering'
            ? 'pixel-idle-float'
            : 'pixel-idle-breathe';

  return (
    <div className="space-y-4">
      {/* ── TOP HUD BAR (Stage, Hearts, Whole-Realm Timer, Anti-Cheat) ── */}
      <div className={`flex flex-wrap items-center justify-between gap-3 border-2 ${frameBorder} bg-[#09120e] px-4 py-3`}>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="border border-amber-500/70 bg-amber-950/70 px-2.5 py-1 text-[9px] font-black uppercase text-amber-300"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            SYNTAX VALLEY · {tier.toUpperCase()}
          </span>
          <span className="text-xs font-mono font-bold text-emerald-200">
            Stage {currentIndex + 1}/{encounters.length}
          </span>
          <span className="text-xs font-mono text-lime-300">Score: {score}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1" aria-label={`${hearts} hearts remaining`}>
            {[1, 2, 3].map((h) => (
              <Heart
                key={h}
                size={16}
                className={h <= hearts ? 'fill-rose-500 text-rose-400' : 'text-stone-700'}
              />
            ))}
          </div>

          {remainingSeconds !== null ? (
            <div
              className={`inline-flex items-center gap-1.5 border px-3 py-1 font-mono text-xs font-black ${
                isLowTime
                  ? 'animate-pulse border-rose-500 bg-rose-950 text-rose-200'
                  : isMidTime
                    ? 'border-amber-500 bg-amber-950 text-amber-200'
                    : 'border-sky-600 bg-sky-950/80 text-sky-200'
              }`}
            >
              <Clock size={14} />
              <span>{formatCountdown(remainingSeconds)}</span>
            </div>
          ) : (
            <span className="border border-emerald-800 bg-emerald-950/70 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
              Untimed
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1 border px-2 py-1 text-[9px] font-bold uppercase ${
              tabSwitches > 0
                ? 'border-rose-500 bg-rose-950 text-rose-200'
                : 'border-emerald-700 bg-emerald-950/70 text-emerald-300'
            }`}
            title="Switching browser tabs during a live run deducts 1 shield heart"
          >
            <ShieldAlert size={11} /> Anti-Cheat
          </span>

          <button
            type="button"
            onClick={onExit}
            className="border border-stone-700 bg-stone-900 px-2.5 py-1 text-[10px] font-bold uppercase text-stone-300 hover:border-amber-400"
          >
            Exit
          </button>
        </div>
      </div>

      {antiCheatWarning && (
        <div role="alert" className="flex items-center gap-2 border-2 border-rose-500 bg-rose-950/80 px-4 py-2.5 text-xs text-rose-100">
          <AlertTriangle size={16} className="shrink-0 text-rose-300" />
          <span>{antiCheatWarning}</span>
        </div>
      )}

      {/* ── 2D HORIZONTAL SIDE-VIEW ANIME PIXEL-ART BATTLEFIELD ── */}
      <div className={`overflow-hidden border-2 ${frameBorder} bg-[#09120e] shadow-xl`}>
        <div className="relative h-64 w-full overflow-hidden border-b-2 border-black/70">
          <PixelForestStageBackdrop tier={tier} scrolling={avatarAction === 'running'} />

          {/* Compact RPG Health Bars positioned cleanly at top corners (never obscuring sprites) */}
          <div className="absolute left-3 right-3 top-3 z-20 flex items-start justify-between gap-2">
            <CompactRpgStatusBar
              name="Adventurer"
              levelTag="PLMun"
              current={hearts}
              max={3}
              barColor="emerald"
              statusPill={avatarAction === 'attacking' ? 'SLASH!' : 'READY'}
              align="left"
            />
            {currentEncounter.kind === 'monster' ? (
              <CompactRpgStatusBar
                name={monsterMeta.name}
                levelTag={monsterLv}
                current={enemyHpCurrent}
                max={monsterMaxHp}
                barColor="rose"
                statusPill="C++ DUEL"
                align="right"
              />
            ) : (
              <CompactRpgStatusBar
                name={currentEncounter.npcName || 'Villager'}
                levelTag="NPC"
                current={npcTrustCurrent}
                max={100}
                barColor="sky"
                statusPill="DIALOGUE"
                align="right"
              />
            )}
          </div>

          {/* Grounded Horizontal Side-View Combatants */}
          <div className="relative z-10 flex h-full w-full items-end justify-between px-10 sm:px-24 pb-4">
            {/* Left Side: Preserved PLMun PixelCharacter Avatar + Arcane Blade */}
            <div className={`relative flex items-end gap-0.5 ${avatarMotionClass}`}>
              {avatarAction === 'running' && (
                <>
                  <span className="pixel-dust absolute -left-3 bottom-3 h-2 w-2 bg-amber-200/75" />
                  <span className="pixel-dust absolute -left-6 bottom-2 h-1.5 w-1.5 bg-stone-300/60" style={{ animationDelay: '0.2s' }} />
                </>
              )}
              <div className="flex flex-col items-center">
                {characterReady && <PixelCharacter config={characterConfig} size={0.24} animate={true} />}
                <div className="h-1.5 w-11 rounded-full bg-black/50 -mt-0.5" />
              </div>
              <PixelArcaneBlade
                className={`h-11 w-11 mb-4 ${avatarAction === 'attacking' ? 'pixel-slash-anim' : ''}`}
              />
            </div>

            {/* Center Pixel VFX & Floating Combat Numerals */}
            <div className="relative mb-12 flex flex-col items-center">
              {floatingText && (
                <span
                  key={floatingText.id}
                  className={`pixel-float-text whitespace-nowrap text-[10px] font-black uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] ${floatingText.color}`}
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  {floatingText.text}
                </span>
              )}
              {vfxType !== 'none' && <PixelSlashVfx variant={vfxType} />}
              {!floatingText && vfxType === 'none' && (
                currentEncounter.kind === 'monster' ? (
                  <span
                    className="hidden sm:inline-block border border-rose-500/70 bg-black/80 px-2 py-1 text-[8px] font-black uppercase text-rose-300"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    VS
                  </span>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1 border border-sky-500/70 bg-black/80 px-2 py-1 text-[8px] font-black uppercase text-sky-200">
                    <MessageSquare size={10} /> TALK
                  </span>
                )
              )}
            </div>

            {/* Right Side: High-Craft Anime Pixel-Art Monster or Villager */}
            <div className="flex flex-col items-center">
              <AnimePixelSprite
                kind={currentEncounter.kind}
                tier={tier}
                hitFlash={hitFlash}
              />
            </div>
          </div>
        </div>

        {/* ── RPG ENCOUNTER DIALOGUE & CHALLENGE PANEL ── */}
        <div className="p-5 space-y-4">
          <div
            onCopy={(e) => e.preventDefault()}
            className="select-none border border-emerald-900 bg-[#050d0a] p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
              <span className="font-black uppercase tracking-wider text-sky-300">
                {currentEncounter.question.cloCode} · {currentEncounter.question.concept}
              </span>
              <span className="text-emerald-300/65">
                {currentEncounter.kind === 'npc'
                  ? 'Villager Dialogue · Multiple Choice'
                  : 'Monster Battle · Live C++ Coding'}
              </span>
            </div>

            <p className="text-xs italic text-amber-200/90 leading-5">
              &ldquo;
              {currentEncounter.kind === 'npc'
                ? currentEncounter.question.npcDialogue
                : currentEncounter.question.monsterFlavor}
              &rdquo;
            </p>

            <p className="text-sm font-bold text-emerald-50">
              {currentEncounter.mode === 'coding'
                ? currentEncounter.question.codingChallenge.instruction
                : currentEncounter.question.prompt}
            </p>

            {currentEncounter.mode === 'multiple_choice' && (
              <pre className="overflow-x-auto border border-emerald-900/90 bg-black/70 p-3 font-mono text-xs text-lime-300">
                <code>{currentEncounter.question.code}</code>
              </pre>
            )}
          </div>

          {currentEncounter.mode === 'coding' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-fuchsia-300">
                <span className="inline-flex items-center gap-1.5">
                  <Code2 size={13} /> Write C++ to Strike the {monsterMeta.name}
                </span>
                <span className="text-stone-400">End statements with `;`</span>
              </div>
              <textarea
                rows={4}
                spellCheck={false}
                disabled={Boolean(feedback)}
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                placeholder="// Write your C++ statement here..."
                className="w-full border-2 border-fuchsia-700/70 bg-[#050c0a] p-3 font-mono text-xs text-lime-200 placeholder:text-stone-600 focus:border-amber-400 focus:outline-none disabled:opacity-70"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {currentEncounter.shuffledOptions.map((option, optIdx) => {
                const isSelected = selectedOptionId === option.id;
                const letter = ['A', 'B', 'C'][optIdx];
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedOptionId(option.id)}
                    className={`border-2 p-3 text-left font-mono text-xs transition ${
                      feedback
                        ? option.isCorrect
                          ? 'border-emerald-400 bg-emerald-950/80 text-emerald-100'
                          : isSelected
                            ? 'border-rose-500 bg-rose-950/70 text-rose-100'
                            : 'border-stone-800 bg-[#0a120e] text-stone-500'
                        : isSelected
                          ? 'border-amber-400 bg-amber-950/80 text-amber-100'
                          : 'border-emerald-800 bg-[#0a1912] text-emerald-100 hover:border-amber-500/70'
                    }`}
                  >
                    <span className="mr-2 inline-block border border-amber-500/50 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                      {letter}
                    </span>
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {!feedback ? (
            <button
              type="button"
              onClick={handleSubmitAnswer}
              disabled={
                currentEncounter.mode === 'multiple_choice'
                  ? !selectedOptionId
                  : !studentCode.trim()
              }
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 border-2 border-amber-400 bg-amber-400 px-6 py-2.5 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 disabled:opacity-50"
            >
              {currentEncounter.kind === 'monster' ? <Sword size={15} /> : <Sparkles size={15} />}
              <span>
                {currentEncounter.kind === 'monster' ? 'Run C++ & Strike' : 'Answer Villager'}
              </span>
            </button>
          ) : (
            <div
              className={`border-2 p-4 space-y-2 ${
                feedback.isCorrect
                  ? 'border-emerald-500 bg-emerald-950/70 text-emerald-100'
                  : 'border-rose-500 bg-rose-950/70 text-rose-100'
              }`}
            >
              <div className="flex items-center gap-2 font-black text-xs uppercase">
                {feedback.isCorrect ? (
                  <CheckCircle2 size={16} className="text-emerald-300" />
                ) : (
                  <XCircle size={16} className="text-rose-300" />
                )}
                <span>{feedback.message}</span>
              </div>
              <p className="text-xs leading-5 opacity-90">{feedback.explanation}</p>
              {feedback.sampleSolution && (
                <p className="font-mono text-[11px] text-lime-300">
                  Sample C++: <code>{feedback.sampleSolution}</code>
                </p>
              )}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleNextEncounter}
                  disabled={avatarAction === 'running'}
                  className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-5 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300 disabled:opacity-60"
                >
                  {currentIndex + 1 >= encounters.length ? 'Finish Syntax Valley' : 'Run Ahead'}{' '}
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
