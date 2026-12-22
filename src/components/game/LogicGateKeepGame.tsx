'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Shield,
  Clock,
  Code2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  LogOut,
  Sparkles,
  Volume2,
  VolumeX,
  Music,
  Flame,
  Trophy,
  Brain,
  Wand2,
  AlertTriangle,
} from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { BattlePixelHero, BattleHeroPose } from '@/components/game/BattlePixelHero';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';
import {
  GeneratedGateEncounter,
  LOGIC_GATE_TIERS,
  evaluateLogicCodingAnswer,
  generateLogicGateKeepRun,
} from '@/lib/game-engine/logic-gate-keep-bank';
import {
  LogicGateDefeatCutscene,
  LogicGateIntroCutscene,
  LogicGateVictoryCutscene,
} from '@/components/game/LogicGateKeepCutscenes';

interface LogicGateKeepGameProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  characterReady: boolean;
  isAlreadyPurified?: boolean;
  timerSeconds: number | null;
  onComplete: (correctCount: number, totalEncounters: number) => Promise<void> | void;
  onFailed: (
    correctCount: number,
    totalEncounters: number,
    reason: 'hearts' | 'timeout' | 'anticheat'
  ) => Promise<void> | void;
  onExit: () => void;
}

type GamePhase =
  | 'intro'
  | 'playing'
  | 'victory_cutscene'
  | 'victory'
  | 'defeat_cutscene'
  | 'defeat';

type StageActionState =
  | 'approaching'
  | 'inspecting'
  | 'ally_allow'
  | 'spy_trapdoor'
  | 'boss_blast'
  | 'wrong_ally_dropped'
  | 'wrong_gate_smash';

