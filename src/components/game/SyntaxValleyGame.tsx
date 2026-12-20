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

interface SyntaxValleyGameProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  characterReady: boolean;
  timerSeconds: number | null; // Whole-realm timer in seconds (null = untimed)
  onComplete: (correctCount: number, totalEncounters: number) => Promise<void> | void;
  onFailed: (correctCount: number, totalEncounters: number, reason: 'hearts' | 'timeout' | 'anticheat') => Promise<void> | void;
  onExit: () => void;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function MonsterOrNpcSvg({
  kind,
  tier,
  hitFlash,
}: {
  kind: 'monster' | 'npc';
  tier: GameDifficultyTier;
  hitFlash: boolean;
}) {
  if (kind === 'npc') {
    return (
      <svg viewBox="0 0 120 120" className={`h-28 w-28 transition-transform duration-300 ${hitFlash ? 'scale-110' : ''}`}>
        {/* Friendly Settlement Villager / Scholar */}
        <ellipse cx="60" cy="106" rx="28" ry="7" fill="#000" opacity="0.35" />
        {/* Cloak body */}
        <path d="M36 102 L44 58 L76 58 L84 102 Z" fill="#1e40af" stroke="#93c5fd" strokeWidth="2" />
        {/* Scarf */}
        <rect x="44" y="54" width="32" height="8" rx="3" fill="#f59e0b" />
        {/* Head */}
        <circle cx="60" cy="40" r="15" fill="#fde68a" stroke="#92400e" strokeWidth="2" />
        {/* Scholar Hood / Cap */}
        <path d="M43 38 Q60 16 77 38 L74 30 Q60 22 46 30 Z" fill="#1d4ed8" />
        {/* Eyes */}
        <circle cx="54" cy="40" r="2.2" fill="#1e293b" />
        <circle cx="66" cy="40" r="2.2" fill="#1e293b" />
        {/* Smile */}
        <path d="M55 47 Q60 51 65 47" fill="none" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
        {/* Lantern held in hand */}
        <rect x="82" y="68" width="12" height="16" rx="2" fill="#fef08a" stroke="#b45309" strokeWidth="2" />
      </svg>
    );
  }

  if (tier === 'easy') {
    /* EASY: Forest Slime */
    return (
      <svg viewBox="0 0 120 120" className={`h-28 w-28 transition-all duration-300 ${hitFlash ? 'scale-75 opacity-40' : 'animate-bounce'}`}>
        <ellipse cx="60" cy="106" rx="36" ry="8" fill="#000" opacity="0.35" />
        <path
          d="M22 96 Q20 46 60 40 Q100 46 98 96 Q60 106 22 96 Z"
          fill="#22c55e"
          stroke="#bbf7d0"
          strokeWidth="3"
        />
        <ellipse cx="44" cy="60" rx="9" ry="5" fill="#86efac" opacity="0.65" transform="rotate(-20 44 60)" />
        <circle cx="46" cy="74" r="5" fill="#052e16" />
        <circle cx="74" cy="74" r="5" fill="#052e16" />
        <circle cx="44" cy="72" r="1.8" fill="#ffffff" />
        <circle cx="72" cy="72" r="1.8" fill="#ffffff" />
        <path d="M52 84 Q60 90 68 84" fill="none" stroke="#052e16" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (tier === 'intermediate') {
    /* INTERMEDIATE: Horned River Troll */
    return (
      <svg viewBox="0 0 120 120" className={`h-32 w-32 transition-all duration-300 ${hitFlash ? 'scale-75 opacity-40' : ''}`}>
        <ellipse cx="60" cy="108" rx="38" ry="8" fill="#000" opacity="0.4" />
        {/* Broad Troll Body */}
        <path d="M24 102 L30 50 L90 50 L96 102 Z" fill="#3f6212" stroke="#1a2e05" strokeWidth="3" />
        {/* Stone Club */}
        <path d="M90 64 L108 30 L114 36 L98 72 Z" fill="#57534e" stroke="#292524" strokeWidth="2" />
        {/* Head */}
        <rect x="40" y="28" width="40" height="30" rx="8" fill="#4d7c0f" stroke="#1a2e05" strokeWidth="2.5" />
        {/* Curved Horns */}
        <path d="M40 34 Q22 22 28 10 Q34 22 44 28 Z" fill="#fef3c7" stroke="#78350f" strokeWidth="1.5" />
        <path d="M80 34 Q98 22 92 10 Q86 22 76 28 Z" fill="#fef3c7" stroke="#78350f" strokeWidth="1.5" />
        {/* Glowing Amber Eyes */}
        <rect x="47" y="40" width="8" height="4" fill="#fbbf24" />
        <rect x="65" y="40" width="8" height="4" fill="#fbbf24" />
        {/* Tusks */}
        <polygon points="48,54 52,47 55,54" fill="#fef9c3" />
        <polygon points="65,54 68,47 72,54" fill="#fef9c3" />
      </svg>
    );
  }

  /* ADVANCED: Mist-Wraith Stalker */
  return (
    <svg viewBox="0 0 120 120" className={`h-32 w-32 transition-all duration-300 ${hitFlash ? 'scale-75 opacity-40' : 'realm-curse-glow'}`}>
      <ellipse cx="60" cy="110" rx="30" ry="6" fill="#4c0519" opacity="0.55" />
      {/* Spectral Shroud */}
      <path
        d="M30 100 Q24 54 44 26 Q60 12 76 26 Q96 54 90 100 L78 90 L68 104 L60 92 L50 104 L42 90 Z"
        fill="#1e1b4b"
        stroke="#f43f5e"
        strokeWidth="2.5"
      />
      {/* Hollow Hood */}
      <path d="M44 38 Q60 18 76 38 Q72 56 60 58 Q48 56 44 38 Z" fill="#090714" />
      {/* Piercing Crimson Eyes */}
      <polygon points="49,40 57,43 51,46" fill="#fb7185" />
      <polygon points="71,40 63,43 69,46" fill="#fb7185" />
      {/* Spectral Claws */}
      <path d="M28 66 L14 58 L24 74 Z" fill="#be123c" opacity="0.85" />
      <path d="M92 66 L106 58 L96 74 Z" fill="#be123c" opacity="0.85" />
    </svg>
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

  // Randomized encounter sequence generated once per run
  const [encounters, setEncounters] = useState<GeneratedSyntaxEncounter[]>(() =>
    generateSyntaxValleyRun(tier)
  );
  const [cutsceneStep, setCutsceneStep] = useState<0 | 1 | 2 | 3>(0); // 3 = gameplay active
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(timerSeconds);

  // Per-encounter interaction state
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [studentCode, setStudentCode] = useState('');
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    explanation: string;
    sampleSolution?: string;
  } | null>(null);
  const [slashEffect, setSlashEffect] = useState(false);

  // Anti-cheat tab-switch state
  const [tabSwitches, setTabSwitches] = useState(0);
  const [antiCheatWarning, setAntiCheatWarning] = useState<string | null>(null);

  // Run terminal state
  const [runEnded, setRunEnded] = useState<'none' | 'hearts' | 'timeout' | 'anticheat' | 'completed'>('none');
  const endedRef = useRef(false);

  const currentEncounter = encounters[currentIndex] || null;

  // Reset coding starter text whenever encounter changes
  useEffect(() => {
    if (currentEncounter?.mode === 'coding') {
      setStudentCode(currentEncounter.question.codingChallenge.starterCode);
    } else {
      setStudentCode('');
    }
    setSelectedOptionId(null);
    setFeedback(null);
    setSlashEffect(false);
  }, [currentIndex, currentEncounter]);

  // Cutscene smooth auto-advance (student can also click Next or Skip anytime)
  useEffect(() => {
    if (cutsceneStep >= 3) return;
    const t = window.setTimeout(() => {
      setCutsceneStep((prev) => (prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 3));
    }, 2600);
    return () => window.clearTimeout(t);
  }, [cutsceneStep]);

  // Whole-Realm Countdown Timer (starts once cutscene finishes)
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

  // Anti-Cheat Tab-Switch Guard (active throughout live gameplay)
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
              `Anti-Cheat Warning (${nextCount}): Tab switching is prohibited during Syntax Valley! You lost 1 shield heart.`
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

  // Forest backdrop palette synchronized to difficulty tier
  const forestTheme = useMemo(() => {
    if (tier === 'advanced') {
      return {
        bg: 'from-[#220710] via-[#130816] to-[#08050a]',
        border: 'border-rose-600/80',
        canopy: '#3b0764',
        ground: '#1f0b14',
        label: 'Dread Mist Forest · Advanced',
      };
    }
    if (tier === 'intermediate') {
      return {
        bg: 'from-[#141a2e] via-[#10202b] to-[#081217]',
        border: 'border-purple-500/70',
        canopy: '#1e3a5f',
        ground: '#132a24',
        label: 'Stormy River Woods · Intermediate',
      };
    }
    return {
      bg: 'from-[#0d2b1f] via-[#103324] to-[#081a12]',
      border: 'border-emerald-600/80',
      canopy: '#14532d',
      ground: '#166534',
      label: 'Sunlit Forest Clearing · Easy',
    };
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
        ? currentEncounter.kind === 'monster'
          ? `Direct Sword Strike! You defeated the ${monsterMeta.name}!`
          : `${currentEncounter.npcName} cheers: "Thank you, adventurer! That solved our problem!"`
        : currentEncounter.kind === 'monster'
          ? `The ${monsterMeta.name} countered your strike! (-1 Shield)`
          : `${currentEncounter.npcName} shakes their head: "Hmm, that doesn't compile right..." (-1 Shield)`;
    }

    const nextScore = isCorrect ? score + 1 : score;
    const nextHearts = isCorrect ? hearts : Math.max(0, hearts - 1);

    setScore(nextScore);
    setHearts(nextHearts);
    setSlashEffect(isCorrect);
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
      setCurrentIndex(nextIdx);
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
  };

  // ── OPENING CUTSCENE ───────────────────────────────────────────────────────
  if (cutsceneStep < 3) {
    const scenes = [
      {
        tag: 'CUTSCENE 1 / 3 · THE PURSUIT',
        title: 'Something Lurks Behind You...',
        caption:
          'Dashing through the dense twilight pines of Syntax Valley, shadowy footsteps thunder closer behind you. You need a weapon—fast!',
      },
      {
        tag: 'CUTSCENE 2 / 3 · THE SYNTAX BLADE',
        title: 'You Pull the Arcane Sword from the Stone!',
        caption:
          'A glowing C++ Rune Blade gleams in a mossy monolith. You grip the hilt and pull it free—its edge hums with sharp logic!',
      },
      {
        tag: 'CUTSCENE 3 / 3 · ENTERING SYNTAX VALLEY',
        title: `Beware the ${monsterMeta.name}!`,
        caption: `Monsters (${monsterMeta.name}) prowl the trail while villagers from the nearby settlement call for C++ help. Survive ${monsterMeta.encounterCount} randomized encounters before time runs out!`,
      },
    ];
    const scene = scenes[cutsceneStep];

    return (
      <div className="space-y-4">
        <div
          className={`relative overflow-hidden border-2 ${forestTheme.border} bg-gradient-to-b ${forestTheme.bg} p-6 sm:p-8 shadow-2xl`}
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="border border-amber-400/70 bg-amber-950/80 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
              {scene.tag}
            </span>
            <button
              type="button"
              onClick={() => setCutsceneStep(3)}
              className="inline-flex items-center gap-1.5 border border-emerald-700 bg-black/50 px-3 py-1 text-[10px] font-bold uppercase text-emerald-200 hover:border-amber-400 hover:text-amber-300"
            >
              Skip Cutscene <FastForward size={12} />
            </button>
          </div>

          {/* Animated Forest Cutscene Stage */}
          <div className="relative h-52 w-full overflow-hidden border-2 border-black/60 bg-black/40 flex items-end justify-center px-6 pb-6">
            {/* Forest Trees Backdrop */}
            <svg viewBox="0 0 600 200" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-55">
              {[30, 110, 200, 310, 410, 500, 565].map((x, i) => (
                <g key={x}>
                  <polygon points={`${x},165 ${x + 28},45 ${x + 56},165`} fill={forestTheme.canopy} opacity={i % 2 === 0 ? 0.9 : 0.65} />
                  <rect x={x + 23} y="160" width="10" height="24" fill="#3b2511" />
                </g>
              ))}
              <rect x="0" y="172" width="600" height="28" fill={forestTheme.ground} />
            </svg>

            {/* Scene 0: Shadowy pursuer chasing the student's avatar */}
            {cutsceneStep === 0 && (
              <div className="relative z-10 flex w-full max-w-md items-end justify-between">
                <div className="flex flex-col items-center animate-pulse">
                  <MonsterOrNpcSvg kind="monster" tier={tier} hitFlash={false} />
                  <span className="text-[9px] font-black uppercase text-rose-300 bg-black/70 px-2 py-0.5">
                    Pursuer!
                  </span>
                </div>
                <div className="flex flex-col items-center translate-x-2 animate-bounce">
                  {characterReady && <PixelCharacter config={characterConfig} size={0.34} animate={true} />}
                  <span className="text-[9px] font-black uppercase text-amber-300 bg-black/70 px-2 py-0.5">
                    Running!
                  </span>
                </div>
              </div>
            )}

            {/* Scene 1: Picking up the Arcane Sword */}
            {cutsceneStep === 1 && (
              <div className="relative z-10 flex items-end gap-6">
                {characterReady && <PixelCharacter config={characterConfig} size={0.36} animate={true} />}
                <div className="flex flex-col items-center mb-3 animate-bounce">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-300 bg-amber-500/20 shadow-[0_0_24px_rgba(251,191,36,0.7)]">
                    <Sword size={32} className="text-amber-300 -rotate-45" />
                  </div>
                  <span className="mt-1 text-[9px] font-black uppercase text-amber-200 bg-black/80 px-2 py-0.5">
                    Syntax Blade Acquired!
                  </span>
                </div>
              </div>
            )}

            {/* Scene 2: Facing the Valley with Sword Drawn */}
            {cutsceneStep === 2 && (
              <div className="relative z-10 flex w-full max-w-md items-end justify-between">
                <div className="flex items-end gap-2">
                  {characterReady && <PixelCharacter config={characterConfig} size={0.34} animate={true} />}
                  <Sword size={28} className="mb-8 text-amber-300 rotate-12" />
                </div>
                <div className="flex flex-col items-center">
                  <MonsterOrNpcSvg kind="monster" tier={tier} hitFlash={false} />
                  <span className="text-[9px] font-black uppercase text-amber-200 bg-black/75 px-2 py-0.5">
                    {monsterMeta.name}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-amber-200">{scene.title}</h2>
              <p className="mt-1 text-xs leading-6 text-emerald-100/80 max-w-2xl">{scene.caption}</p>
            </div>
            <button
              type="button"
              onClick={() => setCutsceneStep((prev) => ((prev + 1) as 0 | 1 | 2 | 3))}
              className="shrink-0 inline-flex items-center justify-center gap-2 border-2 border-amber-400 bg-amber-400 px-5 py-2.5 text-xs font-black uppercase text-amber-950 hover:bg-amber-300"
            >
              {cutsceneStep === 2 ? 'Begin Adventure' : 'Next'} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── FAILED RUN SCREEN (Hearts / Timeout / Anti-Cheat) ──────────────────────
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

  return (
    <div className="space-y-4">
      {/* ── TOP SYNTAX VALLEY HUD (Hearts, Encounter Progress, Whole-Realm Timer, Anti-Cheat) ── */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-2 ${forestTheme.border} bg-[#0b1511] px-4 py-3`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="border border-amber-500/70 bg-amber-950/70 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-300">
            SYNTAX VALLEY · {tier.toUpperCase()}
          </span>
          <span className="text-xs font-mono font-bold text-emerald-200">
            Encounter {currentIndex + 1} / {encounters.length}
          </span>
          <span className="text-xs font-mono text-lime-300">
            Score: {score}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Shield Hearts */}
          <div className="flex items-center gap-1" aria-label={`${hearts} hearts remaining`}>
            {[1, 2, 3].map((h) => (
              <Heart
                key={h}
                size={16}
                className={h <= hearts ? 'fill-rose-500 text-rose-400' : 'text-stone-700'}
              />
            ))}
          </div>

          {/* Whole-Realm Countdown Timer */}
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

          {/* Anti-Cheat Status Pill */}
          <span
            className={`inline-flex items-center gap-1 border px-2 py-1 text-[9px] font-bold uppercase ${
              tabSwitches > 0
                ? 'border-rose-500 bg-rose-950 text-rose-200'
                : 'border-emerald-700 bg-emerald-950/70 text-emerald-300'
            }`}
            title="Switching browser tabs during a live run deducts 1 shield heart"
          >
            <ShieldAlert size={11} /> Anti-Cheat Active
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

      {/* Anti-Cheat Alert Banner */}
      {antiCheatWarning && (
        <div role="alert" className="flex items-center gap-2 border-2 border-rose-500 bg-rose-950/80 px-4 py-2.5 text-xs text-rose-100">
          <AlertTriangle size={16} className="shrink-0 text-rose-300" />
          <span>{antiCheatWarning}</span>
        </div>
      )}

      {/* ── DIFFICULTY-SYNCED FOREST ENCOUNTER ARENA ── */}
      <div
        className={`relative overflow-hidden border-2 ${forestTheme.border} bg-gradient-to-b ${forestTheme.bg} p-5`}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <span className="font-black uppercase tracking-widest text-amber-300">
            {forestTheme.label}
          </span>
          <div className="flex items-center gap-2">
            <span className="border border-white/15 bg-black/50 px-2 py-0.5 font-bold uppercase text-emerald-200">
              {currentEncounter.kind === 'monster' ? `Monster: ${monsterMeta.name}` : `Villager: ${currentEncounter.npcName}`}
            </span>
            <span
              className={`border px-2 py-0.5 font-black uppercase ${
                currentEncounter.mode === 'coding'
                  ? 'border-fuchsia-500/80 bg-fuchsia-950/80 text-fuchsia-200'
                  : 'border-sky-500/80 bg-sky-950/80 text-sky-200'
              }`}
            >
              {currentEncounter.mode === 'coding' ? 'Live C++ Coding' : 'Multiple Choice'}
            </span>
          </div>
        </div>

        {/* Visual Stage: Adventurer (with Sword) vs Monster / Settlement Villager */}
        <div className="relative h-44 w-full overflow-hidden border border-black/60 bg-black/30 flex items-end justify-around px-6 pb-4">
          {/* Forest silhouette */}
          <svg viewBox="0 0 600 180" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-45">
            {[20, 95, 175, 280, 390, 480, 550].map((x, i) => (
              <polygon key={x} points={`${x},155 ${x + 30},35 ${x + 60},155`} fill={forestTheme.canopy} opacity={i % 2 === 0 ? 0.9 : 0.65} />
            ))}
            <rect x="0" y="152" width="600" height="28" fill={forestTheme.ground} />
          </svg>

          {/* Left: Student's Avatar + Sword */}
          <div className="relative z-10 flex items-end gap-1.5">
            <div className="flex flex-col items-center">
              {characterReady && <PixelCharacter config={characterConfig} size={0.34} animate={true} />}
              <span className="mt-1 bg-black/75 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-200">
                Adventurer
              </span>
            </div>
            <Sword
              size={28}
              className={`mb-10 text-amber-300 transition-transform duration-200 ${
                slashEffect ? 'translate-x-8 rotate-45 scale-125 text-yellow-200' : 'rotate-12'
              }`}
            />
          </div>

          {/* Center Encounter Icon */}
          <div className="relative z-10 mb-14 hidden sm:flex flex-col items-center">
            {currentEncounter.kind === 'monster' ? (
              <span className="border border-rose-500/60 bg-rose-950/80 px-2.5 py-1 text-[9px] font-black uppercase text-rose-200">
                VS
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 border border-sky-500/60 bg-sky-950/80 px-2.5 py-1 text-[9px] font-black uppercase text-sky-200">
                <MessageSquare size={11} /> HELP REQUEST
              </span>
            )}
          </div>

          {/* Right: Monster or Settlement NPC */}
          <div className="relative z-10 flex flex-col items-center">
            <MonsterOrNpcSvg
              kind={currentEncounter.kind}
              tier={tier}
              hitFlash={slashEffect}
            />
            <span className="mt-1 bg-black/75 px-2 py-0.5 text-[9px] font-black uppercase text-amber-200">
              {currentEncounter.kind === 'monster'
                ? monsterMeta.name
                : `${currentEncounter.npcName} · ${currentEncounter.npcRole}`}
            </span>
          </div>
        </div>

        {/* Narrative / Dialogue Box (Copy disabled for anti-cheat) */}
        <div
          onCopy={(e) => e.preventDefault()}
          className="mt-4 select-none border border-emerald-800/80 bg-[#08130e]/95 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-sky-300">
              {currentEncounter.question.cloCode} · {currentEncounter.question.concept}
            </span>
            <span className="text-[10px] text-emerald-300/70">
              {currentEncounter.kind === 'npc' ? 'Nearby Settlement Dialogue' : 'Wild Valley Ambush'}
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
            <pre className="overflow-x-auto border border-emerald-900 bg-[#040b08] p-3 font-mono text-xs text-lime-300">
              <code>{currentEncounter.question.code}</code>
            </pre>
          )}
        </div>

        {/* ── CHALLENGE INPUT: MULTIPLE CHOICE OR LIVE C++ CODING ── */}
        <div className="mt-4 space-y-3">
          {currentEncounter.mode === 'coding' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-fuchsia-300">
                <span className="inline-flex items-center gap-1.5">
                  <Code2 size={13} /> Write Your C++ Code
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

          {/* Action / Feedback Bar */}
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
                {currentEncounter.mode === 'coding'
                  ? 'Run C++ & Strike'
                  : currentEncounter.kind === 'monster'
                    ? 'Strike Monster'
                    : 'Answer Villager'}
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
                  className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-5 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300"
                >
                  {currentIndex + 1 >= encounters.length ? 'Finish Syntax Valley' : 'Continue Trail'}{' '}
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
