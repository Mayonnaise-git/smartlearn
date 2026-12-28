'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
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
  ScrollText,
  Lightbulb,
  BookOpen,
  X,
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
  getConceptHintTip,
  getLogicTraceSummary,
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
  LogicGateVictoryCelebrationStage,
  LogicGateVictoryCutscene,
} from '@/components/game/LogicGateKeepCutscenes';

export interface LogicGateShiftMeta {
  tier: GameDifficultyTier;
  missedConcepts: string[];
  impostorsUnmasked: number;
  alliesAdmitted: number;
  bestStreak: number;
  bossVanquished: boolean;
  accuracy: number;
}

interface LogicGateKeepGameProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  characterReady: boolean;
  isAlreadyPurified?: boolean;
  timerSeconds: number | null;
  onComplete: (
    correctCount: number,
    totalEncounters: number,
    meta?: LogicGateShiftMeta
  ) => Promise<void> | void;
  onFailed: (
    correctCount: number,
    totalEncounters: number,
    reason: 'hearts' | 'timeout' | 'anticheat',
    meta?: LogicGateShiftMeta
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
  // Correct Final Boss (2-Hit Arcane Staff Finale)
  | 'boss_hit1'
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
  const activeSettingId: LogicGateSettingId = isAlreadyPurified ? 'eden' : settingIdForTier(tier);
  const activeSetting = LOGIC_GATE_SETTINGS[activeSettingId];
  const anchors = activeSetting.anchors;

  // Randomized run encounters
  const [encounters, setEncounters] = useState<GeneratedGateEncounter[]>(() =>
    generateLogicGateKeepRun(tier)
  );
  const [phase, setPhase] = useState<GamePhase>('intro');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [shields, setShields] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [alliesAdmitted, setAlliesAdmitted] = useState(0);
  const [impostorsUnmasked, setImpostorsUnmasked] = useState(0);
  const [missedConcepts, setMissedConcepts] = useState<string[]>([]);
  const [failReason, setFailReason] = useState<'hearts' | 'timeout' | 'anticheat'>('hearts');

  // 2-Hit Final Boss state + Entrance dramatic flare + Hint Scrolls + Gatekeeper Decree Drawer
  const [bossPhase, setBossPhase] = useState<1 | 2>(1);
  const [bossEntranceFlash, setBossEntranceFlash] = useState(false);
  const [hintsLeft, setHintsLeft] = useState(2);
  const [hintActive, setHintActive] = useState(false);
  const [showDecree, setShowDecree] = useState(false);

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

  // Active question/mode/options (switches seamlessly to Phase 2 on the 2-Hit Final Boss!)
  const activeQuestion =
    currentEncounter?.isBoss && bossPhase === 2 && currentEncounter.bossPhase2Question
      ? currentEncounter.bossPhase2Question
      : currentEncounter?.question;
  const activeMode =
    currentEncounter?.isBoss && bossPhase === 2 && currentEncounter.bossPhase2Mode
      ? currentEncounter.bossPhase2Mode
      : currentEncounter?.mode;
  const activeOptions =
    currentEncounter?.isBoss && bossPhase === 2 && currentEncounter.bossPhase2Options
      ? currentEncounter.bossPhase2Options
      : currentEncounter?.shuffledOptions;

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
    setBossPhase(1);
    setHintActive(false);
    setMachineState('spawning');

    const { editableCode } = splitStarterCode(currentEncounter.question.codingChallenge.starterCode);
    setCodingInput(editableCode);

    if (currentEncounter.isBoss) {
      pixelSfx.playBossWarning();
      setBossEntranceFlash(true);
      schedule(() => setBossEntranceFlash(false), 850);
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

      const q = activeQuestion;

      if (isCorrect) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));

        if (currentEncounter.isBoss && bossPhase === 1 && currentEncounter.bossPhase2Question) {
          // 2-HIT FINAL BOSS PHASE 1: Crack the boss barrier with a staff spark, then load Phase 2!
          setFeedbackText(
            'Barrier cracked! One more C++ logic solve to unleash the full Arcane Logic Staff Blast!'
          );
          setMachineState('boss_hit1');
          pixelSfx.playStaffBarrierCrack();
          triggerShake();

          schedule(() => {
            const p2 = currentEncounter.bossPhase2Question!;
            const { editableCode } = splitStarterCode(p2.codingChallenge.starterCode);
            setBossPhase(2);
            setCodingInput(editableCode);
            setSelectedOptionId(null);
            setAnswerResolved(false);
            setResolutionComplete(false);
            setLastWasCorrect(null);
            setFeedbackText('');
            setHintActive(false);
            resolvingRef.current = false;
            setMachineState('inspecting');
          }, 1100);
          return;
        }

        const nextCorrect = correctCount + 1;
        setCorrectCount(nextCorrect);
        setFeedbackText(customFeedback || q.explanation);

        const nextAllies = currentEncounter.kind === 'ally' ? alliesAdmitted + 1 : alliesAdmitted;
        const nextImpostors =
          currentEncounter.kind === 'spy' ? impostorsUnmasked + 1 : impostorsUnmasked;
        if (currentEncounter.kind === 'ally') setAlliesAdmitted(nextAllies);
        if (currentEncounter.kind === 'spy') setImpostorsUnmasked(nextImpostors);

        const shiftMeta: LogicGateShiftMeta = {
          tier,
          missedConcepts,
          impostorsUnmasked: nextImpostors,
          alliesAdmitted: nextAllies,
          bestStreak: Math.max(bestStreak, nextStreak),
          bossVanquished: currentEncounter.isBoss,
          accuracy:
            encounters.length > 0 ? Math.round((nextCorrect / encounters.length) * 100) : 100,
        };

        if (currentEncounter.isBoss) {
          // FINAL BOSS HIT 2: Full Arcane Logic Staff Blast -> Victory Cutscene!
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
          }, 1250);

          schedule(() => {
            setPhase('victory_cutscene');
            void onComplete(nextCorrect, encounters.length, shiftMeta);
          }, 1850);
        } else if (currentEncounter.kind === 'ally') {
          // TRUE -> Golden Lever -> Gears & Portcullis open -> Ally walks through -> Portcullis closes -> Auto-advance!
          setMachineState('ally_lever');
          setPortcullisOpen(true);
          pixelSfx.playLeverClunk();
          pixelSfx.playPortcullisGrind();

          schedule(() => {
            setMachineState('ally_walking_in');
            pixelSfx.playNpcHelp();
          }, 340);

          schedule(() => {
            setPortcullisOpen(false);
            pixelSfx.playPortcullisGrind();
            setMachineState('ally_done');
          }, 1220);

          schedule(() => {
            setResolutionComplete(true);
            if (currentIdx + 1 >= encounters.length) {
              setPhase('victory_cutscene');
              void onComplete(nextCorrect, encounters.length, shiftMeta);
            } else {
              setCurrentIdx((idx) => idx + 1);
            }
          }, 1520);
        } else {
          // FALSE -> Red Lever -> Gears & Trapdoor open -> Spy unmasks & falls -> Splash -> Trapdoor closes -> Auto-advance!
          setMachineState('spy_lever');
          setTrapdoorOpen(true);
          pixelSfx.playLeverClunk();
          pixelSfx.playTrapdoorSnap();

          schedule(() => {
            setMachineState('spy_falling');
          }, 240);

          schedule(() => {
            setSplashKey((k) => k + 1);
            setShowPitSplash(true);
            pixelSfx.playMoatSplash();
          }, 500);

          schedule(() => {
            setShowPitSplash(false);
            setTrapdoorOpen(false);
            setMachineState('spy_done');
            setResolutionComplete(true);
          }, 1180);

          schedule(() => {
            if (currentIdx + 1 >= encounters.length) {
              setPhase('victory_cutscene');
              void onComplete(nextCorrect, encounters.length, shiftMeta);
            } else {
              setCurrentIdx((idx) => idx + 1);
            }
          }, 1420);
        }
      } else {
        // INCORRECT DECISION
        const nextShields = Math.max(0, shields - 1);
        setStreak(0);
        const nextMissed = missedConcepts.includes(q.concept)
          ? missedConcepts
          : [...missedConcepts, q.concept];
        setMissedConcepts(nextMissed);

        const failMeta: LogicGateShiftMeta = {
          tier,
          missedConcepts: nextMissed,
          impostorsUnmasked,
          alliesAdmitted,
          bestStreak,
          bossVanquished: false,
          accuracy:
            encounters.length > 0 ? Math.round((correctCount / encounters.length) * 100) : 0,
        };

        if (currentEncounter.kind === 'ally') {
          // Mistakenly dropped an innocent ally into the trapdoor
          setFeedbackText(
            customFeedback ||
              `Wrong decision! You mistakenly dropped ${currentEncounter.traveler.name} into the moat trapdoor. ${q.explanation}`
          );
          setMachineState('wrong_ally_lever');
          setTrapdoorOpen(true);
          pixelSfx.playLeverClunk();
          pixelSfx.playTrapdoorSnap();
          pixelSfx.playNpcFail();

          schedule(() => {
            setMachineState('wrong_ally_falling');
          }, 260);

          schedule(() => {
            setSplashKey((k) => k + 1);
            setShowPitSplash(true);
            pixelSfx.playMoatSplash();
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
                void onFailed(correctCount, encounters.length, 'hearts', failMeta);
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
          pixelSfx.playLeverClunk();
          pixelSfx.playPortcullisGrind();
          pixelSfx.playShieldBreak();

          schedule(() => {
            setMachineState('wrong_monster_entering');
          }, 480);

          schedule(() => {
            setPortcullisOpen(false);
            pixelSfx.playPortcullisGrind();
            setMachineState('wrong_monster_closing');
            setShields(nextShields);
          }, 1600);

          schedule(() => {
            setMachineState('wrong_monster_done');
            if (nextShields <= 0) {
              setFailReason('hearts');
              setPhase('defeat_cutscene');
              void onFailed(correctCount, encounters.length, 'hearts', failMeta);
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
      activeQuestion,
      bossPhase,
      machineState,
      correctCount,
      currentIdx,
      shields,
      streak,
      bestStreak,
      alliesAdmitted,
      impostorsUnmasked,
      missedConcepts,
      tier,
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

  const handleSubmitCoding = () => {
    if (answerResolved || machineState !== 'inspecting' || !activeQuestion) return;
    const result = evaluateLogicCodingAnswer(activeQuestion, codingInput);
    handleResolveOutcome(
      result.passed,
      `${result.feedback} ${activeQuestion.explanation}`
    );
  };

  const handleUseHint = () => {
    if (answerResolved || machineState !== 'inspecting') return;
    setHintActive((prev) => {
      if (!prev) {
        pixelSfx.playHintScroll();
        if (activeMode === 'coding' && activeQuestion?.codingChallenge?.sampleSolution) {
          setCodingInput(activeQuestion.codingChallenge.sampleSolution.trim());
        }
      }
      return !prev;
    });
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
    setBestStreak(0);
    setAlliesAdmitted(0);
    setImpostorsUnmasked(0);
    setMissedConcepts([]);
    setBossPhase(1);
    setHintsLeft(2);
    setHintActive(false);
    setShowDecree(false);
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
    if (
      machineState === 'boss_hit1' ||
      machineState === 'boss_charging' ||
      machineState === 'boss_blasting'
    ) {
      return {
        leftPct: (b.centerX - 0.01) * 100,
        pose: machineState === 'boss_hit1' ? 'idle' : 'chant',
        facing: -1,
        showStaff: machineState === 'boss_hit1',
        activeLever: 'none',
      };
    }
    if (machineState === 'ally_lever' || machineState === 'ally_walking_in') {
      // Stand right beside the Golden Lever (0.464 + 0.018 = 0.482, facing left) without crossing to Red Lever!
      return {
        leftPct: (b.goldenLeverX + 0.018) * 100,
        pose: 'pull_lever',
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
        leftPct: (b.goldenLeverX + 0.018) * 100,
        pose: machineState === 'wrong_monster_entering' ? 'shocked' : 'pull_lever',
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
      // Stand right beside the Red Lever (0.536 - 0.018 = 0.518, facing right) without blocking it!
      return {
        leftPct: (b.redLeverX - 0.018) * 100,
        pose: 'pull_lever',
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
        showStaff: false,
        activeLever: 'none',
      };
    }
    return {
      leftPct: b.centerX * 100,
      pose: currentEncounter?.isBoss ? 'idle' : 'casual',
      facing: -1,
      showStaff: true,
      activeLever: 'none',
    };
  }, [machineState, currentEncounter?.isBoss, anchors.balcony]);

  // Compute Traveler / Spy / 3x Boss position, sprite, visibility, and movement paths from scene anchors!
  const travelerView = useMemo(() => {
    const br = anchors.bridge;
    const isBoss = currentEncounter?.isBoss ?? false;
    const isUnmasked =
      machineState === 'ally_lever' ||
      machineState === 'ally_walking_in' ||
      machineState === 'ally_done' ||
      machineState === 'spy_lever' ||
      machineState === 'spy_falling' ||
      machineState === 'spy_done' ||
      machineState === 'wrong_ally_lever' ||
      machineState === 'wrong_ally_falling' ||
      machineState === 'wrong_ally_done' ||
      machineState === 'wrong_monster_opening' ||
      machineState === 'wrong_monster_entering' ||
      machineState === 'wrong_monster_closing' ||
      machineState === 'wrong_monster_done';

    const isCloaked = Boolean(currentEncounter?.startsCloaked) && !isUnmasked;
    const isDisguisedNpc = Boolean(currentEncounter?.disguisedAsNpc) && !isUnmasked;

    const spriteSrc = isCloaked
      ? '/images/logic-gate-keep/spy-cloaked.webp'
      : isDisguisedNpc && currentEncounter?.disguisedAsNpc
        ? currentEncounter.disguisedAsNpc.spritePath
        : currentEncounter?.traveler.spritePath || '/images/logic-gate-keep/ally-merchant.png';

    const displayName = isCloaked
      ? 'Hooded Traveler'
      : isDisguisedNpc && currentEncounter?.disguisedAsNpc
        ? `${currentEncounter.disguisedAsNpc.name} · ${currentEncounter.disguisedAsNpc.role}`
        : `${currentEncounter?.traveler.name ?? 'Traveler'} · ${currentEncounter?.traveler.role ?? ''}`;

    const displayLine = currentEncounter?.isBoss
      ? currentEncounter.question.bossLine
      : isDisguisedNpc
        ? currentEncounter.question.allyLine
        : currentEncounter?.kind === 'ally'
          ? currentEncounter.question.allyLine
          : currentEncounter?.question.spyLine ?? '';

    const stopX = isBoss
      ? 45
      : currentEncounter?.kind === 'ally'
        ? br.npcInspectX * 100
        : br.enemyInspectX * 100;

    // Ground the towering Final Boss firmly on the wide foreground stone approach road
    const groundedBottomPct = isBoss
      ? normYToBottomPct(0.865)
      : normYToBottomPct(br.groundY);

    let leftPct: number = stopX;
    let bottomPct: number = groundedBottomPct;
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
        motionClass = isBoss ? 'lgk-boss-stomp' : 'lgk-walk-stride';
        break;
      case 'inspecting':
      case 'ally_lever':
      case 'spy_lever':
      case 'boss_hit1':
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
      isCloaked,
      isDisguisedNpc,
      displayName,
      displayLine,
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
        isPurified={isAlreadyPurified}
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

  // ── VICTORY SUMMARY (ROYAL CELEBRATION COURTYARD + DANCING AVATAR VISIBLE!) ──
  if (phase === 'victory') {
    const accuracy =
      encounters.length > 0 ? Math.round((correctCount / encounters.length) * 100) : 100;
    const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;

    return (
      <div className="flex w-full flex-col gap-3">
        <LogicGateVictoryCelebrationStage
          characterConfig={characterConfig}
          centerBanner={
            <div className="inline-flex items-center gap-2 border-2 border-amber-300 bg-[#0b1e2d]/90 px-4 py-1 text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-amber-200 shadow-lg">
              <Trophy size={15} className="text-amber-300" />
              <span>Logic Gate Keep Purified!</span>
              <Sparkles size={15} className="text-sky-300" />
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

        {/* Safe Anti-Cheat Gatekeeper Ledger (aggregate performance metrics ONLY — zero Q&A spoilers!) */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-sm border border-emerald-700/60 bg-[#081913] px-3 py-2 text-center">
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
              Allies Admitted
            </div>
            <div className="mt-0.5 font-mono text-base font-black text-emerald-200">
              {alliesAdmitted}
            </div>
          </div>
          <div className="rounded-sm border border-purple-700/60 bg-[#140a1d] px-3 py-2 text-center">
            <div className="text-[10px] font-black uppercase tracking-wider text-purple-300">
              Impostors Unmasked
            </div>
            <div className="mt-0.5 font-mono text-base font-black text-purple-100">
              {impostorsUnmasked}
            </div>
          </div>
          <div className="rounded-sm border border-orange-700/60 bg-[#1c0f08] px-3 py-2 text-center">
            <div className="text-[10px] font-black uppercase tracking-wider text-orange-300">
              Best Streak
            </div>
            <div className="mt-0.5 font-mono text-base font-black text-orange-200">
              {bestStreak}x
            </div>
          </div>
          <div className="rounded-sm border border-sky-700/60 bg-[#071524] px-3 py-2 text-center">
            <div className="text-[10px] font-black uppercase tracking-wider text-sky-300">
              Time Remaining
            </div>
            <div className="mt-0.5 font-mono text-base font-black text-sky-200">
              {formatClock(timeLeft)}
            </div>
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
            src="/images/logic-gate-keep/npc-citadel-judge.webp"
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
            : `Faulty C++ logic allowed threats inside ${activeSetting.name}, costing all 3 Lives.`}{' '}
          You cleared <strong>{correctCount}</strong> of <strong>{encounters.length}</strong>{' '}
          inspections.
        </p>
        <div className="mx-auto mt-3 grid max-w-lg grid-cols-3 gap-2">
          <div className="rounded-sm border border-red-900/70 bg-black/35 px-2.5 py-1.5">
            <div className="text-[9px] font-black uppercase tracking-wider text-red-300/80">
              Allies Admitted
            </div>
            <div className="font-mono text-sm font-black text-amber-200">{alliesAdmitted}</div>
          </div>
          <div className="rounded-sm border border-red-900/70 bg-black/35 px-2.5 py-1.5">
            <div className="text-[9px] font-black uppercase tracking-wider text-red-300/80">
              Impostors Unmasked
            </div>
            <div className="font-mono text-sm font-black text-purple-200">{impostorsUnmasked}</div>
          </div>
          <div className="rounded-sm border border-red-900/70 bg-black/35 px-2.5 py-1.5">
            <div className="text-[9px] font-black uppercase tracking-wider text-red-300/80">
              Best Streak
            </div>
            <div className="font-mono text-sm font-black text-orange-200">{bestStreak}x</div>
          </div>
        </div>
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
  const { commentTip } = splitStarterCode(activeQuestion.codingChallenge.starterCode);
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
    if (machineState === 'boss_hit1') {
      return {
        label: 'BARRIER SHATTERED · HIT 1/2!',
        cls: 'border-amber-300 bg-indigo-950/95 text-amber-200',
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
        label: 'BREACH! MONSTER ENTERED · -1 LIFE',
        cls: 'border-red-400 bg-red-950/95 text-red-200',
      };
    }
    if (machineState === 'wrong_ally_lever' || machineState === 'wrong_ally_falling') {
      return {
        label: 'WRONG CALL! ALLY DROPPED · -1 LIFE',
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
        @keyframes lgkBossStomp {
          0%, 100% {
            transform: translateY(0px) scaleY(1);
          }
          45% {
            transform: translateY(2px) scaleY(0.97) rotate(1.1deg);
          }
          80% {
            transform: translateY(0px) scaleY(1.01) rotate(-1.1deg);
          }
        }
        @keyframes lgkDangerHeartbeat {
          0%, 100% {
            opacity: 0.48;
          }
          22% {
            opacity: 0.92;
          }
          38% {
            opacity: 0.56;
          }
          54% {
            opacity: 0.96;
          }
          75% {
            opacity: 0.45;
          }
        }
        :global(.lgk-walk-stride) {
          animation: lgkWalkStride 340ms ease-in-out infinite;
        }
        :global(.lgk-boss-stomp) {
          animation: lgkBossStomp 480ms ease-in-out infinite;
        }
        :global(.lgk-idle-breathe) {
          animation: lgkIdleBreathe 1.9s ease-in-out infinite;
        }
      `}</style>

      {/* ── TOP HUD BAR (COMPACT, FITS FULL GAME ON ONE SCREEN) ── */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-sm border-2 ${activeSetting.hudBorderClass} ${activeSetting.hudBgClass} px-3.5 py-1.5 shadow-[0_3px_0_#050811]`}
      >
        <div className="flex items-center gap-3">
          {/* Player Lives (Hearts) */}
          <div className="flex items-center gap-1" title="Lives">
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                size={18}
                className={
                  i < shields
                    ? `fill-red-500 text-red-300 drop-shadow-[0_0_6px_rgba(239,68,68,0.8)] ${
                        shields === 1 ? 'animate-pulse' : ''
                      }`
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

          {shields === 1 && (
            <span className="inline-flex animate-pulse items-center gap-1 rounded-sm border border-red-500 bg-red-950/90 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-red-200">
              <AlertTriangle size={11} className="text-red-400" /> Last Life · Judge Watching
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setShowDecree((v) => !v);
              pixelSfx.playPageTurn();
            }}
            className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-[11px] font-black uppercase tracking-wider transition ${
              showDecree
                ? 'border-amber-400 bg-amber-400 text-amber-950'
                : 'border-sky-600/70 bg-sky-950/70 text-sky-200 hover:border-amber-400 hover:text-amber-200'
            }`}
            title="Open C++ Gate Decree Quick Reference"
          >
            <BookOpen size={12} /> Decree
          </button>
          <button
            type="button"
            disabled={!canInteract}
            onClick={handleUseHint}
            className="inline-flex items-center gap-1 rounded-sm border border-amber-500/70 bg-amber-950/70 px-2 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition disabled:cursor-not-allowed disabled:opacity-45"
            title="Toggle Logic Gate Hint"
          >
            <Lightbulb size={12} /> {hintActive ? 'Hide Hint' : 'Hint'}
          </button>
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
            shields === 1
              ? 'border-b-2 border-red-500 border-x-0 border-t-0'
              : currentEncounter.isBoss
                ? 'border-b-2 border-red-500 border-x-0 border-t-0'
                : 'border-b-2 border-slate-700 border-x-0 border-t-0'
          }
          balconyLayer={(metrics) => {
            const isPulling = balconyHero.pose === 'pull_lever';
            return (
            <div
              className="absolute transition-all duration-300 ease-out"
              style={{
                left: `${balconyHero.leftPct}%`,
                bottom: `${normYToBottomPct(metrics.anchors.balcony.floorY).toFixed(2)}%`,
                transform: isPulling
                  ? `translateX(-50%) translateY(4px) rotate(${balconyHero.facing === -1 ? -6 : 6}deg)`
                  : 'translateX(-50%)',
                transformOrigin: 'bottom center',
              }}
            >
              <div
                className="relative"
                style={{
                  filter:
                    streak >= 3
                      ? 'drop-shadow(0 0 10px rgba(56,189,248,0.85)) drop-shadow(0 0 18px rgba(251,191,36,0.55))'
                      : undefined,
                }}
              >
                <BattlePixelHero
                  config={characterConfig}
                  pose={balconyHero.pose}
                  facing={balconyHero.facing}
                  scale={metrics.heroScaleForNormHeight(metrics.anchors.balcony.avatarHeightNorm)}
                  hasSword={false}
                  hasStaff={balconyHero.showStaff}
                  damageLevel={shields === 1 ? 3 : 0}
                />
              </div>
            </div>
            );
          }}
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
                {/* Floating Parchment Variable Badge above Traveler while inspecting (neutral seal — never spoils!) */}
                {machineState === 'inspecting' && (
                  <div className="pointer-events-none absolute -top-11 left-1/2 z-30 w-max -translate-x-1/2 whitespace-nowrap rounded-sm border border-amber-400/90 bg-[#140f08]/95 px-3 py-1 shadow-lg">
                    <div className="flex items-center gap-1.5">
                      <img
                        src={
                          currentEncounter.isBoss
                            ? '/images/logic-gate-keep/icon-forged-pass.png'
                            : '/images/logic-gate-keep/icon-checkmark-seal.png'
                        }
                        alt="Traveler Ledger Seal"
                        className={`h-4 w-4 shrink-0 object-contain ${
                          currentEncounter.isBoss ? '' : 'grayscale brightness-125 sepia'
                        }`}
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <span className="shrink-0 font-mono text-[11px] font-bold text-amber-100">
                        {activeQuestion.travelerVars
                          .map((v) => `${v.key} = ${v.value}`)
                          .join(' · ')}
                      </span>
                    </div>
                  </div>
                )}

                {/* Spy unmasking callout on trapdoor drop OR wrong-answer castle breach */}
                {(machineState === 'spy_lever' || machineState === 'spy_falling') && (
                  <div className="pointer-events-none absolute -top-7 left-1/2 w-max -translate-x-1/2 whitespace-nowrap rounded-sm bg-red-600 px-2 py-0.5 text-[10px] font-black text-white shadow">
                    {currentEncounter.disguisedAsNpc ? '!! IMPOSTOR UNMASKED!' : '!! UNMASKED!'}
                  </div>
                )}
                {(machineState === 'wrong_monster_opening' ||
                  machineState === 'wrong_monster_entering') && (
                  <div className="pointer-events-none absolute -top-7 left-1/2 w-max -translate-x-1/2 whitespace-nowrap rounded-sm border border-red-300 bg-red-800 px-2 py-0.5 text-[10px] font-black text-white shadow">
                    BREACHING GATE!
                  </div>
                )}

                {/* Grounded contact shadow so normal travelers & 3x Bosses never look like they float */}
                <div
                  className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full"
                  style={{
                    width: travelerView.isBoss ? '78%' : '68%',
                    height: travelerView.isBoss ? '12px' : '7px',
                    background:
                      'radial-gradient(ellipse at center, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.32) 55%, transparent 100%)',
                  }}
                />

                <img
                  src={travelerView.spriteSrc}
                  alt={currentEncounter.traveler.name}
                  className={`relative z-10 h-full w-auto max-w-none object-contain object-bottom ${travelerView.motionClass}`}
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
            ) : null
          }
          vfxLayer={(metrics) => (
            <>
              {/* 1-Shield Critical Danger Heartbeat Crimson Vignette (unmistakable last-life warning!) */}
              {shields === 1 && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(185,28,28,0.08) 38%, rgba(220,38,38,0.46) 80%, rgba(127,29,29,0.78) 100%)',
                    boxShadow: 'inset 0 0 65px rgba(239,68,68,0.85), inset 0 0 18px rgba(254,202,202,0.45)',
                    animation: 'lgkDangerHeartbeat 1.35s ease-in-out infinite',
                  }}
                />
              )}

              {/* Dramatic Boss Entrance Crimson Flare */}
              {bossEntranceFlash && (
                <div className="pointer-events-none absolute inset-0 animate-pulse bg-red-600/25" />
              )}

              {/* Phase 1 Boss Barrier Crack Spark */}
              {machineState === 'boss_hit1' && (
                <div
                  className="pointer-events-none absolute"
                  style={{
                    left: '45%',
                    bottom: `${normYToBottomPct(0.75).toFixed(2)}%`,
                    width: '10%',
                    transform: 'translateX(-50%)',
                  }}
                >
                  <img
                    src="/images/logic-gate-keep/vfx-impact-smash.png"
                    alt="Barrier Cracked"
                    className="h-auto w-full animate-ping"
                    style={{
                      imageRendering: 'pixelated',
                      filter: 'hue-rotate(175deg) brightness(1.3)',
                    }}
                  />
                </div>
              )}

              {/* Arcane Logic Staff Diagonal Beam Blast (Hit 2 Boss Finale!) */}
              {machineState === 'boss_blasting' && (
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
                      x2={45}
                      y2={64}
                      stroke="url(#staffBeamGrad)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      opacity="0.82"
                    />
                    <line
                      x1={metrics.anchors.balcony.centerX * 100}
                      y1={(metrics.anchors.balcony.floorY - 0.12) * 100}
                      x2={45}
                      y2={64}
                      stroke="#ffffff"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div
                    className="pointer-events-none absolute"
                    style={{
                      left: '45%',
                      bottom: `${normYToBottomPct(0.76).toFixed(2)}%`,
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
              )}
            </>
          )}
          overlayLayer={(metrics) => (
            <>
              {/* In-Stage Traveler Dialogue Overlay (top-left open sky, never obstructs center gate/bridge!) */}
              <div className="pointer-events-none absolute left-2.5 top-2.5 max-w-[33%] rounded-sm border border-slate-600/80 bg-[#070d18]/85 px-2.5 py-1.5 shadow-lg backdrop-blur-[2px]">
                <div
                  className={`text-[10px] font-black uppercase tracking-wider leading-tight ${
                    currentEncounter.isBoss
                      ? 'text-red-400'
                      : travelerView.isCloaked
                        ? 'text-purple-300'
                        : 'text-amber-300'
                  }`}
                >
                  {travelerView.displayName}
                </div>
                <p className="mt-0.5 whitespace-normal break-words text-[11px] italic leading-snug text-amber-100/95">
                  &ldquo;{travelerView.displayLine}&rdquo;
                </p>
              </div>

              {/* In-Stage CLO Concept Tag (top-right open sky) */}
              <div className="pointer-events-none absolute right-2.5 top-2.5 max-w-[28%] rounded-sm border border-sky-600/75 bg-[#071526]/88 px-2.5 py-1 text-right text-[10px] font-bold text-sky-200 shadow-lg backdrop-blur-[2px]">
                {activeQuestion.cloCode} · {activeQuestion.concept}
              </div>

              {/* Final Boss Warning Banner with 2-Hit Phase Bar */}
              {currentEncounter.isBoss && (
                <div className="pointer-events-none absolute inset-x-0 top-2.5 flex justify-center px-3">
                  <div className="inline-flex items-center gap-1.5 rounded-sm border-2 border-red-500 bg-[#2a060b]/95 px-3 py-0.5 text-[10px] sm:text-xs font-black uppercase tracking-[0.14em] text-red-200 shadow-lg">
                    <AlertTriangle size={12} className="animate-pulse text-amber-300" />
                    <span>
                      FINAL BOSS: {currentEncounter.traveler.name} · PHASE {bossPhase}/2
                    </span>
                    <Wand2 size={12} className="text-sky-300" />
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

        {/* ── COLLAPSIBLE GATEKEEPER'S C++ DECREE QUICK-REFERENCE SCROLL ── */}
        {showDecree && (
          <div className="border-b border-slate-700 bg-[#07111f] px-3 py-2 text-[11px] text-slate-200">
            <div className="flex items-center justify-between gap-2 pb-1.5">
              <div className="flex items-center gap-1.5 font-black uppercase tracking-wider text-amber-300">
                <ScrollText size={13} /> Gatekeeper&apos;s C++ Control-Structures Decree (CP1-CLO2)
              </div>
              <button
                type="button"
                onClick={() => setShowDecree(false)}
                className="rounded-sm border border-slate-700 bg-slate-900 p-0.5 text-slate-400 hover:text-white"
              >
                <X size={12} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1.5 font-mono text-[10px] sm:grid-cols-3">
              <div className="rounded-sm border border-slate-800 bg-[#040914] p-2">
                <div className="font-bold text-sky-300">Logical Gates</div>
                <div><span className="text-amber-300">&amp;&amp;</span> (AND): both must be true</div>
                <div><span className="text-amber-300">||</span> (OR): at least one true</div>
                <div><span className="text-amber-300">!</span> (NOT): flips true ↔ false</div>
              </div>
              <div className="rounded-sm border border-slate-800 bg-[#040914] p-2">
                <div className="font-bold text-sky-300">Relational Gates</div>
                <div><span className="text-amber-300">== / !=</span> equal / not equal</div>
                <div><span className="text-amber-300">&lt; / &gt;</span> strictly less / greater</div>
                <div><span className="text-amber-300">&lt;= / &gt;=</span> includes equality</div>
              </div>
              <div className="rounded-sm border border-slate-800 bg-[#040914] p-2">
                <div className="font-bold text-sky-300">Branching Rules</div>
                <div><span className="text-amber-300">if / else if</span>: first match only</div>
                <div><span className="text-amber-300">switch</span>: use <span className="text-emerald-300">break;</span> to stop fall-through</div>
                <div><span className="text-amber-300">&amp;&amp;</span> runs before <span className="text-amber-300">||</span></div>
              </div>
            </div>
          </div>
        )}

        {/* ── COMPACT SIDE-BY-SIDE C++ CONTROL TERMINAL (ZERO SCROLLING, STAGE ALWAYS VISIBLE!) ── */}
        <div className="p-2.5 sm:p-3">
          <div className="space-y-2 rounded-sm border border-slate-700/80 bg-[#060b14] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-black uppercase tracking-wider text-amber-300">
                <Code2 size={14} />
                <span>
                  {activeMode === 'coding'
                    ? 'C++ Gate Control Terminal · Live Code'
                    : 'Evaluate C++ Gate Condition'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] sm:text-[11px] font-mono text-slate-400 mr-1">
                  {currentEncounter.isBoss
                    ? `Boss Phase ${bossPhase}/2 · Arcane Staff`
                    : 'TRUE -> Golden · FALSE -> Red'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowDecree((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider transition ${
                    showDecree
                      ? 'border-amber-400 bg-amber-500 text-amber-950'
                      : 'border-amber-500/60 bg-amber-950/70 text-amber-200 hover:bg-amber-400 hover:text-amber-950'
                  }`}
                  title="Open C++ Gate Decree Quick Reference"
                >
                  <BookOpen size={11} /> Decree
                </button>
                <button
                  type="button"
                  disabled={!canInteract}
                  onClick={handleUseHint}
                  className="inline-flex items-center gap-1 rounded-sm border border-amber-500/60 bg-amber-950/70 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition disabled:cursor-not-allowed disabled:opacity-45"
                  title="Toggle Logic Gate Answer & Hint"
                >
                  <Lightbulb size={11} /> {hintActive ? 'Hide Hint' : 'Hint'}
                </button>
              </div>
            </div>

            {hintActive && !answerResolved && (
              <div className="flex items-center gap-2 rounded-sm border border-emerald-500/70 bg-emerald-950/60 px-2.5 py-1.5 text-[11px] text-emerald-100">
                <Lightbulb size={13} className="shrink-0 text-emerald-300" />
                <span className="font-mono font-black text-emerald-200">
                  ANSWER:{' '}
                  {activeMode === 'coding' && activeQuestion.codingChallenge?.sampleSolution
                    ? `(Auto-filled) ${activeQuestion.codingChallenge.sampleSolution.trim()}`
                    : activeOptions.find((o) => o.isCorrect)?.label ?? ''}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12 lg:items-stretch">
              {/* Left Column: Prompt + Code Reference (spoiler-free context in Live Coding mode!) */}
              <div className="flex flex-col gap-1.5 lg:col-span-5">
                <p className="whitespace-normal break-words text-xs sm:text-[13px] font-bold leading-snug text-slate-100">
                  {activeMode === 'coding'
                    ? activeQuestion.codingChallenge.instruction
                    : activeQuestion.prompt}
                </p>
                <pre className="flex-1 overflow-x-auto rounded-sm border border-slate-700/80 bg-[#03070f] px-3 py-2 font-mono text-[11px] sm:text-xs leading-snug text-emerald-300">
                  <code>
                    {activeMode === 'coding'
                      ? activeQuestion.codingChallenge.contextCode
                      : activeQuestion.code}
                  </code>
                </pre>
              </div>

              {/* Right Column: Student Coding Editor OR Multiple-Choice Options */}
              <div className="flex flex-col justify-between gap-2 lg:col-span-7">
                {activeMode === 'multiple_choice' ? (
                  <div className="grid grid-cols-1 gap-2 my-auto">
                    {activeOptions.map((opt, idx) => {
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
                          className={`rounded-sm border-2 px-3 py-2 text-left font-mono text-xs sm:text-[13px] font-bold transition disabled:cursor-not-allowed ${btnClass}`}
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
                  <div className="flex flex-1 flex-col justify-between gap-1.5">
                    {commentTip && (
                      <p className="font-mono text-[11px] text-sky-300/90">{commentTip}</p>
                    )}
                    <textarea
                      value={codingInput}
                      onChange={(e) => setCodingInput(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && canInteract && codingInput.trim()) {
                          e.preventDefault();
                          handleSubmitCoding();
                        }
                      }}
                      disabled={answerResolved}
                      rows={3}
                      spellCheck={false}
                      placeholder="Write your C++ if / else / switch logic here... (Ctrl+Enter to run)"
                      className="min-h-[74px] flex-1 w-full rounded-sm border-2 border-slate-700 bg-[#040812] p-2.5 font-mono text-xs text-emerald-200 focus:border-amber-400 focus:outline-none disabled:opacity-60"
                    />
                    {!answerResolved && (
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="mr-0.5 text-[10px] font-bold uppercase text-slate-400">
                            Tokens:
                          </span>
                          {CPP_QUICK_CHIPS.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              disabled={!canInteract}
                              onClick={() => handleAppendChip(chip)}
                              className="border border-slate-700 bg-[#0d1628] px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300 hover:border-amber-400 hover:text-amber-200 disabled:opacity-40"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          disabled={!canInteract || !codingInput.trim()}
                          onClick={handleSubmitCoding}
                          className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition disabled:opacity-50"
                        >
                          {currentEncounter.isBoss ? (
                            <>
                              <Wand2 size={13} /> Cast Arcane Blast
                            </>
                          ) : (
                            <>
                              <Sparkles size={13} /> Run C++ Logic
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Feedback + Synchronized Next Button (enabled ONLY after full visual resolution completes!) */}
            {answerResolved && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2.5 rounded-sm border-2 px-3 py-2 ${
                  lastWasCorrect
                    ? 'border-emerald-500/80 bg-emerald-950/75 text-emerald-100'
                    : 'border-red-500/80 bg-red-950/75 text-red-100'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-2 text-xs leading-snug">
                  {lastWasCorrect ? (
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle size={15} className="mt-0.5 shrink-0 text-red-400" />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="block whitespace-normal break-words">{feedbackText}</span>
                    {!lastWasCorrect && (
                      <span className="block font-mono text-[10px] text-amber-200/90">
                        {getLogicTraceSummary(activeQuestion)}
                      </span>
                    )}
                  </div>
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
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition disabled:cursor-wait disabled:opacity-50"
                  >
                    <span>
                      {!resolutionComplete
                        ? 'Resolving...'
                        : currentIdx + 1 >= encounters.length
                          ? 'Claim Logic Gate Gem'
                          : 'I Understand — Continue'}
                    </span>
                    <ArrowRight size={13} />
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
