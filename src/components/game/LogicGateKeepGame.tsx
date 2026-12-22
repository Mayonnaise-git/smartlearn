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
  DoorOpen,
  ArrowDownToLine,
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
  LOGIC_GATE_SETTINGS,
  LogicGateSettingId,
  normYToBottomPct,
  settingIdForTier,
} from '@/lib/game-engine/logic-gate-keep-settings';
import { LogicGateKeepStage } from '@/components/game/LogicGateKeepStage';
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

/**
 * Controlled event-driven encounter state machine.
 * Guarantees smooth walk-in -> idle inspection -> mechanical lever/portcullis/trapdoor ->
 * complete exit/fall/breach animation -> portcullis/trapdoor close BEFORE next encounter!
 */
type EncounterMachineState =
  | 'spawning'
  | 'approaching'
  | 'inspecting'
  // Correct TRUE (Ally enters castle)
  | 'ally_lever'
  | 'ally_walking_in'
  | 'ally_done'
  // Correct FALSE (Spy falls into trapdoor pit)
  | 'spy_lever'
  | 'spy_falling'
  | 'spy_done'
  // Correct Final Boss (Arcane Staff Blast)
  | 'boss_charging'
  | 'boss_blasting'
  | 'boss_done'
  // WRONG ANSWER: Monster/Boss mistakenly allowed through the intact castle gate!
  | 'wrong_monster_opening'
  | 'wrong_monster_entering'
  | 'wrong_monster_closing'
  | 'wrong_monster_done'
  // WRONG ANSWER: Innocent Ally mistakenly dropped into the trapdoor
  | 'wrong_ally_lever'
  | 'wrong_ally_falling'
  | 'wrong_ally_done';

