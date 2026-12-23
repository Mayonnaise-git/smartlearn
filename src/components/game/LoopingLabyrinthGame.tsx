'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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
  RealmTopHudBar,
} from '@/components/game/RealmUiStandard';
import {
  LABYRINTH_ASSETS,
  LABYRINTH_TIERS,
  evaluateLoopCodeAnswer,
  generateLabyrinthRun,
  type LoopEncounterQuestion,
} from '@/lib/game-engine/looping-labyrinth-bank';
import {
  createLabyrinthSimState,
  stepLabyrinthSimulation,
  triggerAnswerCannonAttack,
  type LabyrinthSimState,
} from '@/lib/game-engine/labyrinth-engine';
import { LoopingLabyrinthStage } from '@/components/game/LoopingLabyrinthStage';
import {
  LoopingLabyrinthDefeatCutscene,
  LoopingLabyrinthIntroCutscene,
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
  | 'victory_cutscene'
  | 'victory'
  | 'defeat_cutscene';

const LOOP_CODE_CHIPS = [
  'for (int i = 0; i < ',
  'while (',
  'do {',
  'i++',
  'i--',
  'i += 2',
  '<=',
  'break;',
  'continue;',
  'cout << ',
  'sum += i;',
];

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

  // Continuous question queue drawn from CP1-CLO3 bank
  const [questionPool, setQuestionPool] = useState<LoopEncounterQuestion[]>(() =>
    generateLabyrinthRun(tier).map((w) => w.question)
  );
  const [questionIdx, setQuestionIdx] = useState(0);

  // Centralized Real-Time Tower Defense Simulation State
  const simRef = useRef<LabyrinthSimState>(createLabyrinthSimState(tier));
  const [renderTick, setRenderTick] = useState(0);

  const [phase, setPhase] = useState<GamePhase>('intro');
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missedConcepts, setMissedConcepts] = useState<string[]>([]);
  const [failReason, setFailReason] = useState<'hearts' | 'timeout' | 'anticheat'>('hearts');
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [remainingSec, setRemainingSec] = useState<number | null>(timerSeconds);

  // Answer UI state (no Submit button — MCQ click or Enter key fires immediately!)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [codeDraft, setCodeDraft] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [answerLocked, setAnswerLocked] = useState(false);
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    trace: string;
    attackLabel: string;
  } | null>(null);

  const answerSeqRef = useRef(0);
  const completionSentRef = useRef(false);
  const nextQuestionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentQuestion = questionPool[questionIdx % Math.max(1, questionPool.length)];

  // Reset per-question draft when question advances
  useEffect(() => {
    if (!currentQuestion) return;
    setCodeDraft(currentQuestion.format === 'code' ? currentQuestion.starterCode || '' : '');
    setSelectedOpt(null);
    setShowHint(false);
    setAnswerLocked(false);
  }, [questionIdx, currentQuestion]);

  // Clear pending question advance timer on unmount
  useEffect(() => {
    return () => {
      if (nextQuestionTimerRef.current) clearTimeout(nextQuestionTimerRef.current);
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

  // ── Centralized 60 FPS Real-Time Kingdom Rush Simulation Loop ──────────────
  useEffect(() => {
    if (phase !== 'playing') return;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      const events = stepLabyrinthSimulation(sim, dtSec);

      if (events.aerialShotsFired > 0) playSfx('aerial');
      else if (events.shotsFired > 0) playSfx('shoot');
      if (events.enemiesKilled > 0) playSfx('hit');
      if (events.bastionHits > 0) playSfx('bastion');
      if (events.bossEntered) playSfx('boss');

      // Check real simulation victory / defeat transitions
      if (sim.status === 'victory' && !completionSentRef.current) {
        completionSentRef.current = true;
        playSfx('win');
        setPhase('victory_cutscene');
        const total = Math.max(1, answeredCount);
        void onComplete(Math.min(correctCount, total), total);
        return;
      }

      if (sim.status === 'defeat' && !completionSentRef.current) {
        completionSentRef.current = true;
        playSfx('lose');
        setFailReason('hearts');
        setPhase('defeat_cutscene');
        const total = Math.max(1, answeredCount);
        void onFailed(Math.min(correctCount, total), total, 'hearts');
        return;
      }

      setRenderTick((t) => (t + 1) % 1000000);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [phase, playSfx, answeredCount, correctCount, onComplete, onFailed]);

  // Whole-realm countdown timer
  useEffect(() => {
    if (phase !== 'playing' || remainingSec === null) return;
    if (remainingSec <= 0) {
      if (!completionSentRef.current) {
        completionSentRef.current = true;
        simRef.current.status = 'defeat';
        playSfx('lose');
        setFailReason('timeout');
        setPhase('defeat_cutscene');
        const total = Math.max(1, answeredCount);
        void onFailed(Math.min(correctCount, total), total, 'timeout');
      }
      return;
    }
    const id = setTimeout(() => {
      setRemainingSec((s) => (s !== null ? Math.max(0, s - 1) : null));
    }, 1000);
    return () => clearTimeout(id);
  }, [phase, remainingSec, answeredCount, correctCount, onFailed, playSfx]);

  // ── Immediate Answer Confirmation -> Trigger Cannon Attack (Zero Submit Button!) ──
  const confirmAnswerAndFire = useCallback(
    (isCorrect: boolean, customMessage?: string) => {
      if (answerLocked || phase !== 'playing' || !currentQuestion) return;

      // Immediately lock this answer slot so duplicate clicks/Enter presses cannot double-fire
      setAnswerLocked(true);
      const seqId = ++answerSeqRef.current;

      setAnsweredCount((c) => c + 1);
      if (isCorrect) {
        setCorrectCount((c) => c + 1);
        setStreak((s) => {
          const next = s + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      } else {
        setStreak(0);
        setMissedConcepts((prev) =>
          prev.includes(currentQuestion.conceptTag)
            ? prev
            : [...prev, currentQuestion.conceptTag]
        );
      }

      // Fire ONE cannon attack sequence via the centralized probability + pity engine
      const attackRes = triggerAnswerCannonAttack(simRef.current, isCorrect, seqId);
      const attackLabel = attackRes.triggered
        ? `${attackRes.label}${attackRes.triggeredByPity ? ' (Pity Guaranteed!)' : ''}`
        : 'Cannon Fired';

      setLastFeedback({
        isCorrect,
        message:
          customMessage ||
          (isCorrect
            ? `Correct! Chrono-Cannon fired: ${attackLabel}!`
            : `Off-target trace — grazing shot fired (${attackLabel}). Review the loop trace!`),
        trace: currentQuestion.traceExplanation,
        attackLabel,
      });

      // Automatically advance to the next question smoothly while enemies keep marching!
      if (nextQuestionTimerRef.current) clearTimeout(nextQuestionTimerRef.current);
      nextQuestionTimerRef.current = setTimeout(() => {
        setQuestionIdx((idx) => {
          const next = idx + 1;
          // Refresh shuffled pool seamlessly when wrapping around
          if (next % questionPool.length === 0) {
            setQuestionPool(generateLabyrinthRun(tier).map((w) => w.question));
          }
          return next;
        });
      }, 1050);
    },
    [answerLocked, phase, currentQuestion, questionPool.length, tier]
  );

  // MCQ: clicking an option immediately confirms & triggers the cannon
  const handleSelectOption = (idx: number) => {
    if (answerLocked || !currentQuestion) return;
    setSelectedOpt(idx);
    const isCorrect = idx === currentQuestion.correctIndex;
    confirmAnswerAndFire(isCorrect);
  };

  // Code Entry: pressing Enter (without Shift) immediately confirms & triggers the cannon
  const handleCodeKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (answerLocked || !currentQuestion) return;
      const evalRes = evaluateLoopCodeAnswer(codeDraft, currentQuestion);
      confirmAnswerAndFire(evalRes.isCorrect, evalRes.feedback);
    }
  };

  // Operator prepares the cannon visibly whenever player starts typing or hovering options
  const markOperatorPreparing = useCallback(() => {
    const sim = simRef.current;
    if (sim.operatorState === 'idle') {
      sim.operatorState = 'preparing';
      sim.operatorStateTimerSec = 0.4;
    }
  }, []);

  const handleRestart = () => {
    if (nextQuestionTimerRef.current) clearTimeout(nextQuestionTimerRef.current);
    completionSentRef.current = false;
    answerSeqRef.current = 0;
    simRef.current = createLabyrinthSimState(tier);
    setQuestionPool(generateLabyrinthRun(tier).map((w) => w.question));
    setQuestionIdx(0);
    setAnsweredCount(0);
    setCorrectCount(0);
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
        onStartBattle={() => {
          simRef.current = createLabyrinthSimState(tier);
          setPhase('playing');
        }}
      />
    );
  }

  // ── PHASE 3A: VICTORY TIME-REWIND CUTSCENE ─────────────────────────────────
  if (phase === 'victory_cutscene') {
    return (
      <LoopingLabyrinthVictoryCutscene
        tier={tier}
        onContinue={() => setPhase('victory')}
      />
    );
  }

  // ── PHASE 3B: VICTORY SUMMARY SCREEN ───────────────────────────────────────
  if (phase === 'victory') {
    const accuracy = Math.round((correctCount / Math.max(1, answeredCount)) * 100);
    return (
      <div className="overflow-hidden rounded-sm border-2 border-emerald-400/90 bg-[#071512] shadow-[0_8px_0_#030b09]">
        <div className="relative aspect-[1820/520] w-full overflow-hidden">
          <img
            src={LABYRINTH_ASSETS.sanctuaryRestored}
            alt="Restored Chrono Sanctuary"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071512] via-[#071512]/35 to-transparent" />
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <img
              src={LABYRINTH_ASSETS.relic}
              alt="Chrono Relic"
              className="h-20 w-auto drop-shadow-[0_0_24px_rgba(250,204,21,0.95)]"
            />
            <span className="mt-2 rounded-sm border border-emerald-400/80 bg-emerald-950/90 px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-emerald-200">
              REALM 03 PURIFIED · {tier.toUpperCase()} TIER COMPLETE
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black text-amber-200 drop-shadow">
              Chrono Sanctuary Restored!
            </h2>
          </div>
        </div>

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

  // ── PHASE 4: DEFEAT CUTSCENE (DIFFICULTY-SYNCED SWARM & BOSS TRAMPLING) ────
  if (phase === 'defeat_cutscene') {
    return (
      <LoopingLabyrinthDefeatCutscene
        tier={tier}
        reason={failReason}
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
        <LoopingLabyrinthStage
          tierCfg={tierCfg}
          sim={sim}
          characterConfig={characterConfig}
          isPurified={isAlreadyPurified && sim.status === 'victory'}
          cloLabel={currentQuestion?.cloFocus || 'CP1-CLO3 · Iteration & Loops'}
          speaker={stageSpeaker}
          dialogue={stageDialogue}
        />

        {/* Answer-Driven Cannon Control Terminal (NO Submit Button — Direct Fire on Answer!) */}
        {currentQuestion && (
          <div className={REALM_UI_TOKENS.terminalOuter}>
            <div className={REALM_UI_TOKENS.terminalInner}>
              <div className={REALM_UI_TOKENS.terminalHeader}>
                <div className={REALM_UI_TOKENS.terminalTitle}>
                  <Code2 size={14} />
                  <span>
                    {currentQuestion.format === 'code'
                      ? 'CHRONO-CANNON C++ TERMINAL (PRESS ENTER TO FIRE)'
                      : 'LOOP TARGETING CONSOLE (SELECT AN ANSWER TO FIRE IMMEDIATELY)'}
                  </span>
                  <span className="rounded-sm border border-cyan-600/60 bg-cyan-950/60 px-1.5 py-0.5 text-[9px] text-cyan-200">
                    {currentQuestion.conceptTag}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1 rounded-sm border border-amber-500/60 bg-amber-950/50 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-900/60 transition"
                >
                  <Lightbulb size={11} /> {showHint ? 'Hide Hint' : 'Loop Hint'}
                </button>
              </div>

              {showHint && (
                <div className={REALM_UI_TOKENS.hintBanner}>
                  <Lightbulb size={13} className="mt-0.5 shrink-0 text-amber-300" />
                  <span>{currentQuestion.hint}</span>
                </div>
              )}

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

                {/* Right Column: Instant-Fire MCQ OR Enter-to-Fire C++ Code Input (ZERO Submit Button) */}
                <div className="flex flex-col gap-2 lg:col-span-7">
                  {currentQuestion.format === 'mcq' && currentQuestion.options ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {currentQuestion.options.map((opt, idx) => {
                        const isPicked = selectedOpt === idx;
                        const isRight = idx === currentQuestion.correctIndex;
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
                            disabled={answerLocked}
                            onMouseEnter={markOperatorPreparing}
                            onClick={() => handleSelectOption(idx)}
                            className={`${REALM_UI_TOKENS.optionBase} ${stateClass}`}
                          >
                            <span className={REALM_UI_TOKENS.optionLetterBadge}>{letter}</span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap gap-1">
                        {LOOP_CODE_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            disabled={answerLocked}
                            onClick={() => {
                              markOperatorPreparing();
                              setCodeDraft((prev) => `${prev}${chip}`);
                            }}
                            className={REALM_UI_TOKENS.tokenChip}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={codeDraft}
                        onFocus={markOperatorPreparing}
                        onChange={(e) => {
                          markOperatorPreparing();
                          setCodeDraft(e.target.value);
                        }}
                        onKeyDown={handleCodeKeyDown}
                        disabled={answerLocked}
                        rows={4}
                        spellCheck={false}
                        className={REALM_UI_TOKENS.editorTextarea}
                        placeholder="Write your C++ loop and press Enter to fire immediately (Shift+Enter for newline)..."
                      />
                      <div className="text-[10px] font-mono text-cyan-300/85">
                        Press <kbd className="rounded border border-cyan-500/60 bg-cyan-950 px-1 py-0.5 text-cyan-200">Enter</kbd> to confirm &amp; fire the Chrono-Cannon immediately · <kbd className="rounded border border-slate-600 bg-slate-900 px-1 py-0.5 text-slate-300">Shift+Enter</kbd> for new line
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Non-Blocking Live Feedback Ribbon (Enemies continue advancing!) */}
              {lastFeedback && (
                <div
                  className={
                    lastFeedback.isCorrect
                      ? REALM_UI_TOKENS.feedbackCorrect
                      : REALM_UI_TOKENS.feedbackWrong
                  }
                >
                  <div className="flex items-start gap-2">
                    {lastFeedback.isCorrect ? (
                      <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-300" />
                    ) : (
                      <XCircle size={15} className="mt-0.5 shrink-0 text-rose-300" />
                    )}
                    <div className="text-[11px] leading-snug">
                      <span className="font-black">{lastFeedback.message}</span>{' '}
                      <span className="opacity-90">{lastFeedback.trace}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
