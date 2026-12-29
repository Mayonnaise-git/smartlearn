'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
  Shield,
  Clock,
  ShieldAlert,
  Sword,
  Code2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  LogOut,
  FastForward,
  Sparkles,
  AlertTriangle,
  Volume2,
  VolumeX,
  Music,
  Flame,
  ScrollText,
  Trophy,
  Award,
  Brain,
} from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import {
  GeneratedSyntaxEncounter,
  SYNTAX_VALLEY_MONSTERS,
  evaluateSyntaxCodingAnswer,
  generateSyntaxValleyRun,
} from '@/lib/game-engine/syntax-valley-bank';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';
import {
  CharacterConfig,
} from '@/components/character/PixelCharacter';
import {
  BattlePixelHero,
  BattleHeroPose,
} from '@/components/game/BattlePixelHero';
import {
  ENEMY_HOME_X,
  HERO_COLLISION_HALF_W,
  ENEMY_COLLISION_HALF_W,
  STAGE_LOGICAL_WIDTH,
  StagePhysicsSnapshot,
  SyntaxValleyPhysicsEngine,
} from '@/lib/game-engine/syntax-valley-physics';
import {
  AnimePixelSprite,
  NpcMood,
  PixelBanditSprite,
  PixelBossCrown,
  PixelCarriageAndCrates,
  PixelForestStageBackdrop,
  PixelNeedBadge,
  PixelSlashVfx,
  PixelSyntaxRelic,
} from './PixelBattleSprites';
import {
  DefeatGrabEatCinematic,
  IntroCutsceneStage,
  VictoryIncantationCutscene,
} from './SyntaxValleyCutscenes';
import {
  REALM_UI_TOKENS,
  RealmAspectStageShell,
  RealmCutsceneShell,
  RealmFeedbackSlot,
  RealmStageHudOverlay,
  RealmTopHudBar,
} from './RealmUiStandard';

interface SyntaxValleyGameProps {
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

type NpcScenario = 'crates' | 'supply' | 'bandits';

const NPC_SCENARIO_IDLE_LINES: Record<NpcScenario, string[]> = {
  crates: [
    'My carriage overturned! Help me load these crates by fixing this C++!',
    'Too many heavy crates spilled on the bridge—solve this to help me load them!',
  ],
  supply: [
    'Ouch! I got scraped fleeing a monster—do you have a potion? Check this C++!',
    'My lantern potion ran dry on the road… help me with this C++ line!',
  ],
  bandits: [
    'HELP!! Three bandits surrounded me! Answer right and save me!',
    'Stay back, you thieves! Adventurer, please help me escape these bandits!',
  ],
};

const NPC_SCENARIO_HELPED_LINES: Record<NpcScenario, string[]> = {
  crates: [
    'All the crates are loaded on the carriage! Thank you so much, student!',
    'My wagon is ready to roll again! Safe travels down Syntax Valley!',
  ],
  supply: [
    'That potion worked right away! You’re a lifesaver, adventurer!',
    'Thank goodness for the supplies—I can make it back to town now!',
  ],
  bandits: [
    'Whoa!! You cut down all three bandits in a blink! Thank you for saving my life!',
    'You saved me without hesitation!! Our whole village will hear of this!',
  ],
};

const NPC_FAILED_REACTIONS: Record<
  NpcScenario,
  Array<{ mood: Exclude<NpcMood, 'neutral' | 'happy' | 'scared'>; line: string }>
> = {
  crates: [
    {
      mood: 'mad',
      line: 'Ugh! You dropped the crate even harder! Did you even read the syllabus?!',
    },
    {
      mood: 'disappointed',
      line: '*sigh*... I guess I’ll haul all these crates onto the carriage myself...',
    },
  ],
  supply: [
    {
      mood: 'sad',
      line: 'Oh no... that wasn’t the right potion at all. What am I going to do now...?',
    },
    {
      mood: 'disappointed',
      line: '*sigh*... I was really hoping a PLMun student could help me out...',
    },
  ],
  bandits: [
    {
      mood: 'sad',
      line: 'HELP!! SOMEBODY PLEASE—DON’T JUST STAND THERE!!',
    },
    {
      mood: 'mad',
      line: 'ARE YOU SERIOUS?! You’re just going to ignore me with these 3 bandits?!',
    },
  ],
};

function splitStarterCode(raw: string): { commentTip: string; editableCode: string } {
  const lines = String(raw || '').split('\n');
  const tipLines: string[] = [];
  const codeLines: string[] = [];
  let collectingTips = true;
  for (const line of lines) {
    if (collectingTips && line.trim().startsWith('//')) {
      tipLines.push(line.trim());
    } else {
      collectingTips = false;
      codeLines.push(line);
    }
  }
  return {
    commentTip: tipLines.join('\n'),
    editableCode: codeLines.join('\n').trimStart(),
  };
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Slim floating pixel-art HP bar positioned cleanly right above a combatant's head */
function FloatingHeadHpBar({
  label,
  current,
  max,
  color,
  badge,
}: {
  label: string;
  current: number;
  max: number;
  color: 'emerald' | 'rose' | 'sky';
  badge?: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((current / max) * 100))) : 0;
  const fill =
    color === 'rose'
      ? 'bg-rose-500'
      : color === 'sky'
        ? 'bg-sky-400'
        : 'bg-emerald-400';

  return (
    <div className="mb-1 flex flex-col items-center">
      <div className="flex items-center gap-1 mb-0.5">
        {badge && (
          <span className="border border-amber-400/70 bg-black/85 px-1 text-[7px] font-black uppercase text-amber-300">
            {badge}
          </span>
        )}
        <span className="text-[9px] font-black uppercase tracking-wide text-white drop-shadow-[0_1px_1px_#000]">
          {label}
        </span>
      </div>
      <div className="relative h-3.5 w-24 sm:w-28 border-2 border-[#0d0a12] bg-[#1a1620] shadow-[0_2px_0_#000]">
        <div className={`h-full transition-all duration-300 ${fill}`} style={{ width: `${pct}%` }} />
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-[8px] font-black text-white drop-shadow-[0_1px_1px_#000]">
          {current}/{max}
        </span>
      </div>
    </div>
  );
}

export function SyntaxValleyGame({
  tier,
  characterConfig,
  characterReady,
  isAlreadyPurified = false,
  timerSeconds,
  onComplete,
  onFailed,
  onExit,
}: SyntaxValleyGameProps) {
  const monsterMeta = SYNTAX_VALLEY_MONSTERS[tier];
  const baseMonsterHp = tier === 'easy' ? 100 : tier === 'intermediate' ? 250 : 500;
  const monsterLv = tier === 'easy' ? 'LV.2' : tier === 'intermediate' ? 'LV.6' : 'BOSS LV.10';

  const [encounters, setEncounters] = useState<GeneratedSyntaxEncounter[]>(() =>
    generateSyntaxValleyRun(tier)
  );
  const [cutsceneStep, setCutsceneStep] = useState<0 | 1 | 2 | 3>(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  // 4 survival units = 3 Shields (4->3->2->1) + 1 Final Survival Life (1->0)!
  const [survivalUnits, setSurvivalUnits] = useState(4);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [bgmMuted, setBgmMuted] = useState(false);
  const [heroBark, setHeroBark] = useState<string | null>(null);
  const [hintsLeft, setHintsLeft] = useState(2);
  const [activeHintText, setActiveHintText] = useState<string | null>(null);
  const [eliminatedOptionId, setEliminatedOptionId] = useState<string | null>(null);
  const [bossWarningVisible, setBossWarningVisible] = useState(false);
  const [critShake, setCritShake] = useState(false);
  const [missedItems, setMissedItems] = useState<
    Array<{ concept: string; cloCode: string; explanation: string; sampleSolution?: string }>
  >([]);
  const [victoryCutscenePhase, setVictoryCutscenePhase] = useState<
    'none' | 'incantation' | 'purified' | 'victory_overlay'
  >('none');
  const [victoryBackdropPurified, setVictoryBackdropPurified] = useState(false);
  const victoryFinalScoreRef = useRef(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(timerSeconds);

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [studentCode, setStudentCode] = useState('');
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    explanation: string;
    sampleSolution?: string;
  } | null>(null);

  const [heroPose, setHeroPose] = useState<BattleHeroPose>('idle');
  const [heroEngaged, setHeroEngaged] = useState(false); // Moves hero face-to-face right in front of monster / NPC!
  const [heroWalkingOff, setHeroWalkingOff] = useState(false); // Auto walk-away right after winning/helping!
  const [heroJumpArc, setHeroJumpArc] = useState(false);
  const [scenePhase, setScenePhase] = useState<'entering' | 'active' | 'exiting'>('active');
  const [banditSwordDrawn, setBanditSwordDrawn] = useState(false);
  const [banditsSlain, setBanditsSlain] = useState(false);
  const [cratesLoaded, setCratesLoaded] = useState(false);
  const [defeatCutscenePhase, setDefeatCutscenePhase] = useState<
    'none' | 'abomination_enter' | 'flee' | 'grab' | 'bite' | 'swallow' | 'eaten_overlay'
  >('none');
  const [heroEaten, setHeroEaten] = useState(false);
  const [monsterEngaged, setMonsterEngaged] = useState(false); // Moves monster face-to-face with player on counterattack!
  const [monsterActionAnim, setMonsterActionAnim] = useState<
    'none' | 'slime_hops' | 'troll_crazy' | 'wraith_vanish' | 'wraith_scare'
  >('none');
  const [npcMood, setNpcMood] = useState<NpcMood>('neutral');
  const [npcBubbleText, setNpcBubbleText] = useState<string | null>(null);
  const [attackMotion, setAttackMotion] = useState<'none' | 'swing' | 'jump_attack' | 'quick_slice' | 'hurt' | 'shocked'>('none');
  const [vfxType, setVfxType] = useState<
    'none' | 'attack' | 'heal' | 'give_item' | 'pick_up' | 'hurt' | 'monster_claw' | 'monster_slam' | 'monster_blitz'
  >('none');
  const [floatingText, setFloatingText] = useState<{ text: string; color: string; id: number } | null>(null);
  const [heroFloatingText, setHeroFloatingText] = useState<{ text: string; color: string; id: number } | null>(null);
  const [hitFlash, setHitFlash] = useState(false);
  const [enemyDefeated, setEnemyDefeated] = useState(false);
  const [npcHelpedVisual, setNpcHelpedVisual] = useState(false);
  const attackCycleRef = useRef(0);
  const npcActCycleRef = useRef(0);
  const npcFailCycleRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const physicsRef = useRef<SyntaxValleyPhysicsEngine | null>(null);
  if (!physicsRef.current) {
    physicsRef.current = new SyntaxValleyPhysicsEngine();
  }
  const [phys, setPhys] = useState<StagePhysicsSnapshot>(() =>
    physicsRef.current!.snapshot()
  );

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  const clearScheduledTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      pixelSfx.stopBgm();
    };
  }, []);

