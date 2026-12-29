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
  Sparkles,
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
  RealmFeedbackSlot,
  RealmTopHudBar,
} from '@/components/game/RealmUiStandard';
import {
  ArrayApothecaryStage,
  type ApothecaryStageOutcome,
} from '@/components/game/ArrayApothecaryStage';
import {
  ArrayApothecaryDefeatCutscene,
  ArrayApothecaryIntroCutscene,
  ArrayApothecaryVictoryCutscene,
} from '@/components/game/ArrayApothecaryCutscenes';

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

type RunStatus = 'intro' | 'playing' | 'victory' | 'defeat';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export function ArrayApothecaryGame({
  tier,
  characterConfig,
  isAlreadyPurified = false,
  timerSeconds,
  onComplete,
  onFailed,
  onExit,
}: ArrayApothecaryGameProps) {
  const tierCfg = APOTHECARY_TIERS[tier];

  const [encounters, setEncounters] = useState<ApothecaryEncounter[]>(() =>
    generateArrayApothecaryRun(tier)
  );
  const [encIdx, setEncIdx] = useState(0);
  const [status, setStatus] = useState<RunStatus>('intro');
  const [hearts, setHearts] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [perfectBeats, setPerfectBeats] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [grooveEnabled, setGrooveEnabled] = useState(true);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number | null>(timerSeconds);
  const [failReason, setFailReason] = useState<'hearts' | 'timeout'>('hearts');

  const [answerLocked, setAnswerLocked] = useState(false);
  const [selectedVial, setSelectedVial] = useState<number | null>(null);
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
  const beatCountRef = useRef(0);
  const sweepTimersRef = useRef<number[]>([]);
  const autoSkipTimerRef = useRef<number | null>(null);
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

  // Auto-start / unlock continuous musical groove on mount AND on first gesture (desktop + mobile)
  useEffect(() => {
    const tryUnlock = () => {
      if (apothecaryAudio.unlock()) {
        setAudioUnlocked(true);
      }
    };
    tryUnlock();
    window.addEventListener('pointerdown', tryUnlock, { passive: true });
    window.addEventListener('pointermove', tryUnlock, { passive: true });
    window.addEventListener('keydown', tryUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', tryUnlock);
      window.removeEventListener('pointermove', tryUnlock);
      window.removeEventListener('keydown', tryUnlock);
    };
  }, []);

  const clearSweepTimers = useCallback(() => {
    sweepTimersRef.current.forEach((id) => window.clearTimeout(id));
    sweepTimersRef.current = [];
    if (autoSkipTimerRef.current !== null) {
      window.clearTimeout(autoSkipTimerRef.current);
      autoSkipTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearSweepTimers();
  }, [clearSweepTimers]);

  // Continuous eighth-note musical groove clock — ALWAYS keeps the rhythm alive even while reading!
  useEffect(() => {
    if (status !== 'playing') return;
    const beatMs = 60000 / tierCfg.bpm;
    const eighthMs = beatMs / 2;
    let rafId = 0;
    let lastEighth = -1;
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTs;
      beatPhaseRef.current = (elapsed % beatMs) / beatMs;
      beatCountRef.current = Math.floor(elapsed / beatMs);
      const eighthCount = Math.floor(elapsed / eighthMs);
      if (eighthCount !== lastEighth) {
        lastEighth = eighthCount;
        apothecaryAudio.playGrooveEighth(eighthCount, tier);
        if (!audioUnlocked && apothecaryAudio.isAudioRunning()) {
          setAudioUnlocked(true);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [status, tierCfg.bpm, tier, audioUnlocked]);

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

  /** Evaluate rhythm beat alignment relative to the closing golden rim ring */
  const evaluateBeatTiming = (): { label: string; isPerfect: boolean } => {
    const p = beatPhaseRef.current;
    const dist = Math.min(p, 1 - p);
    if (dist <= 0.2) {
      return { label: 'PERFECT BEAT! ♪', isPerfect: true };
    }
    if (dist <= 0.35) {
      return { label: 'GREAT RHYTHM! ♫', isPerfect: false };
    }
    return { label: 'IN HARMONY ✧', isPerfect: false };
  };

  /** Replay the completed melody smoothly across the 5 crystal cylinders */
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
          apothecaryAudio.playVialChime(values[idx] ?? 50, maxV, 0, step === indices.length - 1);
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
    (isCorrect: boolean, enc: ApothecaryEncounter, shatterIdx?: number) => {
      setAnswerLocked(true);
      const timing = evaluateBeatTiming();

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
          text: timing.label,
          color: timing.isPerfect ? '#fde047' : '#6ee7b7',
          id: calloutIdRef.current,
        });

        setStageOutcome('correct');
        runSequencerSweep(enc.targetSequence, enc.vials, () => {
          apothecaryAudio.playHarmonyChord(timing.isPerfect);
        });

        setFeedback({
          isCorrect: true,
          beatLabel: timing.label,
          message: 'Harmonic Phrase Complete! Exact C++ array sequence.',
          explanation: enc.explanation,
        });
      } else {
        const nextHearts = Math.max(0, hearts - 1);
        setHearts(nextHearts);
        setStreak(0);
        setStageOutcome('wrong');
        apothecaryAudio.playDissonantShatter();

        shatterIdRef.current += 1;
        setShatterEvent({
          index: shatterIdx !== undefined ? shatterIdx : 2,
          id: shatterIdRef.current,
        });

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

  // Soft glissando hover chime when gliding cursor or finger across cylinders
  const handleGlideVial = useCallback(
    (index: number) => {
      const maxV = Math.max(100, ...currentEncounter.vials);
      apothecaryAudio.playHoverChime(currentEncounter.vials[index] ?? 50, maxV);
    },
    [currentEncounter]
  );

  // Unified Coding-Beat Sequence Tap Handler (3 beats Easy, 4 beats Intermediate, 5 beats Advanced!)
  const handleTapVial = useCallback(
    (index: number) => {
      if (status !== 'playing' || answerLocked) return;
      if (apothecaryAudio.unlock()) setAudioUnlocked(true);
      const enc = currentEncounter;
      const maxV = Math.max(100, ...enc.vials);
      apothecaryAudio.playVialChime(enc.vials[index] ?? 50, maxV, 0, true);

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
          finalizeResolution(true, enc);
        }
      } else {
        setSelectedVial(index);
        finalizeResolution(false, enc, index);
      }
    },
    [status, answerLocked, currentEncounter, sequenceProgress, finalizeResolution]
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
    setSelectedVial(null);
    setSequenceProgress([]);
    setActiveSweepIndex(null);
    setStageOutcome('idle');
    setShowHint(false);
    setFeedback(null);
  }, [clearSweepTimers, encIdx, encounters.length, onComplete, correctCount]);

  // Auto-skip smoothly to the next measure when the player answers correctly (wrong answers stay paused for review!)
  useEffect(() => {
    if (status !== 'playing' || !answerLocked || !feedback?.isCorrect) return;
    if (autoSkipTimerRef.current !== null) {
      window.clearTimeout(autoSkipTimerRef.current);
    }
    autoSkipTimerRef.current = window.setTimeout(() => {
      autoSkipTimerRef.current = null;
      handleNext();
    }, 1350);
    return () => {
      if (autoSkipTimerRef.current !== null) {
        window.clearTimeout(autoSkipTimerRef.current);
        autoSkipTimerRef.current = null;
      }
    };
  }, [status, answerLocked, feedback?.isCorrect, handleNext]);

  // Hear full 5-pipe array scale
  const handlePreviewMelody = useCallback(() => {
    if (apothecaryAudio.unlock()) setAudioUnlocked(true);
    runSequencerSweep([0, 1, 2, 3, 4], currentEncounter.vials);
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
    setSelectedVial(null);
    setSequenceProgress([]);
    setActiveSweepIndex(null);
    setStageOutcome('idle');
    setShatterEvent(null);
    setShowHint(false);
    setFeedback(null);
  }, [clearSweepTimers, tier, timerSeconds]);

  // Desktop keyboard shortcuts: 0-4 tap cylinders, H hear array, Enter next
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
      if (e.key >= '0' && e.key <= '4') {
        e.preventDefault();
        handleTapVial(Number(e.key));
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        handlePreviewMelody();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, answerLocked, hearts, handleNext, handleTapVial, handlePreviewMelody]);

  // Intro — "The Grand Library Briefing" (Archivist briefing + live BattlePixelHero + Baton count-in)
  if (status === 'intro') {
    return (
      <div className={REALM_UI_TOKENS.rootStack}>
        <ArrayApothecaryIntroCutscene
          characterConfig={characterConfig}
          tier={tier}
          isAlreadyPurified={isAlreadyPurified}
          onStart={() => {
            if (apothecaryAudio.unlock()) setAudioUnlocked(true);
            setStatus('playing');
          }}
          onExit={onExit}
        />
      </div>
    );
  }

  // Victory — "The Grand Finale Symphony" (slower radial Eden Purification Wave + Maestro Seal)
  if (status === 'victory') {
    return (
      <div className={REALM_UI_TOKENS.rootStack}>
        <ArrayApothecaryVictoryCutscene
          characterConfig={characterConfig}
          tier={tier}
          isAlreadyPurified={isAlreadyPurified}
          correctCount={correctCount}
          totalEncounters={encounters.length}
          bestStreak={bestStreak}
          perfectBeats={perfectBeats}
          onRestart={handleRestart}
          onExit={onExit}
        />
      </div>
    );
  }

  // Defeat — "Grand Archivist's Library Rant" (sheepish confession -> furious eruption -> exhausted retry)
  if (status === 'defeat') {
    return (
      <div className={REALM_UI_TOKENS.rootStack}>
        <ArrayApothecaryDefeatCutscene
          characterConfig={characterConfig}
          tier={tier}
          isAlreadyPurified={isAlreadyPurified}
          failReason={failReason}
          measureReached={Math.min(encounters.length, encIdx + 1)}
          totalEncounters={encounters.length}
          correctCount={correctCount}
          bestStreak={bestStreak}
          onRestart={handleRestart}
          onExit={onExit}
        />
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
                {tierCfg.label} · {tierCfg.notesPerEncounter}-Beat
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

            {/* Measure Progress (10 / 15 / 20) */}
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
              title="Hear All 5 Potions (H)"
              className="inline-flex items-center gap-1 rounded-sm border border-indigo-500/70 bg-indigo-950/70 px-2 py-1 font-mono text-[10px] font-bold uppercase text-sky-200 hover:border-amber-400 hover:text-amber-200 transition"
            >
              <Music size={12} /> Hear Scale
            </button>

            <button
              type="button"
              onClick={() => {
                if (apothecaryAudio.unlock()) setAudioUnlocked(true);
                setGrooveEnabled((v) => !v);
              }}
              title={grooveEnabled ? 'Mute Backing Beat' : 'Enable Backing Beat'}
              className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 font-mono text-[10px] font-bold uppercase transition ${
                grooveEnabled
                  ? 'border-amber-500/60 bg-amber-950/50 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              <span>{grooveEnabled && audioUnlocked ? '♫ Beat ON' : grooveEnabled ? '♩ Tap for Beat' : '♩ Beat OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSfxEnabled((v) => !v)}
              title={sfxEnabled ? 'Mute All Audio' : 'Unmute All Audio'}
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
        {/* 60 FPS Ultra-Wide Panoramic Potion-Organ Conservatory Stage (aspect-locked, viewport-capped) */}
        <div className="shrink-0 w-full bg-[#070c1c] border-b border-indigo-500/40 flex justify-center overflow-hidden">
          <div className="w-full max-w-[calc(44dvh*1820/560)]">
            <ArrayApothecaryStage
              tier={tier}
              isPurified={isAlreadyPurified}
              encounter={currentEncounter}
              bpm={tierCfg.bpm}
              beatPhaseRef={beatPhaseRef}
              beatCountRef={beatCountRef}
              activeSweepIndex={activeSweepIndex}
              selectedVialIndex={selectedVial}
              sequenceProgress={sequenceProgress}
              outcome={stageOutcome}
              shatterEvent={shatterEvent}
              beatCallout={beatCallout}
              harmonyStreak={streak}
              interactive={!answerLocked}
              onTapVial={handleTapVial}
              onGlideVial={handleGlideVial}
              onGlassRestore={() => apothecaryAudio.playGlassRestore()}
            />
          </div>
        </div>

        {/* Mobile-Only 5-Potion Quick-Tap Rhythm Pad (hidden on md+ so desktop stays 100% identical) */}
        <div className="shrink-0 md:hidden border-b border-indigo-500/40 bg-[#070c1c] px-2 py-1.5">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-bold text-amber-200/90">
            <span>♪ TAP POTION ON THE BEAT</span>
            <span className="text-sky-300">♩ {tierCfg.bpm} BPM</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {currentEncounter.vials.map((val, idx) => {
              const colors = [
                'border-emerald-400/80 bg-emerald-950/75 text-emerald-100',
                'border-sky-400/80 bg-sky-950/75 text-sky-100',
                'border-amber-400/80 bg-amber-950/75 text-amber-100',
                'border-rose-400/80 bg-rose-950/75 text-rose-100',
                'border-purple-400/80 bg-purple-950/75 text-purple-100',
              ];
              const isPlayed = sequenceProgress.includes(idx);
              const isSwept = activeSweepIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answerLocked}
                  onClick={() => handleTapVial(idx)}
                  className={`flex min-h-[50px] flex-col items-center justify-center rounded-sm border-2 px-1 py-1 font-mono transition active:scale-95 disabled:opacity-55 ${
                    colors[idx % colors.length]
                  } ${isSwept ? 'ring-2 ring-yellow-300 brightness-125' : ''} ${
                    isPlayed ? 'ring-1 ring-emerald-300' : ''
                  }`}
                >
                  <span className="text-[10px] font-bold opacity-80">[{idx}]</span>
                  <span className="text-sm font-black leading-tight">{val}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Unified Brass-and-Starlight Musical C++ Score Terminal */}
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

            <div className={REALM_UI_TOKENS.terminalBodyScroll}>
              {/* Side-by-Side C++ Score & Live Coding-Beat Rhythm Sequence Strip */}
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

                {/* Right 5 cols: Always-Consistent Coding-Beat Sequence Strip (3 / 4 / 5 Beats) */}
                <div className="flex flex-col justify-center gap-2 rounded-sm border border-indigo-500/45 bg-[#0a1229] p-2.5 sm:p-3 lg:col-span-5">
                  <div className="flex items-center justify-between font-mono text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <span>♪ Coding Beat Sequence</span>
                    <span className="text-sky-300">
                      {sequenceProgress.length} / {currentEncounter.targetSequence.length} Potions
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {currentEncounter.targetSequence.map((_, stepIdx) => {
                      const playedIdx = sequenceProgress[stepIdx];
                      const isDone = playedIdx !== undefined;
                      const isCurrent = stepIdx === sequenceProgress.length && !answerLocked;
                      return (
                        <React.Fragment key={stepIdx}>
                          <div
                            className={`flex min-w-[50px] flex-col items-center rounded-sm border-2 px-1.5 py-1 font-mono transition ${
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
                          {stepIdx < currentEncounter.targetSequence.length - 1 && (
                            <span className="font-mono text-xs font-bold text-indigo-400">→</span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  <p className="font-mono text-[10px] text-slate-300">
                    Tap the crystal potions directly on the organ above in order (or press keys 0–4).
                  </p>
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
                  hearts > 0 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className={REALM_UI_TOKENS.primaryCtaBtn}
                    >
                      {encIdx + 1 >= encounters.length ? 'Finish' : 'Next'}
                      <ArrowRight size={13} />
                    </button>
                  ) : null
                }
              >
                <div className="flex flex-wrap items-center gap-1.5 font-black">
                  <span>{feedback.message}</span>
                  {feedback.beatLabel && (
                    <span className="rounded-sm border border-amber-300/60 bg-amber-950/60 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                      {feedback.beatLabel}
                    </span>
                  )}
                  {feedback.isCorrect && (
                    <span className="rounded-sm border border-emerald-400/50 bg-emerald-950/60 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200">
                      Next in 1.3s…
                    </span>
                  )}
                </div>
                <p className="text-[11px] opacity-90">{feedback.explanation}</p>
              </RealmFeedbackSlot>
            ) : showHint ? (
              <RealmFeedbackSlot
                tone="hint"
                icon={<Lightbulb size={13} className="text-amber-300" />}
              >
                <span>{currentEncounter.hint}</span>
              </RealmFeedbackSlot>
            ) : (
              <RealmFeedbackSlot
                tone="idle"
                icon={<Music size={14} className="text-indigo-400" />}
              >
                <span>
                  Follow the C++ array indices and tap the matching crystal potions on the beat (keys 0–4).
                </span>
              </RealmFeedbackSlot>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
