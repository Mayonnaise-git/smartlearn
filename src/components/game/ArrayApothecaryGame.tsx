'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  Lightbulb,
  LogOut,
  Music,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import {
  APOTHECARY_TIERS,
  generateArrayApothecaryRun,
  type ApothecaryEncounter,
} from '@/lib/game-engine/array-apothecary-bank';
import { apothecaryAudio } from '@/lib/game-engine/array-apothecary-audio';
import {
  REALM_UI_TOKENS,
  RealmTopHudBar,
} from '@/components/game/RealmUiStandard';
import {
  ArrayApothecaryStage,
  type ApothecaryStageOutcome,
} from '@/components/game/ArrayApothecaryStage';

interface ArrayApothecaryGameProps {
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

type RunStatus = 'playing' | 'victory' | 'defeat';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export function ArrayApothecaryGame({
  tier,
  isAlreadyPurified = false,
  timerSeconds,
  onComplete,
  onFailed,
  onExit,
}: ArrayApothecaryGameProps) {
  const tierCfg = APOTHECARY_TIERS[tier];

  // Note: Intro / Victory / Defeat narrative cutscenes are deferred until narration is finalized.
  const [encounters, setEncounters] = useState<ApothecaryEncounter[]>(() =>
    generateArrayApothecaryRun(tier)
  );
  const [encIdx, setEncIdx] = useState(0);
  const [status, setStatus] = useState<RunStatus>('playing');
  const [hearts, setHearts] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [perfectBeats, setPerfectBeats] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [grooveEnabled, setGrooveEnabled] = useState(true);
  const [remainingSec, setRemainingSec] = useState<number | null>(timerSeconds);
  const [failReason, setFailReason] = useState<'hearts' | 'timeout'>('hearts');

  const [answerLocked, setAnswerLocked] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [selectedVial, setSelectedVial] = useState<number | null>(null);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);
  const [sequenceProgress, setSequenceProgress] = useState<number[]>([]);
  const [activeSweepIndex, setActiveSweepIndex] = useState<number | null>(null);
  const [stageOutcome, setStageOutcome] = useState<ApothecaryStageOutcome>('idle');
  const [shatterEvent, setShatterEvent] = useState<{ index: number; id: number } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [beatCallout, setBeatCallout] = useState<{ text: string; color: string; id: number } | null>(null);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    beatLabel?: string;
    message: string;
    explanation: string;
  } | null>(null);

  const completedRef = useRef(false);
  const beatPhaseRef = useRef(0);
  const sweepTimersRef = useRef<number[]>([]);
  const calloutIdRef = useRef(0);
  const shatterIdRef = useRef(0);

  const currentEncounter = encounters[encIdx] || encounters[0];

  // Sync mute toggles
  useEffect(() => {
    apothecaryAudio.muted = !sfxEnabled;
  }, [sfxEnabled]);

  useEffect(() => {
    apothecaryAudio.grooveMuted = !grooveEnabled;
  }, [grooveEnabled]);

  // Unlock Web Audio cleanly on first tap/click/key anywhere (desktop & mobile Safari/Chrome safe)
  useEffect(() => {
    const unlockOnce = () => apothecaryAudio.unlock();
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  const clearSweepTimers = useCallback(() => {
    sweepTimersRef.current.forEach((id) => window.clearTimeout(id));
    sweepTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearSweepTimers();
  }, [clearSweepTimers]);

  // Live musical BPM groove clock (drives closing rim rings & cozy 16-bit backing groove!)
  useEffect(() => {
    if (status !== 'playing') return;
    const beatMs = 60000 / tierCfg.bpm;
    let rafId = 0;
    let lastBeatCount = -1;
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const beatCount = Math.floor(elapsed / beatMs);
      beatPhaseRef.current = (elapsed % beatMs) / beatMs;
      if (beatCount !== lastBeatCount) {
        lastBeatCount = beatCount;
        if (!answerLocked) {
          apothecaryAudio.playGrooveBeat(beatCount, tier);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [status, tierCfg.bpm, tier, answerLocked]);

  // Countdown timer
  useEffect(() => {
    if (status !== 'playing' || remainingSec === null) return;
    if (remainingSec <= 0) {
      if (!completedRef.current) {
        completedRef.current = true;
        setFailReason('timeout');
        setStatus('defeat');
        void onFailed(correctCount, encounters.length, 'timeout');
      }
      return;
    }
    const id = window.setInterval(() => {
      setRemainingSec((prev) => (prev === null ? null : Math.max(0, prev - 1)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [status, remainingSec, correctCount, encounters.length, onFailed]);

  /** Evaluate rhythm beat alignment relative to the closing rim ring (0.0 / 1.0 snap) */
  const evaluateBeatTiming = (): { label: string; isPerfect: boolean } => {
    const p = beatPhaseRef.current;
    const dist = Math.min(p, 1 - p);
    if (dist <= 0.19) {
      return { label: 'PERFECT BEAT! ♪', isPerfect: true };
    }
    if (dist <= 0.34) {
      return { label: 'GREAT RHYTHM! ♫', isPerfect: false };
    }
    return { label: 'IN HARMONY ✧', isPerfect: false };
  };

  /** Animate golden sequencer light-bar sweeping across visited vials/cells */
  const runSequencerSweep = useCallback(
    (indices: number[], values: number[], onDone?: () => void) => {
      clearSweepTimers();
      if (indices.length === 0) {
        onDone?.();
        return;
      }
      const stepMs = Math.max(115, Math.round((60000 / tierCfg.bpm) * 0.34));
      const maxV = Math.max(100, ...values);

      indices.forEach((idx, step) => {
        const tId = window.setTimeout(() => {
          setActiveSweepIndex(idx);
          const v = values[idx % values.length] ?? 50;
          apothecaryAudio.playVialChime(v, maxV, 0, step === indices.length - 1);
        }, step * stepMs);
        sweepTimersRef.current.push(tId);
      });

      const endId = window.setTimeout(() => {
        setActiveSweepIndex(null);
        onDone?.();
      }, indices.length * stepMs + 140);
      sweepTimersRef.current.push(endId);
    },
    [clearSweepTimers, tierCfg.bpm]
  );

  const finalizeResolution = useCallback(
    (
      isCorrect: boolean,
      usedDamper: boolean,
      enc: ApothecaryEncounter,
      shatterIdx?: number
    ) => {
      setAnswerLocked(true);
      const timing = evaluateBeatTiming();
      const flatValues = enc.matrix ? enc.matrix.flat() : enc.vials;

      if (isCorrect) {
        const nextCorrect = correctCount + 1;
        const nextStreak = streak + 1;
        setCorrectCount(nextCorrect);
        setStreak(nextStreak);
        setBestStreak((prev) => Math.max(prev, nextStreak));
        if (timing.isPerfect) {
          setPerfectBeats((prev) => prev + 1);
        }

        calloutIdRef.current += 1;
        setBeatCallout({
          text: usedDamper ? 'DAMPER CLAMPED! ✧' : timing.label,
          color: timing.isPerfect ? '#fde047' : '#6ee7b7',
          id: calloutIdRef.current,
        });

        setStageOutcome(usedDamper ? 'muted_safe' : 'correct');
        if (usedDamper) {
          apothecaryAudio.playDamperClamp();
          window.setTimeout(() => apothecaryAudio.playHarmonyChord(timing.isPerfect), 150);
        } else {
          runSequencerSweep(enc.sweepIndices, flatValues, () => {
            apothecaryAudio.playHarmonyChord(timing.isPerfect);
          });
        }

        setFeedback({
          isCorrect: true,
          beatLabel: usedDamper ? 'OUT-OF-BOUNDS PREVENTED' : timing.label,
          message: usedDamper
            ? 'Safe Clamp! You stopped an out-of-bounds crash before the glass shattered.'
            : 'Harmonic Resonance! Exact C++ array performance.',
          explanation: enc.explanation,
        });
      } else {
        const nextHearts = Math.max(0, hearts - 1);
        setHearts(nextHearts);
        setStreak(0);
        setStageOutcome('wrong');
        apothecaryAudio.playDissonantShatter();

        // Trigger the dramatic cylinder shatter -> magical re-assembly animation on 1D organ!
        if (!enc.matrix) {
          shatterIdRef.current += 1;
          setShatterEvent({
            index: shatterIdx !== undefined ? shatterIdx : 2,
            id: shatterIdRef.current,
          });
        }

        calloutIdRef.current += 1;
        setBeatCallout({
          text: 'GLASS SHATTERED!',
          color: '#fca5a5',
          id: calloutIdRef.current,
        });

        setFeedback({
          isCorrect: false,
          message: 'Out of Tune! Watch the cylinder magically mend and review the C++ trace below.',
          explanation: enc.explanation,
        });

        if (nextHearts <= 0 && !completedRef.current) {
          completedRef.current = true;
          window.setTimeout(() => {
            setFailReason('hearts');
            setStatus('defeat');
            void onFailed(correctCount, encounters.length, 'hearts');
          }, 1450);
        }
      }
    },
    [correctCount, streak, hearts, encounters.length, onFailed, runSequencerSweep]
  );

  // Soft glissando hover chime when gliding cursor or finger across vials/cells!
  const handleGlideVial = useCallback(
    (index: number) => {
      const enc = currentEncounter;
      if (enc.matrix) {
        const flat = enc.matrix.flat();
        apothecaryAudio.playHoverChime(flat[index] ?? 50, 100);
      } else {
        const maxV = Math.max(100, ...enc.vials);
        apothecaryAudio.playHoverChime(enc.vials[index] ?? 50, maxV);
      }
    },
    [currentEncounter]
  );

  // Tap 1D Crystal Cylinder (0..4) — supports both single tap_vial AND multi-tap tap_sequence!
  const handleTapVial = useCallback(
    (index: number) => {
      if (status !== 'playing' || answerLocked) return;
      apothecaryAudio.unlock();
      const enc = currentEncounter;
      const maxV = Math.max(100, ...enc.vials);
      apothecaryAudio.playVialChime(enc.vials[index] ?? 50, maxV, 0, true);

      if (enc.inputMode === 'tap_vial') {
        setSelectedVial(index);
        const isCorrect = enc.targetVialIndex === index;
        finalizeResolution(isCorrect, false, enc, index);
        return;
      }

      if (enc.inputMode === 'tap_sequence' && enc.targetSequence) {
        const expected = enc.targetSequence[sequenceProgress.length];
        if (index === expected) {
          const nextProg = [...sequenceProgress, index];
          setSequenceProgress(nextProg);

          const timing = evaluateBeatTiming();
          calloutIdRef.current += 1;
          setBeatCallout({
            text:
              nextProg.length >= enc.targetSequence.length
                ? timing.label
                : `${timing.isPerfect ? 'PERFECT' : 'GOOD'} [${index}] ♪`,
            color: timing.isPerfect ? '#fde047' : '#6ee7b7',
            id: calloutIdRef.current,
          });

          if (nextProg.length >= enc.targetSequence.length) {
            finalizeResolution(true, false, enc);
          }
        } else {
          // Wrong note in the sequence -> shatter that cylinder!
          setSelectedVial(index);
          finalizeResolution(false, false, enc, index);
        }
      }
    },
    [status, answerLocked, currentEncounter, sequenceProgress, finalizeResolution]
  );

  // Tap 2D Matrix Cell [row][col]
  const handleTapMatrixCell = useCallback(
    (row: number, col: number) => {
      if (status !== 'playing' || answerLocked) return;
      apothecaryAudio.unlock();
      const enc = currentEncounter;
      const val = enc.matrix?.[row]?.[col] ?? 50;
      apothecaryAudio.playVialChime(val, 100, 0, true);

      if (enc.inputMode !== 'tap_matrix') return;
      setSelectedCell({ row, col });
      const isCorrect = Boolean(
        enc.targetCell && enc.targetCell.row === row && enc.targetCell.col === col
      );
      finalizeResolution(isCorrect, false, enc);
    },
    [status, answerLocked, currentEncounter, finalizeResolution]
  );

  // Clamp Mute Damper (for Out-of-Bounds traps)
  const handleMuteDamper = useCallback(() => {
    if (status !== 'playing' || answerLocked) return;
    apothecaryAudio.unlock();
    const enc = currentEncounter;
    if (!enc.allowMuteDamper) return;
    const isCorrect =
      (enc.inputMode === 'tap_vial' && enc.targetVialIndex === -1) ||
      (enc.inputMode === 'tap_matrix' && enc.targetCell === null);
    finalizeResolution(isCorrect, true, enc, 4);
  }, [status, answerLocked, currentEncounter, finalizeResolution]);

  // Select Multiple Choice Option (numeric answers only)
  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (status !== 'playing' || answerLocked) return;
      apothecaryAudio.unlock();
      const enc = currentEncounter;
      if (enc.inputMode !== 'multiple_choice') return;
      setSelectedOpt(optIdx);
      const isCorrect = optIdx === enc.correctOptionIndex;
      finalizeResolution(isCorrect, false, enc, enc.sweepIndices[0] ?? 2);
    },
    [status, answerLocked, currentEncounter, finalizeResolution]
  );

  // Advance to next measure
  const handleNext = useCallback(() => {
    clearSweepTimers();
    if (encIdx + 1 >= encounters.length) {
      if (!completedRef.current) {
        completedRef.current = true;
        setStatus('victory');
        void onComplete(correctCount, encounters.length);
      }
      return;
    }
    setEncIdx((prev) => prev + 1);
    setAnswerLocked(false);
    setSelectedOpt(null);
    setSelectedVial(null);
    setSelectedCell(null);
    setSequenceProgress([]);
    setActiveSweepIndex(null);
    setStageOutcome('idle');
    setShowHint(false);
    setFeedback(null);
  }, [clearSweepTimers, encIdx, encounters.length, onComplete, correctCount]);

  // Preview entire array as a musical phrase
  const handlePreviewMelody = useCallback(() => {
    apothecaryAudio.unlock();
    const vals = currentEncounter.matrix
      ? currentEncounter.matrix.flat()
      : currentEncounter.vials;
    const indices = vals.map((_, i) => i);
    runSequencerSweep(indices, vals);
  }, [currentEncounter, runSequencerSweep]);

  const handleRestart = useCallback(() => {
    clearSweepTimers();
    completedRef.current = false;
    setEncounters(generateArrayApothecaryRun(tier));
    setEncIdx(0);
    setStatus('playing');
    setHearts(3);
    setCorrectCount(0);
    setPerfectBeats(0);
    setStreak(0);
    setBestStreak(0);
    setRemainingSec(timerSeconds);
    setAnswerLocked(false);
    setSelectedOpt(null);
    setSelectedVial(null);
    setSelectedCell(null);
    setSequenceProgress([]);
    setActiveSweepIndex(null);
    setStageOutcome('idle');
    setShatterEvent(null);
    setShowHint(false);
    setFeedback(null);
  }, [clearSweepTimers, tier, timerSeconds]);

  // Keyboard shortcuts (desktop): 0-4 tap cylinders, X Mute Damper, H Hear Array, Enter Next
  useEffect(() => {
    if (status !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (answerLocked) {
        if (e.key === 'Enter' && hearts > 0) {
          e.preventDefault();
          handleNext();
        }
        return;
      }
      if (
        e.key >= '0' &&
        e.key <= '4' &&
        (currentEncounter.inputMode === 'tap_vial' ||
          currentEncounter.inputMode === 'tap_sequence')
      ) {
        e.preventDefault();
        handleTapVial(Number(e.key));
      } else if ((e.key === 'x' || e.key === 'X') && currentEncounter.allowMuteDamper) {
        e.preventDefault();
        handleMuteDamper();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        handlePreviewMelody();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    status,
    answerLocked,
    hearts,
    currentEncounter,
    handleNext,
    handleTapVial,
    handleMuteDamper,
    handlePreviewMelody,
  ]);

  const accuracyPct =
    encounters.length > 0 ? Math.round((correctCount / encounters.length) * 100) : 0;

  // Clean minimal functional results screen (narrative cutscenes deferred per user request)
  if (status === 'victory' || status === 'defeat') {
    const isWin = status === 'victory';
    return (
      <div className={REALM_UI_TOKENS.rootStack}>
        <div
          className={`rounded-sm border-2 p-6 text-center shadow-[0_8px_0_#040712] ${
            isWin
              ? 'border-amber-400/80 bg-[#0b132b] text-amber-50'
              : 'border-rose-500/80 bg-[#1a0d18] text-rose-50'
          }`}
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-sm border-2 border-amber-400 bg-indigo-950/90">
            {isWin ? (
              <Trophy className="text-amber-300" size={30} />
            ) : (
              <XCircle className="text-rose-400" size={30} />
            )}
          </div>
          <h2 className="mt-3 text-2xl font-black uppercase tracking-wide text-amber-200">
            {isWin
              ? 'Array Apothecary Harmonized!'
              : failReason === 'timeout'
                ? 'Tempo Expired'
                : 'Organ Dissonance'}
          </h2>
          <p className="mt-1 font-mono text-xs uppercase tracking-wider text-indigo-200/80">
            {tierCfg.label} · {tierCfg.subtitle}
          </p>

          <div className="mx-auto mt-5 grid max-w-lg grid-cols-3 gap-3">
            <div className="rounded-sm border border-indigo-500/50 bg-[#070d1f] p-3">
              <div className="text-2xl font-black text-emerald-300">
                {correctCount}/{encounters.length}
              </div>
              <div className="text-[10px] font-bold uppercase text-slate-400">
                Solved ({accuracyPct}%)
              </div>
            </div>
            <div className="rounded-sm border border-indigo-500/50 bg-[#070d1f] p-3">
              <div className="text-2xl font-black text-amber-300">{bestStreak}</div>
              <div className="text-[10px] font-bold uppercase text-slate-400">Best Streak</div>
            </div>
            <div className="rounded-sm border border-indigo-500/50 bg-[#070d1f] p-3">
              <div className="text-2xl font-black text-sky-300">{perfectBeats}</div>
              <div className="text-[10px] font-bold uppercase text-slate-400">Perfect Beats</div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition"
            >
              <RotateCcw size={14} /> Play Again
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-sm border-2 border-slate-600 bg-slate-900 px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-200 hover:border-amber-400 transition"
            >
              <LogOut size={14} /> Return to Hub
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={REALM_UI_TOKENS.rootStack}>
      {/* Unified Top HUD Bar — Array Apothecary Starlight Indigo & Brass theme */}
      <RealmTopHudBar
        borderClass="border-indigo-500/75"
        bgClass="bg-[#0b1024]"
        left={
          <>
            <div className="flex items-center gap-2">
              <Music size={15} className="text-amber-300" />
              <span className="text-xs font-black uppercase tracking-wider text-amber-200">
                Array Apothecary
              </span>
              <span className="rounded-sm border border-indigo-500/60 bg-indigo-950/80 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-sky-200">
                {tierCfg.label}
              </span>
            </div>

            <div className={REALM_UI_TOKENS.hudDivider} />

            {/* Hearts */}
            <div className="flex items-center gap-1" aria-label={`Hearts remaining: ${hearts}`}>
              {[0, 1, 2].map((h) => (
                <span
                  key={h}
                  className={`text-sm transition-transform ${
                    h < hearts ? 'text-rose-400 scale-100' : 'text-slate-700 scale-90'
                  }`}
                >
                  ♥
                </span>
              ))}
            </div>

            <div className={REALM_UI_TOKENS.hudDivider} />

            {/* Measure Progress */}
            <span className="font-mono text-xs font-bold text-slate-200">
              Measure <span className="text-amber-300">{encIdx + 1}</span>/{encounters.length}
            </span>

            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 rounded-sm border border-amber-400/60 bg-amber-950/70 px-2 py-0.5 font-mono text-[10px] font-black text-amber-200">
                <Sparkles size={11} /> {streak}x HARMONY
              </span>
            )}
          </>
        }
        right={
          <>
            {remainingSec !== null && (
              <span className={REALM_UI_TOKENS.hudTimerPill}>
                <Clock size={12} className="text-amber-300" />
                {formatClock(remainingSec)}
              </span>
            )}

            <button
              type="button"
              onClick={handlePreviewMelody}
              title="Hear Array Melody (H)"
              className="inline-flex items-center gap-1 rounded-sm border border-indigo-500/70 bg-indigo-950/70 px-2 py-1 font-mono text-[10px] font-bold uppercase text-sky-200 hover:border-amber-400 hover:text-amber-200 transition"
            >
              <Music size={12} /> Hear Array
            </button>

            <button
              type="button"
              onClick={() => setGrooveEnabled((v) => !v)}
              title={grooveEnabled ? 'Mute Backing Groove' : 'Enable Backing Groove'}
              className={`rounded-sm border px-2 py-1 font-mono text-[10px] font-bold uppercase transition ${
                grooveEnabled
                  ? 'border-amber-500/60 bg-amber-950/50 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              ♩ Groove
            </button>

            <button
              type="button"
              onClick={() => setSfxEnabled((v) => !v)}
              title={sfxEnabled ? 'Mute Organ Audio' : 'Unmute Organ Audio'}
              className={REALM_UI_TOKENS.hudIconBtn}
            >
              {sfxEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            </button>

            <button type="button" onClick={onExit} className={REALM_UI_TOKENS.hudExitBtn}>
              <LogOut size={12} /> Exit
            </button>
          </>
        }
      />

      {/* Unified Stage + Musical C++ Score Terminal Frame */}
      <div className={`${REALM_UI_TOKENS.unifiedFrame} border-indigo-500/60`}>
        {/* 60 FPS Ultra-Wide Panoramic Potion-Organ Conservatory Stage */}
        <ArrayApothecaryStage
          tier={tier}
          isPurified={isAlreadyPurified}
          encounter={currentEncounter}
          bpm={tierCfg.bpm}
          beatPhaseRef={beatPhaseRef}
          activeSweepIndex={activeSweepIndex}
          selectedVialIndex={selectedVial}
          selectedMatrixCell={selectedCell}
          sequenceProgress={sequenceProgress}
          outcome={stageOutcome}
          shatterEvent={shatterEvent}
          beatCallout={beatCallout}
          harmonyStreak={streak}
          interactive={
            !answerLocked &&
            (currentEncounter.inputMode === 'tap_vial' ||
              currentEncounter.inputMode === 'tap_sequence' ||
              currentEncounter.inputMode === 'tap_matrix')
          }
          onTapVial={handleTapVial}
          onTapMatrixCell={handleTapMatrixCell}
          onGlideVial={handleGlideVial}
          onGlassRestore={() => apothecaryAudio.playGlassRestore()}
        />

        {/* Unique Brass-and-Starlight Musical C++ Score Terminal */}
        <div className={`${REALM_UI_TOKENS.terminalOuter} bg-[#080d1d]`}>
          <div className={`${REALM_UI_TOKENS.terminalInner} border-indigo-500/45 bg-[#050917]`}>
            {/* Terminal Header */}
            <div className={REALM_UI_TOKENS.terminalHeader}>
              <div className={REALM_UI_TOKENS.terminalTitle}>
                <Code2 size={14} className="text-sky-300" />
                <span className="text-amber-300">{currentEncounter.title}</span>
                <span className="rounded-sm border border-indigo-500/50 bg-indigo-950/70 px-1.5 py-0.5 text-[10px] font-bold text-indigo-200">
                  {currentEncounter.conceptTag}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1 rounded-sm border border-amber-500/50 bg-amber-950/40 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-200 hover:bg-amber-900/60 transition"
                >
                  <Lightbulb size={11} /> {showHint ? 'Hide Hint' : 'Hint'}
                </button>
              </div>
            </div>

            {showHint && (
              <div className={REALM_UI_TOKENS.hintBanner}>
                <Lightbulb size={13} className="mt-0.5 shrink-0 text-amber-300" />
                <span>{currentEncounter.hint}</span>
              </div>
            )}

            {/* Side-by-Side C++ Score & Clean Interactive Panel (NO duplicate [0]..[4] buttons!) */}
            <div className={REALM_UI_TOKENS.terminalGrid}>
              {/* Left 7 cols: C++ Musical Score */}
              <div className="flex flex-col gap-1.5 lg:col-span-7">
                <p className="text-xs font-semibold text-slate-200">{currentEncounter.prompt}</p>
                <pre
                  className={`${REALM_UI_TOKENS.codeBox} border-indigo-500/40 bg-[#030612] text-sky-200`}
                >
                  <code>{currentEncounter.code}</code>
                </pre>
              </div>

              {/* Right 5 cols: Direct Potion-Organ Guidance / Sequence Strip / Mute Damper OR Numeric Options */}
              <div className="flex flex-col justify-center gap-2 lg:col-span-5">
                {currentEncounter.inputMode === 'tap_vial' && (
                  <div className="flex flex-col justify-center gap-2.5 rounded-sm border border-indigo-500/40 bg-[#0a1229] p-3">
                    <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-amber-200">
                      <Music size={14} className="shrink-0 text-amber-300" />
                      <span>
                        Glide &amp; tap a <span className="text-sky-300">crystal cylinder</span> directly on the Potion-Organ above as the golden ring closes!
                      </span>
                    </div>

                    {currentEncounter.allowMuteDamper && (
                      <button
                        type="button"
                        disabled={answerLocked}
                        onClick={handleMuteDamper}
                        className={`flex w-full items-center justify-center gap-2 rounded-sm border-2 px-3 py-2 font-mono text-xs font-black uppercase tracking-wider transition ${
                          answerLocked && currentEncounter.targetVialIndex === -1
                            ? REALM_UI_TOKENS.optionCorrect
                            : 'border-rose-500/70 bg-rose-950/60 text-rose-200 hover:border-amber-400 hover:bg-rose-900/70 disabled:opacity-50'
                        }`}
                      >
                        <ShieldAlert size={14} />
                        Mute Damper · Out of Bounds [X]
                      </button>
                    )}
                  </div>
                )}

                {currentEncounter.inputMode === 'tap_sequence' && currentEncounter.targetSequence && (
                  <div className="flex flex-col justify-center gap-2.5 rounded-sm border border-indigo-500/45 bg-[#0a1229] p-3">
                    <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase tracking-wider text-amber-300">
                      <span>♪ Rhythm Sequence</span>
                      <span className="text-sky-300">
                        {sequenceProgress.length} / {currentEncounter.targetSequence.length} Notes
                      </span>
                    </div>

                    {/* Live Beat-by-Beat Sequence Strip */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {currentEncounter.targetSequence.map((_, stepIdx) => {
                        const playedIdx = sequenceProgress[stepIdx];
                        const isDone = playedIdx !== undefined;
                        const isCurrent = stepIdx === sequenceProgress.length && !answerLocked;
                        return (
                          <React.Fragment key={stepIdx}>
                            <div
                              className={`flex min-w-[64px] flex-col items-center rounded-sm border-2 px-2.5 py-1.5 font-mono transition ${
                                isDone
                                  ? 'border-emerald-400 bg-emerald-950/80 text-emerald-200'
                                  : isCurrent
                                    ? 'border-amber-400 bg-amber-950/60 text-amber-200 animate-pulse'
                                    : 'border-slate-700 bg-slate-900/60 text-slate-500'
                              }`}
                            >
                              <span className="text-[9px] uppercase opacity-75">Beat {stepIdx + 1}</span>
                              <span className="text-xs font-black">
                                {isDone ? `[${playedIdx}] ♪` : isCurrent ? '[ ? ]' : '···'}
                              </span>
                            </div>
                            {stepIdx < (currentEncounter.targetSequence?.length ?? 0) - 1 && (
                              <span className="font-mono text-xs font-bold text-indigo-400">→</span>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>

                    <p className="font-mono text-[10px] text-slate-300">
                      Tap each crystal cylinder directly above in order (or press keys 0–4).
                    </p>
                  </div>
                )}

                {currentEncounter.inputMode === 'tap_matrix' && (
                  <div className="flex flex-col justify-center gap-2.5 rounded-sm border border-indigo-500/40 bg-[#0a1229] p-3">
                    <p className="font-mono text-[11px] text-sky-200">
                      Tap the target crystal cell directly on the{' '}
                      <span className="font-bold text-amber-300">3×4 Matrix Organ</span> above!
                    </p>
                    {currentEncounter.allowMuteDamper && (
                      <button
                        type="button"
                        disabled={answerLocked}
                        onClick={handleMuteDamper}
                        className={`flex w-full items-center justify-center gap-2 rounded-sm border-2 px-3 py-2 font-mono text-xs font-black uppercase tracking-wider transition ${
                          answerLocked && currentEncounter.targetCell === null
                            ? REALM_UI_TOKENS.optionCorrect
                            : 'border-rose-500/70 bg-rose-950/60 text-rose-200 hover:border-amber-400 hover:bg-rose-900/70 disabled:opacity-50'
                        }`}
                      >
                        <ShieldAlert size={14} />
                        Mute Damper · Out of Bounds [X]
                      </button>
                    )}
                  </div>
                )}

                {currentEncounter.inputMode === 'multiple_choice' && currentEncounter.options && (
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {currentEncounter.options.map((opt, idx) => {
                      const isSel = selectedOpt === idx;
                      const isCorrectOpt = idx === currentEncounter.correctOptionIndex;
                      let stateCls: string = REALM_UI_TOKENS.optionIdle;
                      if (answerLocked) {
                        if (isCorrectOpt) stateCls = REALM_UI_TOKENS.optionCorrect;
                        else if (isSel) stateCls = REALM_UI_TOKENS.optionWrong;
                        else stateCls = REALM_UI_TOKENS.optionMuted;
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={answerLocked}
                          onClick={() => handleSelectOption(idx)}
                          className={`${REALM_UI_TOKENS.optionBase} ${stateCls}`}
                        >
                          <span className={REALM_UI_TOKENS.optionLetterBadge}>
                            {String.fromCharCode(65 + idx)}
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Resolution Feedback Banner */}
            {feedback && (
              <div
                className={
                  feedback.isCorrect
                    ? REALM_UI_TOKENS.feedbackCorrect
                    : REALM_UI_TOKENS.feedbackWrong
                }
              >
                <div className="flex items-start gap-2">
                  {feedback.isCorrect ? (
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" />
                  ) : (
                    <XCircle size={16} className="mt-0.5 shrink-0 text-rose-300" />
                  )}
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-black">
                      <span>{feedback.message}</span>
                      {feedback.beatLabel && (
                        <span className="rounded-sm border border-amber-300/60 bg-amber-950/60 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                          {feedback.beatLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] opacity-90">{feedback.explanation}</p>
                  </div>
                </div>

                {hearts > 0 && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className={REALM_UI_TOKENS.primaryCtaBtn}
                  >
                    {encIdx + 1 >= encounters.length ? 'Finish Harmony' : 'Next Measure'}
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