  const [tabSwitches, setTabSwitches] = useState(0);
  const [antiCheatWarning, setAntiCheatWarning] = useState<string | null>(null);
  const [runEnded, setRunEnded] = useState<'none' | 'hearts' | 'timeout' | 'anticheat' | 'completed'>('none');
  const endedRef = useRef(false);

  // Delta-time 60 FPS Physics & Animation State Machine loop
  useEffect(() => {
    if (
      cutsceneStep < 3 ||
      runEnded !== 'none' ||
      defeatCutscenePhase === 'eaten_overlay' ||
      victoryCutscenePhase === 'victory_overlay'
    ) {
      return;
    }
    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const engine = physicsRef.current;
      if (engine) {
        if (defeatCutscenePhase === 'flee') {
          engine.worldScrollX += 215 * Math.min(0.05, Math.max(0.001, dt));
          engine.scrollSpeed = 215;
        }
        setPhys(engine.step(dt));
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [cutsceneStep, runEnded, defeatCutscenePhase, victoryCutscenePhase]);

  // Optional responsive bridge movement controls (ArrowLeft/Right + Shift + Space; disabled while typing C++)
  useEffect(() => {
    if (
      cutsceneStep < 3 ||
      runEnded !== 'none' ||
      defeatCutscenePhase !== 'none' ||
      victoryCutscenePhase !== 'none'
    ) {
      return;
    }
    const keys = { left: false, right: false, shift: false };
    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === 'TEXTAREA' || tag === 'INPUT' || el.isContentEditable;
    };
    const sync = () => physicsRef.current?.setInput(keys.left, keys.right, keys.shift);

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.key === 'ArrowLeft') { keys.left = true; sync(); }
      else if (e.key === 'ArrowRight') { keys.right = true; sync(); }
      else if (e.key === 'Shift') { keys.shift = true; sync(); }
      else if (e.code === 'Space') {
        e.preventDefault();
        physicsRef.current?.triggerJump();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { keys.left = false; sync(); }
      else if (e.key === 'ArrowRight') { keys.right = false; sync(); }
      else if (e.key === 'Shift') { keys.shift = false; sync(); }
    };
    const onBlur = () => {
      keys.left = false; keys.right = false; keys.shift = false; sync();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      physicsRef.current?.setInput(false, false, false);
    };
  }, [cutsceneStep, runEnded, defeatCutscenePhase, victoryCutscenePhase]);

  const currentEncounter = encounters[currentIndex] || null;
  const monsterMaxHp = currentEncounter?.isBoss ? baseMonsterHp * 2 : baseMonsterHp;
  const activeMonsterName = currentEncounter?.isBoss ? monsterMeta.bossName : monsterMeta.name;
  const isMapPurified =
    isAlreadyPurified ||
    victoryBackdropPurified ||
    victoryCutscenePhase === 'purified' ||
    victoryCutscenePhase === 'victory_overlay';

  // Derived Survival State: 3 Shields -> 1 Final Survival Life (Health Bar + Battle-Damaged Avatar!)
  const shieldsLeft = Math.max(0, survivalUnits - 1);
  const finalLifeLeft = survivalUnits > 0 ? 1 : 0;
  const isFinalSurvivalLife = survivalUnits === 1;
  const heroDamageLevel: 0 | 1 | 2 | 3 =
    survivalUnits >= 4 ? 0 : survivalUnits === 3 ? 1 : survivalUnits === 2 ? 2 : 3;

  // Dynamic 8-bit Chiptune BGM Loop (Cursed -> Boss -> Purified)
  useEffect(() => {
    if (cutsceneStep < 3 || runEnded !== 'none' || defeatCutscenePhase !== 'none') {
      pixelSfx.stopBgm();
      return;
    }
    if (isMapPurified) {
      pixelSfx.startBgm('purified');
    } else if (currentEncounter?.isBoss) {
      pixelSfx.startBgm('boss');
    } else {
      pixelSfx.startBgm('cursed');
    }
  }, [cutsceneStep, runEnded, defeatCutscenePhase, isMapPurified, currentEncounter?.isBoss]);

  const currentNpcScenario: NpcScenario = useMemo(() => {
    const scenarios: NpcScenario[] = ['crates', 'supply', 'bandits'];
    // Count how many NPC encounters appeared up to currentIndex so all 3 rotate evenly!
    let npcOrder = 0;
    for (let i = 0; i < currentIndex; i++) {
      if (encounters[i]?.kind === 'npc') npcOrder += 1;
    }
    return scenarios[npcOrder % scenarios.length];
  }, [encounters, currentIndex]);

  const codingStarterParts = useMemo(() => {
    if (currentEncounter?.mode !== 'coding') {
      return { commentTip: '', editableCode: '' };
    }
    return splitStarterCode(currentEncounter.question.codingChallenge.starterCode);
  }, [currentEncounter]);

  useEffect(() => {
    if (currentEncounter?.mode === 'coding') {
      setStudentCode(splitStarterCode(currentEncounter.question.codingChallenge.starterCode).editableCode);
    } else {
      setStudentCode('');
    }
    setSelectedOptionId(null);
    setFeedback(null);
    setHitFlash(false);
    setEnemyDefeated(false);
    setNpcHelpedVisual(false);
    setVfxType('none');
    setFloatingText(null);
    setHeroFloatingText(null);
    setHeroEngaged(false);
    setHeroWalkingOff(false);
    setHeroJumpArc(false);
    setBanditSwordDrawn(false);
    setBanditsSlain(false);
    setCratesLoaded(false);
    setMonsterEngaged(false);
    setMonsterActionAnim('none');
    setNpcMood('neutral');
    setNpcBubbleText(null);
    setAttackMotion('none');
    setActiveHintText(null);
    setEliminatedOptionId(null);
    setHeroPose(currentEncounter?.kind === 'npc' ? 'casual' : 'idle');
    physicsRef.current?.resetForEncounter(
      currentEncounter?.kind === 'npc',
      currentIndex > 0,
      monsterMaxHp
    );

    // Trigger Boss Warning banner & siren when reaching the Final Stage Boss!
    if (cutsceneStep >= 3 && currentEncounter?.isBoss) {
      setBossWarningVisible(true);
      pixelSfx.playBossWarning();
      const id = window.setTimeout(() => setBossWarningVisible(false), 2300);
      return () => window.clearTimeout(id);
    }
  }, [currentIndex, currentEncounter, cutsceneStep]);

  // Cutscene smooth auto-advance (gives Scene 1 enough time for full physical sword pickup!)
  useEffect(() => {
    if (cutsceneStep >= 3) return;
    const delayMs = cutsceneStep === 1 ? 4700 : 3900;
    const t = window.setTimeout(() => {
      setCutsceneStep((prev) => (prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 3));
    }, delayMs);
    return () => window.clearTimeout(t);
  }, [cutsceneStep]);

