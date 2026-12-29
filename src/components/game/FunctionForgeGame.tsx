'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Code2,
  Flame,
  Hammer,
  Lightbulb,
  LogOut,
  Shield,
  Volume2,
  VolumeX,
  XCircle,
  ArrowRight,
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
  FORGE_TIERS,
  generateFunctionForgeRun,
  type GeneratedForgeOrder,
} from '@/lib/game-engine/function-forge-bank';
import {
  preloadForgeEndingSprites,
  preloadWorkshopCameraFrames,
} from '@/lib/game-engine/function-forge-assets';
import {
  FunctionForgeStage,
  type ForgeStageAnimState,
} from '@/components/game/FunctionForgeStage';
import {
  FunctionForgeDefeatScreen,
  FunctionForgeIntroCutscene,
  FunctionForgeVictoryScreen,
} from '@/components/game/FunctionForgeCutscenes';

interface FunctionForgeGameProps {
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

type GamePhase = 'intro' | 'playing' | 'victory' | 'defeat';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export function FunctionForgeGame({
  tier,
  characterConfig,
  isAlreadyPurified = false,
  timerSeconds,
  onComplete,
  onFailed,
  onExit,
}: FunctionForgeGameProps) {
  const tierCfg = FORGE_TIERS[tier];

  const [orders, setOrders] = useState<GeneratedForgeOrder[]>(() =>
    generateFunctionForgeRun(tier, isAlreadyPurified)
  );
  const [orderIdx, setOrderIdx] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('intro');
  const [hearts, setHearts] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [remainingSec, setRemainingSec] = useState<number | null>(timerSeconds);
  const [failReason, setFailReason] = useState<'hearts' | 'timeout'>('hearts');

  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [answerLocked, setAnswerLocked] = useState(false);
  const [hoverIntensity, setHoverIntensity] = useState(0);
  const [stageAnim, setStageAnim] = useState<ForgeStageAnimState>('entering');
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    explanation: string;
  } | null>(null);

  const completedRef = useRef(false);
  const currentOrder = orders[orderIdx] || orders[0];

  // Sync SFX mute state
  useEffect(() => {
    pixelSfx.muted = !sfxEnabled;
  }, [sfxEnabled]);

  // Preload all 16 cinematic workshop pullback frames in background so Victory/Defeat transitions start with 0ms stutter
  useEffect(() => {
    preloadWorkshopCameraFrames();
    preloadForgeEndingSprites();
  }, []);

  // Stop any lingering BGM on unmount
  useEffect(() => {
    return () => {
      pixelSfx.stopBgm();
    };
  }, []);