function splitStarterCode(raw: string): { commentTip: string; editableCode: string } {
  const lines = String(raw || '').split('\n');
  const tipLines: string[] = [];
  const codeLines: string[] = [];
  let collecting = true;
  for (const line of lines) {
    if (collecting && line.trim().startsWith('//')) {
      tipLines.push(line.trim());
    } else {
      collecting = false;
      codeLines.push(line);
    }
  }
  return {
    commentTip: tipLines.join(' '),
    editableCode: codeLines.join('\n').trimStart(),
  };
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export function LogicGateKeepGame({
  tier,
  characterConfig,
  isAlreadyPurified = false,
  timerSeconds,
  onComplete,
  onFailed,
  onExit,
}: LogicGateKeepGameProps) {
  const tierConfig = LOGIC_GATE_TIERS[tier];

  // Randomized run encounters
  const [encounters, setEncounters] = useState<GeneratedGateEncounter[]>(() =>
    generateLogicGateKeepRun(tier)
  );
  const [phase, setPhase] = useState<GamePhase>(isAlreadyPurified ? 'playing' : 'intro');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [shields, setShields] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [missedConcepts, setMissedConcepts] = useState<string[]>([]);
  const [failReason, setFailReason] = useState<'hearts' | 'timeout' | 'anticheat'>('hearts');

  // Timer
  const initialTime = timerSeconds ?? tierConfig.defaultTimerSeconds;
  const [timeLeft, setTimeLeft] = useState<number>(initialTime);

  // Audio toggles
  const [sfxMuted, setSfxMuted] = useState(false);
  const [bgmOn, setBgmOn] = useState(true);

  // Encounter interaction state
  const [stageAction, setStageAction] = useState<StageActionState>('approaching');
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [codingInput, setCodingInput] = useState('');
  const [answerResolved, setAnswerResolved] = useState(false);
  const [lastWasCorrect, setLastWasCorrect] = useState<boolean | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [screenShake, setScreenShake] = useState(false);
  const [bossBlastFrame, setBossBlastFrame] = useState<0 | 1 | 2>(0); // 0=idle, 1=charging, 2=firing

  const resolvingRef = useRef(false);
  const currentEncounter = encounters[currentIdx] ?? encounters[0];

  // Sync BGM with phase & Boss presence
  useEffect(() => {
    pixelSfx.muted = sfxMuted;
    pixelSfx.bgmMuted = !bgmOn;
    if (phase === 'victory' || phase === 'victory_cutscene') {
      pixelSfx.startBgm('purified');
    } else if (phase === 'playing' && currentEncounter?.isBoss) {
      pixelSfx.startBgm('boss');
    } else if (phase === 'playing' || phase === 'intro') {
      pixelSfx.startBgm('cursed');
    } else {
      pixelSfx.stopBgm();
    }
    return () => {
      pixelSfx.stopBgm();
    };
  }, [phase, currentEncounter?.isBoss, sfxMuted, bgmOn]);

  // Reset encounter UI whenever currentIdx changes
  useEffect(() => {
    if (phase !== 'playing' || !currentEncounter) return;
    resolvingRef.current = false;
    setSelectedOptionId(null);
    setAnswerResolved(false);
    setLastWasCorrect(null);
    setFeedbackText('');
    setBossBlastFrame(0);
    setStageAction('approaching');

    const { editableCode } = splitStarterCode(currentEncounter.question.codingChallenge.starterCode);
    setCodingInput(editableCode);

    if (currentEncounter.isBoss) {
      pixelSfx.playBossWarning();
    }

    const arriveTimer = window.setTimeout(() => {
      setStageAction('inspecting');
    }, 650);

    return () => window.clearTimeout(arriveTimer);
  }, [currentIdx, phase, currentEncounter]);

  // Countdown timer during active gameplay
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setFailReason('timeout');
          setPhase('defeat_cutscene');
          void onFailed(correctCount, encounters.length, 'timeout');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, correctCount, encounters.length, onFailed]);

  const triggerShake = useCallback(() => {
    setScreenShake(true);
    window.setTimeout(() => setScreenShake(false), 450);
  }, []);

  const handleResolveOutcome = useCallback(
    (isCorrect: boolean, customFeedback?: string) => {
      if (resolvingRef.current || answerResolved || !currentEncounter) return;
      resolvingRef.current = true;
      setAnswerResolved(true);
      setLastWasCorrect(isCorrect);

      const q = currentEncounter.question;

      if (isCorrect) {
        const nextCorrect = correctCount + 1;
        setCorrectCount(nextCorrect);
        setStreak((s) => s + 1);
        setFeedbackText(customFeedback || q.explanation);

        if (currentEncounter.isBoss) {
          // FINAL BOSS TWIST: Arcane Logic Staff Blast!
          setStageAction('boss_blast');
          setBossBlastFrame(1);
          pixelSfx.playHintScroll();
          window.setTimeout(() => {
            setBossBlastFrame(2);
            pixelSfx.playCriticalSlash();
            triggerShake();
          }, 550);
        } else if (currentEncounter.kind === 'ally') {
          setStageAction('ally_allow');
          pixelSfx.playNpcHelp();
        } else {
          setStageAction('spy_trapdoor');
          pixelSfx.playStampCorrect();
        }
      } else {
        const nextShields = Math.max(0, shields - 1);
        setShields(nextShields);
        setStreak(0);
        setMissedConcepts((prev) =>
          prev.includes(q.concept) ? prev : [...prev, q.concept]
        );
        setFeedbackText(customFeedback || q.explanation);
        triggerShake();

        if (currentEncounter.kind === 'ally') {
          setStageAction('wrong_ally_dropped');
          pixelSfx.playNpcFail();
        } else {
          setStageAction('wrong_gate_smash');
          pixelSfx.playShieldBreak();
        }

        if (nextShields <= 0) {
          window.setTimeout(() => {
            setFailReason('hearts');
            setPhase('defeat_cutscene');
            void onFailed(correctCount, encounters.length, 'hearts');
          }, 1500);
        }
      }
    },
    [answerResolved, currentEncounter, correctCount, shields, triggerShake, onFailed, encounters.length]
  );

  const handleSelectOption = (optionId: string, isCorrect: boolean) => {
    if (answerResolved || stageAction === 'approaching') return;
    setSelectedOptionId(optionId);
    handleResolveOutcome(isCorrect);
  };

  const handleSubmitCoding = () => {
    if (answerResolved || stageAction === 'approaching' || !currentEncounter) return;
    const result = evaluateLogicCodingAnswer(currentEncounter.question, codingInput);
    handleResolveOutcome(result.passed, `${result.feedback} ${currentEncounter.question.explanation}`);
  };

  const handleNextEncounter = () => {
    if (shields <= 0) return;
    if (currentIdx + 1 >= encounters.length) {
      // Completed the Final Boss -> trigger Logic Gate Keep Victory Incantation Cutscene!
      setPhase('victory_cutscene');
      void onComplete(correctCount, encounters.length);
    } else {
      setCurrentIdx((idx) => idx + 1);
    }
  };

  const handleRestart = () => {
    setEncounters(generateLogicGateKeepRun(tier));
    setCurrentIdx(0);
    setShields(3);
    setCorrectCount(0);
    setStreak(0);
    setMissedConcepts([]);
    setTimeLeft(initialTime);
    setPhase('intro');
  };

  // Compute Balcony Hero position, pose, and facing dynamically
  const heroBalconyState = useMemo((): {
    leftPct: number;
    pose: BattleHeroPose;
    facing: 1 | -1;
    showStaff: boolean;
  } => {
    if (stageAction === 'boss_blast') {
      return { leftPct: 56, pose: 'cheer', facing: -1, showStaff: true };
    }
    if (stageAction === 'ally_allow') {
      return { leftPct: 50, pose: 'cheer', facing: -1, showStaff: false };
    }
    if (stageAction === 'spy_trapdoor' || stageAction === 'wrong_ally_dropped') {
      return { leftPct: 68, pose: 'swing', facing: 1, showStaff: false };
    }
    if (stageAction === 'wrong_gate_smash') {
      return { leftPct: 58, pose: 'hurt', facing: -1, showStaff: currentEncounter?.isBoss ?? false };
    }
    return {
      leftPct: 59,
      pose: currentEncounter?.isBoss ? 'idle' : 'casual',
      facing: -1,
      showStaff: currentEncounter?.isBoss ?? false,
    };
  }, [stageAction, currentEncounter?.isBoss]);

  // Compute Traveler position, sprite, and animations
  const travelerStyle = useMemo(() => {
    const isBoss = currentEncounter?.isBoss ?? false;
    const isCloakedSpy =
      currentEncounter?.kind === 'spy' &&
      currentEncounter.startsCloaked &&
      stageAction !== 'spy_trapdoor' &&
      stageAction !== 'wrong_gate_smash';

    const spriteSrc = isCloakedSpy
      ? '/images/logic-gate-keep/spy-cloaked.png'
      : currentEncounter?.traveler.spritePath || '/images/logic-gate-keep/ally-merchant.png';

    let leftPct = 44;
    let bottomPct = 13;
    let opacity = 1;
    let transform = 'none';

    if (stageAction === 'approaching') {
      leftPct = -8;
    } else if (stageAction === 'ally_allow') {
      leftPct = 64;
      opacity = 0;
    } else if (stageAction === 'spy_trapdoor' || stageAction === 'wrong_ally_dropped') {
      leftPct = 46;
      bottomPct = -16;
      opacity = 0;
      transform = 'rotate(22deg) scale(0.85)';
    } else if (stageAction === 'wrong_gate_smash') {
      leftPct = isBoss ? 36 : 54;
      transform = 'scale(1.08)';
    } else if (stageAction === 'boss_blast') {
      leftPct = 24;
      if (bossBlastFrame === 2) {
        opacity = 0;
        transform = 'scale(1.25) rotate(-8deg)';
      }
    } else if (isBoss) {
      // Towering 3x-scale Final Boss positioned prominently on the bridge left-center!
      leftPct = 22;
      bottomPct = 12;
    }

    return {
      spriteSrc,
      isCloakedSpy,
      isBoss,
      leftPct,
      bottomPct,
      opacity,
      transform,
    };
  }, [currentEncounter, stageAction, bossBlastFrame]);

  // ── CUTSCENE PHASES ─────────────────────────────────────────────────────────
  if (phase === 'intro') {
    return (
      <LogicGateIntroCutscene
        tier={tier}
        characterConfig={characterConfig}
        onDone={() => setPhase('playing')}
      />
    );
  }

  if (phase === 'defeat_cutscene') {
    return (
      <LogicGateDefeatCutscene
        tier={tier}
        characterConfig={characterConfig}
        reason={failReason}
        onDone={() => setPhase('defeat')}
      />
    );
  }

  if (phase === 'victory_cutscene') {
    return (
      <LogicGateVictoryCutscene
        tier={tier}
        characterConfig={characterConfig}
        onDone={() => setPhase('victory')}
      />
    );
  }

  // ── VICTORY SUMMARY (WITH DANCING AVATAR CLEARLY VISIBLE ON PURIFIED KEEP!) ─
  if (phase === 'victory') {
    const accuracy =
      encounters.length > 0 ? Math.round((correctCount / encounters.length) * 100) : 100;
    const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;

    return (
      <div className="space-y-4">
        {/* Sunlit Purified Golden Dawn Stage with Celebrating Dancing Avatar */}
        <div className="relative w-full overflow-hidden rounded-sm border-2 border-amber-400 bg-[#0b1b26] shadow-[0_10px_0_#040c12]">
          <div className="relative aspect-[16/9] w-full overflow-hidden select-none">
            <img
              src="/images/logic-gate-keep/bg-keep-purified.png"
              alt="Purified Logic Gate Keep"
              className="h-full w-full object-cover"
              style={{ imageRendering: 'pixelated' }}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081520]/85 via-transparent to-black/35" />

            {/* Top Purified Banner */}
            <div className="absolute inset-x-0 top-3 z-20 flex justify-center">
              <div className="inline-flex items-center gap-2 border-2 border-amber-300 bg-[#0b1e2d]/90 px-4 py-1.5 text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-amber-200 shadow-lg">
                <Trophy size={16} className="text-amber-300" />
                <span>Logic Gate Keep Purified!</span>
                <Sparkles size={16} className="text-sky-300" />
              </div>
            </div>

            {/* Activated Logic Gate Gem hovering on the right side of the bridge */}
            <div
              className="absolute z-20 animate-bounce"
              style={{
                left: '58%',
                bottom: '22%',
                width: '9%',
                filter:
                  'drop-shadow(0 0 22px rgba(56,189,248,0.95)) drop-shadow(0 0 36px rgba(251,191,36,0.9))',
              }}
            >
              <img
                src="/images/logic-gate-keep/relic-royal-gem.png"
                alt="Activated Logic Gate Gem"
                className="w-full h-auto"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            {/* Dancing Player Avatar clearly visible on the sunlit bridge! */}
            <div className="absolute z-20" style={{ left: '41%', bottom: '13%' }}>
              <div className="relative">
                <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-300 bg-amber-950/95 px-2.5 py-0.5 text-[10px] font-black text-amber-200 shadow">
                  GREAT JOB! ♪
                </div>
                <BattlePixelHero
                  config={characterConfig}
                  pose="dance"
                  facing={1}
                  scale={1.55}
                  hasSword={false}
                />
              </div>
            </div>

            {/* Compact Score Bar along bottom */}
            <div className="absolute inset-x-4 bottom-3 z-30 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-amber-400/70 bg-[#07131e]/92 px-4 py-2.5">
              <div className="flex items-center gap-4 text-xs">
                <span className="font-black text-amber-300">
                  {'★'.repeat(stars)}
                  {'☆'.repeat(3 - stars)}
                </span>
                <span className="font-bold text-emerald-200">
                  Score: {correctCount}/{encounters.length} ({accuracy}%)
                </span>
                <span className="font-mono text-sky-200">
                  Boss Vanquished: {tierConfig.boss.name}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 border border-sky-400/70 bg-sky-950/80 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-sky-200 hover:bg-sky-400 hover:text-sky-950 transition"
                >
                  <RotateCcw size={12} /> Replay
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex items-center gap-1.5 border border-amber-400 bg-amber-400 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition"
                >
                  <LogOut size={12} /> Return to Map
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* AI Study Coach Card */}
        <div className="rounded-sm border border-emerald-700/80 bg-[#0b1f18] p-4">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-300">
            <Brain size={15} /> AI Study Coach · CP1-CLO2 Control Structures Debrief
          </div>
          {missedConcepts.length === 0 ? (
            <p className="mt-2 text-xs text-emerald-100/90 leading-relaxed">
              Flawless gatekeeping! You mastered every C++ branching condition (`if / else`, logical operators, and `switch`) and obliterated <strong>{tierConfig.boss.name}</strong> with the Arcane Logic Staff.
            </p>
          ) : (
            <div className="mt-2 space-y-1.5 text-xs text-amber-100/90">
              <p>
                Great victory! To push toward 100% mastery in CP1 Control Structures, review these concepts you missed during this shift:
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {missedConcepts.map((c) => (
                  <span
                    key={c}
                    className="rounded-sm border border-amber-500/60 bg-amber-950/70 px-2 py-0.5 text-[10px] font-bold text-amber-200"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── DEFEAT SUMMARY ──────────────────────────────────────────────────────────
  if (phase === 'defeat') {
    return (
      <div className="rounded-sm border-2 border-red-600 bg-[#18070b] p-6 text-center shadow-[0_8px_0_#090204]">
        <div className="mx-auto w-24">
          <img
            src="/images/logic-gate-keep/npc-citadel-judge.png"
            alt="Grand Citadel Judge"
            className="w-full h-auto drop-shadow-[0_6px_12px_rgba(239,68,68,0.5)]"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
        <h2 className="mt-3 text-xl font-black uppercase tracking-widest text-red-300">
          Sentenced by the Grand Citadel Judge
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-xs text-red-100/80 leading-relaxed">
          {failReason === 'timeout'
            ? 'Time ran out before the Keep was secured.'
            : 'All 3 Castle Shields shattered when faulty C++ logic breached Logic Gate Keep.'}{' '}
          You cleared <strong>{correctCount}</strong> of <strong>{encounters.length}</strong> inspections.
        </p>
        {missedConcepts.length > 0 && (
          <div className="mx-auto mt-4 max-w-lg rounded-sm border border-red-800/80 bg-black/40 p-3 text-left">
            <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
              Focus Areas Before Your Next Shift:
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {missedConcepts.map((c) => (
                <span
                  key={c}
                  className="rounded-sm border border-red-500/50 bg-red-950/80 px-2 py-0.5 text-[10px] font-bold text-red-200"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 border border-amber-400 bg-amber-400 px-5 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition"
          >
            <RotateCcw size={14} /> Retry Shift
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 border border-red-500/70 bg-red-950/80 px-4 py-2 text-xs font-black uppercase tracking-wider text-red-200 hover:bg-red-800 transition"
          >
            <LogOut size={14} /> Return to Map
          </button>
        </div>
      </div>
    );
  }

  // ── ACTIVE GAMEPLAY VIEW ────────────────────────────────────────────────────
  const { commentTip } = splitStarterCode(currentEncounter.question.codingChallenge.starterCode);
  const trapdoorOpen =
    stageAction === 'spy_trapdoor' || stageAction === 'wrong_ally_dropped';
  const portcullisOpen = stageAction === 'ally_allow';

  return (
    <div className="space-y-3">
      {/* ── TOP HUD BAR ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border-2 border-amber-600/70 bg-[#0d1424] px-3.5 py-2 shadow-[0_4px_0_#050811]">
        <div className="flex items-center gap-3">
          {/* Castle Shields */}
          <div className="flex items-center gap-1" title="Castle Shields">
            {[0, 1, 2].map((i) => (
              <Shield
                key={i}
                size={18}
                className={
                  i < shields
                    ? 'fill-sky-400 text-sky-200 drop-shadow-[0_0_6px_rgba(56,189,248,0.7)]'
                    : 'text-slate-700'
                }
              />
            ))}
          </div>

          <div className="h-4 w-px bg-slate-700" />

          <div className="text-xs font-black uppercase tracking-wider text-amber-200">
            Logic Gate Keep ·{' '}
            <span className="text-sky-300">
              {currentEncounter.isBoss
                ? 'FINAL BOSS'
                : `Gate ${currentIdx + 1}/${encounters.length}`}
            </span>
          </div>

          {streak >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-orange-500/70 bg-orange-950/80 px-2 py-0.5 text-[10px] font-black text-orange-300">
              <Flame size={11} /> {streak}x Streak
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-sm border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-amber-200">
            <Clock size={12} className="text-amber-400" /> {formatClock(timeLeft)}
          </span>
          <button
            type="button"
            onClick={() => setSfxMuted((m) => !m)}
            className="rounded-sm border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-amber-400 hover:text-amber-300"
            title={sfxMuted ? 'Unmute SFX' : 'Mute SFX'}
          >
            {sfxMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <button
            type="button"
            onClick={() => setBgmOn((b) => !b)}
            className={`rounded-sm border p-1.5 ${
              bgmOn
                ? 'border-amber-500/70 bg-amber-950/60 text-amber-300'
                : 'border-slate-700 bg-slate-900 text-slate-500'
            }`}
            title={bgmOn ? 'Mute Music' : 'Play Music'}
          >
            <Music size={14} />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 rounded-sm border border-red-800 bg-red-950/60 px-2.5 py-1 text-[10px] font-black uppercase text-red-200 hover:bg-red-800"
          >
            <LogOut size={12} /> Exit
          </button>
        </div>
      </div>

      {/* ── MAIN 16:9 ROYAL GATEHOUSE STAGE ── */}
      <div
        className={`relative w-full overflow-hidden rounded-sm border-2 ${
          currentEncounter.isBoss ? 'border-red-500 shadow-[0_8px_0_#2b070c]' : 'border-amber-500/80 shadow-[0_8px_0_#070b14]'
        } bg-[#090d16] ${screenShake ? 'animate-[shake_0.35s_ease-in-out_1]' : ''}`}
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden select-none">
          {/* Gatehouse Background */}
          <img
            src={tierConfig.bgPath}
            alt={tierConfig.title}
            className="h-full w-full object-cover"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Final Boss Warning Banner */}
          {currentEncounter.isBoss && (
            <div className="absolute inset-x-0 top-2 z-30 flex justify-center px-3">
              <div className="inline-flex items-center gap-2 rounded-sm border-2 border-red-500 bg-[#2a060b]/95 px-3.5 py-1 text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-red-200 shadow-lg">
                <AlertTriangle size={14} className="text-amber-300 animate-pulse" />
                <span>
                  FINAL BOSS: {currentEncounter.traveler.name} · USE ARCANE LOGIC STAFF!
                </span>
                <Wand2 size={14} className="text-sky-300" />
              </div>
            </div>
          )}

          {/* Glowing Rune Status Indicator above the Portcullis Arch */}
          {(stageAction === 'ally_allow' ||
            stageAction === 'spy_trapdoor' ||
            stageAction === 'boss_blast' ||
            stageAction === 'wrong_gate_smash' ||
            stageAction === 'wrong_ally_dropped') && (
            <div
              className="pointer-events-none absolute z-30 -translate-x-1/2"
              style={{ left: '63.5%', top: '44%' }}
            >
              <div
                className={`rounded-sm border-2 px-3 py-0.5 text-xs font-black uppercase tracking-widest shadow-lg ${
                  stageAction === 'ally_allow'
                    ? 'border-emerald-300 bg-emerald-950/90 text-emerald-300'
                    : stageAction === 'boss_blast'
                      ? 'border-sky-300 bg-indigo-950/95 text-sky-200'
                      : 'border-red-400 bg-red-950/95 text-red-200'
                }`}
              >
                {stageAction === 'ally_allow'
                  ? 'TRUE · GATE OPEN'
                  : stageAction === 'spy_trapdoor'
                    ? 'FALSE · TRAPDOOR!'
                    : stageAction === 'boss_blast'
                      ? 'ARCANE STAFF BLAST!'
                      : 'LOGIC BREACH! -1 SHIELD'}
              </div>
            </div>
          )}

          {/* Animated Open Portcullis Dark Archway Overlay (when TRUE lever pulled) */}
          {portcullisOpen && (
            <div
              className="pointer-events-none absolute z-10 rounded-t-full bg-[#090d16]/90 transition-all duration-500"
              style={{
                left: '58.2%',
                bottom: '20.5%',
                width: '10.6%',
                height: '25.5%',
                boxShadow: 'inset 0 0 18px rgba(16,185,129,0.5)',
              }}
            />
          )}

          {/* Animated Double-Leaf Trapdoor Pit Opening (when FALSE lever pulled) */}
          {trapdoorOpen && (
            <div
              className="pointer-events-none absolute z-10"
              style={{
                left: '40.5%',
                bottom: '9.5%',
                width: '23%',
                height: '6%',
              }}
            >
              <div className="h-full w-full bg-[#04070d] border border-red-500/60 shadow-[inset_0_4px_12px_rgba(0,0,0,0.95)]" />
            </div>
          )}

          {/* Player Avatar standing on the Guardhouse Balcony */}
          <div
            className="absolute z-20 transition-all duration-500"
            style={{
              left: `${heroBalconyState.leftPct}%`,
              bottom: '57.5%',
              transform: 'translateX(-50%)',
            }}
          >
            <div className="relative">
              <BattlePixelHero
                config={characterConfig}
                pose={heroBalconyState.pose}
                facing={heroBalconyState.facing}
                scale={1.08}
                hasSword={false}
              />
              {/* Arcane Logic Staff equipped during Final Boss encounter! */}
              {heroBalconyState.showStaff && (
                <img
                  src="/images/logic-gate-keep/prop-arcane-staff.png"
                  alt="Arcane Logic Staff"
                  className={`pointer-events-none absolute -left-7 -top-4 w-11 h-auto -rotate-12 transition-transform duration-300 ${
                    bossBlastFrame >= 1 ? 'scale-125' : ''
                  }`}
                  style={{
                    imageRendering: 'pixelated',
                    filter:
                      bossBlastFrame >= 1
                        ? 'drop-shadow(0 0 18px rgba(56,189,248,1)) drop-shadow(0 0 32px rgba(168,85,247,0.95))'
                        : 'drop-shadow(0 0 10px rgba(56,189,248,0.8))',
                  }}
                />
              )}
            </div>
          </div>

          {/* ── ARCANE LOGIC STAFF BEAM BLAST VFX (FINAL BOSS TWIST!) ── */}
          {stageAction === 'boss_blast' && bossBlastFrame === 2 && (
            <>
              <svg
                className="pointer-events-none absolute inset-0 z-30 h-full w-full"
                viewBox="0 0 100 56.25"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="staffBeamGrad" x1="1" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e0f2fe" />
                    <stop offset="45%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#a855f7" />
                  </linearGradient>
                </defs>
                {/* Outer arcane aura beam */}
                <line
                  x1="54"
                  y1="18"
                  x2="31"
                  y2="37"
                  stroke="url(#staffBeamGrad)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                {/* Pure white-blue core beam */}
                <line
                  x1="54"
                  y1="18"
                  x2="31"
                  y2="37"
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
              <div
                className="pointer-events-none absolute z-30 animate-ping"
                style={{ left: '22%', bottom: '18%', width: '22%' }}
              >
                <img
                  src="/images/logic-gate-keep/vfx-impact-smash.png"
                  alt="Arcane Staff Blast Impact"
                  className="w-full h-auto"
                  style={{
                    imageRendering: 'pixelated',
                    filter: 'hue-rotate(190deg) brightness(1.3)',
                  }}
                />
              </div>
            </>
          )}

          {/* ── TRAVELER / SPY / 3x-SIZE FINAL BOSS ON THE STONE BRIDGE ── */}
          <div
            className="absolute z-20 transition-all duration-700 ease-in-out"
            style={{
              left: `${travelerStyle.leftPct}%`,
              bottom: `${travelerStyle.bottomPct}%`,
              // Final Boss is 3x the size of normal NPCs/monsters!
              height: travelerStyle.isBoss ? '49%' : '16.5%',
              opacity: travelerStyle.opacity,
              transform: travelerStyle.transform,
            }}
          >
            {/* Floating Parchment Variable Badge above Traveler while inspecting */}
            {stageAction === 'inspecting' && (
              <div className="pointer-events-none absolute -top-14 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-400/80 bg-[#1a130b]/95 px-2.5 py-1 shadow-lg">
                <div className="flex items-center gap-1.5">
                  <img
                    src={
                      currentEncounter.kind === 'ally'
                        ? '/images/logic-gate-keep/icon-checkmark-seal.png'
                        : '/images/logic-gate-keep/icon-forged-pass.png'
                    }
                    alt="Pass Seal"
                    className="h-4 w-4 object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <span className="font-mono text-[10px] font-bold text-amber-100">
                    {currentEncounter.question.travelerVars
                      .map((v) => `${v.key} = ${v.value}`)
                      .join(' · ')}
                  </span>
                </div>
              </div>
            )}

            {/* Cloaked Spy unmasking burst ("!!") when dropped */}
            {stageAction === 'spy_trapdoor' && (
              <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded-sm bg-red-600 px-1.5 py-0.5 text-xs font-black text-white">
                !! UNMASKED!
              </div>
            )}

            <img
              src={travelerStyle.spriteSrc}
              alt={currentEncounter.traveler.name}
              className="h-full w-auto object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.75)]"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Moat Water Splash VFX when someone falls through the trapdoor */}
          {trapdoorOpen && (
            <div
              className="pointer-events-none absolute z-30 animate-bounce"
              style={{ left: '43%', bottom: '1%', width: '16%' }}
            >
              <img
                src="/images/logic-gate-keep/vfx-water-splash.png"
                alt="Moat Splash"
                className="w-full h-auto"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          )}

          {/* Gate Impact Smash VFX when a spy/boss hits the Castle Gate */}
          {stageAction === 'wrong_gate_smash' && (
            <div
              className="pointer-events-none absolute z-30 animate-ping"
              style={{ left: '55%', bottom: '20%', width: '17%' }}
            >
              <img
                src="/images/logic-gate-keep/vfx-impact-smash.png"
                alt="Gate Impact"
                className="w-full h-auto"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          )}

          {/* Traveler Nameplate & Dialogue Strip */}
          <div className="absolute bottom-2 left-2 right-2 z-20 flex items-center justify-between gap-2 rounded-sm border border-slate-700/80 bg-[#080e1a]/90 px-3 py-1.5">
            <div className="min-w-0">
              <span
                className={`text-[10px] font-black uppercase tracking-wider ${
                  currentEncounter.isBoss
                    ? 'text-red-400'
                    : travelerStyle.isCloakedSpy
                      ? 'text-purple-300'
                      : 'text-amber-300'
                }`}
              >
                {travelerStyle.isCloakedSpy
                  ? 'Hooded Traveler (Suspicious)'
                  : `${currentEncounter.traveler.name} · ${currentEncounter.traveler.role}`}
              </span>
              <p className="truncate text-xs text-slate-100">
                &ldquo;
                {currentEncounter.isBoss
                  ? currentEncounter.question.bossLine
                  : currentEncounter.kind === 'ally'
                    ? currentEncounter.question.allyLine
                    : currentEncounter.question.spyLine}
                &rdquo;
              </p>
            </div>
            <span className="shrink-0 rounded-sm border border-sky-700/70 bg-sky-950/70 px-2 py-0.5 text-[10px] font-bold text-sky-200">
              {currentEncounter.question.concept}
            </span>
          </div>
        </div>
      </div>

      {/* ── BOTTOM C++ CONTROL-STRUCTURE CHALLENGE PANEL ── */}
      <div className="rounded-sm border-2 border-slate-700 bg-[#0b1220] p-4 shadow-[0_6px_0_#05080f]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
            <Code2 size={15} />
            <span>
              {currentEncounter.mode === 'coding'
                ? 'Live C++ Gate Control Terminal'
                : 'Evaluate C++ Gate Condition'}
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            {currentEncounter.isBoss
              ? 'Solve to fire the Arcane Logic Staff!'
              : currentEncounter.kind === 'ally'
                ? 'Correct logic operates the Golden Gate Lever'
                : 'Correct logic triggers the Crimson Trapdoor'}
          </span>
        </div>

        <p className="mt-2 text-xs sm:text-sm font-bold text-slate-100">
          {currentEncounter.mode === 'coding'
            ? currentEncounter.question.codingChallenge.instruction
            : currentEncounter.question.prompt}
        </p>

        {/* Code Snippet Display */}
        {currentEncounter.mode === 'multiple_choice' && (
          <pre className="mt-2.5 overflow-x-auto rounded-sm border border-slate-700/80 bg-[#050912] p-3 font-mono text-xs text-emerald-300 leading-relaxed">
            {currentEncounter.question.code}
          </pre>
        )}

        {/* Multiple-Choice Options */}
        {currentEncounter.mode === 'multiple_choice' ? (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {currentEncounter.shuffledOptions.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              let btnClass =
                'border-slate-700 bg-[#121c30] text-slate-100 hover:border-amber-400 hover:bg-[#192640]';
              if (answerResolved) {
                if (opt.isCorrect) {
                  btnClass = 'border-emerald-400 bg-emerald-950/90 text-emerald-200';
                } else if (isSelected && !opt.isCorrect) {
                  btnClass = 'border-red-500 bg-red-950/90 text-red-200';
                } else {
                  btnClass = 'border-slate-800 bg-slate-900/50 text-slate-500';
                }
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={answerResolved || stageAction === 'approaching'}
                  onClick={() => handleSelectOption(opt.id, opt.isCorrect)}
                  className={`rounded-sm border-2 px-3 py-2.5 text-left font-mono text-xs font-bold transition ${btnClass}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        ) : (
          /* Live C++ Coding Challenge */
          <div className="mt-3 space-y-2">
            {commentTip && (
              <p className="font-mono text-[11px] text-sky-300/90">{commentTip}</p>
            )}
            <textarea
              value={codingInput}
              onChange={(e) => setCodingInput(e.target.value)}
              disabled={answerResolved}
              rows={3}
              spellCheck={false}
              placeholder="Write your C++ if / else / switch statement here..."
              className="w-full rounded-sm border-2 border-slate-700 bg-[#050912] p-3 font-mono text-xs text-emerald-200 focus:border-amber-400 focus:outline-none"
            />
            {!answerResolved && (
              <button
                type="button"
                disabled={stageAction === 'approaching'}
                onClick={handleSubmitCoding}
                className="inline-flex items-center gap-2 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition"
              >
                {currentEncounter.isBoss ? (
                  <>
                    <Wand2 size={14} /> Cast Arcane Logic Blast
                  </>
                ) : (
                  <>
                    <Sparkles size={14} /> Execute Gate Logic
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {/* Feedback + Next Button */}
        {answerResolved && (
          <div
            className={`mt-3 flex flex-wrap items-center justify-between gap-3 rounded-sm border px-3.5 py-2.5 ${
              lastWasCorrect
                ? 'border-emerald-500/80 bg-emerald-950/70 text-emerald-100'
                : 'border-red-500/80 bg-red-950/70 text-red-100'
            }`}
          >
            <div className="flex items-start gap-2 text-xs leading-relaxed">
              {lastWasCorrect ? (
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" />
              ) : (
                <XCircle size={16} className="mt-0.5 shrink-0 text-red-400" />
              )}
              <span>{feedbackText}</span>
            </div>

            {shields > 0 && (
              <button
                type="button"
                onClick={handleNextEncounter}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition"
              >
                <span>
                  {currentIdx + 1 >= encounters.length
                    ? 'Claim Logic Gate Gem'
                    : 'Next Traveler'}
                </span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