  // Whole-Realm Countdown Timer
  useEffect(() => {
    if (
      cutsceneStep < 3 ||
      runEnded !== 'none' ||
      defeatCutscenePhase !== 'none' ||
      victoryCutscenePhase !== 'none' ||
      remainingSeconds === null
    ) {
      return;
    }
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

  // Anti-Cheat Tab-Switch Guard
  useEffect(() => {
    if (cutsceneStep < 3 || runEnded !== 'none') return;

    const handleVisibilityChange = () => {
      if (!document.hidden || endedRef.current) return;
      setTabSwitches((prevCount) => {
        const nextCount = prevCount + 1;
        setSurvivalUnits((prevUnits) => {
          const nextUnits = Math.max(0, prevUnits - 1);
          if (nextUnits === 0) {
            endedRef.current = true;
            setRunEnded('anticheat');
            setAntiCheatWarning(
              'Anti-Cheat Triggered: You switched tabs and lost your final life. This run has ended.'
            );
            void onFailed(score, encounters.length, 'anticheat');
          } else {
            setAntiCheatWarning(
              `Anti-Cheat Warning (${nextCount}): Tab switching is prohibited during Syntax Valley! (-1 Shield/Life)`
            );
          }
          return nextUnits;
        });
        return nextCount;
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [cutsceneStep, runEnded, score, encounters.length, onFailed]);

  const frameBorder = useMemo(() => {
    if (tier === 'advanced') return 'border-rose-600/80';
    if (tier === 'intermediate') return 'border-purple-500/80';
    return 'border-emerald-600/80';
  }, [tier]);

  /** Purification Victory Cutscene: Hero chants the C++ Syntax Incantation to activate the Syntax Gem, purifies the realm into Dawn, and dances! */
  const playVictoryPurificationCutscene = (finalScore: number) => {
    clearScheduledTimers();
    victoryFinalScoreRef.current = finalScore;
    setHeroEngaged(false);
    setHeroWalkingOff(false);
    setHeroJumpArc(false);
    setAttackMotion('none');
    setVfxType('none');
    setFloatingText(null);
    setHeroFloatingText(null);
    setHeroBark(null);
    setVictoryBackdropPurified(false);
    setVictoryCutscenePhase('incantation');
  };

  /** Seamless road transition: hero keeps running grounded on the bridge while 3-layer parallax scrolls into the next encounter! */
  const transitionToNextEncounter = (nextScoreValue: number) => {
    const nextIdx = currentIndex + 1;
    if (nextIdx >= encounters.length) {
      playVictoryPurificationCutscene(nextScoreValue);
      return;
    }

    const nextEnc = encounters[nextIdx];
    const nextMaxHp = nextEnc?.isBoss ? baseMonsterHp * 2 : baseMonsterHp;

    setScenePhase('exiting');
    setHeroPose('run');
    setHeroWalkingOff(true);

    physicsRef.current?.startSeamlessTransition(
      () => {
        setCurrentIndex(nextIdx);
        setScenePhase('entering');
        return {
          isNpc: nextEnc?.kind === 'npc',
          maxHp: nextMaxHp,
        };
      },
      () => {
        setHeroWalkingOff(false);
        setScenePhase('active');
        setHeroPose(nextEnc?.kind === 'npc' ? 'casual' : 'idle');
      }
    );
  };

  /** Event-Driven 6-Phase Grab & Eat Defeat Cinematic (Detection -> Pursuit -> Grab -> Lift/Pull -> Eat/Chomp -> Aftermath) */
  const playDefeatCutscene = (finalScore: number) => {
    clearScheduledTimers();
    setHeroEngaged(false);
    setMonsterEngaged(false);
    setMonsterActionAnim('none');
    setVfxType('none');
    setFloatingText(null);
    setHeroFloatingText(null);
    setHeroEaten(false);
    setDefeatCutscenePhase('abomination_enter');
    physicsRef.current?.triggerBanditsAbominationPanic();
    setHeroPose('shocked');
    setAttackMotion('shocked');
    setHeroBark(null);
    // Keep finalScore captured for completion callback via score state
    void finalScore;
  };

  const handleToggleSfx = () => {
    const next = !sfxMuted;
    pixelSfx.muted = next;
    setSfxMuted(next);
  };

  const handleToggleBgm = () => {
    const next = !bgmMuted;
    pixelSfx.bgmMuted = next;
    setBgmMuted(next);
  };

  const showTempBark = (text: string, durationMs = 1500) => {
    setHeroBark(text);
    scheduleTimer(() => setHeroBark((prev) => (prev === text ? null : prev)), durationMs);
  };

  const appendCppSnippet = (snippet: string) => {
    if (feedback) return;
    setStudentCode((prev) => {
      if (!prev) return snippet;
      const needsSpace = !prev.endsWith(' ') && !prev.endsWith('\n') && snippet !== ';';
      return `${prev}${needsSpace ? ' ' : ''}${snippet}`;
    });
  };

  const handleUseHintScroll = () => {
    if (!currentEncounter || feedback) return;
    if (activeHintText) {
      setActiveHintText(null);
      return;
    }
    pixelSfx.playHintScroll();

    if (currentEncounter.mode === 'multiple_choice') {
      const wrongOption = currentEncounter.shuffledOptions.find((o) => !o.isCorrect);
      if (wrongOption) setEliminatedOptionId(wrongOption.id);
      const correctIdx = currentEncounter.shuffledOptions.findIndex((o) => o.isCorrect);
      const correctOption = currentEncounter.shuffledOptions[correctIdx];
      const letter = ['A', 'B', 'C', 'D'][correctIdx] ?? '';
      setActiveHintText(`ANSWER: ${letter ? `${letter} (` : ''}${correctOption?.label ?? ''}${letter ? ')' : ''}`);
    } else {
      const sample = currentEncounter.question.codingChallenge.sampleSolution.trim();
      setStudentCode(sample);
      setActiveHintText(`ANSWER (Auto-filled): ${sample}`);
    }
  };

  const handleSubmitAnswer = (overrideOptionId?: string) => {
    if (!currentEncounter || feedback || runEnded !== 'none' || scenePhase !== 'active') return;

    let isCorrect = false;
    let message = '';
    let sampleSolution: string | undefined;
    let chosenNpcReaction: { mood: Exclude<NpcMood, 'neutral' | 'happy' | 'scared'>; line: string } | null = null;
    let chosenNpcHelpedLine: string | null = null;

    if (currentEncounter.mode === 'coding') {
      const result = evaluateSyntaxCodingAnswer(currentEncounter.question, studentCode);
      isCorrect = result.isCorrect;
      message = result.feedback;
      sampleSolution = currentEncounter.question.codingChallenge.sampleSolution;
    } else {
      const activeOptionId = overrideOptionId ?? selectedOptionId;
      if (!activeOptionId) return;
      const chosen = currentEncounter.shuffledOptions.find((o) => o.id === activeOptionId);
      if (!chosen) return;
      isCorrect = chosen.isCorrect;
      if (isCorrect) {
        const pool = NPC_SCENARIO_HELPED_LINES[currentNpcScenario];
        chosenNpcHelpedLine = pool[currentIndex % pool.length];
        message = `${currentEncounter.npcName}: "${chosenNpcHelpedLine}"`;
      } else {
        const pool = NPC_FAILED_REACTIONS[currentNpcScenario];
        chosenNpcReaction = pool[npcFailCycleRef.current % pool.length];
        npcFailCycleRef.current += 1;
        message = `${currentEncounter.npcName}: "${chosenNpcReaction.line}" (-1 Shield)`;
      }
    }

    const nextScore = isCorrect ? score + 1 : score;
    const nextUnits = isCorrect ? survivalUnits : Math.max(0, survivalUnits - 1);
    const enteredFinalLife = !isCorrect && nextUnits === 1;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const isCritical = isCorrect && nextStreak >= 3;

    setScore(nextScore);
    setSurvivalUnits(nextUnits);
    setStreak(nextStreak);
    if (nextStreak > maxStreak) setMaxStreak(nextStreak);

    if (enteredFinalLife) {
      scheduleTimer(() => {
        pixelSfx.playShieldBreak();
        showTempBark("My shield shattered... I can't take another hit!", 2600);
      }, 500);
    } else if (isCritical) {
      showTempBark(`${nextStreak}x Streak — Easy!`, 1200);
    } else if (isCorrect && currentEncounter.kind === 'npc' && currentNpcScenario === 'bandits') {
      showTempBark("Hold on, I've got you!", 1300);
    }

    if (!isCorrect) {
      setMissedItems((prev) => [
        ...prev,
        {
          concept: currentEncounter.question.concept,
          cloCode: currentEncounter.question.cloCode,
          explanation: currentEncounter.question.explanation,
          sampleSolution,
        },
      ]);
    }

    if (isCorrect) {
      const meleeTargetX = ENEMY_HOME_X - HERO_COLLISION_HALF_W - ENEMY_COLLISION_HALF_W - 14;
      if (currentEncounter.kind === 'monster') {
        // Cycle between Heavy Swing, Jump Slash, and Quick Slice x3 — real physics dash, parabolic jump & active-frame hit!
        const attackStyles: Array<{
          pose: 'swing' | 'jump_attack' | 'quick_slice';
          physStyle: 'SWING' | 'JUMP_ATTACK' | 'QUICK_SLICE';
          label: string;
        }> = [
          { pose: 'swing', physStyle: 'SWING', label: isCritical ? `CRIT SWING ${nextStreak}x! -${monsterMaxHp}` : `HEAVY SWING! -${monsterMaxHp}` },
          { pose: 'jump_attack', physStyle: 'JUMP_ATTACK', label: isCritical ? `CRIT JUMP ${nextStreak}x! -${monsterMaxHp}` : `JUMP SLASH! -${monsterMaxHp}` },
          { pose: 'quick_slice', physStyle: 'QUICK_SLICE', label: isCritical ? `CRIT BLITZ ${nextStreak}x! -${monsterMaxHp}` : `QUICK SLICE x3! -${monsterMaxHp}` },
        ];
        const chosenAttack = attackStyles[attackCycleRef.current % attackStyles.length];
        attackCycleRef.current += 1;

        setHeroPose('run');
        setHeroEngaged(true);
        physicsRef.current?.triggerHeroAttack(
          chosenAttack.physStyle,
          meleeTargetX,
          monsterMaxHp,
          (remainingHp) => {
            // Synchronized Active-Frame AABB Hit Trigger — HP ONLY drops after sword hitbox overlaps monster hurtbox!
            setHeroPose(chosenAttack.pose);
            setAttackMotion(chosenAttack.pose);
            setVfxType('attack');
            setHitFlash(true);
            if (remainingHp <= 0) setEnemyDefeated(true);
            physicsRef.current?.triggerEnemyKnockback(isCritical);
            if (isCritical) {
              pixelSfx.playCriticalSlash();
              setCritShake(true);
              scheduleTimer(() => setCritShake(false), 380);
            } else {
              pixelSfx.playSwordSlash();
            }
            setFloatingText({
              text: chosenAttack.label,
              color: isCritical ? 'text-yellow-300' : 'text-amber-300',
              id: Date.now(),
            });
          },
          () => {
            setHeroJumpArc(false);
            setAttackMotion('none');
            setVfxType('none');
          },
          () => {
            // Event-driven Encounter Completion: fires ONLY AFTER monster death animation finishes!
            setVfxType('none');
            transitionToNextEncounter(nextScore);
          }
        );
      } else if (currentNpcScenario === 'bandits') {
        // BANDIT AMBUSH RESCUE: Draw Syntax Blade, sprint & slice through all 3 bandits on active attack frame!
        setBanditSwordDrawn(true);
        setHeroPose('run');
        setHeroEngaged(true);
        physicsRef.current?.triggerHeroAttack(
          'QUICK_SLICE',
          meleeTargetX - 24,
          0,
          () => {
            setHeroPose('quick_slice');
            setAttackMotion('quick_slice');
            setVfxType('attack');
            setBanditsSlain(true);
            physicsRef.current?.triggerBanditsSlashed();
            setHitFlash(true);
            setNpcHelpedVisual(true);
            setNpcMood('happy');
            physicsRef.current?.addShake(7);
            pixelSfx.playBanditBlitz();
            if (chosenNpcHelpedLine) setNpcBubbleText(chosenNpcHelpedLine);
            setFloatingText({
              text: '3 BANDITS SLAIN!',
              color: 'text-amber-300',
              id: Date.now(),
            });
          },
          () => {
            scheduleTimer(() => {
              setAttackMotion('none');
              setVfxType('none');
              setBanditSwordDrawn(false);
              transitionToNextEncounter(nextScore);
            }, 420);
          }
        );
      } else {
        // Disarmed & friendly: run up and load crates onto carriage OR hand over healing potion!
        setHeroPose('run');
        setHeroEngaged(true);
        physicsRef.current?.triggerHeroHelp(
          currentNpcScenario === 'crates' ? 'PICKUP' : 'USE_ITEM',
          meleeTargetX - 20,
          () => {
            setHeroPose('cheer');
            setVfxType(currentNpcScenario === 'crates' ? 'pick_up' : 'heal');
            if (currentNpcScenario === 'crates') setCratesLoaded(true);
            setHitFlash(true);
            setNpcHelpedVisual(true);
            setNpcMood('happy');
            pixelSfx.playNpcHelp();
            if (chosenNpcHelpedLine) setNpcBubbleText(chosenNpcHelpedLine);
            setFloatingText({
              text: currentNpcScenario === 'crates' ? '+LOADED CARRIAGE!' : '+GAVE POTION!',
              color: 'text-emerald-300',
              id: Date.now(),
            });
          },
          () => {
            scheduleTimer(() => {
              setVfxType('none');
              transitionToNextEncounter(nextScore);
            }, 420);
          }
        );
      }
    } else if (currentEncounter.kind === 'monster') {
      const mKind =
        tier === 'easy'
          ? 'slime_hops'
          : tier === 'intermediate'
            ? 'troll_crazy'
            : 'wraith_scare';

      if (tier === 'easy') pixelSfx.playSlimeHop();
      else if (tier === 'intermediate') pixelSfx.playTrollRun();
      else pixelSfx.playWraithScare();

      setMonsterEngaged(true);
      physicsRef.current?.triggerMonsterAttack(
        mKind,
        () => {
          const isWraith = tier === 'advanced';
          physicsRef.current?.triggerHeroHurt(isWraith, -1);
          setHeroPose(isWraith ? 'shocked' : 'hurt');
          setAttackMotion(isWraith ? 'shocked' : 'hurt');
          setVfxType(
            tier === 'easy'
              ? 'monster_slam'
              : tier === 'intermediate'
                ? 'monster_claw'
                : 'monster_blitz'
          );
          setHeroFloatingText({
            text:
              tier === 'easy'
                ? 'SLIME BONK! -1 SHIELD'
                : tier === 'intermediate'
                  ? 'TROLL STAMPEDE! -1 SHIELD'
                  : 'TERRIFIED! -1 SHIELD',
            color: isWraith ? 'text-rose-300' : 'text-rose-400',
            id: Date.now(),
          });
        },
        () => {
          setMonsterEngaged(false);
          setMonsterActionAnim('none');
          setHeroPose('idle');
          setAttackMotion('none');
          setVfxType('none');
        }
      );
    } else {
      // Failed to help NPC: Villager cries for help or gets mad/disappointed/sad!
      pixelSfx.playNpcFail();
      physicsRef.current?.triggerHeroHurt(false, -1);
      if (chosenNpcReaction) {
        setNpcMood(chosenNpcReaction.mood);
        setNpcBubbleText(chosenNpcReaction.line);
      }
      setHeroPose('hurt');
      setAttackMotion('hurt');
      setVfxType('hurt');
      setHeroFloatingText({
        text: '-1 SHIELD',
        color: 'text-rose-400',
        id: Date.now(),
      });
      scheduleTimer(() => {
        setHeroPose('casual');
        setAttackMotion('none');
        setVfxType('none');
      }, 720);
    }

    setFeedback({
      isCorrect,
      message,
      explanation: currentEncounter.question.explanation,
      sampleSolution,
    });

    // If that mistake drained the final survival life, launch the Giant Abomination Defeat Cutscene right away!
    if (!isCorrect && nextUnits === 0) {
      const delayMs = currentEncounter.kind === 'monster' ? 1250 : 850;
      scheduleTimer(() => {
        playDefeatCutscene(nextScore);
      }, delayMs);
    }
  };

  const handleNextEncounter = () => {
    if (runEnded !== 'none' || scenePhase !== 'active' || defeatCutscenePhase !== 'none') return;
    if (survivalUnits === 0) {
      playDefeatCutscene(score);
      return;
    }
    transitionToNextEncounter(score);
  };

  const handleRestart = () => {
    clearScheduledTimers();
    endedRef.current = false;
    const freshRun = generateSyntaxValleyRun(tier);
    setEncounters(freshRun);
    setCutsceneStep(3);
    setCurrentIndex(0);
    setSurvivalUnits(4);
    setHeroBark(null);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setHintsLeft(2);
    setActiveHintText(null);
    setEliminatedOptionId(null);
    setBossWarningVisible(false);
    setMissedItems([]);
    setVictoryCutscenePhase('none');
    setVictoryBackdropPurified(false);
    setRemainingSeconds(timerSeconds);
    setTabSwitches(0);
    setAntiCheatWarning(null);
    setRunEnded('none');
    setFeedback(null);
    setEnemyDefeated(false);
    setNpcHelpedVisual(false);
    setScenePhase('active');
    setHeroEngaged(false);
    setHeroWalkingOff(false);
    setHeroJumpArc(false);
    setBanditSwordDrawn(false);
    setBanditsSlain(false);
    setCratesLoaded(false);
    setDefeatCutscenePhase('none');
    setHeroEaten(false);
    setMonsterEngaged(false);
    setMonsterActionAnim('none');
    setNpcMood('neutral');
    setNpcBubbleText(null);
    setHeroPose(freshRun[0]?.kind === 'npc' ? 'casual' : 'idle');
    physicsRef.current?.resetForEncounter(
      freshRun[0]?.kind === 'npc',
      false,
      freshRun[0]?.isBoss ? baseMonsterHp * 2 : baseMonsterHp
    );
    setAttackMotion('none');
    setVfxType('none');
  };

  // ── ANIMATED ANIME PIXEL-ART CUTSCENE ──────────────────────────────────────
  if (cutsceneStep < 3) {
    const scenes = [
      {
        chapter: 'SCENE 1 / 3 · THE CHASE',
        speaker: 'NARRATOR',
        text: 'The valley bridge trembles! A giant Shadow Abomination bursts from the dark pines behind you—unarmed, you sprint across Syntax Valley!',
      },
      {
        chapter: 'SCENE 2 / 3 · THE SYNTAX BLADE',
        speaker: 'DISCOVERY',
        text: 'Between the Twin Rune Obelisks, the Arcane Syntax Blade gleams in an ancient pedestal! You reach out and pull it free!',
      },
      {
        chapter: 'SCENE 3 / 3 · STAND YOUR GROUND',
        speaker: 'SYNTAX VALLEY',
        text: `Blade in hand, you face ${monsterMeta.encounterCount} random C++ encounters—battling ${monsterMeta.name}s with live C++ code and aiding villagers!`,
      },
    ];
    const scene = scenes[cutsceneStep];

    return (
      <RealmCutsceneShell>
        <div className="overflow-hidden rounded-sm border-2 border-amber-500/80 bg-[#090d18] shadow-[0_8px_0_#04070e]">
          <div className="relative">
            <IntroCutsceneStage
              step={cutsceneStep as 0 | 1 | 2}
              tier={tier}
              purified={isAlreadyPurified}
              characterConfig={characterConfig}
              characterReady={characterReady}
            />

            {/* Top Floating Bar matching Realm 3 Official Cutscene UI */}
            <div className="absolute inset-x-3 top-3 z-40 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400/70 bg-[#0b1220]/90 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-300">
                <Flame size={12} /> {scene.chapter}
              </span>
              <button
                type="button"
                onClick={() => setCutsceneStep(3)}
                className="inline-flex items-center gap-1 rounded-sm border border-slate-600 bg-slate-900/85 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-200 hover:border-amber-400 hover:text-amber-300 transition"
              >
                <FastForward size={12} /> Skip Intro
              </button>
            </div>
          </div>

          {/* Story Dialogue & Navigation Footer matching Realm 3 */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t-2 border-slate-700 bg-[#0d1424] px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                {scene.speaker}
              </div>
              <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-100">
                &ldquo;{scene.text}&rdquo;
              </p>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2">
              <div className="mr-2 flex items-center gap-1.5">
                {[0, 1, 2].map((idx) => (
                  <span
                    key={idx}
                    className={`h-2 w-5 rounded-sm transition ${
                      idx === cutsceneStep ? 'bg-amber-400' : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
              {cutsceneStep < 2 ? (
                <button
                  type="button"
                  onClick={() => setCutsceneStep((prev) => ((prev + 1) as 0 | 1 | 2 | 3))}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition"
                >
                  Next <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCutsceneStep(3)}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-400 bg-emerald-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-emerald-950 hover:bg-emerald-300 transition shadow-[0_3px_0_#065f46]"
                >
                  <Sword size={14} /> Enter Syntax Valley
                </button>
              )}
            </div>
          </div>
        </div>
      </RealmCutsceneShell>
    );
  }

  // ── FAILED RUN SCREEN (Timeout / Anti-Cheat; Hearts defeat stays right inside the dark-red game stage!) ──
  if (runEnded === 'timeout' || runEnded === 'anticheat') {
    const title =
      runEnded === 'timeout'
        ? 'TIME EXPIRED · SYNTAX VALLEY'
        : runEnded === 'anticheat'
          ? 'RUN TERMINATED · ANTI-CHEAT GUARD'
          : 'DEFEATED IN SYNTAX VALLEY';
    const detail =
      runEnded === 'timeout'
        ? 'The whole-realm countdown reached 00:00. Your prior personal best remains safe.'
        : runEnded === 'anticheat'
          ? 'Tab switching drained your remaining shields. Stay on this tab to complete timed realms.'
          : `You ran out of shield hearts against the ${monsterMeta.name}. Your prior personal best remains preserved.`;

    return (
      <RealmCutsceneShell>
        <div className="overflow-hidden rounded-sm border-2 border-rose-600/85 bg-[#18070e] shadow-[0_8px_0_#04070e]">
          <div className="relative flex min-h-[260px] flex-col items-center justify-center bg-[#12040a] px-6 py-10 text-center">
            <div className="absolute inset-x-3 top-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-rose-500 bg-rose-950/90 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-rose-200">
                <ShieldAlert size={12} /> {title}
              </span>
            </div>
            <ShieldAlert size={48} className="text-rose-400" />
            <h2 className="mt-3 text-xl font-black uppercase tracking-wider text-rose-100">{title}</h2>
            <p className="mt-2 font-mono text-xs font-bold text-amber-300">
              Encounters Cleared: {score} / {encounters.length}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t-2 border-rose-800/80 bg-[#18070e] px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-black uppercase tracking-widest text-rose-400">
                SYNTAX VALLEY · RUN SUMMARY
              </div>
              <p className="mt-1 text-xs sm:text-sm text-rose-100">&ldquo;{detail}&rdquo;</p>
            </div>
            <div className="flex shrink-0 items-center justify-end gap-2">
              <button
                type="button"
                onClick={onExit}
                className="rounded-sm border border-slate-600 bg-slate-900 px-3.5 py-2 text-xs font-black uppercase text-slate-200 hover:border-slate-400 transition"
              >
                Return to Hub
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 rounded-sm border border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 transition shadow-[0_3px_0_#78350f]"
              >
                <RotateCcw size={14} /> Retry Run
              </button>
            </div>
          </div>
        </div>
      </RealmCutsceneShell>
    );
  }

  if (!currentEncounter) return null;

  const isLowTime = remainingSeconds !== null && remainingSeconds <= 60;
  const isMidTime = remainingSeconds !== null && remainingSeconds <= 120 && remainingSeconds > 60;
  // Authoritative HP driven strictly by physics engine's active-frame AABB hit detection!
  const enemyHpCurrent = phys.enemyHp;
  const npcTrustCurrent = npcHelpedVisual ? 100 : 25;

  const heroMotionClass =
    attackMotion === 'swing'
      ? 'hero-anim-swing'
      : attackMotion === 'jump_attack'
        ? 'hero-anim-jump'
        : attackMotion === 'quick_slice'
          ? 'hero-anim-quick'
          : attackMotion === 'hurt'
            ? 'pixel-hurt-anim'
            : '';

  return (
    <div className={REALM_UI_TOKENS.rootStack}>
      {/* ── TOP HUD BAR (Realm 2 Official UI Standard) ── */}
      <RealmTopHudBar
        borderClass={
          isFinalSurvivalLife
            ? 'border-rose-500/85'
            : tier === 'advanced'
              ? 'border-red-700/75'
              : tier === 'intermediate'
                ? 'border-violet-600/70'
                : 'border-amber-600/70'
        }
        bgClass={
          tier === 'advanced'
            ? 'bg-[#1a0a0e]'
            : tier === 'intermediate'
              ? 'bg-[#120e24]'
              : 'bg-[#0d1424]'
        }
        left={
          <>
            {/* 3 Shields + 1 Final Survival Life Heart! */}
            <div
              className="flex items-center gap-1"
              aria-label={`${shieldsLeft} shields and ${finalLifeLeft} final life remaining`}
              title="3 Shields + 1 Final Life"
            >
              {[1, 2, 3].map((s) => (
                <Shield
                  key={s}
                  size={16}
                  className={s <= shieldsLeft ? 'fill-sky-400 text-sky-200 drop-shadow-[0_0_5px_rgba(56,189,248,0.65)]' : 'text-slate-700'}
                />
              ))}
              <span className="mx-0.5 text-[10px] text-slate-600">+</span>
              <Heart
                size={16}
                className={
                  finalLifeLeft > 0
                    ? isFinalSurvivalLife
                      ? 'animate-pulse fill-rose-500 text-rose-300 drop-shadow-[0_0_8px_rgba(244,63,94,0.95)]'
                      : 'fill-red-500 text-red-300'
                    : 'text-slate-700'
                }
              />
            </div>

            <div className={REALM_UI_TOKENS.hudDivider} />

            <div className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-200">
              Syntax Valley · <span className="text-amber-400">{tier.toUpperCase()}</span> ·{' '}
              <span className="text-sky-300">
                {currentEncounter.isBoss
                  ? 'FINAL BOSS'
                  : `Stage ${currentIndex + 1}/${encounters.length}`}
              </span>
            </div>

            <span className="rounded-sm border border-slate-700 bg-slate-900/90 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              Score: {score}
            </span>

            {streak >= 2 && (
              <span
                className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[10px] font-black ${
                  streak >= 3
                    ? 'animate-pulse border-orange-400 bg-orange-950/90 text-orange-200'
                    : 'border-orange-500/70 bg-orange-950/80 text-orange-300'
                }`}
              >
                <Flame size={11} /> {streak}x
              </span>
            )}

            {isFinalSurvivalLife && defeatCutscenePhase === 'none' && (
              <span className="inline-flex animate-pulse items-center gap-1 rounded-sm border border-red-500 bg-red-950/90 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-red-200">
                <AlertTriangle size={11} className="text-red-400" /> Final Life!
              </span>
            )}
          </>
        }
        right={
          <>
            <button
              type="button"
              onClick={handleUseHintScroll}
              disabled={Boolean(feedback)}
              className="inline-flex items-center gap-1 rounded-sm border border-amber-500/70 bg-amber-950/70 px-2 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition disabled:cursor-not-allowed disabled:opacity-45"
              title="Toggle Stage Hint"
            >
              <ScrollText size={12} /> {activeHintText ? 'Hide Hint' : 'Hint'}
            </button>

            {remainingSeconds !== null ? (
              <span
                className={`inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 font-mono text-xs font-bold ${
                  isLowTime
                    ? 'animate-pulse border-red-500 bg-red-950 text-red-200'
                    : isMidTime
                      ? 'border-amber-500 bg-amber-950 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-amber-200'
                }`}
              >
                <Clock size={12} className="text-amber-400" />
                <span>{formatCountdown(remainingSeconds)}</span>
              </span>
            ) : (
              <span className="rounded-sm border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                Untimed
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-[10px] font-bold uppercase ${
                tabSwitches > 0
                  ? 'border-red-500 bg-red-950 text-red-200'
                  : 'border-slate-700 bg-slate-900 text-emerald-300'
              }`}
              title="Switching browser tabs during a live run deducts 1 shield heart"
            >
              <ShieldAlert size={11} /> Guard
            </span>

            <button
              type="button"
              onClick={handleToggleSfx}
              title={sfxMuted ? 'Unmute 8-bit SFX' : 'Mute 8-bit SFX'}
              className={REALM_UI_TOKENS.hudIconBtn}
            >
              {sfxMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>

            <button
              type="button"
              onClick={handleToggleBgm}
              title={bgmMuted ? 'Turn on 8-bit BGM' : 'Mute 8-bit BGM'}
              className={`rounded-sm border p-1.5 transition ${
                bgmMuted
                  ? 'border-slate-700 bg-slate-900 text-slate-500'
                  : 'border-amber-500/70 bg-amber-950/60 text-amber-300'
              }`}
            >
              <Music size={14} />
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

      {/* ── UNIFIED GAME FRAME (Realm 2–5 Official Full-Viewport Shell: Exact Panoramic Stage + Side-by-Side C++ Terminal) ── */}
      <div className={`${REALM_UI_TOKENS.unifiedFrame} ${critShake ? 'stage-crit-shake' : ''}`}>
        {/* 2D Horizontal Side-View Forest Battlefield — Exact 1820:560 Panoramic Ratio matching Realms 2–5 */}
        <RealmAspectStageShell bgClass="bg-[#0a0d16]" borderClass="border-b-2 border-slate-700">
          <div
            className={`relative w-full overflow-hidden select-none transition-all duration-500 ${
              defeatCutscenePhase === 'eaten_overlay' || victoryCutscenePhase === 'victory_overlay'
                ? 'min-h-[340px] h-[56dvh]'
                : 'aspect-[1820/560]'
            }`}
          >
            {/* In-Stage Dialogue & CLO Overlay matching Realm 2–5 Standard */}
            {defeatCutscenePhase === 'none' && victoryCutscenePhase === 'none' && (
              <RealmStageHudOverlay
                speaker={
                  currentEncounter.kind === 'npc'
                    ? `${currentEncounter.npcName || 'Villager'} · ${currentEncounter.npcRole || 'Valley Resident'}`
                    : currentEncounter.isBoss
                      ? `FINAL BOSS · ${activeMonsterName}`
                      : `${activeMonsterName} · Monster Encounter`
                }
                speakerClass={currentEncounter.isBoss ? 'text-red-400' : 'text-amber-300'}
                dialogue={
                  currentEncounter.kind === 'npc'
                    ? currentEncounter.question.npcDialogue
                    : currentEncounter.question.monsterFlavor
                }
                cloLabel={`${currentEncounter.question.cloCode} · ${currentEncounter.question.concept}`}
              />
            )}
            <PixelForestStageBackdrop
              tier={tier}
              purified={isMapPurified}
              progressRatio={encounters.length > 1 ? currentIndex / (encounters.length - 1) : 0}
              cameraOffsetX={phys.cameraOffsetX}
              worldScrollX={phys.worldScrollX}
              scrollSpeed={phys.scrollSpeed}
              scrolling={
                victoryCutscenePhase === 'none' &&
                (defeatCutscenePhase === 'flee' ||
                  (defeatCutscenePhase === 'none' && phys.scrollSpeed > 18))
              }
            />

          {/* FINAL BOSS WARNING BANNER */}
          {bossWarningVisible && defeatCutscenePhase === 'none' && victoryCutscenePhase === 'none' && (
            <div className="pointer-events-none absolute inset-x-0 top-3 z-50 flex justify-center">
              <div
                className="animate-pulse border-2 border-rose-500 bg-rose-950/95 px-4 py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-amber-300 shadow-[0_4px_0_#000]"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                WARNING: FINAL BOSS — {monsterMeta.bossName.toUpperCase()}!
              </div>
            </div>
          )}

          {/* Mobile-only translucent touch controls for optional bridge walk/run/jump (hidden on sm+) */}
          {defeatCutscenePhase === 'none' && victoryCutscenePhase === 'none' && runEnded === 'none' && (
            <div className="sm:hidden absolute inset-x-2 bottom-7 z-40 flex items-center justify-between pointer-events-none select-none">
              <div className="flex items-center gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  aria-label="Walk left"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    physicsRef.current?.setInput(true, false, false);
                  }}
                  onPointerUp={() => physicsRef.current?.setInput(false, false, false)}
                  onPointerLeave={() => physicsRef.current?.setInput(false, false, false)}
                  onPointerCancel={() => physicsRef.current?.setInput(false, false, false)}
                  className="flex h-10 w-10 items-center justify-center rounded-sm border border-amber-400/60 bg-[#070d18]/75 font-mono text-sm font-black text-amber-200 active:scale-95 active:bg-amber-500/30"
                >
                  ◀
                </button>
                <button
                  type="button"
                  aria-label="Walk right"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    physicsRef.current?.setInput(false, true, false);
                  }}
                  onPointerUp={() => physicsRef.current?.setInput(false, false, false)}
                  onPointerLeave={() => physicsRef.current?.setInput(false, false, false)}
                  onPointerCancel={() => physicsRef.current?.setInput(false, false, false)}
                  className="flex h-10 w-10 items-center justify-center rounded-sm border border-amber-400/60 bg-[#070d18]/75 font-mono text-sm font-black text-amber-200 active:scale-95 active:bg-amber-500/30"
                >
                  ▶
                </button>
              </div>
              <button
                type="button"
                aria-label="Jump"
                onPointerDown={(e) => {
                  e.preventDefault();
                  physicsRef.current?.triggerJump();
                }}
                className="pointer-events-auto flex h-10 items-center justify-center rounded-sm border border-emerald-400/65 bg-[#071812]/75 px-3 font-mono text-[11px] font-black uppercase text-emerald-200 active:scale-95 active:bg-emerald-500/30"
              >
                JUMP
              </button>
            </div>
          )}

          {/* SYNTAX INCANTATION & GEM ACTIVATION VICTORY CUTSCENE */}
          {victoryCutscenePhase === 'incantation' && (
            <VictoryIncantationCutscene
              characterConfig={characterConfig}
              characterReady={characterReady}
              onPurify={() => {
                setVictoryBackdropPurified(true);
              }}
              onComplete={() => {
                setVictoryBackdropPurified(true);
                setVictoryCutscenePhase('victory_overlay');
                if (!endedRef.current) {
                  endedRef.current = true;
                  void onComplete(victoryFinalScoreRef.current, encounters.length);
                }
              }}
              onSkip={() => {
                clearScheduledTimers();
                setVictoryBackdropPurified(true);
                setVictoryCutscenePhase('victory_overlay');
                if (!endedRef.current) {
                  endedRef.current = true;
                  void onComplete(victoryFinalScoreRef.current, encounters.length);
                }
              }}
            />
          )}

          {/* IN-STAGE VICTORY & MISTAKE RECAP OVERLAY (With dancing avatar celebrating visibly on the sunlit bridge!) */}
          {victoryCutscenePhase === 'victory_overlay' && (
            <>
              {/* Celebrating Avatar Dancing Live on the Purified Bridge in the Background! */}
              <div
                className="pointer-events-none absolute bottom-[15.8%] left-[10%] z-40 flex flex-col items-center"
                style={{ transform: 'translateX(-50%)' }}
              >
                <span className="mb-1 whitespace-nowrap border-2 border-amber-300 bg-emerald-950/95 px-2 py-0.5 font-mono text-[8px] font-black uppercase text-amber-200 shadow-[0_2px_0_#000]">
                  GREAT JOB! ♪
                </span>
                {characterReady && (
                  <BattlePixelHero
                    config={characterConfig}
                    pose="dance"
                    hasSword={false}
                    scale={2.05}
                  />
                )}
              </div>

              {/* Activated Radiant Syntax Gem Floating on the Right Side of the Bridge */}
              <div
                className="pointer-events-none absolute bottom-[22%] right-[10%] z-40 hidden sm:flex flex-col items-center"
                style={{ transform: 'translateX(50%)' }}
              >
                <PixelSyntaxRelic />
              </div>

              <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#061c14]/25 px-4 sm:px-16 py-4 text-center space-y-2.5 border-2 border-emerald-400/80 overflow-y-auto">
                <div className="inline-flex flex-col items-center gap-1 rounded border border-emerald-400/70 bg-[#061c14]/85 px-4 py-1.5 shadow-[0_3px_0_rgba(0,0,0,0.7)]">
                  <div className="flex items-center gap-2 text-amber-300">
                    <Trophy size={22} />
                    <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-emerald-100 drop-shadow-[0_2px_2px_#000]">
                      Syntax Valley Purified!
                    </h2>
                  </div>
                  <p className="text-[11px] font-mono font-bold text-amber-200">
                    Score: {score}/{encounters.length} · Best Streak: {maxStreak}x · Realm Permanently Purified!
                  </p>
                </div>

                {survivalUnits === 4 && missedItems.length === 0 && (
                  <span className="inline-flex items-center gap-1.5 border border-amber-400 bg-amber-950/90 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <Award size={13} /> FLAWLESS PURIFIER MEDAL!
                  </span>
                )}

                {/* AI Study Coach Tip + Mistake Recap Card */}
                <div className="w-full max-w-md border border-emerald-500/75 bg-[#04140e]/85 p-3 text-left space-y-1.5 shadow-lg">
                  <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-sky-300">
                    <Brain size={12} /> AI Study Coach:
                  </p>
                  <p className="text-[11px] leading-4 text-emerald-100/95">
                    {missedItems.length === 0
                      ? 'Outstanding mastery of CP1-CLO1! You are ready to challenge the next difficulty tier or advance to Logic Gate Keep.'
                      : `Focus your next 5-minute review on ${Array.from(new Set(missedItems.map((m) => m.concept))).slice(0, 2).join(' & ')} so you can clear this tier with zero hits.`}
                  </p>
                  <p className="pt-1 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                    {missedItems.length === 0
                      ? 'Flawless Run — Zero Mistakes!'
                      : `Concepts to Review (${missedItems.length} missed):`}
                  </p>
                  {missedItems.length > 0 && (
                    <ul className="max-h-24 overflow-y-auto space-y-1 text-[11px] text-stone-200">
                      {missedItems.slice(0, 4).map((m, idx) => (
                        <li key={`${m.concept}-${idx}`} className="border-l-2 border-amber-400 pl-2">
                          <span className="font-bold text-amber-200">{m.concept}:</span>{' '}
                          <span className="text-stone-300">{m.explanation}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex flex-wrap justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300 shadow-[0_2px_0_#000]"
                  >
                    <RotateCcw size={14} /> Replay Purified Realm
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="inline-flex items-center gap-2 border border-emerald-400 bg-emerald-950/95 px-4 py-2 text-xs font-bold uppercase text-emerald-100 hover:border-amber-400 shadow-[0_2px_0_#000]"
                  >
                    <LogOut size={14} /> Return to Realms
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Seamless transitions rely on continuous 3-layer parallax scrolling — no abrupt black curtain! */}

          {/* 6-PHASE EVENT-DRIVEN GRAB & EAT DEFEAT CINEMATIC (Detection -> Pursuit -> Grab -> Lift/Pull -> Eat -> Aftermath) */}
          {defeatCutscenePhase !== 'none' && defeatCutscenePhase !== 'eaten_overlay' && (
            <DefeatGrabEatCinematic
              characterConfig={characterConfig}
              characterReady={characterReady}
              damageLevel={heroDamageLevel}
              onPhaseChange={(phase) => {
                if (phase === 'pursuit') setDefeatCutscenePhase('flee');
                else if (phase === 'grab') setDefeatCutscenePhase('grab');
                else if (phase === 'eat_chomp') setDefeatCutscenePhase('bite');
                else if (phase === 'aftermath') {
                  setHeroEaten(true);
                  setDefeatCutscenePhase('swallow');
                }
              }}
              onComplete={() => {
                setHeroEaten(true);
                setDefeatCutscenePhase('eaten_overlay');
                if (!endedRef.current) {
                  endedRef.current = true;
                  void onFailed(score, encounters.length, 'hearts');
                }
              }}
              onSkip={() => {
                clearScheduledTimers();
                setHeroEaten(true);
                setDefeatCutscenePhase('eaten_overlay');
                if (!endedRef.current) {
                  endedRef.current = true;
                  void onFailed(score, encounters.length, 'hearts');
                }
              }}
            />
          )}

          {/* IN-STAGE DARK RED DEFEAT OVERLAY (Replaces jumping to a separate window!) */}
          {defeatCutscenePhase === 'eaten_overlay' && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#180408]/95 px-6 py-6 text-center space-y-3 border-2 border-rose-700/80">
              <ShieldAlert size={40} className="text-rose-400" />
              <h2 className="text-lg sm:text-xl font-black text-rose-200">
                Defeated in Syntax Valley!
              </h2>
              <p className="mx-auto max-w-lg text-xs leading-5 text-stone-300">
                You ran out of shield hearts and the Shadow Abomination caught you
                {currentEncounter.kind === 'monster'
                  ? ` after facing the ${monsterMeta.name}.`
                  : ` while ${currentEncounter.npcName || 'the villager'} fled in terror.`}{' '}
                Your prior personal best remains preserved.
              </p>
              <p className="text-xs font-mono font-bold text-amber-300">
                Encounters Cleared: {score} / {encounters.length} · Best Streak: {maxStreak}x
              </p>
              {missedItems.length > 0 && (
                <div className="w-full max-w-lg border border-rose-800/70 bg-black/55 p-2.5 text-left space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                    Concepts to Review ({missedItems.length}):
                  </p>
                  <ul className="max-h-20 overflow-y-auto space-y-1 text-[10px] text-stone-200">
                    {missedItems.slice(0, 3).map((m, idx) => (
                      <li key={`${m.concept}-${idx}`} className="border-l-2 border-rose-400 pl-2">
                        <span className="font-bold text-amber-200">{m.concept}:</span>{' '}
                        <span className="text-stone-300">{m.explanation}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-5 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300"
                >
                  <RotateCcw size={14} /> Retry (New Random Run)
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex items-center gap-2 border border-stone-600 bg-stone-900 px-5 py-2 text-xs font-bold uppercase text-stone-200 hover:border-stone-400"
                >
                  <LogOut size={14} /> Exit to Realms
                </button>
              </div>
            </div>
          )}

          {/* Grounded Horizontal Side-View Combatants — driven by delta-time 2D physics & camera shake */}
          <div
            className="relative z-10 h-full w-full"
            style={{
              transform:
                phys.shakeX !== 0 || phys.shakeY !== 0
                  ? `translate3d(${phys.shakeX.toFixed(1)}px, ${phys.shakeY.toFixed(1)}px, 0)`
                  : undefined,
            }}
          >
            {/* Lightweight Pixel Dust & Combat Impact Particle Layer */}
            {phys.particles.map((pt) => {
              const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
              return (
                <span
                  key={pt.id}
                  className="pointer-events-none absolute z-30"
                  style={{
                    left: `${(pt.x / STAGE_LOGICAL_WIDTH) * 100}%`,
                    bottom: `calc(15.8% + ${Math.round(pt.y * 0.24)}px)`,
                    width: `${pt.size}px`,
                    height: `${pt.size}px`,
                    backgroundColor: pt.color,
                    opacity: alpha,
                    boxShadow: '0 0 2px rgba(0,0,0,0.65)',
                  }}
                />
              );
            })}
            {/* Left Side: Physics-Driven Hero (Hidden while Defeat or Victory Cutscene takes over hero choreography!) */}
            {!heroEaten && defeatCutscenePhase === 'none' && victoryCutscenePhase === 'none' && (
              <div
                className={`absolute z-20 flex flex-col items-center ${
                  attackMotion === 'shocked' ? 'hero-anim-shocked' : ''
                }`}
                style={{
                  left: `${(phys.heroX / STAGE_LOGICAL_WIDTH) * 100}%`,
                  bottom: `calc(15.8% + ${Math.round(phys.heroY * 0.24)}px)`,
                  transform: `translateX(-50%) scaleX(${phys.heroSquashX.toFixed(3)}) scaleY(${phys.heroSquashY.toFixed(3)}) rotate(${phys.heroTiltDeg.toFixed(2)}deg)`,
                  transformOrigin: 'bottom center',
                }}
              >
                {heroFloatingText && (
                  <span
                    key={heroFloatingText.id}
                    className={`pixel-float-text mb-1 whitespace-nowrap text-[9px] sm:text-[10px] font-black uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] ${heroFloatingText.color}`}
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    {heroFloatingText.text}
                  </span>
                )}
                {heroBark && (
                  <div className="mb-1 max-w-[175px] border-2 border-amber-400/90 bg-[#0f172a]/95 px-2 py-0.5 text-center text-[8px] font-black leading-3 text-amber-200 shadow-[0_2px_0_#000]">
                    &ldquo;{heroBark}&rdquo;
                  </div>
                )}
                {shieldsLeft > 0 ? (
                  <FloatingHeadHpBar
                    label="Shield"
                    current={shieldsLeft}
                    max={3}
                    color="sky"
                    badge="PLMun"
                  />
                ) : (
                  <FloatingHeadHpBar
                    label="Final Life"
                    current={finalLifeLeft}
                    max={1}
                    color="rose"
                    badge="DANGER"
                  />
                )}
                {heroPose === 'run' && (
                  <>
                    <span className="pixel-dust absolute left-0 bottom-2 h-2 w-2 bg-amber-200/75" />
                    <span className="pixel-dust absolute -left-3 bottom-1 h-1.5 w-1.5 bg-stone-300/60" style={{ animationDelay: '0.2s' }} />
                  </>
                )}
                {characterReady && (
                  <div
                    className={
                      isFinalSurvivalLife
                        ? 'drop-shadow-[0_0_8px_rgba(244,63,94,0.65)]'
                        : streak >= 3
                          ? 'drop-shadow-[0_0_12px_rgba(250,204,21,0.85)]'
                          : ''
                    }
                  >
                    {(() => {
                      const isStationary = phys.heroState === 'IDLE' || phys.heroState === 'CASUAL';
                      const isNearNpc = phys.heroX >= ENEMY_HOME_X - 240;
                      const isHelpingNpc = Boolean(
                        feedback?.isCorrect && currentEncounter.kind === 'npc' && isStationary && isNearNpc
                      );
                      const isPreparingAttack = Boolean(
                        !feedback &&
                          scenePhase === 'active' &&
                          isStationary &&
                          studentCode.trim().length > 0 &&
                          (currentEncounter.kind === 'monster' || banditSwordDrawn)
                      );
                      return (
                        <BattlePixelHero
                          config={characterConfig}
                          pose={isHelpingNpc ? 'help_npc' : isPreparingAttack ? 'combat_prep' : heroPose}
                          animState={isHelpingNpc || isPreparingAttack ? undefined : phys.heroState}
                          animFrame={isHelpingNpc || isPreparingAttack ? undefined : phys.heroAnimFrame}
                          facing={phys.heroFacing}
                          hasSword={
                            currentEncounter.kind === 'monster' ||
                            banditSwordDrawn ||
                            scenePhase !== 'active'
                          }
                          damageLevel={heroDamageLevel}
                          scale={2.05}
                        />
                      );
                    })()}
                  </div>
                )}
                {(vfxType === 'hurt' || vfxType === 'monster_claw' || vfxType === 'monster_slam' || vfxType === 'monster_blitz') && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-2 z-30 flex items-end justify-center">
                    <PixelSlashVfx variant={vfxType} />
                  </div>
                )}
              </div>
            )}

            {/* Right Side: Physics-Driven Monster OR Individualized NPC (+ Carriage/Crates OR 3 Bandits + Need Icon) */}
            {victoryCutscenePhase === 'none' && (
            <div
              className={`absolute z-20 flex flex-col items-center ${
                defeatCutscenePhase === 'flee' ||
                defeatCutscenePhase === 'grab' ||
                defeatCutscenePhase === 'bite' ||
                defeatCutscenePhase === 'swallow'
                  ? 'entity-flee-fear'
                  : ''
              }`}
              style={{
                left: `${(phys.enemyX / STAGE_LOGICAL_WIDTH) * 100}%`,
                bottom: `calc(15.8% + ${Math.round(phys.enemyY * 0.24)}px)`,
                opacity: defeatCutscenePhase === 'none' ? phys.enemyOpacity : undefined,
                transform:
                  defeatCutscenePhase === 'none'
                    ? `translateX(-50%) scaleX(${phys.enemyScaleX.toFixed(3)}) scaleY(${phys.enemyScaleY.toFixed(3)}) rotate(${phys.enemyTiltDeg.toFixed(2)}deg)`
                    : 'translateX(-50%)',
                transformOrigin: 'bottom center',
              }}
            >
              {/* Panic Speech Bubble when fleeing from the Giant Abomination! */}
              {(defeatCutscenePhase === 'flee' || defeatCutscenePhase === 'grab') && (
                <div className="mb-1 border-2 border-rose-600 bg-rose-100 px-2.5 py-0.5 text-[9px] font-black uppercase text-rose-950 shadow">
                  &ldquo;AAAH!! RUN FOR YOUR LIFE!!&rdquo;
                </div>
              )}

              {/* NPC Need Icon Badge + Dynamic Speech Bubble */}
              {currentEncounter.kind === 'npc' && defeatCutscenePhase === 'none' && (
                <>
                  <PixelNeedBadge
                    scenario={currentNpcScenario}
                    fulfilled={Boolean(feedback?.isCorrect)}
                  />
                  <div
                    className={`mb-1 max-w-[215px] border-2 px-2.5 py-1 text-center text-[9px] font-bold leading-3.5 shadow-[0_3px_0_rgba(0,0,0,0.65)] ${
                      npcMood === 'happy'
                        ? 'border-emerald-700 bg-emerald-100 text-emerald-950'
                        : npcMood === 'mad'
                          ? 'border-rose-700 bg-rose-100 text-rose-950'
                          : npcMood === 'disappointed' || npcMood === 'sad'
                            ? 'border-sky-800 bg-slate-200 text-slate-900'
                            : 'border-[#3b2511] bg-[#f7eccd] text-[#241508]'
                    }`}
                  >
                    &ldquo;
                    {npcBubbleText ??
                      NPC_SCENARIO_IDLE_LINES[currentNpcScenario][
                        currentIndex % NPC_SCENARIO_IDLE_LINES[currentNpcScenario].length
                      ]}
                    &rdquo;
                  </div>
                </>
              )}

              {floatingText && defeatCutscenePhase === 'none' && (
                <span
                  key={floatingText.id}
                  className={`pixel-float-text mb-1 whitespace-nowrap text-[9px] sm:text-[10px] font-black uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] ${floatingText.color}`}
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  {floatingText.text}
                </span>
              )}

              {defeatCutscenePhase === 'none' &&
                victoryCutscenePhase === 'none' &&
                (currentEncounter.kind === 'monster' ? (
                  <>
                    {currentEncounter.isBoss && <PixelBossCrown />}
                    <FloatingHeadHpBar
                      label={activeMonsterName}
                      current={enemyHpCurrent}
                      max={monsterMaxHp}
                      color="rose"
                      badge={currentEncounter.isBoss ? 'FINAL BOSS' : monsterLv}
                    />
                  </>
                ) : (
                  <FloatingHeadHpBar
                    label={currentEncounter.npcName || 'Villager'}
                    current={npcTrustCurrent}
                    max={100}
                    color="sky"
                    badge="NPC"
                  />
                ))}

              <div
                className={`relative flex items-end justify-center ${
                  monsterActionAnim === 'slime_hops'
                    ? 'monster-anim-slime-hops'
                    : monsterActionAnim === 'troll_crazy'
                      ? 'monster-anim-troll-crazy'
                      : monsterActionAnim === 'wraith_scare'
                        ? 'monster-anim-wraith-scare'
                        : ''
                }`}
              >
                {/* BANDIT AMBUSH SCENARIO: 2 Independent AI Bandits flanking front-left of the civilian */}
                {currentEncounter.kind === 'npc' && currentNpcScenario === 'bandits' && (
                  <div className="flex items-end -mr-3">
                    <PixelBanditSprite
                      banditIndex={0}
                      facing="left"
                      slashed={banditsSlain}
                      scared={defeatCutscenePhase !== 'none'}
                      agent={phys.bandits[0]}
                    />
                    <div className="-ml-5">
                      <PixelBanditSprite
                        banditIndex={1}
                        facing="right"
                        slashed={banditsSlain}
                        scared={defeatCutscenePhase !== 'none'}
                        agent={phys.bandits[1]}
                      />
                    </div>
                  </div>
                )}

                <div className={currentEncounter.isBoss ? 'scale-115 drop-shadow-[0_0_16px_rgba(244,63,94,0.65)]' : ''}>
                  <AnimePixelSprite
                    kind={currentEncounter.kind}
                    tier={tier}
                    hitFlash={hitFlash || phys.enemyHitFlash}
                    npcMood={npcMood}
                    npcName={currentEncounter.npcName}
                    purified={isMapPurified}
                    scared={defeatCutscenePhase !== 'none'}
                  />
                </div>

                {/* BANDIT AMBUSH SCENARIO: 3rd Independent AI Bandit cornering civilian from behind! */}
                {currentEncounter.kind === 'npc' && currentNpcScenario === 'bandits' && (
                  <div className="-ml-3">
                    <PixelBanditSprite
                      banditIndex={2}
                      facing="left"
                      slashed={banditsSlain}
                      scared={defeatCutscenePhase !== 'none'}
                      agent={phys.bandits[2]}
                    />
                  </div>
                )}

                {/* CRATES SCENARIO: Wooden Carriage + Pile of Fallen Crates needing help! */}
                {currentEncounter.kind === 'npc' && currentNpcScenario === 'crates' && (
                  <div className="-ml-2">
                    <PixelCarriageAndCrates loaded={cratesLoaded} />
                  </div>
                )}

                {vfxType !== 'none' &&
                  vfxType !== 'hurt' &&
                  vfxType !== 'monster_claw' &&
                  vfxType !== 'monster_slam' &&
                  vfxType !== 'monster_blitz' && (
                    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                      <PixelSlashVfx variant={vfxType} />
                    </div>
                  )}
              </div>
            </div>
            )}
          </div>

          {/* Slim Translucent Valley Road Progress Strip (anchored at bridge base below 15.8% floor — zero sprite overlap) */}
          {defeatCutscenePhase === 'none' && victoryCutscenePhase === 'none' && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-slate-700/60 bg-[#070d18]/75 px-3 py-1 backdrop-blur-[2px]">
              <span className="shrink-0 text-[9px] font-black uppercase tracking-wider text-amber-300/90">
                VALLEY ROAD
              </span>
              <div className="relative flex flex-1 items-center justify-between">
                <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-slate-700/80" />
                <div
                  className="absolute left-0 top-1/2 h-0.5 -translate-y-1/2 bg-amber-400 transition-all duration-500"
                  style={{
                    width: `${encounters.length > 1 ? Math.round((currentIndex / (encounters.length - 1)) * 100) : 100}%`,
                  }}
                />
                {encounters.map((enc, idx) => {
                  const isPast = idx < currentIndex;
                  const isCurr = idx === currentIndex;
                  return (
                    <span
                      key={enc.encounterNumber}
                      title={`Stage ${idx + 1}${enc.isBoss ? ' (Final Boss)' : ''}`}
                      className={`relative z-10 flex items-center justify-center border transition-all ${
                        enc.isBoss
                          ? 'h-3.5 w-3.5 border-rose-400 bg-rose-950 text-[7px] text-amber-300'
                          : isCurr
                            ? 'h-3 w-3 scale-125 border-amber-300 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                            : isPast
                              ? 'h-2 w-2 border-emerald-400 bg-emerald-400'
                              : 'h-2 w-2 border-slate-600 bg-slate-900'
                      }`}
                    >
                      {enc.isBoss ? '★' : ''}
                    </span>
                  );
                })}
              </div>
              <span className="shrink-0 font-mono text-[9px] font-bold text-amber-300">
                {Math.round(((currentIndex + 1) / encounters.length) * 100)}%
              </span>
            </div>
          )}
        </div>
        </RealmAspectStageShell>

        {/* ── COMPACT SIDE-BY-SIDE C++ TERMINAL (Realm 2 Official UI Standard) ── */}
        <div className={REALM_UI_TOKENS.terminalOuter}>
          <div onCopy={(e) => e.preventDefault()} className={`select-none ${REALM_UI_TOKENS.terminalInner}`}>
            <div className={REALM_UI_TOKENS.terminalHeader}>
              <div className={REALM_UI_TOKENS.terminalTitle}>
                <Code2 size={14} />
                <span>
                  {currentEncounter.mode === 'coding'
                    ? `Write C++ to Strike the ${activeMonsterName}`
                    : 'Evaluate C++ Syntax Condition'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={REALM_UI_TOKENS.terminalSubtitle}>
                  {currentEncounter.kind === 'npc'
                    ? 'Villager Dialogue · Multiple Choice'
                    : 'Monster Battle · Live C++ Coding'}
                </span>
                <button
                  type="button"
                  onClick={handleUseHintScroll}
                  disabled={Boolean(feedback)}
                  className="inline-flex items-center gap-1 rounded-sm border border-amber-500/60 bg-amber-950/70 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-400 hover:text-amber-950 transition disabled:cursor-not-allowed disabled:opacity-45"
                  title="Toggle Stage Hint & Answer"
                >
                  <ScrollText size={11} /> {activeHintText ? 'Hide Hint' : 'Hint'}
                </button>
              </div>
            </div>

            <div className={REALM_UI_TOKENS.terminalBodyScroll}>
              <div className={REALM_UI_TOKENS.terminalGrid}>
                {/* Left Column (5 cols): Prompt + Code Reference / Tip */}
                <div className="flex min-h-0 flex-col gap-1 lg:col-span-5 lg:overflow-hidden">
                  <p className="whitespace-normal break-words text-xs sm:text-[13px] font-bold leading-snug text-slate-100">
                    {currentEncounter.mode === 'coding'
                      ? currentEncounter.question.codingChallenge.instruction
                      : currentEncounter.question.prompt}
                  </p>
                  <pre className={REALM_UI_TOKENS.codeBox}>
                    <code>
                      {currentEncounter.mode === 'coding'
                        ? codingStarterParts.commentTip || '// Write your C++ statement on the right'
                        : currentEncounter.question.code}
                    </code>
                  </pre>
                </div>

                {/* Right Column (7 cols): Multiple-Choice Options OR Live C++ Editor */}
                <div className="flex min-h-0 flex-col justify-center gap-1.5 lg:col-span-7 lg:overflow-y-auto">
                  {currentEncounter.mode === 'coding' ? (
                    <div className="flex flex-1 flex-col justify-between gap-1.5">
                      <textarea
                        rows={3}
                        spellCheck={false}
                        disabled={Boolean(feedback)}
                        value={studentCode}
                        onChange={(e) => setStudentCode(e.target.value)}
                        placeholder="Type your C++ code here..."
                        className={REALM_UI_TOKENS.editorTextarea}
                      />
                      {!feedback && (
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="mr-0.5 text-[10px] font-bold uppercase text-slate-400">
                              Tokens:
                            </span>
                            {['int', 'double', 'string', 'bool', 'char', 'cout <<', ';'].map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => appendCppSnippet(chip)}
                                className={REALM_UI_TOKENS.tokenChip}
                              >
                                {chip}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSubmitAnswer()}
                            disabled={!studentCode.trim()}
                            className={REALM_UI_TOKENS.primaryCtaBtn}
                          >
                            <Sword size={13} />
                            <span>
                              {currentEncounter.isBoss
                                ? `Strike ${activeMonsterName}`
                                : 'Run C++ & Strike'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-1.5 sm:gap-2 my-auto">
                      {currentEncounter.shuffledOptions.map((option, optIdx) => {
                        const isSelected = selectedOptionId === option.id;
                        const isEliminated = eliminatedOptionId === option.id;
                        const letter = ['A', 'B', 'C'][optIdx];
                        const stateCls =
                          isEliminated && !feedback
                            ? 'border-slate-800 bg-slate-950/60 text-slate-600 line-through opacity-50'
                            : feedback
                              ? option.isCorrect
                                ? REALM_UI_TOKENS.optionCorrect
                                : isSelected
                                  ? REALM_UI_TOKENS.optionWrong
                                  : REALM_UI_TOKENS.optionMuted
                              : isSelected
                                ? REALM_UI_TOKENS.optionSelected
                                : REALM_UI_TOKENS.optionIdle;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            disabled={Boolean(feedback) || isEliminated || scenePhase !== 'active'}
                            onClick={() => {
                              setSelectedOptionId(option.id);
                              handleSubmitAnswer(option.id);
                            }}
                            className={`${REALM_UI_TOKENS.optionBase} ${stateCls}`}
                          >
                            <span className={REALM_UI_TOKENS.optionLetterBadge}>{letter}</span>
                            <span>{option.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Dedicated Reserved Feedback / Hint / Warning Band (Zero Vertical Layout Shift!) */}
            {feedback ? (
              <RealmFeedbackSlot
                tone={feedback.isCorrect ? 'correct' : 'wrong'}
                icon={
                  feedback.isCorrect ? (
                    <CheckCircle2 size={15} className="text-emerald-400" />
                  ) : (
                    <XCircle size={15} className="text-red-400" />
                  )
                }
                action={
                  feedback.isCorrect ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-300">
                      <Sparkles size={13} className="animate-pulse" />
                      {currentIndex + 1 >= encounters.length
                        ? 'Finishing...'
                        : 'Advancing...'}
                    </span>
                  ) : survivalUnits === 0 ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-red-300">
                      <ShieldAlert size={13} />
                      {defeatCutscenePhase === 'eaten_overlay'
                        ? 'Retry / Exit above'
                        : 'Shadow closing in...'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNextEncounter}
                      disabled={heroPose === 'run'}
                      className={REALM_UI_TOKENS.primaryCtaBtn}
                    >
                      <span>
                        {currentIndex + 1 >= encounters.length
                          ? 'Finish'
                          : 'Continue'}
                      </span>
                      <ArrowRight size={13} />
                    </button>
                  )
                }
              >
                <span className="block font-bold">{feedback.message}</span>
                <span className="block opacity-90">{feedback.explanation}</span>
                {feedback.sampleSolution && (
                  <span className="block font-mono text-[10px] text-amber-200/90">
                    Sample C++: <code>{feedback.sampleSolution}</code>
                  </span>
                )}
              </RealmFeedbackSlot>
            ) : antiCheatWarning ? (
              <RealmFeedbackSlot
                tone="warning"
                icon={<AlertTriangle size={15} className="text-red-300" />}
              >
                <span className="font-bold">{antiCheatWarning}</span>
              </RealmFeedbackSlot>
            ) : activeHintText ? (
              <RealmFeedbackSlot
                tone="hint"
                icon={<ScrollText size={14} className="text-amber-300" />}
              >
                <span>{activeHintText}</span>
              </RealmFeedbackSlot>
            ) : (
              <RealmFeedbackSlot />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
