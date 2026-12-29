'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Code2,
  Flame,
  Lightbulb,
  LogOut,
  RotateCcw,
  Shield,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';
import {
  REALM_UI_TOKENS,
  RealmFeedbackSlot,
  RealmTopHudBar,
} from '@/components/game/RealmUiStandard';
import {
  LABYRINTH_ASSETS,
  LABYRINTH_TIERS,
  generateLabyrinthQuestionDeck,
  generateReserveQuestionDeck,
  type LoopEncounterQuestion,
} from '@/lib/game-engine/looping-labyrinth-bank';
import { LABYRINTH_TIER_CANNON_CONFIG } from '@/lib/game-engine/labyrinth-combat-config';
import {
  createLabyrinthSimState,
  resolveAeonArrivalEvent,
  stepLabyrinthSimulation,
  triggerAnswerCannonAttack,
  type LabyrinthSimState,
} from '@/lib/game-engine/labyrinth-engine';
import { LoopingLabyrinthStage } from '@/components/game/LoopingLabyrinthStage';
import {
  LoopingLabyrinthBossDefeatCutscene,
  LoopingLabyrinthDefeatCutscene,
  LoopingLabyrinthIntroCutscene,
  LoopingLabyrinthVictoryBackdrop,
  LoopingLabyrinthVictoryCutscene,
} from '@/components/game/LoopingLabyrinthCutscenes';

interface LoopingLabyrinthGameProps {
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
  | 'boss_defeat_cutscene'
  | 'victory_cutscene'
  | 'victory'
  | 'defeat_cutscene';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export function LoopingLabyrinthGame({
  tier,
  characterConfig,
  isAlreadyPurified = false,
  timerSeconds,
  onComplete,
  onFailed,
  onExit,
}: LoopingLabyrinthGameProps) {
  const tierCfg = LABYRINTH_TIERS[tier];
  const tierBalance = LABYRINTH_TIER_CANNON_CONFIG[tier];

  // Fixed 10 / 15 / 20 CREDITED MCQ deck + 5 uncredited Emergency Reserve shells
  const [questionDeck, setQuestionDeck] = useState<LoopEncounterQuestion[]>(() =>
    generateLabyrinthQuestionDeck(tier)
  );
  const [questionIdx, setQuestionIdx] = useState(0);
  const [isReservePhase, setIsReservePhase] = useState(false);
  const [reserveReloadActive, setReserveReloadActive] = useState(false);
  const [deckExhausted, setDeckExhausted] = useState(false);
  const [isFleeing, setIsFleeing] = useState(false);
  const [defeatOutOfAmmo, setDefeatOutOfAmmo] = useState(false);
  const [aeonEventSec, setAeonEventSec] = useState<number | null>(null);
  const aeonSfxFiredRef = useRef({ doom: false, freeze: false, upgrade: false, shatter: false });
  const missedQueueRef = useRef<LoopEncounterQuestion[]>([]);

  // Centralized Real-Time Tower Defense Simulation State
  const simRef = useRef<LabyrinthSimState>(createLabyrinthSimState(tier));
  const [renderTick, setRenderTick] = useState(0);

  const [phase, setPhase] = useState<GamePhase>('intro');
  // ONLY the first 10 / 15 / 20 questions are credited toward student grading!
  const [creditedAnswered, setCreditedAnswered] = useState(0);
  const [creditedCorrect, setCreditedCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missedConcepts, setMissedConcepts] = useState<string[]>([]);
  const [failReason, setFailReason] = useState<'hearts' | 'timeout' | 'anticheat'>('hearts');
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [remainingSec, setRemainingSec] = useState<number | null>(timerSeconds);

  // Answer UI state (100% MCQ-only, instant fire, 0.7s anti-mash lock, 2.5s/3.0s Cannon Jam)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [answerLocked, setAnswerLocked] = useState(false);
  const [antiMashLocked, setAntiMashLocked] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    trace: string;
    attackLabel: string;
  } | null>(null);

  const answerSeqRef = useRef(0);
  const completionSentRef = useRef(false);
  const deckExhaustedRef = useRef(false);
  const fleeingTriggeredRef = useRef(false);
  const nextQuestionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const antiMashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reloadBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fleeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentQuestion =
    !deckExhausted && !reserveReloadActive ? questionDeck[questionIdx] ?? null : null;

