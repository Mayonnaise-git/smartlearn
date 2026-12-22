'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  Flame,
  Heart,
  Lightbulb,
  LogOut,
  RotateCcw,
  Sparkles,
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
  samplePathPosition,
} from '@/lib/game-engine/looping-labyrinth-bank';
import {
  LoopingLabyrinthStage,
  type CannonCombatVisual,
} from '@/components/game/LoopingLabyrinthStage';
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

  const [waves, setWaves] = useState(() => generateLabyrinthRun(tier));
  const [phase, setPhase] = useState<GamePhase>('intro');
  const [waveIdx, setWaveIdx] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missedConcepts, setMissedConcepts] = useState<string[]>([]);
  const [failReason, setFailReason] = useState<'hearts' | 'timeout' | 'anticheat'>('hearts');
  const [sfxEnabled, setSfxEnabled] = useState(true);

  // Countdown timer
  const [remainingSec, setRemainingSec] = useState<number | null>(timerSeconds);

  // Wave encounter interaction state
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [codeDraft, setCodeDraft] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [resolved, setResolved] = useState<{
    isCorrect: boolean;
    message: string;
    trace: string;
  } | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  // Live Arena animation state
  const [pathProgress, setPathProgress] = useState(0.06); // 0 = portal, 1 = gate
  const [enemyAlive, setEnemyAlive] = useState(true);
  const [enemyHpPct, setEnemyHpPct] = useState(100);
  const [visualState, setVisualState] = useState<CannonCombatVisual>('marching');
  const [boltProgress, setBoltProgress] = useState(0);
  const [isPurified, setIsPurified] = useState(isAlreadyPurified);
  const [screenShake, setScreenShake] = useState(false);

  const completionSentRef = useRef(false);
  const currentWave = waves[waveIdx] || waves[0];
  const currentPath = tierCfg.paths[currentWave.laneIndex % tierCfg.paths.length];

  // Reset code draft whenever the wave changes
  useEffect(() => {
    if (currentWave.question.format === 'code') {
      setCodeDraft(currentWave.question.starterCode || '');
    } else {
      setCodeDraft('');
    }
    setSelectedOpt(null);
    setShowHint(false);
    setResolved(null);
    setEnemyAlive(true);
    setEnemyHpPct(100);
    setVisualState('marching');
    setBoltProgress(0);
    setPathProgress(0.08);
  }, [waveIdx, currentWave]);

  // Smooth enemy march along the cobblestone waypoints while player is thinking!
  // Gently pauses at ~68% so the student always has time to read & trace the C++ loop cleanly.
  useEffect(() => {
    if (phase !== 'playing' || resolved || isAnimating || !enemyAlive) return;
    const interval = setInterval(() => {
      setPathProgress((prev) => {
        const cap = currentWave.isBoss ? 0.62 : 0.72;
        if (prev >= cap) return cap;
        return Math.min(cap, prev + 0.0065);
      });
    }, 120);
    return () => clearInterval(interval);
  }, [phase, resolved, isAnimating, enemyAlive, currentWave.isBoss]);

  // Whole-realm countdown timer
  useEffect(() => {
    if (phase !== 'playing' || remainingSec === null) return;
    if (remainingSec <= 0) {
      if (!completionSentRef.current) {
        completionSentRef.current = true;
        setFailReason('timeout');
        setPhase('defeat_cutscene');
        void onFailed(correctCount, waves.length, 'timeout');
      }
      return;
    }
    const id = setTimeout(() => {
      setRemainingSec((s) => (s !== null ? Math.max(0, s - 1) : null));
    }, 1000);
    return () => clearTimeout(id);
  }, [phase, remainingSec, correctCount, waves.length, onFailed]);

  const enemyPos = useMemo(
    () => samplePathPosition(currentPath, pathProgress),
    [currentPath, pathProgress]
  );

  const playSfx = useCallback(
    (kind: 'shoot' | 'hit' | 'wrong' | 'win' | 'lose') => {
      if (!sfxEnabled) return;
      try {
        if (kind === 'shoot') pixelSfx.playSwordSlash();
        else if (kind === 'hit') pixelSfx.playCriticalSlash();
        else if (kind === 'wrong') pixelSfx.playShieldBreak();
        else if (kind === 'win') pixelSfx.playPurifyVictory();
        else if (kind === 'lose') pixelSfx.playStampWrong();
      } catch {
        // ignore audio context errors
      }
    },
    [sfxEnabled]
  );

  // Fires the Chrono-Bolt smoothly from cannon muzzle -> monster
  const animateCannonShot = useCallback(
    (isBossKill: boolean, onDone: () => void) => {
      setIsAnimating(true);
      setVisualState('firing');
      playSfx('shoot');

      const start = performance.now();
      const duration = 380;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setBoltProgress(t);
        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          setVisualState('impact');
          setEnemyHpPct(0);
          playSfx('hit');
          setTimeout(() => {
            setEnemyAlive(false);
            if (isBossKill) {
              setIsPurified(true);
              setVisualState('purified');
            }
            setIsAnimating(false);
            onDone();
          }, isBossKill ? 680 : 420);
        }
      };
      requestAnimationFrame(step);
    },
    [playSfx]
  );

  // Wrong answer: monster surges to the Watchtower gate & strikes!
  const animateGateBreach = useCallback(
    (nextHearts: number, onDone: () => void) => {
      setIsAnimating(true);
      setPathProgress(0.98);
      setVisualState('breaching');
      setScreenShake(true);
      playSfx('wrong');

      setTimeout(() => {
        setScreenShake(false);
        setIsAnimating(false);
        if (nextHearts <= 0) {
          playSfx('lose');
        }
        onDone();
      }, 650);
    },
    [playSfx]
  );

  const resolveSubmission = useCallback(
    (isCorrect: boolean, customMessage?: string) => {
      if (resolved || isAnimating) return;
      const q = currentWave.question;

      if (isCorrect) {
        const nextCorrect = correctCount + 1;
        const nextStreak = streak + 1;
        setCorrectCount(nextCorrect);
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));

        animateCannonShot(currentWave.isBoss, () => {
          setResolved({
            isCorrect: true,
            message:
              customMessage ||
              (currentWave.isBoss
                ? `DIRECT HIT! ${currentWave.enemy.name} shattered — the infinite loop is broken!`
                : `CHRONO-CANNON HIT! ${currentWave.enemy.name} vaporized!`),
            trace: q.traceExplanation,
          });
        });
      } else {
        const nextHearts = Math.max(0, hearts - 1);
        setHearts(nextHearts);
        setStreak(0);
        setMissedConcepts((prev) =>
          prev.includes(q.conceptTag) ? prev : [...prev, q.conceptTag]
        );

        animateGateBreach(nextHearts, () => {
          if (nextHearts <= 0) {
            if (!completionSentRef.current) {
              completionSentRef.current = true;
              setFailReason('hearts');
              setPhase('defeat_cutscene');
              void onFailed(correctCount, waves.length, 'hearts');
            }
            return;
          }
          setResolved({
            isCorrect: false,
            message:
              customMessage ||
              `${currentWave.enemy.name} breached the Watchtower gate! (-1 Heart)`,
            trace: q.traceExplanation,
          });
        });
      }
    },
    [
      resolved,
      isAnimating,
      currentWave,
      correctCount,
      streak,
      hearts,
      waves.length,
      animateCannonShot,
      animateGateBreach,
      onFailed,
    ]
  );

  const handleSelectOption = (idx: number) => {
    if (resolved || isAnimating) return;
    setSelectedOpt(idx);
    const isCorrect = idx === currentWave.question.correctIndex;
    resolveSubmission(isCorrect);
  };

  const handleRunCode = () => {
    if (resolved || isAnimating) return;
    const evalRes = evaluateLoopCodeAnswer(codeDraft, currentWave.question);
    resolveSubmission(evalRes.isCorrect, evalRes.feedback);
  };

  const handleNextWave = () => {
    if (waveIdx + 1 >= waves.length) {
      if (!completionSentRef.current) {
        completionSentRef.current = true;
        playSfx('win');
        setPhase('victory_cutscene');
        void onComplete(correctCount, waves.length);
      }
      return;
    }
    setWaveIdx((i) => i + 1);
  };

  const handleRestart = () => {
    completionSentRef.current = false;
    setWaves(generateLabyrinthRun(tier));
    setWaveIdx(0);
    setHearts(3);
    setCorrectCount(0);
    setStreak(0);
    setBestStreak(0);
    setMissedConcepts([]);
    setRemainingSec(timerSeconds);
    setIsPurified(false);
    setPhase('playing');
  };

  // ── PHASE 1: INTRO CUTSCENE ────────────────────────────────────────────────
  if (phase === 'intro') {
    return (
      <LoopingLabyrinthIntroCutscene
        tier={tier}
        characterConfig={characterConfig}
        onStartBattle={() => setPhase('playing')}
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
    const accuracy = Math.round((correctCount / Math.max(1, waves.length)) * 100);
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
              className="h-20 w-auto animate-bounce drop-shadow-[0_0_24px_rgba(250,204,21,0.95)]"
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
              <div className="text-[10px] font-bold uppercase text-amber-300/80">Waves Cleared</div>
              <div className="mt-1 text-xl font-black text-amber-200">
                {correctCount}/{waves.length}
              </div>
            </div>
            <div className="rounded-sm border border-cyan-700/70 bg-[#0b1b24] p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-cyan-300/80">Best Streak</div>
              <div className="mt-1 text-xl font-black text-cyan-200">{bestStreak}×</div>
            </div>
            <div className="rounded-sm border border-rose-700/70 bg-[#1f0d14] p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-rose-300/80">Boss Slain</div>
              <div className="mt-1 truncate text-xs font-black text-rose-200">
                {tierCfg.boss.name.split(',')[0]}
              </div>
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

  // ── PHASE 2: ACTIVE TOWER-DEFENSE LOOP GAMEPLAY ────────────────────────────
  const q = currentWave.question;
  const stageDialogue = resolved
    ? resolved.message
    : currentWave.enemy.taunt;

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
            <div className="flex items-center gap-1" aria-label={`Hearts: ${hearts} of 3`}>
              {[0, 1, 2].map((i) => (
                <Heart
                  key={i}
                  size={15}
                  className={
                    i < hearts
                      ? 'fill-rose-500 text-rose-400'
                      : 'fill-slate-800 text-slate-700'
                  }
                />
              ))}
            </div>
            <div className={REALM_UI_TOKENS.hudDivider} />
            <span className="font-mono text-xs font-bold text-cyan-200">
              Wave {currentWave.waveNumber}/{currentWave.totalWaves}
              {currentWave.isBoss ? ' · FINAL BOSS' : ''}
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
                  remainingSec <= 60 ? 'border-rose-500 text-rose-300 animate-pulse' : ''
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

      {/* Unified Stage + C++ Loop Terminal Frame */}
      <div className={REALM_UI_TOKENS.unifiedFrame}>
        <LoopingLabyrinthStage
          tierCfg={tierCfg}
          wave={currentWave}
          characterConfig={characterConfig}
          enemyPos={enemyPos}
          enemyAlive={enemyAlive}
          enemyHpPct={enemyHpPct}
          visualState={visualState}
          boltProgress={boltProgress}
          isPurified={isPurified}
          screenShake={screenShake}
          speaker={
            resolved
              ? resolved.isCorrect
                ? 'CHRONO-CANNON · TARGET LOCKED'
                : 'WATCHTOWER ALERT · GATE BREACH'
              : `${currentWave.enemy.name.toUpperCase()} · ${currentWave.enemy.title}`
          }
          dialogue={stageDialogue}
          cloLabel={q.cloFocus}
        />

        {/* Side-by-Side C++ Loop Terminal */}
        <div className={REALM_UI_TOKENS.terminalOuter}>
          <div className={REALM_UI_TOKENS.terminalInner}>
            <div className={REALM_UI_TOKENS.terminalHeader}>
              <div className={REALM_UI_TOKENS.terminalTitle}>
                <Code2 size={14} />
                <span>
                  {q.format === 'code'
                    ? 'CHRONO-CANNON C++ LOOP TERMINAL'
                    : 'LOOP TRACE TARGETING CONSOLE'}
                </span>
                <span className="rounded-sm border border-cyan-600/60 bg-cyan-950/60 px-1.5 py-0.5 text-[9px] text-cyan-200">
                  {q.conceptTag}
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
                <span>{q.hint}</span>
              </div>
            )}

            <div className={REALM_UI_TOKENS.terminalGrid}>
              {/* Left Column: Question Prompt + C++ Code Snippet */}
              <div className="flex flex-col gap-2 lg:col-span-5">
                <p className="text-xs sm:text-[13px] font-bold leading-snug text-slate-100">
                  {q.prompt}
                </p>
                {q.codeSnippet && (
                  <pre className={REALM_UI_TOKENS.codeBox}>
                    <code>{q.codeSnippet}</code>
                  </pre>
                )}
              </div>

              {/* Right Column: MCQ Options OR Live C++ Loop Editor */}
              <div className="flex flex-col gap-2 lg:col-span-7">
                {q.format === 'mcq' && q.options ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, idx) => {
                      const isPicked = selectedOpt === idx;
                      const isRight = idx === q.correctIndex;
                      let stateClass: string = REALM_UI_TOKENS.optionIdle;
                      if (resolved) {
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
                          disabled={Boolean(resolved) || isAnimating}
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
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap gap-1">
                      {LOOP_CODE_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          disabled={Boolean(resolved) || isAnimating}
                          onClick={() => setCodeDraft((prev) => `${prev}${chip}`)}
                          className={REALM_UI_TOKENS.tokenChip}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={codeDraft}
                      onChange={(e) => setCodeDraft(e.target.value)}
                      disabled={Boolean(resolved) || isAnimating}
                      rows={4}
                      spellCheck={false}
                      className={REALM_UI_TOKENS.editorTextarea}
                      placeholder="Write your C++ loop code here..."
                    />
                    {!resolved && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={isAnimating}
                          onClick={handleRunCode}
                          className={REALM_UI_TOKENS.primaryCtaBtn}
                        >
                          <Sparkles size={13} /> Fire Chrono-Cannon
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Post-Answer Loop Trace Feedback & Next Wave CTA */}
            {resolved && (
              <div
                className={
                  resolved.isCorrect
                    ? REALM_UI_TOKENS.feedbackCorrect
                    : REALM_UI_TOKENS.feedbackWrong
                }
              >
                <div className="flex items-start gap-2 max-w-3xl">
                  {resolved.isCorrect ? (
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-300" />
                  ) : (
                    <XCircle size={16} className="mt-0.5 shrink-0 text-rose-300" />
                  )}
                  <div className="text-xs leading-snug">
                    <div className="font-black">{resolved.message}</div>
                    <div className="mt-0.5 opacity-90">{resolved.trace}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNextWave}
                  className={REALM_UI_TOKENS.primaryCtaBtn}
                >
                  {waveIdx + 1 >= waves.length ? 'Trigger Chrono Reversal' : 'Next Wave'}{' '}
                  <ArrowRight size={13} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
