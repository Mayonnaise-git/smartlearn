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
  GiantAbominationSprite,
  NpcMood,
  PixelAbominationGrabClaw,
  PixelArcaneBlade,
  PixelBanditSprite,
  PixelBossCrown,
  PixelCarriageAndCrates,
  PixelChompVfx,
  PixelForestStageBackdrop,
  PixelNeedBadge,
  PixelSlashVfx,
  PixelSyntaxRelic,
} from './PixelBattleSprites';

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
    'none' | 'wave' | 'purified' | 'victory_overlay'
  >('none');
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

  // Cutscene smooth auto-advance
  useEffect(() => {
    if (cutsceneStep >= 3) return;
    const t = window.setTimeout(() => {
      setCutsceneStep((prev) => (prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 3));
    }, 3800);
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

  /** Purification Victory Cutscene: Shockwave purifies the cursed valley into sunlit nature + Relic descends + Victory & Mistake Recap overlay! */
  const playVictoryPurificationCutscene = (finalScore: number) => {
    clearScheduledTimers();
    setHeroEngaged(false);
    setHeroWalkingOff(false);
    setHeroJumpArc(false);
    setAttackMotion('none');
    setVfxType('none');
    setFloatingText(null);
    setHeroFloatingText(null);
    setHeroPose('cheer');
    physicsRef.current?.triggerHeroCheer();
    setVictoryCutscenePhase('wave');
    pixelSfx.playPurifyVictory();

    // Beat 1 -> 2 (1.6s): Cursed valley visibly transforms into the sunlit Purified Valley with cheering villagers & Syntax Relic!
    scheduleTimer(() => {
      setVictoryCutscenePhase('purified');
    }, 1600);

    // Beat 2 -> 3 (4.2s): Show in-stage Victory & Mistake Recap overlay and persist completion!
    scheduleTimer(() => {
      setVictoryCutscenePhase('victory_overlay');
      if (!endedRef.current) {
        endedRef.current = true;
        void onComplete(finalScore, encounters.length);
      }
    }, 4200);
  };

  /** Smooth road transition: hero sprints off-screen right, old encounter slides away left, then new scene enters cleanly! */
  const transitionToNextEncounter = (nextScoreValue: number) => {
    const nextIdx = currentIndex + 1;
    if (nextIdx >= encounters.length) {
      playVictoryPurificationCutscene(nextScoreValue);
      return;
    }

    setScenePhase('exiting');
    setHeroPose('run');
    setHeroWalkingOff(true);
    physicsRef.current?.triggerHeroWalkOff();

    // Swap encounter once old scene has completely passed & faded out
    scheduleTimer(() => {
      setCurrentIndex(nextIdx);
      setScenePhase('entering');
      setHeroPose('run');
    }, 680);

    // Settle hero & new encounter cleanly into active scene
    scheduleTimer(() => {
      setScenePhase('active');
      const nextEnc = encounters[nextIdx];
      setHeroPose(nextEnc?.kind === 'npc' ? 'casual' : 'idle');
    }, 1150);
  };

  /** Dramatic 7-second Defeat Cutscene: Giant Abomination enters -> Monster/NPC flees in fear -> GRABS hero -> BITES with pixel blood -> SWALLOWS -> dark-red in-stage Defeat screen! */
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
    setHeroBark('Uh oh... not again!!');

    // Beat 1 -> 2 (1.5s): Monster or Villager (+ bandits) sees the Abomination, turns terrified, and flees super fast!
    scheduleTimer(() => {
      setDefeatCutscenePhase('flee');
    }, 1500);

    // Beat 2 -> 3 (3.3s): Giant Shadow Abomination reaches out a claw, GRABS the hero off the ground, and pulls them toward its jaws!
    scheduleTimer(() => {
      setDefeatCutscenePhase('grab');
      setHeroFloatingText({
        text: 'GRABBED!!',
        color: 'text-amber-300',
        id: Date.now(),
      });
    }, 3300);

    // Beat 3 -> 4 (4.5s): CRUNCH! Abomination BITES the hero with crimson fangs + pixelated blood splatter!
    scheduleTimer(() => {
      setDefeatCutscenePhase('bite');
      pixelSfx.playAbominationChomp();
      setHeroFloatingText({
        text: 'CRUNCH!!',
        color: 'text-rose-400',
        id: Date.now(),
      });
    }, 4500);

    // Beat 4 -> 5 (5.6s): Hero vanishes as the Abomination SWALLOWS them whole!
    scheduleTimer(() => {
      setHeroEaten(true);
      setDefeatCutscenePhase('swallow');
      pixelSfx.playAbominationGulp();
      setHeroFloatingText({
        text: '*GULP*',
        color: 'text-rose-300',
        id: Date.now(),
      });
    }, 5600);

    // Beat 5 -> 6 (7.0s): Stage turns dark blood-red and shows "Defeated in Syntax Valley!" directly on screen!
    scheduleTimer(() => {
      setDefeatCutscenePhase('eaten_overlay');
      if (!endedRef.current) {
        endedRef.current = true;
        void onFailed(finalScore, encounters.length, 'hearts');
      }
    }, 7000);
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
    if (!currentEncounter || feedback || hintsLeft <= 0 || activeHintText) return;
    setHintsLeft((prev) => Math.max(0, prev - 1));
    pixelSfx.playHintScroll();

    if (currentEncounter.mode === 'multiple_choice') {
      const wrongOption = currentEncounter.shuffledOptions.find((o) => !o.isCorrect);
      if (wrongOption) setEliminatedOptionId(wrongOption.id);
      setActiveHintText(
        `Hint Scroll (${currentEncounter.question.concept}): One wrong choice has been crossed out! Focus on how C++ evaluates ${currentEncounter.question.concept.toLowerCase()}.`
      );
    } else {
      const sample = currentEncounter.question.codingChallenge.sampleSolution.trim();
      const firstWords = sample.split(/\s+/).slice(0, 2).join(' ');
      setActiveHintText(
        `Hint Scroll (${currentEncounter.question.concept}): Try starting with \`${firstWords} ...;\` and remember the semicolon!`
      );
    }
  };

  const handleSubmitAnswer = () => {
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
      if (!selectedOptionId) return;
      const chosen = currentEncounter.shuffledOptions.find((o) => o.id === selectedOptionId);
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
            // Synchronized Active-Frame Hit Trigger — HP ONLY drops after hitbox overlap is confirmed!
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
            scheduleTimer(() => transitionToNextEncounter(nextScore), 220);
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
      <div className={`overflow-hidden border-2 ${frameBorder} bg-[#070d0a] shadow-2xl`}>
        <div className="flex items-center justify-between bg-black px-4 py-2.5 border-b border-white/10">
          <span
            className="text-[9px] font-bold uppercase tracking-widest text-amber-300"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            {scene.chapter}
          </span>
          <button
            type="button"
            onClick={() => setCutsceneStep(3)}
            className="inline-flex items-center gap-1 border border-stone-700 bg-stone-900 px-2.5 py-1 text-[9px] font-bold uppercase text-stone-200 hover:border-amber-400 hover:text-amber-300"
          >
            Skip <FastForward size={11} />
          </button>
        </div>

        <div className="relative h-60 w-full overflow-hidden">
          <PixelForestStageBackdrop tier={tier} purified={isAlreadyPurified} scrolling={cutsceneStep === 0} />

          {cutsceneStep === 0 && (
            <div className="relative z-10 flex h-full w-full items-end justify-between px-6 sm:px-20 pb-[14%]">
              <GiantAbominationSprite />
              <div className="relative flex items-end">
                <span className="pixel-dust absolute -left-3 bottom-3 h-2.5 w-2.5 bg-amber-200/75" />
                <span className="pixel-dust absolute -left-7 bottom-2 h-2 w-2 bg-stone-300/65" style={{ animationDelay: '0.25s' }} />
                {characterReady && (
                  <BattlePixelHero config={characterConfig} pose="run" hasSword={false} scale={2.0} />
                )}
              </div>
            </div>
          )}

          {cutsceneStep === 1 && (
            <div className="relative z-10 flex h-full w-full items-end justify-center gap-4 pb-[14%]">
              {characterReady && (
                <BattlePixelHero config={characterConfig} pose="idle" hasSword={false} scale={2.05} />
              )}
              <div className="flex flex-col items-center mb-1">
                <PixelArcaneBlade className="h-14 w-14 pixel-sword-draw" />
                <div className="mt-1 h-5 w-14 border-2 border-stone-500 bg-stone-700 shadow-inner" />
              </div>
            </div>
          )}

          {cutsceneStep === 2 && (
            <div className="relative z-10 flex h-full w-full items-end justify-between px-10 sm:px-24 pb-[14%]">
              {characterReady && (
                <BattlePixelHero config={characterConfig} pose="idle" hasSword={true} scale={2.05} />
              )}
              <AnimePixelSprite kind="monster" tier={tier} hitFlash={false} purified={isAlreadyPurified} />
            </div>
          )}
        </div>

        <div className="border-t-2 border-amber-500/70 bg-[#0b1116] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span
              className="inline-block bg-amber-400 px-2 py-0.5 text-[8px] font-black uppercase text-amber-950"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              {scene.speaker}
            </span>
            <p className="text-xs sm:text-sm leading-6 text-emerald-50">{scene.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setCutsceneStep((prev) => ((prev + 1) as 0 | 1 | 2 | 3))}
            className="shrink-0 inline-flex items-center justify-center gap-2 border-2 border-amber-400 bg-amber-400 px-4 py-2.5 text-[10px] font-black uppercase text-amber-950 hover:bg-amber-300"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            {cutsceneStep === 2 ? 'Start' : 'Next'} <ArrowRight size={13} />
          </button>
        </div>
      </div>
    );
  }

  // ── FAILED RUN SCREEN (Timeout / Anti-Cheat; Hearts defeat stays right inside the dark-red game stage!) ──
  if (runEnded === 'timeout' || runEnded === 'anticheat') {
    const title =
      runEnded === 'timeout'
        ? 'Time Expired!'
        : runEnded === 'anticheat'
          ? 'Run Terminated (Anti-Cheat)'
          : 'Defeated in Syntax Valley!';
    const detail =
      runEnded === 'timeout'
        ? 'The whole-realm countdown reached 00:00. Your prior personal best remains safe.'
        : runEnded === 'anticheat'
          ? 'Tab switching drained your remaining shields. Stay on this tab to complete timed realms.'
          : `You ran out of shield hearts against the ${monsterMeta.name}. Your prior personal best remains preserved.`;

    return (
      <div className="border-2 border-rose-700 bg-[#180a0d] p-8 text-center space-y-4">
        <ShieldAlert size={44} className="mx-auto text-rose-400" />
        <h2 className="text-xl font-black text-rose-200">{title}</h2>
        <p className="mx-auto max-w-lg text-xs leading-6 text-stone-300">{detail}</p>
        <p className="text-xs font-mono text-amber-300">
          Encounters Cleared: {score} / {encounters.length}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-5 py-2.5 text-xs font-black uppercase text-amber-950 hover:bg-amber-300"
          >
            <RotateCcw size={14} /> Retry (New Random Run)
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 border border-stone-600 bg-stone-900 px-5 py-2.5 text-xs font-bold uppercase text-stone-200 hover:border-stone-400"
          >
            <LogOut size={14} /> Exit to Realms
          </button>
        </div>
      </div>
    );
  }

  if (!currentEncounter) return null;

  const isLowTime = remainingSeconds !== null && remainingSeconds <= 60;
  const isMidTime = remainingSeconds !== null && remainingSeconds <= 120 && remainingSeconds > 60;
  // Authoritative HP driven directly by physics engine's active-frame hit detection!
  const enemyHpCurrent = enemyDefeated ? 0 : phys.enemyHp;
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
    <div className="space-y-4">
      {/* ── TOP HUD BAR (Stage, Hearts, Whole-Realm Timer, Anti-Cheat) ── */}
      <div className={`flex flex-wrap items-center justify-between gap-3 border-2 ${frameBorder} bg-[#09120e] px-4 py-3`}>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="border border-amber-500/70 bg-amber-950/70 px-2.5 py-1 text-[9px] font-black uppercase text-amber-300"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            SYNTAX VALLEY · {tier.toUpperCase()}
          </span>
          <span className="text-xs font-mono font-bold text-emerald-200">
            Stage {currentIndex + 1}/{encounters.length}
          </span>
          <span className="text-xs font-mono text-lime-300">Score: {score}</span>
          {streak >= 2 && (
            <span
              className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[9px] font-black uppercase ${
                streak >= 3
                  ? 'animate-pulse border-yellow-400 bg-amber-950/90 text-yellow-300'
                  : 'border-amber-600/70 bg-amber-950/60 text-amber-200'
              }`}
            >
              <Flame size={11} /> {streak}x Streak
            </span>
          )}
          <span
            className={`border px-2 py-0.5 text-[9px] font-black uppercase ${
              isMapPurified
                ? 'border-emerald-400/80 bg-emerald-950/80 text-emerald-200'
                : 'border-purple-500/70 bg-purple-950/80 text-purple-200'
            }`}
          >
            {isMapPurified ? 'Purified Realm' : 'Cursed Realm'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleSfx}
            title={sfxMuted ? 'Unmute 8-bit SFX' : 'Mute 8-bit SFX'}
            className="inline-flex items-center gap-1 border border-emerald-700 bg-emerald-950/70 px-2 py-1 text-[9px] font-bold uppercase text-emerald-200 hover:border-amber-400"
          >
            {sfxMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
            <span>{sfxMuted ? 'Muted' : 'SFX'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleBgm}
            title={bgmMuted ? 'Turn on 8-bit BGM' : 'Mute 8-bit BGM'}
            className={`inline-flex items-center gap-1 border px-2 py-1 text-[9px] font-bold uppercase hover:border-amber-400 ${
              bgmMuted
                ? 'border-stone-700 bg-stone-900 text-stone-400'
                : 'border-sky-700 bg-sky-950/70 text-sky-200'
            }`}
          >
            <Music size={12} />
            <span>{bgmMuted ? 'BGM Off' : 'BGM'}</span>
          </button>

          {/* 3 Shields + 1 Final Survival Life Heart! */}
          <div className="flex items-center gap-1" aria-label={`${shieldsLeft} shields and ${finalLifeLeft} final life remaining`}>
            {[1, 2, 3].map((s) => (
              <Shield
                key={s}
                size={15}
                className={s <= shieldsLeft ? 'fill-sky-400 text-sky-300' : 'text-stone-700'}
              />
            ))}
            <span className="mx-0.5 text-[10px] text-stone-600">+</span>
            <Heart
              size={16}
              className={
                finalLifeLeft > 0
                  ? isFinalSurvivalLife
                    ? 'animate-pulse fill-rose-500 text-rose-300 drop-shadow-[0_0_8px_rgba(244,63,94,0.95)]'
                    : 'fill-rose-500 text-rose-400'
                  : 'text-stone-700'
              }
            />
          </div>

          {isFinalSurvivalLife && defeatCutscenePhase === 'none' && (
            <span className="animate-pulse border border-rose-500 bg-rose-950 px-2 py-0.5 text-[9px] font-black uppercase text-rose-200">
              FINAL LIFE!
            </span>
          )}

          {remainingSeconds !== null ? (
            <div
              className={`inline-flex items-center gap-1.5 border px-3 py-1 font-mono text-xs font-black ${
                isLowTime
                  ? 'animate-pulse border-rose-500 bg-rose-950 text-rose-200'
                  : isMidTime
                    ? 'border-amber-500 bg-amber-950 text-amber-200'
                    : 'border-sky-600 bg-sky-950/80 text-sky-200'
              }`}
            >
              <Clock size={14} />
              <span>{formatCountdown(remainingSeconds)}</span>
            </div>
          ) : (
            <span className="border border-emerald-800 bg-emerald-950/70 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
              Untimed
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1 border px-2 py-1 text-[9px] font-bold uppercase ${
              tabSwitches > 0
                ? 'border-rose-500 bg-rose-950 text-rose-200'
                : 'border-emerald-700 bg-emerald-950/70 text-emerald-300'
            }`}
            title="Switching browser tabs during a live run deducts 1 shield heart"
          >
            <ShieldAlert size={11} /> Anti-Cheat
          </span>

          <button
            type="button"
            onClick={onExit}
            className="border border-stone-700 bg-stone-900 px-2.5 py-1 text-[10px] font-bold uppercase text-stone-300 hover:border-amber-400"
          >
            Exit
          </button>
        </div>
      </div>

      {antiCheatWarning && (
        <div role="alert" className="flex items-center gap-2 border-2 border-rose-500 bg-rose-950/80 px-4 py-2.5 text-xs text-rose-100">
          <AlertTriangle size={16} className="shrink-0 text-rose-300" />
          <span>{antiCheatWarning}</span>
        </div>
      )}

      {/* ── STAGE PROGRESS MINI-MAP ROAD BAR ── */}
      <div className="flex items-center gap-2 border border-emerald-900/80 bg-[#07110d] px-3 py-1.5">
        <span className="text-[9px] font-black uppercase tracking-wider text-emerald-300/80 shrink-0">
          VALLEY ROAD
        </span>
        <div className="relative flex flex-1 items-center justify-between">
          <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-emerald-900/80" />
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
                        : 'h-2 w-2 border-stone-700 bg-stone-900'
                }`}
              >
                {enc.isBoss ? '★' : ''}
              </span>
            );
          })}
        </div>
        <span className="text-[9px] font-mono font-bold text-amber-300 shrink-0">
          {Math.round(((currentIndex + 1) / encounters.length) * 100)}%
        </span>
      </div>

      {/* ── 2D HORIZONTAL SIDE-VIEW ANIME PIXEL-ART BATTLEFIELD ── */}
      <div className={`overflow-hidden border-2 ${frameBorder} bg-[#09120e] shadow-xl ${critShake ? 'stage-crit-shake' : ''}`}>
        <div
          className={`relative w-full overflow-hidden border-b-2 border-black/70 transition-all duration-500 ${
            defeatCutscenePhase === 'eaten_overlay' || victoryCutscenePhase === 'victory_overlay'
              ? 'min-h-[21rem]'
              : 'h-64'
          }`}
        >
          <PixelForestStageBackdrop
            tier={tier}
            purified={isMapPurified}
            progressRatio={encounters.length > 1 ? currentIndex / (encounters.length - 1) : 0}
            cameraOffsetX={phys.cameraOffsetX}
            scrolling={
              defeatCutscenePhase === 'none' &&
              victoryCutscenePhase === 'none' &&
              (phys.scrollSpeed > 25 || scenePhase !== 'active')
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

          {/* PURIFICATION SHOCKWAVE & VICTORY CUTSCENE */}
          {victoryCutscenePhase === 'wave' && (
            <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
              <div className="purify-wave-anim h-32 w-32 rounded-full border-4 border-amber-300 bg-emerald-400/35 shadow-[0_0_50px_rgba(52,211,153,0.95)]" />
              <span
                className="absolute top-4 border-2 border-amber-300 bg-emerald-950/95 px-3 py-1 text-[9px] font-black uppercase text-amber-200"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                PURIFYING SYNTAX VALLEY...
              </span>
            </div>
          )}

          {victoryCutscenePhase === 'purified' && (
            <div className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-2">
              <span
                className="border-2 border-amber-300 bg-emerald-950/95 px-3 py-1 text-[9px] font-black uppercase text-amber-200 shadow"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                THE CURSE IS BROKEN! VALLEY PURIFIED!
              </span>
              <PixelSyntaxRelic />
            </div>
          )}

          {/* IN-STAGE VICTORY & MISTAKE RECAP OVERLAY */}
          {victoryCutscenePhase === 'victory_overlay' && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#061c14]/92 px-5 py-5 text-center space-y-3 border-2 border-emerald-400/80 overflow-y-auto">
              <div className="flex items-center gap-2 text-amber-300">
                <Trophy size={28} />
                <h2 className="text-lg sm:text-xl font-black uppercase tracking-wide text-emerald-100">
                  Syntax Valley Purified!
                </h2>
              </div>
              {survivalUnits === 4 && missedItems.length === 0 && (
                <span className="inline-flex items-center gap-1.5 border border-amber-400 bg-amber-950/90 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                  <Award size={13} /> FLAWLESS PURIFIER MEDAL!
                </span>
              )}
              <p className="text-xs font-mono text-amber-200">
                Score: {score}/{encounters.length} · Best Streak: {maxStreak}x · Realm Permanently Purified!
              </p>

              {/* AI Study Coach Tip + Mistake Recap Card */}
              <div className="w-full max-w-lg border border-emerald-700/70 bg-black/55 p-3 text-left space-y-1.5">
                <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-sky-300">
                  <Brain size={12} /> AI Study Coach:
                </p>
                <p className="text-[11px] leading-4 text-emerald-100/90">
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
                  className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300"
                >
                  <RotateCcw size={14} /> Replay Purified Realm
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex items-center gap-2 border border-emerald-500 bg-emerald-950 px-4 py-2 text-xs font-bold uppercase text-emerald-100 hover:border-amber-400"
                >
                  <LogOut size={14} /> Return to Realms
                </button>
              </div>
            </div>
          )}

          {/* Smooth Cinematic Scene-Pass Transition Overlay */}
          <div
            className={`pointer-events-none absolute inset-0 z-40 bg-[#050b08] transition-opacity duration-300 ${
              scenePhase === 'exiting' ? 'opacity-75' : 'opacity-0'
            }`}
          />

          {/* Crimson Danger Pulse during Defeat Cutscene */}
          {defeatCutscenePhase !== 'none' && defeatCutscenePhase !== 'eaten_overlay' && (
            <div className="pointer-events-none absolute inset-0 z-30 bg-rose-950/35 animate-pulse" />
          )}

          {/* Defeat Cutscene Banner & Skip */}
          {defeatCutscenePhase !== 'none' && defeatCutscenePhase !== 'eaten_overlay' && (
            <div className="absolute inset-x-0 top-2 z-50 flex items-center justify-between px-4">
              <span
                className="border border-rose-500 bg-rose-950/95 px-2.5 py-1 text-[8px] font-black uppercase tracking-widest text-rose-200 shadow"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                {defeatCutscenePhase === 'abomination_enter'
                  ? 'THE SHADOW ABOMINATION CAUGHT UP!'
                  : defeatCutscenePhase === 'flee'
                    ? 'EVERYONE FLEES IN TERROR!'
                    : defeatCutscenePhase === 'grab'
                      ? 'IT GRABBED YOU!!'
                      : defeatCutscenePhase === 'bite'
                        ? 'CRUNCH!! DEVOURED!!'
                        : '*GULP* SWALLOWED WHOLE...'}
              </span>
              <button
                type="button"
                onClick={() => {
                  clearScheduledTimers();
                  setHeroEaten(true);
                  setDefeatCutscenePhase('eaten_overlay');
                  if (!endedRef.current) {
                    endedRef.current = true;
                    void onFailed(score, encounters.length, 'hearts');
                  }
                }}
                className="border border-stone-600 bg-black/80 px-2.5 py-1 text-[9px] font-bold uppercase text-stone-200 hover:border-amber-400"
              >
                Skip
              </button>
            </div>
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
            {/* DEFEAT CUTSCENE: Giant Shadow Abomination stalks in, grabs, bites (pixel blood!), and swallows the player! */}
            {defeatCutscenePhase !== 'none' && (
              <div
                className={`absolute bottom-[15.8%] left-2 z-30 flex items-end transition-all duration-500 ${
                  defeatCutscenePhase === 'bite'
                    ? 'abomination-bite'
                    : defeatCutscenePhase === 'swallow'
                      ? 'abomination-swallow'
                      : ''
                }`}
              >
                <GiantAbominationSprite />
                {defeatCutscenePhase === 'grab' && (
                  <div className="-ml-10 mb-14 z-40">
                    <PixelAbominationGrabClaw />
                  </div>
                )}
                {defeatCutscenePhase === 'swallow' && heroFloatingText && (
                  <span
                    key={heroFloatingText.id}
                    className="pixel-float-text -ml-8 mb-24 whitespace-nowrap text-[10px] font-black uppercase text-rose-300 drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    {heroFloatingText.text}
                  </span>
                )}
              </div>
            )}

            {/* Pixelated blood puddle left on the stone road after the Abomination bites & swallows! */}
            {(defeatCutscenePhase === 'bite' || defeatCutscenePhase === 'swallow') && (
              <svg
                viewBox="0 0 32 8"
                shapeRendering="crispEdges"
                className="pointer-events-none absolute bottom-[8px] left-[22%] z-10 h-4 w-20"
                style={{ imageRendering: 'pixelated' }}
                aria-hidden="true"
              >
                <rect x="4" y="3" width="24" height="3" fill="#7f1d1d" />
                <rect x="8" y="2" width="16" height="4" fill="#b91c1c" />
                <rect x="11" y="3" width="8" height="2" fill="#dc2626" />
                <rect x="2" y="5" width="4" height="2" fill="#991b1b" />
                <rect x="26" y="4" width="4" height="2" fill="#991b1b" />
              </svg>
            )}

            {/* Left Side: Physics-Driven Hero (Momentum walk/run, parabolic gravity jump, 5-phase sword attacks) */}
            {!heroEaten && (
              <div
                className={`absolute z-20 flex flex-col items-center ${
                  defeatCutscenePhase === 'grab' || defeatCutscenePhase === 'bite'
                    ? 'transition-all duration-500 ease-in-out'
                    : ''
                } ${
                  attackMotion === 'shocked' ? 'hero-anim-shocked' : ''
                }`}
                style={{
                  left:
                    defeatCutscenePhase === 'grab'
                      ? '21%'
                      : defeatCutscenePhase === 'bite'
                        ? '13%'
                        : defeatCutscenePhase !== 'none'
                          ? '36%'
                          : `${(phys.heroX / STAGE_LOGICAL_WIDTH) * 100}%`,
                  bottom:
                    defeatCutscenePhase !== 'none'
                      ? '15.8%'
                      : `calc(15.8% + ${Math.round(phys.heroY * 0.24)}px)`,
                  transform:
                    defeatCutscenePhase === 'grab'
                      ? 'translateX(-50%) translateY(-36px) rotate(-14deg)'
                      : defeatCutscenePhase === 'bite'
                        ? 'translateX(-50%) translateY(-42px) scale(0.82) rotate(-24deg)'
                        : `translateX(-50%) scaleX(${phys.heroSquashX.toFixed(3)}) scaleY(${phys.heroSquashY.toFixed(3)}) rotate(${phys.heroTiltDeg.toFixed(2)}deg)`,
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
                {heroBark && defeatCutscenePhase !== 'eaten_overlay' && (
                  <div className="mb-1 max-w-[175px] border-2 border-amber-400/90 bg-[#0f172a]/95 px-2 py-0.5 text-center text-[8px] font-black leading-3 text-amber-200 shadow-[0_2px_0_#000]">
                    &ldquo;{heroBark}&rdquo;
                  </div>
                )}
                {defeatCutscenePhase === 'none' && (
                  shieldsLeft > 0 ? (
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
                  )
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
                    <BattlePixelHero
                      config={characterConfig}
                      pose={heroPose}
                      animState={defeatCutscenePhase !== 'none' ? 'SHOCKED' : phys.heroState}
                      animFrame={defeatCutscenePhase !== 'none' ? undefined : phys.heroAnimFrame}
                      facing={defeatCutscenePhase !== 'none' ? 1 : phys.heroFacing}
                      hasSword={currentEncounter.kind === 'monster' || banditSwordDrawn}
                      damageLevel={heroDamageLevel}
                      scale={2.05}
                    />
                  </div>
                )}
                {(vfxType === 'hurt' || vfxType === 'monster_claw' || vfxType === 'monster_slam' || vfxType === 'monster_blitz') && (
                  <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                    <PixelSlashVfx variant={vfxType} />
                  </div>
                )}
                {defeatCutscenePhase === 'bite' && (
                  <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
                    <PixelChompVfx withBlood={true} />
                  </div>
                )}
              </div>
            )}

            {/* Right Side: Physics-Driven Monster OR Individualized NPC (+ Carriage/Crates OR 3 Bandits + Need Icon) */}
            <div
              className={`absolute z-20 flex flex-col items-center ${
                defeatCutscenePhase === 'flee' ||
                defeatCutscenePhase === 'grab' ||
                defeatCutscenePhase === 'bite' ||
                defeatCutscenePhase === 'swallow'
                  ? 'entity-flee-fear'
                  : scenePhase === 'exiting'
                    ? 'transition-all duration-500 ease-in -translate-x-40 opacity-0'
                    : scenePhase === 'entering'
                      ? 'transition-all duration-500 ease-out translate-x-28 opacity-0'
                      : ''
              }`}
              style={{
                left: `${(phys.enemyX / STAGE_LOGICAL_WIDTH) * 100}%`,
                bottom: `calc(15.8% + ${Math.round(phys.enemyY * 0.24)}px)`,
                opacity: scenePhase === 'active' && defeatCutscenePhase === 'none' ? phys.enemyOpacity : undefined,
                transform:
                  scenePhase === 'active' && defeatCutscenePhase === 'none'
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
          </div>
        </div>

        {/* ── RPG ENCOUNTER DIALOGUE & CHALLENGE PANEL ── */}
        <div className="p-5 space-y-4">
          <div
            onCopy={(e) => e.preventDefault()}
            className="select-none border border-emerald-900 bg-[#050d0a] p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
              <span className="font-black uppercase tracking-wider text-sky-300">
                {currentEncounter.question.cloCode} · {currentEncounter.question.concept}
              </span>
              <span className="text-emerald-300/65">
                {currentEncounter.kind === 'npc'
                  ? 'Villager Dialogue · Multiple Choice'
                  : 'Monster Battle · Live C++ Coding'}
              </span>
            </div>

            <p className="text-xs italic text-amber-200/90 leading-5">
              &ldquo;
              {currentEncounter.kind === 'npc'
                ? currentEncounter.question.npcDialogue
                : currentEncounter.question.monsterFlavor}
              &rdquo;
            </p>

            <p className="text-sm font-bold text-emerald-50">
              {currentEncounter.mode === 'coding'
                ? currentEncounter.question.codingChallenge.instruction
                : currentEncounter.question.prompt}
            </p>

            {currentEncounter.mode === 'multiple_choice' && (
              <pre className="overflow-x-auto border border-emerald-900/90 bg-black/70 p-3 font-mono text-xs text-lime-300">
                <code>{currentEncounter.question.code}</code>
              </pre>
            )}
          </div>

          {currentEncounter.mode === 'coding' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-fuchsia-300">
                <span className="inline-flex items-center gap-1.5">
                  <Code2 size={13} /> Write C++ to Strike the {monsterMeta.name}
                </span>
                <span className="text-stone-400">End statements with `;`</span>
              </div>
              <div className="overflow-hidden border-2 border-fuchsia-700/70 bg-[#050c0a] focus-within:border-amber-400">
                {codingStarterParts.commentTip && (
                  <div
                    aria-label="Read-only C++ tip"
                    className="select-none border-b border-fuchsia-900/60 bg-[#081511] px-3 py-2 font-mono text-[11px] text-emerald-400/80"
                  >
                    {codingStarterParts.commentTip}
                  </div>
                )}
                <textarea
                  rows={3}
                  spellCheck={false}
                  disabled={Boolean(feedback)}
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value)}
                  placeholder="Type your C++ code here..."
                  className="w-full bg-transparent p-3 font-mono text-xs text-lime-200 placeholder:text-stone-600 focus:outline-none disabled:opacity-70"
                />
              </div>
              {/* Quick-Tap C++ Syntax Helper Chips */}
              {!feedback && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[9px] font-bold uppercase text-stone-400">Quick Insert:</span>
                  {['int', 'double', 'string', 'bool', 'char', 'cout <<', ';'].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => appendCppSnippet(chip)}
                      className="border border-emerald-800 bg-[#091812] px-2 py-0.5 font-mono text-[10px] font-bold text-lime-300 hover:border-amber-400 hover:text-amber-200"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {currentEncounter.shuffledOptions.map((option, optIdx) => {
                const isSelected = selectedOptionId === option.id;
                const isEliminated = eliminatedOptionId === option.id;
                const letter = ['A', 'B', 'C'][optIdx];
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={Boolean(feedback) || isEliminated}
                    onClick={() => setSelectedOptionId(option.id)}
                    className={`border-2 p-3 text-left font-mono text-xs transition ${
                      isEliminated && !feedback
                        ? 'border-stone-800 bg-stone-950/60 text-stone-600 line-through opacity-50 cursor-not-allowed'
                        : feedback
                          ? option.isCorrect
                            ? 'border-emerald-400 bg-emerald-950/80 text-emerald-100'
                            : isSelected
                              ? 'border-rose-500 bg-rose-950/70 text-rose-100'
                              : 'border-stone-800 bg-[#0a120e] text-stone-500'
                          : isSelected
                            ? 'border-amber-400 bg-amber-950/80 text-amber-100'
                            : 'border-emerald-800 bg-[#0a1912] text-emerald-100 hover:border-amber-500/70'
                    }`}
                  >
                    <span className="mr-2 inline-block border border-amber-500/50 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                      {letter}
                    </span>
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {activeHintText && !feedback && (
            <div className="flex items-start gap-2 border-2 border-amber-500/70 bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-100">
              <ScrollText size={15} className="mt-0.5 shrink-0 text-amber-300" />
              <span>{activeHintText}</span>
            </div>
          )}

          {!feedback ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSubmitAnswer}
                disabled={
                  currentEncounter.mode === 'multiple_choice'
                    ? !selectedOptionId
                    : !studentCode.trim()
                }
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 border-2 border-amber-400 bg-amber-400 px-6 py-2.5 text-xs font-black uppercase tracking-wider text-amber-950 hover:bg-amber-300 disabled:opacity-50"
              >
                {currentEncounter.kind === 'monster' ? <Sword size={15} /> : <Sparkles size={15} />}
                <span>
                  {currentEncounter.kind === 'monster'
                    ? currentEncounter.isBoss
                      ? `Strike ${activeMonsterName}`
                      : 'Run C++ & Strike'
                    : 'Answer Villager'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleUseHintScroll}
                disabled={hintsLeft <= 0 || Boolean(activeHintText)}
                className="inline-flex items-center gap-1.5 border border-amber-500/60 bg-amber-950/50 px-3.5 py-2.5 text-[11px] font-bold uppercase text-amber-200 hover:border-amber-300 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ScrollText size={14} />
                <span>Hint Scroll ({hintsLeft} left)</span>
              </button>
            </div>
          ) : (
            <div
              className={`border-2 p-4 space-y-2 ${
                feedback.isCorrect
                  ? 'border-emerald-500 bg-emerald-950/70 text-emerald-100'
                  : 'border-rose-500 bg-rose-950/70 text-rose-100'
              }`}
            >
              <div className="flex items-center gap-2 font-black text-xs uppercase">
                {feedback.isCorrect ? (
                  <CheckCircle2 size={16} className="text-emerald-300" />
                ) : (
                  <XCircle size={16} className="text-rose-300" />
                )}
                <span>{feedback.message}</span>
              </div>
              <p className="text-xs leading-5 opacity-90">{feedback.explanation}</p>
              {feedback.sampleSolution && (
                <p className="font-mono text-[11px] text-lime-300">
                  Sample C++: <code>{feedback.sampleSolution}</code>
                </p>
              )}
              <div className="pt-2">
                {feedback.isCorrect ? (
                  <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    <Sparkles size={13} className="animate-pulse" />
                    {currentIndex + 1 >= encounters.length
                      ? 'Finishing Syntax Valley...'
                      : 'Moving on to the next encounter...'}
                  </p>
                ) : survivalUnits === 0 ? (
                  <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-rose-300">
                    <ShieldAlert size={13} />
                    {defeatCutscenePhase === 'eaten_overlay'
                      ? 'Review your mistake above, then Retry or Exit on the stage.'
                      : 'Final life lost — the Shadow Abomination is closing in...'}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleNextEncounter}
                    disabled={heroPose === 'run'}
                    className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-5 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300 disabled:opacity-60"
                  >
                    {currentIndex + 1 >= encounters.length
                      ? 'Finish Syntax Valley'
                      : 'I Understand — Continue'}{' '}
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