const CPP_QUICK_CHIPS = ['if (', ') {', 'else {', '==', '!=', '>=', '&&', '||', '!', 'true', 'false', 'cout <<', ';'];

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
  const activeSettingId: LogicGateSettingId = settingIdForTier(tier);
  const activeSetting = LOGIC_GATE_SETTINGS[activeSettingId];
  const anchors = activeSetting.anchors;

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

  // Encounter state machine & synchronized mechanical states
  const [machineState, setMachineState] = useState<EncounterMachineState>('spawning');
  const [portcullisOpen, setPortcullisOpen] = useState(false);
  const [trapdoorOpen, setTrapdoorOpen] = useState(false);
  const [showPitSplash, setShowPitSplash] = useState(false);
  const [splashKey, setSplashKey] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [codingInput, setCodingInput] = useState('');
  const [answerResolved, setAnswerResolved] = useState(false);
  const [resolutionComplete, setResolutionComplete] = useState(false);
  const [lastWasCorrect, setLastWasCorrect] = useState<boolean | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [screenShake, setScreenShake] = useState(false);

  const resolvingRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const currentEncounter = encounters[currentIdx] ?? encounters[0];

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => clearScheduledTimers();
  }, [clearScheduledTimers]);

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

  // Cleanly initialize each encounter: spawn off-screen left -> walk naturally onto bridge -> idle inspection
  useEffect(() => {
    if (phase !== 'playing' || !currentEncounter) return;
    clearScheduledTimers();
    resolvingRef.current = false;
    setSelectedOptionId(null);
    setAnswerResolved(false);
    setResolutionComplete(false);
    setLastWasCorrect(null);
    setFeedbackText('');
    setPortcullisOpen(false);
    setTrapdoorOpen(false);
    setShowPitSplash(false);
    setMachineState('spawning');

    const { editableCode } = splitStarterCode(currentEncounter.question.codingChallenge.starterCode);
    setCodingInput(editableCode);

    if (currentEncounter.isBoss) {
      pixelSfx.playBossWarning();
    }

    // Wait 1 frame at off-screen spawn position so CSS transition always walks naturally from left -> stop position
    schedule(() => {
      setMachineState('approaching');
    }, 40);

    schedule(() => {
      setMachineState('inspecting');
    }, 920);

    return () => clearScheduledTimers();
  }, [currentIdx, phase, currentEncounter, clearScheduledTimers, schedule]);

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
    schedule(() => setScreenShake(false), 420);
  }, [schedule]);

  const handleResolveOutcome = useCallback(
    (isCorrect: boolean, customFeedback?: string) => {
      if (resolvingRef.current || answerResolved || !currentEncounter || machineState !== 'inspecting') {
        return;
      }
      resolvingRef.current = true;
      setAnswerResolved(true);
      setResolutionComplete(false);
      setLastWasCorrect(isCorrect);

      const q = currentEncounter.question;

      if (isCorrect) {
        const nextCorrect = correctCount + 1;
        setCorrectCount(nextCorrect);
        setStreak((s) => s + 1);
        setFeedbackText(customFeedback || q.explanation);

        if (currentEncounter.isBoss) {
          // FINAL BOSS TWIST: Arcane Logic Staff Blast -> auto-advance to Victory Cutscene!
          setMachineState('boss_charging');
          pixelSfx.playHintScroll();

          schedule(() => {
            setMachineState('boss_blasting');
            pixelSfx.playCriticalSlash();
            triggerShake();
          }, 560);

          schedule(() => {
            setMachineState('boss_done');
            setResolutionComplete(true);
          }, 1450);

          schedule(() => {
            setPhase('victory_cutscene');
            void onComplete(nextCorrect, encounters.length);
          }, 2250);
        } else if (currentEncounter.kind === 'ally') {
          // TRUE -> Golden Lever -> Gears & Portcullis open -> Ally walks through -> Portcullis closes -> Auto-advance!
          setMachineState('ally_lever');
          setPortcullisOpen(true);
          pixelSfx.playNpcHelp();

          schedule(() => {
            setMachineState('ally_walking_in');
          }, 420);

          schedule(() => {
            setPortcullisOpen(false);
            setMachineState('ally_done');
          }, 1420);

          schedule(() => {
            setResolutionComplete(true);
            if (currentIdx + 1 >= encounters.length) {
              setPhase('victory_cutscene');
              void onComplete(nextCorrect, encounters.length);
            } else {
              setCurrentIdx((idx) => idx + 1);
            }
          }, 2150);
        } else {
          // FALSE -> Red Lever -> Gears & Trapdoor open -> Spy falls -> Splash -> Trapdoor closes -> Auto-advance!
          setMachineState('spy_lever');
          setTrapdoorOpen(true);
          pixelSfx.playStampCorrect();

          schedule(() => {
            setMachineState('spy_falling');
          }, 260);

          schedule(() => {
            setSplashKey((k) => k + 1);
            setShowPitSplash(true);
          }, 560);

          schedule(() => {
            setShowPitSplash(false);
            setTrapdoorOpen(false);
            setMachineState('spy_done');
            setResolutionComplete(true);
          }, 1360);

          schedule(() => {
            if (currentIdx + 1 >= encounters.length) {
              setPhase('victory_cutscene');
              void onComplete(nextCorrect, encounters.length);
            } else {
              setCurrentIdx((idx) => idx + 1);
            }
          }, 1980);
        }
      } else {
        // INCORRECT DECISION
        const nextShields = Math.max(0, shields - 1);
        setStreak(0);
        setMissedConcepts((prev) => (prev.includes(q.concept) ? prev : [...prev, q.concept]));

        if (currentEncounter.kind === 'ally') {
          // Mistakenly dropped an innocent ally into the trapdoor
          setFeedbackText(
            customFeedback ||
              `Wrong decision! You mistakenly dropped ${currentEncounter.traveler.name} into the moat trapdoor. ${q.explanation}`
          );
          setMachineState('wrong_ally_lever');
          setTrapdoorOpen(true);
          pixelSfx.playNpcFail();

          schedule(() => {
            setMachineState('wrong_ally_falling');
          }, 260);

          schedule(() => {
            setSplashKey((k) => k + 1);
            setShowPitSplash(true);
          }, 560);

          schedule(() => {
            setShowPitSplash(false);
            setTrapdoorOpen(false);
            setShields(nextShields);
            setMachineState('wrong_ally_done');
            if (nextShields <= 0) {
              schedule(() => {
                setFailReason('hearts');
                setPhase('defeat_cutscene');
                void onFailed(correctCount, encounters.length, 'hearts');
              }, 700);
            } else {
              setResolutionComplete(true);
            }
          }, 1380);
        } else {
          // CRITICAL WRONG-ANSWER MONSTER FLOW:
          // The gate stays 100% INTACT. The avatar mistakenly opens the portcullis,
          // the monster stays ALIVE and walks straight through the open gateway into the castle,
          // then the portcullis closes, the shield penalty is applied, and execution triggers ONLY if shields reach 0!
          setFeedbackText(
            customFeedback ||
              `Gate Breach! Your faulty logic opened the gate and allowed ${currentEncounter.traveler.name} inside the castle! ${q.explanation}`
          );
          setMachineState('wrong_monster_opening');
          setPortcullisOpen(true);
          pixelSfx.playShieldBreak();

          schedule(() => {
            setMachineState('wrong_monster_entering');
          }, 480);

          schedule(() => {
            setPortcullisOpen(false);
            setMachineState('wrong_monster_closing');
            setShields(nextShields);
          }, 1600);

          schedule(() => {
            setMachineState('wrong_monster_done');
            if (nextShields <= 0) {
              setFailReason('hearts');
              setPhase('defeat_cutscene');
              void onFailed(correctCount, encounters.length, 'hearts');
            } else {
              setResolutionComplete(true);
            }
          }, 2280);
        }
      }
    },
    [
      answerResolved,
      currentEncounter,
      machineState,
      correctCount,
      currentIdx,
      shields,
      triggerShake,
      onComplete,
      onFailed,
      encounters.length,
      schedule,
    ]
  );

  const handleSelectOption = (optionId: string, isCorrect: boolean) => {
    if (answerResolved || machineState !== 'inspecting') return;
    setSelectedOptionId(optionId);
    handleResolveOutcome(isCorrect);
  };

  // Quick-Tap TRUE / FALSE conditional decision control (no tedious manual boilerplate typing required!)
  const handleQuickTapConditional = (chooseAllowGate: boolean) => {
    if (answerResolved || machineState !== 'inspecting' || !currentEncounter) return;
    const isCorrect = chooseAllowGate === currentEncounter.question.shouldAllowAlly;
    // Populate the terminal preview with the selected conditional branch so the student sees the C++ logic
    setCodingInput(
      chooseAllowGate
        ? `${currentEncounter.question.codingChallenge.sampleSolution}`
        : `// Chose FALSE branch -> Trigger Trapdoor\nif (!(condition)) { triggerTrapdoor(); }`
    );
    handleResolveOutcome(
      isCorrect,
      isCorrect
        ? `Condition evaluated accurately! ${currentEncounter.question.explanation}`
        : undefined
    );
  };

  const handleSubmitCoding = () => {
    if (answerResolved || machineState !== 'inspecting' || !currentEncounter) return;
    const result = evaluateLogicCodingAnswer(currentEncounter.question, codingInput);
    handleResolveOutcome(
      result.passed,
      `${result.feedback} ${currentEncounter.question.explanation}`
    );
  };

  const handleAppendChip = (chip: string) => {
    if (answerResolved) return;
    setCodingInput((prev) => {
      const needsSpace = prev.length > 0 && !prev.endsWith(' ') && !prev.endsWith('\n') && chip !== ';';
      return `${prev}${needsSpace ? ' ' : ''}${chip}`;
    });
  };

  const handleNextEncounter = () => {
    if (shields <= 0 || !resolutionComplete) return;
    if (currentIdx + 1 >= encounters.length) {
      setPhase('victory_cutscene');
      void onComplete(correctCount, encounters.length);
    } else {
      setCurrentIdx((idx) => idx + 1);
    }
  };

  const handleRestart = () => {
    clearScheduledTimers();
    setEncounters(generateLogicGateKeepRun(tier));
    setCurrentIdx(0);
    setShields(3);
    setCorrectCount(0);
    setStreak(0);
    setMissedConcepts([]);
    setTimeLeft(initialTime);
    setPhase('intro');
  };

  // Compute Balcony Student Avatar position from active setting's normalized anchors!
  const balconyHero = useMemo((): {
    leftPct: number;
    pose: BattleHeroPose;
    facing: 1 | -1;
    showStaff: boolean;
    activeLever: 'none' | 'golden' | 'red';
  } => {
    const b = anchors.balcony;
    if (machineState === 'boss_charging' || machineState === 'boss_blasting') {
      return {
        leftPct: (b.centerX - 0.01) * 100,
        pose: 'cheer',
        facing: -1,
        showStaff: true,
        activeLever: 'none',
      };
    }
    if (machineState === 'ally_lever' || machineState === 'ally_walking_in') {
      return {
        leftPct: b.goldenLeverX * 100,
        pose: 'swing',
        facing: -1,
        showStaff: false,
        activeLever: 'golden',
      };
    }
    if (
      machineState === 'wrong_monster_opening' ||
      machineState === 'wrong_monster_entering'
    ) {
      return {
        leftPct: b.goldenLeverX * 100,
        pose: machineState === 'wrong_monster_entering' ? 'shocked' : 'swing',
        facing: -1,
        showStaff: false,
        activeLever: 'golden',
      };
    }
    if (
      machineState === 'spy_lever' ||
      machineState === 'spy_falling' ||
      machineState === 'wrong_ally_lever' ||
      machineState === 'wrong_ally_falling'
    ) {
      return {
        leftPct: b.redLeverX * 100,
        pose: 'swing',
        facing: 1,
        showStaff: false,
        activeLever: 'red',
      };
    }
    if (machineState === 'wrong_monster_closing' || machineState === 'wrong_monster_done') {
      return {
        leftPct: b.centerX * 100,
        pose: 'hurt',
        facing: -1,
        showStaff: currentEncounter?.isBoss ?? false,
        activeLever: 'none',
      };
    }
    return {
      leftPct: b.centerX * 100,
      pose: currentEncounter?.isBoss ? 'idle' : 'casual',
      facing: -1,
      showStaff: currentEncounter?.isBoss ?? false,
      activeLever: 'none',
    };
  }, [machineState, currentEncounter?.isBoss, anchors.balcony]);

  // Compute Traveler / Spy / 3x Boss position, sprite, visibility, and movement paths from scene anchors!
  const travelerView = useMemo(() => {
    const br = anchors.bridge;
    const isBoss = currentEncounter?.isBoss ?? false;
    const isUnmasked =
      machineState === 'spy_lever' ||
      machineState === 'spy_falling' ||
      machineState === 'spy_done' ||
      machineState === 'wrong_monster_opening' ||
      machineState === 'wrong_monster_entering' ||
      machineState === 'wrong_monster_closing' ||
      machineState === 'wrong_monster_done';

    const isCloakedSpy =
      currentEncounter?.kind === 'spy' && currentEncounter.startsCloaked && !isUnmasked;

    const spriteSrc = isCloakedSpy
      ? '/images/logic-gate-keep/spy-cloaked.png'
      : currentEncounter?.traveler.spritePath || '/images/logic-gate-keep/ally-merchant.png';

    const stopX = isBoss
      ? br.bossInspectX * 100
      : currentEncounter?.kind === 'ally'
        ? br.npcInspectX * 100
        : br.enemyInspectX * 100;

    let leftPct: number = stopX;
    let bottomPct: number = normYToBottomPct(br.groundY);
    let opacity = 1;
    let scale = 1;
    let rotateDeg = 0;
    let transitionCss =
      'left 850ms linear, bottom 850ms ease-in-out, opacity 350ms ease, transform 450ms ease';
    let motionClass = '';
    let hidden = false;

    switch (machineState) {
      case 'spawning':
        leftPct = br.spawnLeftX * 100;
        transitionCss = 'none';
        break;
      case 'approaching':
        leftPct = stopX;
        motionClass = 'lgk-walk-stride';
        break;
      case 'inspecting':
      case 'ally_lever':
      case 'spy_lever':
      case 'boss_charging':
      case 'wrong_monster_opening':
      case 'wrong_ally_lever':
        leftPct = stopX;
        motionClass = 'lgk-idle-breathe';
        break;
      case 'ally_walking_in':
      case 'wrong_monster_entering':
        // Walk continuously into the active setting's centered open portcullis archway!
        leftPct = br.gatewayEntryX * 100;
        bottomPct = normYToBottomPct(br.gatewayEntryY);
        scale = isBoss ? 0.52 : 0.72;
        opacity = 0;
        transitionCss =
          'left 950ms linear, bottom 950ms ease-in-out, transform 950ms ease-in-out, opacity 350ms ease 680ms';
        motionClass = 'lgk-walk-stride';
        break;
      case 'ally_done':
      case 'wrong_monster_closing':
      case 'wrong_monster_done':
        hidden = true;
        break;
      case 'spy_falling':
      case 'wrong_ally_falling':
        leftPct = anchors.trapdoor.splashX * 100;
        bottomPct = normYToBottomPct(br.pitFallEndY);
        scale = 0.76;
        rotateDeg = 16;
        opacity = 0;
        transitionCss =
          'bottom 420ms ease-in, transform 420ms ease-in, opacity 240ms ease-in 200ms';
        break;
      case 'spy_done':
      case 'wrong_ally_done':
        hidden = true;
        break;
      case 'boss_blasting':
        leftPct = stopX;
        scale = 1.12;
        rotateDeg = -6;
        opacity = 0;
        transitionCss = 'transform 650ms ease-out, opacity 550ms ease-out 200ms';
        break;
      case 'boss_done':
        hidden = true;
        break;
    }

    return {
      spriteSrc,
      isCloakedSpy,
      isBoss,
      leftPct,
      bottomPct,
      heightPct: (isBoss ? br.bossActorHeightNorm : br.normalActorHeightNorm) * 100,
      opacity,
      transform: `translateX(-50%) scale(${scale}) rotate(${rotateDeg}deg)`,
      transitionCss,
      motionClass,
      hidden,
    };
  }, [currentEncounter, machineState, anchors.bridge, anchors.trapdoor.splashX]);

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

  // ── VICTORY SUMMARY (EDEN PURIFIED STAGE + DANCING AVATAR VISIBLE!) ─────────
  if (phase === 'victory') {
    const accuracy =
      encounters.length > 0 ? Math.round((correctCount / encounters.length) * 100) : 100;
    const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
    const edenSetting = LOGIC_GATE_SETTINGS.eden;

    return (
      <div className="flex w-full flex-col gap-3">
        <LogicGateKeepStage
          settingId="eden"
          portcullisOpen
          bridgeLayer={(metrics) => (
            <>
              <div
                className="absolute animate-pulse"
                style={{
                  left: `${(metrics.anchors.bridge.gemX * 100).toFixed(2)}%`,
                  bottom: `${normYToBottomPct(metrics.anchors.bridge.gemY).toFixed(2)}%`,
                  width: '4.8%',
                  transform: 'translateX(-50%)',
                  filter:
                    'drop-shadow(0 0 20px rgba(56,189,248,0.95)) drop-shadow(0 0 32px rgba(251,191,36,0.9))',
                }}
              >
                <img
                  src="/images/logic-gate-keep/relic-royal-gem.png"
                  alt="Activated Logic Gate Gem"
                  className="h-auto w-full"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>

              <div
                className="absolute"
                style={{
                  left: `${(metrics.anchors.bridge.heroCutsceneX * 100).toFixed(2)}%`,
                  bottom: `${normYToBottomPct(metrics.anchors.bridge.groundY).toFixed(2)}%`,
                  transform: 'translateX(-50%)',
                  transformOrigin: 'bottom center',
                  filter: edenSetting.spriteFilter,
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
                    scale={metrics.heroScaleForNormHeight(metrics.anchors.bridge.heroCutsceneHeightNorm)}
                    hasSword={false}
                  />
                </div>
              </div>
            </>
          )}
          overlayLayer={
            <div className="absolute inset-x-0 top-3 flex justify-center">
              <div className="inline-flex items-center gap-2 border-2 border-amber-300 bg-[#0b1e2d]/90 px-4 py-1 text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-amber-200 shadow-lg">
                <Trophy size={15} className="text-amber-300" />
                <span>Eden · Logic Gate Keep Purified!</span>
                <Sparkles size={15} className="text-sky-300" />
              </div>
            </div>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border-2 border-amber-400/70 bg-[#07131e] px-4 py-3">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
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
              className="inline-flex items-center gap-1.5 border border-sky-400/70 bg-sky-950/80 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-sky-200 hover:bg-sky-400 hover:text-sky-950 transition"
            >
              <RotateCcw size={13} /> Replay
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 border border-amber-400 bg-amber-400 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition"
            >
              <LogOut size={13} /> Return to Map
            </button>
          </div>
        </div>

        <div className="rounded-sm border border-emerald-700/80 bg-[#0b1f18] p-4">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-300">
            <Brain size={15} /> AI Study Coach · CP1-CLO2 Control Structures Debrief
          </div>
          {missedConcepts.length === 0 ? (
            <p className="mt-1.5 text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
              Flawless gatekeeping! You mastered every C++ branching condition (`if / else`, logical
              operators, and `switch`) and obliterated <strong>{tierConfig.boss.name}</strong> with
              the Arcane Logic Staff.
            </p>
          ) : (
            <div className="mt-1.5 space-y-1.5 text-xs sm:text-sm text-amber-100/90">
              <p>
                Great victory! To push toward 100% mastery in CP1 Control Structures, review these
                concepts you missed during this shift:
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {missedConcepts.map((c) => (
                  <span
                    key={c}
                    className="rounded-sm border border-amber-500/60 bg-amber-950/70 px-2.5 py-0.5 text-[11px] font-bold text-amber-200"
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
      <div className="mx-auto max-w-3xl rounded-sm border-2 border-red-600 bg-[#18070b] p-6 text-center shadow-[0_8px_0_#090204]">
        <div className="mx-auto w-28">
          <img
            src="/images/logic-gate-keep/npc-citadel-judge.png"
            alt="Grand Citadel Judge"
            className="h-auto w-full drop-shadow-[0_6px_12px_rgba(239,68,68,0.5)]"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
        <h2 className="mt-3 text-xl font-black uppercase tracking-widest text-red-300">
          Sentenced by the Grand Citadel Judge
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-xs sm:text-sm text-red-100/85 leading-relaxed">
          {failReason === 'timeout'
            ? `Time ran out before ${activeSetting.name} was secured.`
            : `Faulty C++ logic allowed threats inside ${activeSetting.name}, costing all 3 Castle Shields.`}{' '}
          You cleared <strong>{correctCount}</strong> of <strong>{encounters.length}</strong>{' '}
          inspections.
        </p>
        {missedConcepts.length > 0 && (
          <div className="mx-auto mt-4 max-w-lg rounded-sm border border-red-800/80 bg-black/40 p-3.5 text-left">
            <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
              Focus Areas Before Your Next Shift:
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {missedConcepts.map((c) => (
                <span
                  key={c}
                  className="rounded-sm border border-red-500/50 bg-red-950/80 px-2.5 py-0.5 text-[11px] font-bold text-red-200"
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

  // ── ACTIVE GAMEPLAY VIEW (UNIFIED ORIGINAL SMARTLEARN PROPORTIONS) ──────────
  const { commentTip } = splitStarterCode(currentEncounter.question.codingChallenge.starterCode);
  const canInteract = !answerResolved && machineState === 'inspecting';

  const statusRune = (() => {
    if (machineState === 'ally_lever' || machineState === 'ally_walking_in') {
      return {
        label: 'TRUE · GATE OPEN',
        cls: 'border-emerald-300 bg-emerald-950/92 text-emerald-300',
      };
    }
    if (machineState === 'spy_lever' || machineState === 'spy_falling') {
      return {
        label: 'FALSE · TRAPDOOR!',
        cls: 'border-red-400 bg-red-950/95 text-red-200',
      };
    }
    if (machineState === 'boss_charging' || machineState === 'boss_blasting') {
      return {
        label: 'ARCANE STAFF BLAST!',
        cls: 'border-sky-300 bg-indigo-950/95 text-sky-200',
      };
    }
    if (
      machineState === 'wrong_monster_opening' ||
      machineState === 'wrong_monster_entering' ||
      machineState === 'wrong_monster_closing'
    ) {
      return {
        label: 'BREACH! MONSTER ENTERED · -1 SHIELD',
        cls: 'border-red-400 bg-red-950/95 text-red-200',
      };
    }
    if (machineState === 'wrong_ally_lever' || machineState === 'wrong_ally_falling') {
      return {
        label: 'WRONG CALL! ALLY DROPPED · -1 SHIELD',
        cls: 'border-red-400 bg-red-950/95 text-red-200',
      };
    }
    return null;
  })();

  return (
    <div className="flex w-full flex-col gap-2.5">
      {/* Scoped subtle walk-stride & idle-breathe animations synchronized with movement */}
      <style jsx>{`
        @keyframes lgkWalkStride {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          25% {
            transform: translateY(-4px) rotate(1.8deg);
          }
          75% {
            transform: translateY(-2px) rotate(-1.8deg);
          }
        }
        @keyframes lgkIdleBreathe {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-2px);
          }
        }
        :global(.lgk-walk-stride) {
          animation: lgkWalkStride 340ms ease-in-out infinite;
        }
        :global(.lgk-idle-breathe) {
          animation: lgkIdleBreathe 1.9s ease-in-out infinite;
        }
      `}</style>

      {/* ── TOP HUD BAR (MATCHES ORIGINAL SMARTLEARN DENSITY) ── */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-sm border-2 ${activeSetting.hudBorderClass} ${activeSetting.hudBgClass} px-4 py-2 shadow-[0_4px_0_#050811]`}
      >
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

          <div className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-200">
            Logic Gate Keep · <span className="text-amber-400">{activeSetting.name}</span> ·{' '}
            <span className="text-sky-300">
              {currentEncounter.isBoss
                ? 'FINAL BOSS'
                : `Gate ${currentIdx + 1}/${encounters.length}`}
            </span>
          </div>

          {streak >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-orange-500/70 bg-orange-950/80 px-2 py-0.5 text-[10px] font-black text-orange-300">
              <Flame size={11} /> {streak}x
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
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
            className="inline-flex items-center gap-1 rounded-sm border border-red-800 bg-red-950/60 px-2.5 py-1 text-[11px] font-black uppercase text-red-200 hover:bg-red-800"
          >
            <LogOut size={12} /> Exit
          </button>
        </div>
      </div>

      {/* ── UNIFIED GAME FRAME: 16:9 GATEHOUSE STAGE + DIALOGUE + C++ TERMINAL ── */}
      <div className="flex flex-col overflow-hidden rounded-sm border-2 border-slate-700 bg-[#0b1220] shadow-[0_6px_0_#05080f]">
        <LogicGateKeepStage
          settingId={activeSettingId}
          portcullisOpen={portcullisOpen}
          trapdoorOpen={trapdoorOpen}
          showPitSplash={showPitSplash}
          splashKey={splashKey}
          activeLever={balconyHero.activeLever}
          shaking={screenShake}
          borderClassOverride={
            currentEncounter.isBoss ? 'border-b-2 border-red-500 border-x-0 border-t-0' : 'border-b-2 border-slate-700 border-x-0 border-t-0'
          }
          balconyLayer={(metrics) => (
            <div
              className="absolute transition-all duration-300 ease-out"
              style={{
                left: `${balconyHero.leftPct}%`,
                bottom: `${normYToBottomPct(metrics.anchors.balcony.floorY).toFixed(2)}%`,
                transform: 'translateX(-50%)',
                transformOrigin: 'bottom center',
              }}
            >
              <div className="relative">
                <BattlePixelHero
                  config={characterConfig}
                  pose={balconyHero.pose}
                  facing={balconyHero.facing}
                  scale={metrics.heroScaleForNormHeight(metrics.anchors.balcony.avatarHeightNorm)}
                  hasSword={false}
                />
                {balconyHero.showStaff && (
                  <img
                    src="/images/logic-gate-keep/prop-arcane-staff.png"
                    alt="Arcane Logic Staff"
                    className={`pointer-events-none absolute -left-5 -top-3 h-auto w-7 -rotate-12 transition-transform duration-300 ${
                      machineState === 'boss_charging' || machineState === 'boss_blasting'
                        ? 'scale-125'
                        : ''
                    }`}
                    style={{
                      imageRendering: 'pixelated',
                      filter:
                        machineState === 'boss_charging' || machineState === 'boss_blasting'
                          ? 'drop-shadow(0 0 18px rgba(56,189,248,1)) drop-shadow(0 0 30px rgba(168,85,247,0.95))'
                          : 'drop-shadow(0 0 10px rgba(56,189,248,0.85))',
                    }}
                  />
                )}
              </div>
            </div>
          )}
          bridgeLayer={
            !travelerView.hidden ? (
              <div
                key={`actor-${currentIdx}-${currentEncounter.traveler.id}`}
                className="absolute flex items-end justify-center overflow-visible"
                style={{
                  left: `${travelerView.leftPct}%`,
                  bottom: `${travelerView.bottomPct}%`,
                  height: `${travelerView.heightPct}%`,
                  minWidth: travelerView.isBoss ? '96px' : '48px',
                  opacity: travelerView.opacity,
                  transform: travelerView.transform,
                  transformOrigin: 'bottom center',
                  transition: travelerView.transitionCss,
                  filter: activeSetting.spriteFilter,
                }}
              >
                {/* Floating Parchment Variable Badge above Traveler while inspecting */}
                {machineState === 'inspecting' && (
                  <div className="pointer-events-none absolute -top-11 left-1/2 z-30 w-max -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-400/90 bg-[#140f08]/95 px-3 py-1 shadow-lg">
                    <div className="flex items-center gap-1.5">
                      <img
                        src={
                          currentEncounter.kind === 'ally'
                            ? '/images/logic-gate-keep/icon-checkmark-seal.png'
                            : '/images/logic-gate-keep/icon-forged-pass.png'
                        }
                        alt="Pass Seal"
                        className="h-4 w-4 shrink-0 object-contain"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <span className="shrink-0 font-mono text-[11px] font-bold text-amber-100">
                        {currentEncounter.question.travelerVars
                          .map((v) => `${v.key} = ${v.value}`)
                          .join(' · ')}
                      </span>
                    </div>
                  </div>
                )}

                {/* Spy unmasking callout on trapdoor drop OR wrong-answer castle breach */}
                {(machineState === 'spy_lever' || machineState === 'spy_falling') && (
                  <div className="pointer-events-none absolute -top-7 left-1/2 w-max -translate-x-1/2 whitespace-nowrap rounded-sm bg-red-600 px-2 py-0.5 text-[10px] font-black text-white shadow">
                    !! UNMASKED!
                  </div>
                )}
                {(machineState === 'wrong_monster_opening' ||
                  machineState === 'wrong_monster_entering') && (
                  <div className="pointer-events-none absolute -top-7 left-1/2 w-max -translate-x-1/2 whitespace-nowrap rounded-sm border border-red-300 bg-red-800 px-2 py-0.5 text-[10px] font-black text-white shadow">
                    BREACHING GATE!
                  </div>
                )}

                <img
                  src={travelerView.spriteSrc}
                  alt={currentEncounter.traveler.name}
                  className={`h-full w-auto max-w-none object-contain object-bottom ${travelerView.motionClass}`}
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
            ) : null
          }
          vfxLayer={(metrics) =>
            /* Arcane Logic Staff Diagonal Beam Blast (driven by normalized balcony & boss anchors!) */
            machineState === 'boss_blasting' ? (
              <>
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient id="staffBeamGrad" x1="1" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e0f2fe" />
                      <stop offset="45%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#a855f7" />
                    </linearGradient>
                  </defs>
                  <line
                    x1={metrics.anchors.balcony.centerX * 100}
                    y1={(metrics.anchors.balcony.floorY - 0.12) * 100}
                    x2={metrics.anchors.bridge.bossInspectX * 100}
                    y2={(metrics.anchors.bridge.groundY - 0.22) * 100}
                    stroke="url(#staffBeamGrad)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    opacity="0.82"
                  />
                  <line
                    x1={metrics.anchors.balcony.centerX * 100}
                    y1={(metrics.anchors.balcony.floorY - 0.12) * 100}
                    x2={metrics.anchors.bridge.bossInspectX * 100}
                    y2={(metrics.anchors.bridge.groundY - 0.22) * 100}
                    stroke="#ffffff"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
                <div
                  className="pointer-events-none absolute"
                  style={{
                    left: `${(metrics.anchors.bridge.bossInspectX * 100).toFixed(2)}%`,
                    bottom: `${normYToBottomPct(metrics.anchors.bridge.groundY - 0.08).toFixed(2)}%`,
                    width: '12%',
                    transform: 'translateX(-50%)',
                  }}
                >
                  <img
                    src="/images/logic-gate-keep/vfx-impact-smash.png"
                    alt="Arcane Staff Blast Impact"
                    className="h-auto w-full"
                    style={{
                      imageRendering: 'pixelated',
                      filter: 'hue-rotate(190deg) brightness(1.25)',
                    }}
                  />
                </div>
              </>
            ) : null
          }
          overlayLayer={(metrics) => (
            <>
              {/* Final Boss Warning Banner */}
              {currentEncounter.isBoss && (
                <div className="pointer-events-none absolute inset-x-0 top-2.5 flex justify-center px-3">
                  <div className="inline-flex items-center gap-2 rounded-sm border-2 border-red-500 bg-[#2a060b]/95 px-3.5 py-1 text-[10px] sm:text-xs font-black uppercase tracking-[0.16em] text-red-200 shadow-lg">
                    <AlertTriangle size={13} className="animate-pulse text-amber-300" />
                    <span>
                      FINAL BOSS: {currentEncounter.traveler.name} · USE ARCANE LOGIC STAFF!
                    </span>
                    <Wand2 size={13} className="text-sky-300" />
                  </div>
                </div>
              )}

              {/* Glowing Rune Status Indicator centered directly above the Portcullis Arch */}
              {statusRune && (
                <div
                  className="pointer-events-none absolute w-max -translate-x-1/2"
                  style={{
                    left: `${(
                      (metrics.anchors.portcullis.left + metrics.anchors.portcullis.width / 2) *
                      100
                    ).toFixed(2)}%`,
                    top: `${((metrics.anchors.portcullis.top - 0.04) * 100).toFixed(2)}%`,
                  }}
                >
                  <div
                    className={`whitespace-nowrap rounded-sm border-2 px-3 py-1 text-[10px] sm:text-xs font-black uppercase tracking-widest shadow-lg ${statusRune.cls}`}
                  >
                    {statusRune.label}
                  </div>
                </div>
              )}
            </>
          )}
        />

        {/* ── RPG DIALOGUE & C++ CONTROL-STRUCTURE PANEL (COMPACT, ZERO OVERFLOW!) ── */}
        <div className="space-y-2.5 p-3.5 sm:p-4">
          {/* Traveler Dialogue Box — compact, full multi-line wrapping, zero clipping! */}
          <div className="rounded-sm border border-slate-700/90 bg-[#070d18] px-3.5 py-2 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-[11px] font-black uppercase tracking-wider ${
                  currentEncounter.isBoss
                    ? 'text-red-400'
                    : travelerView.isCloakedSpy
                      ? 'text-purple-300'
                      : 'text-amber-300'
                }`}
              >
                {travelerView.isCloakedSpy
                  ? 'Hooded Traveler (Suspicious)'
                  : `${currentEncounter.traveler.name} · ${currentEncounter.traveler.role}`}
              </span>
              <span className="shrink-0 rounded-sm border border-sky-700/70 bg-sky-950/70 px-2.5 py-0.5 text-[10px] font-bold text-sky-200">
                {currentEncounter.question.cloCode} · {currentEncounter.question.concept}
              </span>
            </div>
            <p className="whitespace-normal break-words text-xs sm:text-sm italic leading-relaxed text-amber-100/95">
              &ldquo;
              {currentEncounter.isBoss
                ? currentEncounter.question.bossLine
                : currentEncounter.kind === 'ally'
                  ? currentEncounter.question.allyLine
                  : currentEncounter.question.spyLine}
              &rdquo;
            </p>
          </div>

          {/* C++ Conditional Gate Terminal */}
          <div className="space-y-3 rounded-sm border border-slate-700/80 bg-[#060b14] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
                <Code2 size={15} />
                <span>
                  {currentEncounter.mode === 'coding'
                    ? 'C++ Gate Control Terminal · Quick-Tap or Live Code'
                    : 'Evaluate C++ Gate Condition'}
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {currentEncounter.isBoss
                  ? 'Solve to fire the Arcane Logic Staff!'
                  : 'TRUE -> Golden Lever (Open Gate) · FALSE -> Red Lever (Trapdoor)'}
              </span>
            </div>

            <p className="whitespace-normal break-words text-xs sm:text-sm font-bold leading-relaxed text-slate-100">
              {currentEncounter.mode === 'coding'
                ? currentEncounter.question.codingChallenge.instruction
                : currentEncounter.question.prompt}
            </p>

            {/* Always show the live C++ conditional snippet so students read the actual if/else rule */}
            <pre className="overflow-x-auto rounded-sm border border-slate-700/80 bg-[#03070f] px-3.5 py-2.5 font-mono text-xs sm:text-[13px] leading-relaxed text-emerald-300">
              <code>{currentEncounter.question.code}</code>
            </pre>

            {currentEncounter.mode === 'multiple_choice' ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {currentEncounter.shuffledOptions.map((opt, idx) => {
                  const isSelected = selectedOptionId === opt.id;
                  const letter = ['A', 'B', 'C'][idx] ?? '•';
                  let btnClass =
                    'border-slate-700 bg-[#111b2e] text-slate-100 hover:border-amber-400 hover:bg-[#182640]';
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
                      disabled={!canInteract}
                      onClick={() => handleSelectOption(opt.id, opt.isCorrect)}
                      className={`rounded-sm border-2 px-3.5 py-2.5 text-left font-mono text-xs sm:text-sm font-bold transition disabled:cursor-not-allowed ${btnClass}`}
                    >
                      <span className="mr-2 inline-block border border-amber-400/60 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                        {letter}
                      </span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {/* RESTORED QUICK-TAP TRUE / FALSE CONDITIONAL CONTROLS */}
                <div className="rounded-sm border border-amber-500/40 bg-[#0b1426] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-black uppercase tracking-wider text-amber-300">
                    <span>Quick-Tap C++ Conditional Decision</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      if (condition) &#123; TRUE &#125; else &#123; FALSE &#125;
                    </span>
                  </div>
                  {currentEncounter.isBoss ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {currentEncounter.shuffledOptions.map((opt, idx) => {
                        const letter = ['A', 'B', 'C'][idx] ?? '•';
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={!canInteract}
                            onClick={() => handleSelectOption(opt.id, opt.isCorrect)}
                            className="rounded-sm border-2 border-sky-500/70 bg-indigo-950/80 px-3 py-2 text-left font-mono text-xs font-bold text-sky-100 hover:border-amber-400 hover:bg-indigo-900/90 transition disabled:opacity-50"
                          >
                            <span className="mr-2 inline-block border border-sky-400/60 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                              {letter}
                            </span>
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <button
                        type="button"
                        disabled={!canInteract}
                        onClick={() => handleQuickTapConditional(true)}
                        className="flex items-center justify-between gap-2 rounded-sm border-2 border-amber-400/80 bg-amber-950/55 px-3.5 py-2.5 text-left transition hover:bg-amber-900/70 disabled:opacity-50"
                      >
                        <div className="flex items-center gap-2">
                          <DoorOpen size={16} className="shrink-0 text-amber-300" />
                          <div>
                            <div className="font-mono text-xs font-black text-amber-200">
                              TRUE · Golden Lever
                            </div>
                            <div className="text-[11px] text-amber-100/80">
                              Condition is true — Open Portcullis
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-[10px] font-bold text-emerald-300">
                          if (true)
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={!canInteract}
                        onClick={() => handleQuickTapConditional(false)}
                        className="flex items-center justify-between gap-2 rounded-sm border-2 border-red-500/80 bg-red-950/55 px-3.5 py-2.5 text-left transition hover:bg-red-900/70 disabled:opacity-50"
                      >
                        <div className="flex items-center gap-2">
                          <ArrowDownToLine size={16} className="shrink-0 text-red-300" />
                          <div>
                            <div className="font-mono text-xs font-black text-red-200">
                              FALSE · Red Lever
                            </div>
                            <div className="text-[11px] text-red-100/80">
                              Condition is false — Trigger Trapdoor
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-[10px] font-bold text-red-300">
                          else
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Optional Direct C++ Terminal + Quick-Insert Chips */}
                <div className="space-y-2">
                  {commentTip && (
                    <p className="font-mono text-[11px] text-sky-300/90">{commentTip}</p>
                  )}
                  <textarea
                    value={codingInput}
                    onChange={(e) => setCodingInput(e.target.value)}
                    disabled={answerResolved}
                    rows={2}
                    spellCheck={false}
                    placeholder="Or type your C++ if / else / switch statement directly..."
                    className="w-full rounded-sm border-2 border-slate-700 bg-[#040812] p-2.5 font-mono text-xs text-emerald-200 focus:border-amber-400 focus:outline-none disabled:opacity-60"
                  />
                  {!answerResolved && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="mr-1 text-[10px] font-bold uppercase text-slate-400">
                          Quick Insert:
                        </span>
                        {CPP_QUICK_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            disabled={!canInteract}
                            onClick={() => handleAppendChip(chip)}
                            className="border border-slate-700 bg-[#0d1628] px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 hover:border-amber-400 hover:text-amber-200 disabled:opacity-40"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={!canInteract || !codingInput.trim()}
                        onClick={handleSubmitCoding}
                        className="inline-flex items-center gap-2 rounded-sm border border-amber-400 bg-amber-400 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition disabled:opacity-50"
                      >
                        {currentEncounter.isBoss ? (
                          <>
                            <Wand2 size={14} /> Cast Arcane Blast
                          </>
                        ) : (
                          <>
                            <Sparkles size={14} /> Run C++ Logic
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Feedback + Synchronized Next Button (enabled ONLY after full visual resolution completes!) */}
            {answerResolved && (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-sm border-2 px-4 py-3 ${
                  lastWasCorrect
                    ? 'border-emerald-500/80 bg-emerald-950/75 text-emerald-100'
                    : 'border-red-500/80 bg-red-950/75 text-red-100'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5 text-xs sm:text-sm leading-relaxed">
                  {lastWasCorrect ? (
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle size={16} className="mt-0.5 shrink-0 text-red-400" />
                  )}
                  <span className="whitespace-normal break-words">{feedbackText}</span>
                </div>

                {shields > 0 && lastWasCorrect ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-300">
                    <Sparkles size={13} className="animate-pulse" />
                    {currentIdx + 1 >= encounters.length
                      ? 'Claiming Logic Gate Gem...'
                      : 'Next traveler approaching...'}
                  </span>
                ) : shields > 0 ? (
                  <button
                    type="button"
                    disabled={!resolutionComplete}
                    onClick={handleNextEncounter}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition disabled:cursor-wait disabled:opacity-50"
                  >
                    <span>
                      {!resolutionComplete
                        ? 'Resolving...'
                        : currentIdx + 1 >= encounters.length
                          ? 'Claim Logic Gate Gem'
                          : 'I Understand — Continue'}
                    </span>
                    <ArrowRight size={14} />
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