  // Countdown timer when active
  useEffect(() => {
    if (phase !== 'playing' || remainingSec === null) return;
    if (remainingSec <= 0) {
      if (!completedRef.current) {
        completedRef.current = true;
        setFailReason('timeout');
        setPhase('defeat');
        void onFailed(correctCount, orders.length, 'timeout');
      }
      return;
    }
    const id = window.setInterval(() => {
      setRemainingSec((prev) => (prev === null ? null : Math.max(0, prev - 1)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, remainingSec, correctCount, orders.length, onFailed]);

  const handleRestart = useCallback(() => {
    completedRef.current = false;
    setOrders(generateFunctionForgeRun(tier, isAlreadyPurified));
    setOrderIdx(0);
    setHearts(3);
    setCorrectCount(0);
    setStreak(0);
    setBestStreak(0);
    setRemainingSec(timerSeconds);
    setSelectedOpt(null);
    setShowHint(false);
    setAnswerLocked(false);
    setHoverIntensity(0);
    setStageAnim('entering');
    setFeedback(null);
    setPhase('playing');
  }, [tier, isAlreadyPurified, timerSeconds]);

  const handleSelectOption = (idx: number) => {
    if (answerLocked || !currentOrder) return;
    setSelectedOpt(idx);
    setAnswerLocked(true);
    setHoverIntensity(1);

    const isRight = idx === currentOrder.correctIndex;
    if (isRight) {
      const nextCorrect = correctCount + 1;
      const nextStreak = streak + 1;
      setCorrectCount(nextCorrect);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setStageAnim('carving');
      setFeedback({
        isCorrect: true,
        message: currentOrder.isEdenCursedFinale
          ? `Eden Rune ${currentOrder.glyph.symbol} carved! Shattering the chains on ${currentOrder.weaponName}...`
          : `Perfect etch! Carving ${currentOrder.glyph.symbol} into Rune #${String(currentOrder.stoneId).padStart(2, '0')} and socketing into ${currentOrder.weaponName}.`,
        explanation: currentOrder.question.explanation,
      });
    } else {
      const nextHearts = Math.max(0, hearts - 1);
      setHearts(nextHearts);
      setStreak(0);
      setStageAnim('cracked');
      setFeedback({
        isCorrect: false,
        message:
          nextHearts <= 0
            ? `Catastrophic rune overload! The ${currentOrder.glyph.symbol} rune shattered on the workbench!`
            : `Slip of the chisel! Your ${currentOrder.glyph.symbol} rune split cleanly in half.`,
        explanation: currentOrder.question.explanation,
      });
    }
  };

  const handleEnterComplete = useCallback(() => {
    setStageAnim((prev) => (prev === 'entering' ? 'idle' : prev));
  }, []);

  const handleCarveComplete = useCallback(() => {
    setStageAnim('embedding');
  }, []);

  const handleEmbedComplete = useCallback(() => {
    if (currentOrder?.isEdenCursedFinale) {
      setStageAnim('purifying');
    } else {
      setStageAnim('socketed');
    }
  }, [currentOrder]);

  const handlePurifyComplete = useCallback(() => {
    setStageAnim('socketed');
  }, []);

  const handleCrackComplete = useCallback(() => {
    if (hearts <= 0 && !completedRef.current) {
      completedRef.current = true;
      setFailReason('hearts');
      setPhase('defeat');
      void onFailed(correctCount, orders.length, 'hearts');
    }
  }, [hearts, correctCount, orders.length, onFailed]);

  const handleAdvanceOrder = useCallback(() => {
    if (hearts <= 0) {
      if (!completedRef.current) {
        completedRef.current = true;
        setFailReason('hearts');
        setPhase('defeat');
        void onFailed(correctCount, orders.length, 'hearts');
      }
      return;
    }

    const nextIdx = orderIdx + 1;
    if (nextIdx >= orders.length) {
      if (!completedRef.current) {
        completedRef.current = true;
        setPhase('victory');
        void onComplete(correctCount, orders.length);
      }
      return;
    }

    setOrderIdx(nextIdx);
    setSelectedOpt(null);
    setShowHint(false);
    setAnswerLocked(false);
    setHoverIntensity(0);
    setStageAnim('entering');
    setFeedback(null);
  }, [hearts, correctCount, orders.length, onFailed, orderIdx, onComplete]);

  // Auto-advance seamlessly to the next weapon after the chest stowage + latch close + Runesmith thumbs-up finishes!
  useEffect(() => {
    if (phase !== 'playing' || stageAnim !== 'socketed') return;
    const timer = window.setTimeout(() => {
      handleAdvanceOrder();
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [phase, stageAnim, handleAdvanceOrder]);

  if (phase === 'intro') {
    return (
      <FunctionForgeIntroCutscene
        tier={tier}
        characterConfig={characterConfig}
        isAlreadyPurified={isAlreadyPurified}
        onStart={() => {
          setStageAnim('entering');
          setPhase('playing');
        }}
        onExit={onExit}
      />
    );
  }

  if (phase === 'victory') {
    return (
      <FunctionForgeVictoryScreen
        tier={tier}
        characterConfig={characterConfig}
        isAlreadyPurified={isAlreadyPurified}
        correctCount={correctCount}
        totalOrders={orders.length}
        bestStreak={bestStreak}
        onRestart={handleRestart}
        onExit={onExit}
      />
    );
  }

  if (phase === 'defeat') {
    return (
      <FunctionForgeDefeatScreen
        characterConfig={characterConfig}
        reason={failReason}
        correctCount={correctCount}
        totalOrders={orders.length}
        onRestart={handleRestart}
        onExit={onExit}
      />
    );
  }

  const isAnimationBusy =
    stageAnim === 'carving' || stageAnim === 'embedding' || stageAnim === 'purifying';
  const canProceed =
    answerLocked && !isAnimationBusy && (stageAnim === 'socketed' || stageAnim === 'cracked');

  const smithDialogue =
    stageAnim === 'entering' && currentOrder.isRareBlackRune
      ? 'HOLD EVERYTHING! A twilight crow just brought you a RARE BLACK RUNE!'
      : stageAnim === 'carving'
        ? `Steady hand! Etching ${currentOrder.glyph.symbol} right into Rune #${String(currentOrder.stoneId).padStart(2, '0')}!`
        : stageAnim === 'embedding'
          ? `Seat that rune cleanly inside the ${currentOrder.weaponName} socket!`
          : stageAnim === 'purifying'
            ? 'BY THE ANVIL—THE CHAINS ARE SHATTERING! EDEN LIGHT RISES!'
            : stageAnim === 'socketed'
              ? currentOrder.isEdenCursedFinale
                ? `${currentOrder.cleansedWeaponName} gleams pure! Masterful C++ function craft!`
                : `Masterwork! ${currentOrder.weaponName} is socketed and stowed cleanly!`
              : stageAnim === 'cracked'
                ? 'Watch that syntax! Review the explanation below, then click I Understand.'
                : currentOrder.question.smithLine;

  return (
    <div className={REALM_UI_TOKENS.rootStack}>
      {/* Top Standardized Realm HUD */}
      <RealmTopHudBar
        borderClass={isAlreadyPurified ? 'border-emerald-400/80' : tierCfg.borderClass}
        left={
          <>
            <div className="flex items-center gap-1.5">
              <Hammer size={14} className={isAlreadyPurified ? 'text-emerald-300' : 'text-amber-300'} />
              <span className="text-xs font-black uppercase tracking-wider text-amber-100">
                Function Forge
              </span>
              <span
                className={`rounded-sm border px-1.5 py-0.5 font-mono text-[9px] font-black uppercase ${
                  isAlreadyPurified
                    ? 'border-emerald-400/80 bg-emerald-950/85 text-emerald-200'
                    : tierCfg.badgeClass
                }`}
              >
                {isAlreadyPurified ? `EDEN FORGE · ${tier.toUpperCase()}` : tierCfg.realmLabel}
              </span>
            </div>

            <div className={REALM_UI_TOKENS.hudDivider} />

            {/* Forge Order Counter */}
            <div className="font-mono text-xs font-bold text-slate-200">
              FORGE{' '}
              <span className="text-amber-300">
                {orderIdx + 1}/{orders.length}
              </span>
            </div>

            <div className={REALM_UI_TOKENS.hudDivider} />

            {/* 3 Forge Shields */}
            <div className="flex items-center gap-1" aria-label={`${hearts} of 3 shields remaining`}>
              {[0, 1, 2].map((i) => (
                <Shield
                  key={i}
                  size={14}
                  className={
                    i < hearts
                      ? 'fill-emerald-400 text-emerald-300'
                      : 'text-slate-700'
                  }
                />
              ))}
            </div>

            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 rounded-sm border border-amber-500/70 bg-amber-950/75 px-1.5 py-0.5 font-mono text-[10px] font-black text-amber-300">
                <Flame size={11} /> {streak}x
              </span>
            )}
          </>
        }
        right={
          <>
            {remainingSec !== null && (
              <div className={REALM_UI_TOKENS.hudTimerPill}>
                <Clock size={12} />
                <span>{formatClock(remainingSec)}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSfxEnabled((s) => !s)}
              className={REALM_UI_TOKENS.hudIconBtn}
              title={sfxEnabled ? 'Mute Forge SFX' : 'Enable Forge SFX'}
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

      {/* Unified Stage + C++ Forge Terminal Frame */}
      <div className={REALM_UI_TOKENS.unifiedFrame}>
        {/* Interactive POV Workbench Stage (aspect-locked, capped proportionally to viewport) */}
        <div className="shrink-0 w-full bg-[#0b1220] flex justify-center overflow-hidden">
          <div className="w-full max-w-[calc(44dvh*1820/560)]">
            <FunctionForgeStage
              order={currentOrder}
              animState={stageAnim}
              hoverIntensity={hoverIntensity}
              isFatalCrack={hearts <= 0}
              smithDialogue={smithDialogue}
              characterConfig={characterConfig}
              onEnterComplete={handleEnterComplete}
              onCarveComplete={handleCarveComplete}
              onEmbedComplete={handleEmbedComplete}
              onPurifyComplete={handlePurifyComplete}
              onCrackComplete={handleCrackComplete}
            />
          </div>
        </div>

        {/* Forge Progress Bar */}
        <div className="shrink-0 flex items-center gap-1 border-y border-slate-800 bg-[#070d19] px-3 py-1">
          {orders.map((ord, idx) => (
            <div
              key={ord.orderNumber}
              className={`h-1.5 flex-1 rounded-xs transition-all ${
                idx < orderIdx
                  ? 'bg-emerald-400'
                  : idx === orderIdx
                    ? ord.isEdenCursedFinale
                      ? 'bg-emerald-300 animate-pulse'
                      : 'bg-amber-400 animate-pulse'
                    : ord.isEdenCursedFinale
                      ? 'bg-rose-900/80'
                      : 'bg-slate-800'
              }`}
              title={`Order ${ord.orderNumber}: ${ord.weaponName}`}
            />
          ))}
        </div>

        {/* C++ Function Forge Terminal */}
        <div className={REALM_UI_TOKENS.terminalOuter}>
          <div className={REALM_UI_TOKENS.terminalInner}>
            <div className={REALM_UI_TOKENS.terminalHeader}>
              <div className={REALM_UI_TOKENS.terminalTitle}>
                <Code2 size={14} />
                <span>{currentOrder.question.conceptTag}</span>
                <span className="rounded-sm border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] text-sky-300">
                  TARGET GLYPH: {currentOrder.glyph.symbol} ({currentOrder.glyph.label})
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!showHint) pixelSfx.playHintScroll();
                  setShowHint((h) => !h);
                }}
                className="inline-flex items-center gap-1 rounded-sm border border-amber-500/60 bg-amber-950/50 px-2 py-0.5 text-[10px] font-bold text-amber-200 hover:bg-amber-900/60 transition"
              >
                <Lightbulb size={11} /> {showHint ? 'Hide Hint' : 'Forge Hint'}
              </button>
            </div>

            <div className={REALM_UI_TOKENS.terminalBodyScroll}>
              <div className={REALM_UI_TOKENS.terminalGrid}>
                {/* Left Column: Prompt + C++ Code Snippet */}
                <div className="flex flex-col gap-2 lg:col-span-5">
                  <p className="text-xs sm:text-[13px] font-bold leading-snug text-slate-100">
                    {currentOrder.question.prompt}
                  </p>
                  <pre className={REALM_UI_TOKENS.codeBox}>
                    <code>{currentOrder.question.codeSnippet}</code>
                  </pre>
                </div>

                {/* Right Column: 4 Shuffled MCQ Choices */}
                <div className="flex flex-col justify-center gap-2 lg:col-span-7">
                  <div className="grid grid-cols-1 gap-1.5 sm:gap-2 sm:grid-cols-2">
                    {currentOrder.shuffledOptions.map((opt, idx) => {
                      const isPicked = selectedOpt === idx;
                      const isRight = idx === currentOrder.correctIndex;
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
                          onMouseEnter={() => {
                            if (!answerLocked) setHoverIntensity(0.85);
                          }}
                          onMouseLeave={() => {
                            if (!answerLocked) setHoverIntensity(0);
                          }}
                          onClick={() => handleSelectOption(idx)}
                          className={`${REALM_UI_TOKENS.optionBase} ${stateClass}`}
                        >
                          <span className={REALM_UI_TOKENS.optionLetterBadge}>{letter}</span>
                          <span className="break-words">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Dedicated Reserved Feedback / Hint Band (Zero Vertical Layout Shift!) */}
            {feedback ? (
              <RealmFeedbackSlot
                tone={feedback.isCorrect ? 'correct' : 'wrong'}
                icon={
                  feedback.isCorrect ? (
                    <CheckCircle2 size={15} className="text-emerald-300" />
                  ) : (
                    <XCircle size={15} className="text-rose-300" />
                  )
                }
                action={
                  !feedback.isCorrect ? (
                    <button
                      type="button"
                      disabled={!canProceed}
                      onClick={handleAdvanceOrder}
                      className={REALM_UI_TOKENS.primaryCtaBtn}
                    >
                      Continue
                      <ArrowRight size={13} />
                    </button>
                  ) : null
                }
              >
                <div className="font-black">{feedback.message}</div>
                <div className="opacity-90">{feedback.explanation}</div>
              </RealmFeedbackSlot>
            ) : showHint ? (
              <RealmFeedbackSlot
                tone="hint"
                icon={<Lightbulb size={13} className="text-amber-300" />}
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>{currentOrder.question.hint}</span>
                  {/* DEBUG ANSWER HELPER (enabled across all 3 difficulties per user request) */}
                  <span className="rounded-sm border border-emerald-400/80 bg-emerald-950/90 px-1.5 py-0.5 font-mono text-[10px] font-black text-emerald-300">
                    ANSWER: {String.fromCharCode(65 + currentOrder.correctIndex)} (
                    {currentOrder.shuffledOptions[currentOrder.correctIndex]})
                  </span>
                </div>
              </RealmFeedbackSlot>
            ) : (
              <RealmFeedbackSlot
                tone="idle"
                icon={<Hammer size={14} className="text-slate-500" />}
              >
                <span>
                  Choose the right C++ function implementation to carve the {currentOrder.glyph.label} glyph.
                </span>
              </RealmFeedbackSlot>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