  // Apply 0.7s anti-mash lock whenever a new question appears during active gameplay
  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion) return;
    setSelectedOpt(null);
    setShowHint(false);
    setAnswerLocked(false);
    setAntiMashLocked(true);

    if (antiMashTimerRef.current) clearTimeout(antiMashTimerRef.current);
    antiMashTimerRef.current = setTimeout(() => {
      setAntiMashLocked(false);
    }, Math.round(tierBalance.antiMashLockSec * 1000));
  }, [phase, questionIdx, isReservePhase, currentQuestion, tierBalance.antiMashLockSec]);

  // Clear pending timers on unmount
  useEffect(() => {
    return () => {
      if (nextQuestionTimerRef.current) clearTimeout(nextQuestionTimerRef.current);
      if (antiMashTimerRef.current) clearTimeout(antiMashTimerRef.current);
      if (reloadBannerTimerRef.current) clearTimeout(reloadBannerTimerRef.current);
      if (fleeTimerRef.current) clearTimeout(fleeTimerRef.current);
    };
  }, []);

  const playSfx = useCallback(
    (kind: 'shoot' | 'aerial' | 'hit' | 'bastion' | 'boss' | 'win' | 'lose') => {
      if (!sfxEnabled) return;
      try {
        if (kind === 'shoot') pixelSfx.playSwordSlash();
        else if (kind === 'aerial') pixelSfx.playCriticalSlash();
        else if (kind === 'hit') pixelSfx.playStampCorrect();
        else if (kind === 'bastion') pixelSfx.playShieldBreak();
        else if (kind === 'boss') pixelSfx.playBossWarning();
        else if (kind === 'win') pixelSfx.playPurifyVictory();
        else if (kind === 'lose') pixelSfx.playStampWrong();
      } catch {
        // ignore audio context errors
      }
    },
    [sfxEnabled]
  );

  // ── Advanced Tier Wave 5 Epic Aeon Paradox Arrival Sequence (22.5s movie-quality cinematic) ──
  const finishAeonEvent = useCallback(() => {
    resolveAeonArrivalEvent(simRef.current);
    setAeonEventSec(null);
    setRenderTick((t) => (t + 1) % 1000000);
  }, []);

  useEffect(() => {
    if (aeonEventSec === null) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const sec = (now - start) / 1000;
      if (sfxEnabled) {
        if (sec >= 0.15 && !aeonSfxFiredRef.current.doom) {
          aeonSfxFiredRef.current.doom = true;
          pixelSfx.playBossWarning();
        }
        if (sec >= 11.2 && !aeonSfxFiredRef.current.freeze) {
          aeonSfxFiredRef.current.freeze = true;
          pixelSfx.playShieldBreak();
        }
        if (sec >= 16.8 && !aeonSfxFiredRef.current.upgrade) {
          aeonSfxFiredRef.current.upgrade = true;
          pixelSfx.playSanctuaryRestoreChord();
        }
        if (sec >= 22.3 && !aeonSfxFiredRef.current.shatter) {
          aeonSfxFiredRef.current.shatter = true;
          pixelSfx.playCriticalSlash();
        }
      }
      if (sec >= 24.5) {
        finishAeonEvent();
        return;
      }
      setAeonEventSec(sec);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [aeonEventSec !== null, finishAeonEvent, sfxEnabled]);

  // ── Centralized 60 FPS Real-Time Kingdom Rush Simulation Loop ──────────────
  useEffect(() => {
    if (phase !== 'playing' || aeonEventSec !== null) return;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      const events = stepLabyrinthSimulation(sim, dtSec);

      // Advanced Wave 5: Trigger Epic Aeon Arrival Event cleanly before Aeon spawns!
      if (sim.aeonEventPending) {
        aeonSfxFiredRef.current = { doom: false, freeze: false, upgrade: false, shatter: false };
        setAeonEventSec(0);
        return;
      }

      if (events.aerialShotsFired > 0) playSfx('aerial');
      else if (events.shotsFired > 0) playSfx('shoot');
      if (events.enemiesKilled > 0) playSfx('hit');
      if (events.bastionHits > 0) playSfx('bastion');
      if (events.bossEntered) playSfx('boss');

      // Check real simulation victory / defeat transitions
      if (sim.status === 'victory' && !completionSentRef.current) {
        completionSentRef.current = true;
        playSfx('win');
        setPhase('boss_defeat_cutscene');
        const creditedTotal = Math.max(1, Math.min(creditedAnswered, tierBalance.questionBudget));
        void onComplete(Math.min(creditedCorrect, creditedTotal), creditedTotal);
        return;
      }

      if (sim.status === 'defeat' && !completionSentRef.current) {
        completionSentRef.current = true;
        playSfx('lose');
        setFailReason('hearts');
        setPhase('defeat_cutscene');
        const creditedTotal = Math.max(1, Math.min(creditedAnswered, tierBalance.questionBudget));
        void onFailed(Math.min(creditedCorrect, creditedTotal), creditedTotal, 'hearts');
        return;
      }

      // If all 10/15/20 main + 5 reserve shells are spent AND all shots have resolved,
      // yet enemies remain alive -> Avatar flees the Watchtower & faces the inevitable defeat!
      if (
        deckExhaustedRef.current &&
        !fleeingTriggeredRef.current &&
        sim.queuedShots.length === 0 &&
        sim.projectiles.length === 0 &&
        (sim.enemies.length > 0 || sim.pendingSpawns.length > 0)
      ) {
        fleeingTriggeredRef.current = true;
        setIsFleeing(true);
        setDefeatOutOfAmmo(true);
        playSfx('lose');
        fleeTimerRef.current = setTimeout(() => {
          if (!completionSentRef.current) {
            completionSentRef.current = true;
            simRef.current.status = 'defeat';
            setFailReason('hearts');
            setPhase('defeat_cutscene');
            const creditedTotal = Math.max(1, Math.min(creditedAnswered, tierBalance.questionBudget));
            void onFailed(Math.min(creditedCorrect, creditedTotal), creditedTotal, 'hearts');
          }
        }, 1800);
      }

      setRenderTick((t) => (t + 1) % 1000000);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    phase,
    aeonEventSec !== null,
    playSfx,
    creditedAnswered,
    creditedCorrect,
    tierBalance.questionBudget,
    onComplete,
    onFailed,
  ]);

  // Whole-realm countdown timer (paused during the Wave 5 Aeon Arrival cinematic)
  useEffect(() => {
    if (phase !== 'playing' || remainingSec === null || aeonEventSec !== null) return;
    if (remainingSec <= 0) {
      if (!completionSentRef.current) {
        completionSentRef.current = true;
        simRef.current.status = 'defeat';
        playSfx('lose');
        setFailReason('timeout');
        setPhase('defeat_cutscene');
        const creditedTotal = Math.max(1, Math.min(creditedAnswered, tierBalance.questionBudget));
        void onFailed(Math.min(creditedCorrect, creditedTotal), creditedTotal, 'timeout');
      }
      return;
    }
    const id = setTimeout(() => {
      setRemainingSec((s) => (s !== null ? Math.max(0, s - 1) : null));
    }, 1000);
    return () => clearTimeout(id);
  }, [
    phase,
    remainingSec,
    creditedAnswered,
    creditedCorrect,
    tierBalance.questionBudget,
    onFailed,
    playSfx,
  ]);

  // ── Immediate MCQ Confirmation -> Fire on Correct OR Jam on Wrong ──────────
  const confirmAnswerAndFire = useCallback(
    (isCorrect: boolean) => {
      if (
        answerLocked ||
        antiMashLocked ||
        deckExhausted ||
        reserveReloadActive ||
        phase !== 'playing' ||
        !currentQuestion ||
        simRef.current.cannonJamTimerSec > 0
      ) {
        return;
      }

      // Immediately lock this answer slot so duplicate clicks cannot double-fire
      setAnswerLocked(true);
      const seqId = ++answerSeqRef.current;

      // Credit ONLY the first 10 / 15 / 20 main questions toward student score!
      if (!isReservePhase) {
        setCreditedAnswered((c) => c + 1);
        if (isCorrect) {
          setCreditedCorrect((c) => c + 1);
        }
      }

      if (isCorrect) {
        setStreak((s) => {
          const next = s + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      } else {
        setStreak(0);
        playSfx('lose');
        if (!isReservePhase) {
          missedQueueRef.current.push(currentQuestion);
        }
        setMissedConcepts((prev) =>
          prev.includes(currentQuestion.conceptTag)
            ? prev
            : [...prev, currentQuestion.conceptTag]
        );
      }

      // Trigger cannon attack (correct) OR 0-damage Cannon Jam (wrong)
      const attackRes = triggerAnswerCannonAttack(simRef.current, isCorrect, seqId);

      if (attackRes.jammed) {
        setLastFeedback({
          isCorrect: false,
          message: `CANNON JAMMED (${attackRes.jamDurationSec?.toFixed(1)}s · 0 DMG)!`,
          trace: currentQuestion.traceExplanation,
          attackLabel: 'JAMMED',
        });
      } else {
        const attackLabel = attackRes.triggered
          ? `${attackRes.label}${attackRes.triggeredByPity ? ' (Pity Guaranteed!)' : ''}`
          : 'Cannon Ready';
        setLastFeedback({
          isCorrect: true,
          message: `Direct Hit! Chrono-Cannon fired: ${attackLabel}!`,
          trace: currentQuestion.traceExplanation,
          attackLabel,
        });
      }

      // Advance to next question after brief feedback (or full jam cooldown on wrong answer)
      const advanceDelayMs = isCorrect
        ? 900
        : Math.round(tierBalance.wrongAnswerJamSec * 1000);

      if (nextQuestionTimerRef.current) clearTimeout(nextQuestionTimerRef.current);
      nextQuestionTimerRef.current = setTimeout(() => {
        const nextIdx = questionIdx + 1;
        if (nextIdx < questionDeck.length) {
          setQuestionIdx(nextIdx);
        } else if (!isReservePhase) {
          // Main 10/15/20 credited questions spent -> Avatar finds +5 extra reserve shells & reloads!
          const reserveDeck = generateReserveQuestionDeck(
            tier,
            missedQueueRef.current,
            tierBalance.extraReserveShots
          );
          missedQueueRef.current = [];
          setIsReservePhase(true);
          setReserveReloadActive(true);
          simRef.current.operatorState = 'reloading';
          simRef.current.operatorStateTimerSec = 2.1;
          playSfx('boss');

          if (reloadBannerTimerRef.current) clearTimeout(reloadBannerTimerRef.current);
          reloadBannerTimerRef.current = setTimeout(() => {
            setReserveReloadActive(false);
            setQuestionDeck(reserveDeck);
            setQuestionIdx(0);
          }, 2100);
        } else {
          // All 5 extra reserve shells spent -> wait for in-flight shots, then flee if enemies survive!
          deckExhaustedRef.current = true;
          setDeckExhausted(true);
        }
      }, advanceDelayMs);
    },
    [
      answerLocked,
      antiMashLocked,
      deckExhausted,
      reserveReloadActive,
      phase,
      currentQuestion,
      isReservePhase,
      playSfx,
      tier,
      tierBalance.wrongAnswerJamSec,
      tierBalance.extraReserveShots,
      questionIdx,
      questionDeck.length,
    ]
  );

  // MCQ: clicking an option immediately confirms & triggers the cannon (or jam)
  const handleSelectOption = (idx: number) => {
    if (
      answerLocked ||
      antiMashLocked ||
      reserveReloadActive ||
      !currentQuestion ||
      simRef.current.cannonJamTimerSec > 0
    ) {
      return;
    }
    setSelectedOpt(idx);
    const isCorrect = idx === currentQuestion.correctIndex;
    confirmAnswerAndFire(isCorrect);
  };

  // Operator prepares the cannon visibly whenever player hovers options
  const markOperatorPreparing = useCallback(() => {
    const sim = simRef.current;
    if (sim.operatorState === 'idle' && sim.cannonJamTimerSec <= 0) {
      sim.operatorState = 'preparing';
      sim.operatorStateTimerSec = 0.4;
    }
  }, []);

  const handleRestart = () => {
    if (nextQuestionTimerRef.current) clearTimeout(nextQuestionTimerRef.current);
    if (antiMashTimerRef.current) clearTimeout(antiMashTimerRef.current);
    if (reloadBannerTimerRef.current) clearTimeout(reloadBannerTimerRef.current);
    if (fleeTimerRef.current) clearTimeout(fleeTimerRef.current);
    completionSentRef.current = false;
    deckExhaustedRef.current = false;
    fleeingTriggeredRef.current = false;
    answerSeqRef.current = 0;
    missedQueueRef.current = [];
    simRef.current = createLabyrinthSimState(tier);
    setQuestionDeck(generateLabyrinthQuestionDeck(tier));
    setQuestionIdx(0);
    setIsReservePhase(false);
    setReserveReloadActive(false);
    setDeckExhausted(false);
    setIsFleeing(false);
    setDefeatOutOfAmmo(false);
    setAeonEventSec(null);
    setCreditedAnswered(0);
    setCreditedCorrect(0);
    setStreak(0);
    setBestStreak(0);
    setMissedConcepts([]);
    setLastFeedback(null);
    setRemainingSec(timerSeconds);
    setPhase('playing');
  };

  // Snapshot live sim for rendering (read each rAF tick via `renderTick`)
  const sim = simRef.current;
  void renderTick;

  const activeBoss = useMemo(
    () => sim.enemies.find((e) => e.spec.isBoss && e.state !== 'dead'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [renderTick]
  );

  // ── PHASE 1: INTRO CUTSCENE ────────────────────────────────────────────────
  if (phase === 'intro') {
    return (
      <LoopingLabyrinthIntroCutscene
        tier={tier}
        characterConfig={characterConfig}
        isPurified={isAlreadyPurified}
        onStartBattle={() => {
          simRef.current = createLabyrinthSimState(tier);
          setPhase('playing');
        }}
      />
    );
  }

  // ── PHASE 3A-0: POST-BOSS DEFEAT & MASTER CHRONO TIME RELIC RETRIEVAL CUTSCENE ──
  if (phase === 'boss_defeat_cutscene') {
    return (
      <LoopingLabyrinthBossDefeatCutscene
        tier={tier}
        characterConfig={characterConfig}
        bossDeathPos={sim.lastBossPos}
        sfxEnabled={sfxEnabled}
        onContinue={() => setPhase('victory_cutscene')}
      />
    );
  }

  // ── PHASE 3A: VICTORY TIME-REWIND CUTSCENE ─────────────────────────────────
  if (phase === 'victory_cutscene') {
    return (
      <LoopingLabyrinthVictoryCutscene
        tier={tier}
        characterConfig={characterConfig}
        sfxEnabled={sfxEnabled}
        onContinue={() => setPhase('victory')}
      />
    );
  }

  // ── PHASE 3B: VICTORY SUMMARY SCREEN ───────────────────────────────────────
  if (phase === 'victory') {
    const creditedTotal = Math.max(1, Math.min(creditedAnswered, tierBalance.questionBudget));
    const accuracy = Math.round((creditedCorrect / creditedTotal) * 100);
    return (
      <div className="overflow-hidden rounded-sm border-2 border-emerald-400/90 bg-[#071512] shadow-[0_8px_0_#030b09]">
        <LoopingLabyrinthVictoryBackdrop
          tier={tier}
          characterConfig={characterConfig}
        />

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-sm border border-emerald-700/70 bg-[#0b211b] p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-emerald-300/80">Accuracy</div>
              <div className="mt-1 text-xl font-black text-emerald-200">{accuracy}%</div>
            </div>
            <div className="rounded-sm border border-amber-700/70 bg-[#1c160b] p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-amber-300/80">Enemies Slain</div>
              <div className="mt-1 text-xl font-black text-amber-200">
                {sim.enemiesDefeated}/{sim.totalEnemiesInRun}
              </div>
            </div>
            <div className="rounded-sm border border-cyan-700/70 bg-[#0b1b24] p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-cyan-300/80">Bastion HP</div>
              <div className="mt-1 text-xl font-black text-cyan-200">
                {Math.ceil(sim.bastionHp)}/{sim.bastionMaxHp}
              </div>
            </div>
            <div className="rounded-sm border border-rose-700/70 bg-[#1f0d14] p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-rose-300/80">Best Streak</div>
              <div className="mt-1 text-xl font-black text-rose-200">{bestStreak}×</div>
            </div>
          </div>

          {missedConcepts.length > 0 && (
            <div className="rounded-sm border border-amber-500/60 bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-100">
              <strong>AI Loop Focus Tip:</strong> Review{' '}
              <span className="font-bold text-amber-300">{missedConcepts.join(', ')}</span> to reach
              flawless mastery on CP1-CLO3.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-sm border border-slate-600 bg-slate-900 px-4 py-2 text-xs font-black uppercase text-slate-200 hover:border-amber-400 transition"
            >
              <RotateCcw size={14} /> Replay Tier
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300 transition shadow-[0_3px_0_#78350f]"
            >
              <Trophy size={14} /> Return to Realm Hub
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── PHASE 4: DEFEAT CUTSCENE (SURROUNDED -> FINAL ACT WIPE -> DESTROYED SANCTUARY OUTRO) ──
  if (phase === 'defeat_cutscene') {
    return (
      <LoopingLabyrinthDefeatCutscene
        tier={tier}
        characterConfig={characterConfig}
        reason={failReason}
        outOfAmmo={defeatOutOfAmmo}
        sfxEnabled={sfxEnabled}
        onRetry={handleRestart}
        onExit={onExit}
      />
    );
  }

  // ── PHASE 2: ACTIVE CONTINUOUS TOWER DEFENSE GAMEPLAY ──────────────────────
  const stageSpeaker = activeBoss
    ? `FINAL BOSS · ${activeBoss.spec.name.toUpperCase()}`
    : sim.enemies.some((e) => e.state === 'attacking_bastion')
      ? 'BASTION UNDER ATTACK!'
      : 'CHRONO-CANNON STATION';

  const stageDialogue = activeBoss
    ? activeBoss.spec.taunt
    : sim.enemies.some((e) => e.state === 'attacking_bastion')
      ? 'Monsters are battering the Watchtower gate—answer quickly to fire the Chrono-Cannon!'
      : 'Enemies are marching continuously! Answer each C++ loop challenge to fire immediately.';

  return (
    <div className={REALM_UI_TOKENS.rootStack}>
      {/* Unified Realm 2 Standard Top HUD */}
      <RealmTopHudBar
        borderClass={tierCfg.borderClass}
        left={
          <>
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-300">
              <Flame size={14} /> {tierCfg.realmLabel}
            </span>
            <div className={REALM_UI_TOKENS.hudDivider} />
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-300">
              <Shield size={13} className="text-emerald-400" />
              {Math.ceil(sim.bastionHp)}/{sim.bastionMaxHp} HP
            </span>
            <div className={REALM_UI_TOKENS.hudDivider} />
            <span className="font-mono text-xs font-bold text-cyan-200">
              Wave {sim.currentWaveNumber}/{sim.totalWaves} · Slain {sim.enemiesDefeated}/
              {sim.totalEnemiesInRun}
            </span>
            <div className={REALM_UI_TOKENS.hudDivider} />
            <span
              className={`font-mono text-xs font-bold ${
                isReservePhase ? 'text-amber-300' : 'text-slate-200'
              }`}
            >
              {deckExhausted
                ? '0 SHELLS LEFT'
                : isReservePhase
                  ? `RESERVE ${questionIdx + 1}/${tierBalance.extraReserveShots} (UNCREDITED)`
                  : `Q ${questionIdx + 1}/${tierBalance.questionBudget}`}
            </span>
            {streak >= 2 && (
              <span className="rounded-sm border border-amber-400/60 bg-amber-950/70 px-2 py-0.5 font-mono text-[10px] font-black text-amber-300">
                {streak}× STREAK
              </span>
            )}
          </>
        }
        right={
          <>
            {remainingSec !== null && (
              <span
                className={`${REALM_UI_TOKENS.hudTimerPill} ${
                  remainingSec <= 60 ? 'border-rose-500 text-rose-300' : ''
                }`}
              >
                <Clock size={12} /> {formatClock(remainingSec)}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSfxEnabled((v) => !v)}
              className={REALM_UI_TOKENS.hudIconBtn}
              title={sfxEnabled ? 'Mute SFX' : 'Enable SFX'}
            >
              {sfxEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            </button>
            <button
              type="button"
              onClick={onExit}
              className={REALM_UI_TOKENS.hudExitBtn}
            >
              <LogOut size={12} /> Exit
            </button>
          </>
        }
      />

      {/* Unified Grounded Stage + Answer-Triggered C++ Loop Console */}
      <div className={REALM_UI_TOKENS.unifiedFrame}>
        <div className="shrink-0 w-full bg-[#0a101d] border-b-2 border-slate-700 flex justify-center overflow-hidden">
          <div className="w-full max-w-[calc(44dvh*1820/560)]">
            <LoopingLabyrinthStage
              tierCfg={tierCfg}
              sim={sim}
              characterConfig={characterConfig}
              isPurified={isAlreadyPurified}
              cloLabel={currentQuestion?.cloFocus || 'CP1-CLO3 · Iteration & Loops'}
              speaker={stageSpeaker}
              dialogue={stageDialogue}
              reserveReloadActive={reserveReloadActive}
              reserveShellsLeft={
                isReservePhase && !deckExhausted
                  ? Math.max(0, questionDeck.length - questionIdx)
                  : 0
              }
              isFleeing={isFleeing}
              aeonEventSec={aeonEventSec}
              onSkipAeonEvent={finishAeonEvent}
            />
          </div>
        </div>

        {/* Answer-Driven MCQ-Only Cannon Control Terminal (NO Submit Button, Anti-Spam Jam) */}
        {aeonEventSec !== null ? (
          <div className={REALM_UI_TOKENS.terminalOuter}>
            <div className={`${REALM_UI_TOKENS.terminalInner} flex flex-col items-center justify-center py-6 text-center`}>
              <div className="text-xs font-black uppercase tracking-widest text-rose-300">
                {aeonEventSec < 3.6
                  ? '⚠ ALL 4 PYLONS IGNITED · BEACON SIGNAL TRANSMITTED ⚠'
                  : aeonEventSec < 5.8
                    ? 'A COSMIC PRESENCE STIRS BEYOND THE INFINITE LOOP...'
                    : aeonEventSec < 10.4
                      ? 'COSMIC INTERVENTION · AEON PARADOX ANSWERS THE CALL'
                      : aeonEventSec < 16.8
                        ? 'TEMPORAL STASIS · AEON PARADOX DEVOURS TIME ITSELF'
                        : aeonEventSec < 20.4
                          ? 'PROFESSOR CHRONO INTERVENES · GOD-KILLING CHRONO-CANNON FORGED!'
                          : 'AEON DEMIGOD FORM · RIFT PORTAL SHATTERED!'}
              </div>
              <p className="mt-1.5 max-w-2xl text-xs text-slate-200">
                {aeonEventSec < 3.6
                  ? 'All four crystal pylons around the central Beacon have lit up—an impending doom signal shoots straight into the blood-moon sky!'
                  : aeonEventSec < 5.8
                    ? 'The heavens tear open above the Blight Ring as an ancient celestial entity awakens...'
                    : aeonEventSec < 10.4
                      ? 'Answering the Beacon’s call, Aeon Paradox fixes his gaze upon the Sanctuary and warps toward the earth...'
                      : aeonEventSec < 16.8
                        ? 'Colossal Aeon grips the Watchtower ramparts and unleashes an expanding Time Stop—only Professor Chrono’s barrier resists!'
                        : aeonEventSec < 20.4
                          ? 'Professor Chrono shatters the Time Stop, purges the remaining horde, and channels her strength to forge the God-Killing Chrono-Cannon!'
                          : 'Colossal Aeon condenses his cosmic mass into his Demigod Form and teleports onto the Rift Portal, shattering it on impact!'}
              </p>
            </div>
          </div>
        ) : reserveReloadActive ? (
          <div className={REALM_UI_TOKENS.terminalOuter}>
            <div className={`${REALM_UI_TOKENS.terminalInner} flex flex-col items-center justify-center py-6 text-center`}>
              <div className="text-xs font-black uppercase tracking-widest text-amber-300">
                EMERGENCY RESERVE · RELOADING +5 EXTRA CHRONO-SHELLS
              </div>
              <p className="mt-1 max-w-lg text-[11px] text-amber-100/90">
                Your first {tierBalance.questionBudget} graded questions are locked in ({creditedCorrect}/{tierBalance.questionBudget} credited). Your avatar found 5 extra reserve shells—finish off the remaining monsters before they overrun the Sanctuary!
              </p>
            </div>
          </div>
        ) : deckExhausted ? (
          <div className={REALM_UI_TOKENS.terminalOuter}>
            <div className={`${REALM_UI_TOKENS.terminalInner} flex flex-col items-center justify-center py-6 text-center`}>
              <AlertTriangle size={22} className="text-rose-400" />
              <div className="mt-2 text-xs font-black uppercase tracking-wider text-rose-200">
                {isFleeing
                  ? '0 Shells Left — Fleeing the Watchtower...'
                  : 'Final Reserve Shells Resolving...'}
              </div>
              <p className="mt-1 max-w-md text-[11px] text-slate-300">
                {isFleeing
                  ? 'The Chrono-Cannon is dry. Brace for the inevitable as the horde breaches the Sanctuary!'
                  : 'Waiting for your final projectiles to strike—if any monsters survive, you will be forced to flee!'}
              </p>
            </div>
          </div>
        ) : (
          currentQuestion && (
            <div className={REALM_UI_TOKENS.terminalOuter}>
              <div className={REALM_UI_TOKENS.terminalInner}>
                <div className={REALM_UI_TOKENS.terminalHeader}>
                  <div className={REALM_UI_TOKENS.terminalTitle}>
                    <Code2 size={14} />
                    <span>
                      {isReservePhase
                        ? `EMERGENCY RESERVE SHELL ${questionIdx + 1}/${tierBalance.extraReserveShots} (UNCREDITED — FINISH THE WAVE!)`
                        : 'LOOP TARGETING CONSOLE (SELECT AN ANSWER TO FIRE IMMEDIATELY)'}
                    </span>
                    <span className="rounded-sm border border-cyan-600/60 bg-cyan-950/60 px-1.5 py-0.5 text-[9px] text-cyan-200">
                      {currentQuestion.conceptTag}
                    </span>
                    {sim.cannonJamTimerSec > 0 && (
                      <span className="rounded-sm border border-rose-500 bg-rose-950 px-1.5 py-0.5 font-mono text-[9px] font-black text-rose-200">
                        JAMMED {sim.cannonJamTimerSec.toFixed(1)}s
                      </span>
                    )}
                    {antiMashLocked && sim.cannonJamTimerSec <= 0 && (
                      <span className="rounded-sm border border-amber-500/70 bg-amber-950/80 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200">
                        AIMING...
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1 rounded-sm border border-amber-500/60 bg-amber-950/50 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-900/60 transition"
                  >
                    <Lightbulb size={11} /> {showHint ? 'Hide Hint' : 'Loop Hint'}
                  </button>
                </div>

                <div className={REALM_UI_TOKENS.terminalBodyScroll}>
                  <div className={REALM_UI_TOKENS.terminalGrid}>
                    {/* Left Column: Question Prompt + C++ Code Snippet */}
                    <div className="flex flex-col gap-2 lg:col-span-5">
                      <p className="text-xs sm:text-[13px] font-bold leading-snug text-slate-100">
                        {currentQuestion.prompt}
                      </p>
                      {currentQuestion.codeSnippet && (
                        <pre className={REALM_UI_TOKENS.codeBox}>
                          <code>{currentQuestion.codeSnippet}</code>
                        </pre>
                      )}
                    </div>

                    {/* Right Column: Instant-Fire MCQ Choices (100% MCQ-Only, Shuffled Options) */}
                    <div className="flex flex-col gap-2 lg:col-span-7">
                      {currentQuestion.options && (
                        <div className="grid grid-cols-1 gap-1.5 sm:gap-2 sm:grid-cols-2 my-auto">
                          {currentQuestion.options.map((opt, idx) => {
                            const isPicked = selectedOpt === idx;
                            const isRight = idx === currentQuestion.correctIndex;
                            const isDisabled =
                              answerLocked || antiMashLocked || sim.cannonJamTimerSec > 0;
                            let stateClass: string = REALM_UI_TOKENS.optionIdle;
                            if (answerLocked) {
                              if (isRight) stateClass = REALM_UI_TOKENS.optionCorrect;
                              else if (isPicked) stateClass = REALM_UI_TOKENS.optionWrong;
                              else stateClass = REALM_UI_TOKENS.optionMuted;
                            } else if (isPicked) {
                              stateClass = REALM_UI_TOKENS.optionSelected;
                            }
                            const letter = String.fromCharCode(65 + idx);
                            return (
                              <button
                                key={idx}
                                type="button"
                                disabled={isDisabled}
                                onMouseEnter={markOperatorPreparing}
                                onClick={() => handleSelectOption(idx)}
                                className={`${REALM_UI_TOKENS.optionBase} ${stateClass} ${
                                  antiMashLocked && !answerLocked ? 'opacity-70 cursor-wait' : ''
                                }`}
                              >
                                <span className={REALM_UI_TOKENS.optionLetterBadge}>{letter}</span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Dedicated Reserved Feedback / Hint Band (Zero Vertical Layout Shift!) */}
                {lastFeedback ? (
                  <RealmFeedbackSlot
                    tone={lastFeedback.isCorrect ? 'correct' : 'wrong'}
                    icon={
                      lastFeedback.isCorrect ? (
                        <CheckCircle2 size={15} className="text-emerald-300" />
                      ) : (
                        <XCircle size={15} className="text-rose-300" />
                      )
                    }
                  >
                    <span className="font-black">{lastFeedback.message}</span>{' '}
                    <span className="opacity-90">{lastFeedback.trace}</span>
                  </RealmFeedbackSlot>
                ) : showHint ? (
                  <RealmFeedbackSlot
                    tone="hint"
                    icon={<Lightbulb size={13} className="text-amber-300" />}
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>{currentQuestion.hint}</span>
                      {/* TEMPORARY DEBUG: remove when user asks to revert */}
                      {currentQuestion.options && typeof currentQuestion.correctIndex === 'number' && (
                        <span className="rounded-sm border border-emerald-400/80 bg-emerald-950/90 px-1.5 py-0.5 font-mono text-[10px] font-black text-emerald-300">
                          ANSWER: {String.fromCharCode(65 + currentQuestion.correctIndex)} ({currentQuestion.options[currentQuestion.correctIndex]})
                        </span>
                      )}
                    </div>
                  </RealmFeedbackSlot>
                ) : (
                  <RealmFeedbackSlot
                    tone="idle"
                    icon={<Code2 size={14} className="text-slate-500" />}
                  >
                    <span>
                      Select the right loop output above to fire the Chrono-Cannon immediately.
                    </span>
                  </RealmFeedbackSlot>
                )}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
