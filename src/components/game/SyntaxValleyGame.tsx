'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
  Clock,
  ShieldAlert,
  Sword,
  MessageSquare,
  Code2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  LogOut,
  FastForward,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import {
  GeneratedSyntaxEncounter,
  SYNTAX_VALLEY_MONSTERS,
  evaluateSyntaxCodingAnswer,
  generateSyntaxValleyRun,
} from '@/lib/game-engine/syntax-valley-bank';
import {
  CharacterConfig,
} from '@/components/character/PixelCharacter';
import {
  BattlePixelHero,
  BattleHeroPose,
} from '@/components/game/BattlePixelHero';
import {
  AnimePixelSprite,
  GiantAbominationSprite,
  NpcMood,
  PixelArcaneBlade,
  PixelForestStageBackdrop,
  PixelSlashVfx,
} from './PixelBattleSprites';

interface SyntaxValleyGameProps {
  tier: GameDifficultyTier;
  characterConfig: CharacterConfig;
  characterReady: boolean;
  timerSeconds: number | null;
  onComplete: (correctCount: number, totalEncounters: number) => Promise<void> | void;
  onFailed: (
    correctCount: number,
    totalEncounters: number,
    reason: 'hearts' | 'timeout' | 'anticheat'
  ) => Promise<void> | void;
  onExit: () => void;
}

const NPC_IDLE_LINES = [
  'My supply crate spilled! Help me check this C++!',
  'Ouch! I got scraped fleeing a beast—please help!',
  'Our settlement ledger won’t compile… any ideas?',
  'Traveler! Can you fix this C++ line for us?',
  'I dropped my lantern notes on the bridge—help!',
];

const NPC_HELPED_LINES = [
  'Oh thank goodness! That worked right away—safe travels, student!',
  'You really know your C++! My ledger compiles cleanly now, thank you!',
  'Phew, you’re a lifesaver! Our whole settlement owes you one!',
  'Bless you, traveler! Everything is sorted—good luck ahead!',
  'That fixed it completely! Take care out there in the valley!',
];

const NPC_FAILED_REACTIONS: Array<{ mood: Exclude<NpcMood, 'neutral' | 'happy'>; line: string }> = [
  {
    mood: 'mad',
    line: 'Ugh! That broke my code even worse! Did you even review your notes?!',
  },
  {
    mood: 'disappointed',
    line: '*sigh*... I was really counting on a PLMun student to know that one.',
  },
  {
    mood: 'sad',
    line: 'Oh no... it still won’t compile. What am I going to do now...?',
  },
  {
    mood: 'mad',
    line: 'Hey! That’s completely wrong—now I have to redo the whole ledger!',
  },
  {
    mood: 'disappointed',
    line: 'Hmm... no, that’s not right at all. I guess I’ll fix it myself...',
  },
  {
    mood: 'sad',
    line: '*sniff* That didn’t help... I really thought you could save my stall...',
  },
];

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
  timerSeconds,
  onComplete,
  onFailed,
  onExit,
}: SyntaxValleyGameProps) {
  const monsterMeta = SYNTAX_VALLEY_MONSTERS[tier];
  const monsterMaxHp = tier === 'easy' ? 100 : tier === 'intermediate' ? 250 : 500;
  const monsterLv = tier === 'easy' ? 'LV.2' : tier === 'intermediate' ? 'LV.6' : 'BOSS LV.10';

  const [encounters, setEncounters] = useState<GeneratedSyntaxEncounter[]>(() =>
    generateSyntaxValleyRun(tier)
  );
  const [cutsceneStep, setCutsceneStep] = useState<0 | 1 | 2 | 3>(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [score, setScore] = useState(0);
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
  const attackCycleRef = useRef(0);
  const npcActCycleRef = useRef(0);
  const npcFailCycleRef = useRef(0);
  const timersRef = useRef<number[]>([]);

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
    return () => clearScheduledTimers();
  }, []);

  const [tabSwitches, setTabSwitches] = useState(0);
  const [antiCheatWarning, setAntiCheatWarning] = useState<string | null>(null);
  const [runEnded, setRunEnded] = useState<'none' | 'hearts' | 'timeout' | 'anticheat' | 'completed'>('none');
  const endedRef = useRef(false);

  const currentEncounter = encounters[currentIndex] || null;

  useEffect(() => {
    if (currentEncounter?.mode === 'coding') {
      setStudentCode(currentEncounter.question.codingChallenge.starterCode);
    } else {
      setStudentCode('');
    }
    setSelectedOptionId(null);
    setFeedback(null);
    setHitFlash(false);
    setVfxType('none');
    setFloatingText(null);
    setHeroFloatingText(null);
    setHeroEngaged(false);
    setHeroWalkingOff(false);
    setHeroJumpArc(false);
    setMonsterEngaged(false);
    setMonsterActionAnim('none');
    setNpcMood('neutral');
    setNpcBubbleText(null);
    setAttackMotion('none');
    setHeroPose(currentEncounter?.kind === 'npc' ? 'casual' : 'idle');
  }, [currentIndex, currentEncounter]);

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
    if (cutsceneStep < 3 || runEnded !== 'none' || remainingSeconds === null) return;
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
        setHearts((prevHearts) => {
          const nextHearts = Math.max(0, prevHearts - 1);
          if (nextHearts === 0) {
            endedRef.current = true;
            setRunEnded('anticheat');
            setAntiCheatWarning(
              'Anti-Cheat Triggered: You switched tabs and lost your final shield. This run has ended.'
            );
            void onFailed(score, encounters.length, 'anticheat');
          } else {
            setAntiCheatWarning(
              `Anti-Cheat Warning (${nextCount}): Tab switching is prohibited during Syntax Valley! (-1 Shield)`
            );
          }
          return nextHearts;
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

  const handleSubmitAnswer = () => {
    if (!currentEncounter || feedback || runEnded !== 'none') return;

    let isCorrect = false;
    let message = '';
    let sampleSolution: string | undefined;
    let chosenNpcReaction: { mood: Exclude<NpcMood, 'neutral' | 'happy'>; line: string } | null = null;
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
        chosenNpcHelpedLine = NPC_HELPED_LINES[currentIndex % NPC_HELPED_LINES.length];
        message = `${currentEncounter.npcName}: "${chosenNpcHelpedLine}"`;
      } else {
        chosenNpcReaction = NPC_FAILED_REACTIONS[npcFailCycleRef.current % NPC_FAILED_REACTIONS.length];
        npcFailCycleRef.current += 1;
        message = `${currentEncounter.npcName}: "${chosenNpcReaction.line}" (-1 Shield)`;
      }
    }

    const nextScore = isCorrect ? score + 1 : score;
    const nextHearts = isCorrect ? hearts : Math.max(0, hearts - 1);

    setScore(nextScore);
    setHearts(nextHearts);

    if (isCorrect) {
      if (currentEncounter.kind === 'monster') {
        // Cycle between Heavy Swing, Jump Slash, and Quick Slice x3 — dashing FACE-TO-FACE with the monster!
        const attackStyles: Array<{
          pose: 'swing' | 'jump_attack' | 'quick_slice';
          label: string;
        }> = [
          { pose: 'swing', label: `HEAVY SWING! -${monsterMaxHp}` },
          { pose: 'jump_attack', label: `JUMP SLASH! -${monsterMaxHp}` },
          { pose: 'quick_slice', label: `QUICK SLICE x3! -${monsterMaxHp}` },
        ];
        const chosenAttack = attackStyles[attackCycleRef.current % attackStyles.length];
        attackCycleRef.current += 1;

        // Step 1: Dash right up to the monster's face!
        setHeroPose('run');
        setHeroEngaged(true);
        if (chosenAttack.pose === 'jump_attack') setHeroJumpArc(true);

        // Step 2: Execute the strike directly on the monster's body
        scheduleTimer(() => {
          setHeroPose(chosenAttack.pose);
          setAttackMotion(chosenAttack.pose);
          setVfxType('attack');
          setHitFlash(true);
          setFloatingText({
            text: chosenAttack.label,
            color: 'text-amber-300',
            id: Date.now(),
          });
        }, 220);

        // Step 3: Automatically walk/run forward off-screen to the next encounter!
        scheduleTimer(() => {
          setHeroJumpArc(false);
          setAttackMotion('none');
          setVfxType('none');
          setHeroPose('run');
          setHeroWalkingOff(true);
        }, 1250);

        scheduleTimer(() => {
          if (endedRef.current) return;
          const nextIdx = currentIndex + 1;
          if (nextIdx >= encounters.length) {
            endedRef.current = true;
            setRunEnded('completed');
            void onComplete(nextScore, encounters.length);
          } else {
            setCurrentIndex(nextIdx);
          }
        }, 1950);
      } else {
        // Disarmed & friendly: walk up to the villager and perform 1 of 3 animated helper acts!
        const npcActs: Array<{
          vfx: 'heal' | 'give_item' | 'pick_up';
          label: string;
        }> = [
          { vfx: 'heal', label: '+HEALED VILLAGER!' },
          { vfx: 'give_item', label: '+GAVE SUPPLIES!' },
          { vfx: 'pick_up', label: '+HELPED PICK UP!' },
        ];
        const chosenAct = npcActs[npcActCycleRef.current % npcActs.length];
        npcActCycleRef.current += 1;

        setHeroPose('run');
        setHeroEngaged(true);

        scheduleTimer(() => {
          setHeroPose('cheer');
          setVfxType(chosenAct.vfx);
          setHitFlash(true);
          setNpcMood('happy');
          if (chosenNpcHelpedLine) setNpcBubbleText(chosenNpcHelpedLine);
          setFloatingText({
            text: chosenAct.label,
            color: 'text-emerald-300',
            id: Date.now(),
          });
        }, 240);

        // Automatically walk away toward the next encounter after helping the villager!
        scheduleTimer(() => {
          setVfxType('none');
          setHeroPose('run');
          setHeroWalkingOff(true);
        }, 1500);

        scheduleTimer(() => {
          if (endedRef.current) return;
          const nextIdx = currentIndex + 1;
          if (nextIdx >= encounters.length) {
            endedRef.current = true;
            setRunEnded('completed');
            void onComplete(nextScore, encounters.length);
          } else {
            setCurrentIndex(nextIdx);
          }
        }, 2200);
      }
    } else if (currentEncounter.kind === 'monster') {
      if (tier === 'easy') {
        // EASY — Forest Slime: 3 cute bouncy small hops toward the player!
        setMonsterActionAnim('slime_hops');
        setMonsterEngaged(true);

        scheduleTimer(() => {
          setHeroPose('hurt');
          setAttackMotion('hurt');
          setVfxType('monster_slam');
          setHeroFloatingText({
            text: 'SLIME BONK! -1 SHIELD',
            color: 'text-rose-400',
            id: Date.now(),
          });
        }, 420);

        scheduleTimer(() => {
          setMonsterEngaged(false);
          setMonsterActionAnim('none');
          setHeroPose('idle');
          setAttackMotion('none');
          setVfxType('none');
        }, 1200);
      } else if (tier === 'intermediate') {
        // INTERMEDIATE — Horned River Troll: Goofy, frantic crazy waddle-sprint toward the player!
        setMonsterActionAnim('troll_crazy');
        setMonsterEngaged(true);

        scheduleTimer(() => {
          setHeroPose('hurt');
          setAttackMotion('hurt');
          setVfxType('monster_claw');
          setHeroFloatingText({
            text: 'TROLL STAMPEDE! -1 SHIELD',
            color: 'text-rose-400',
            id: Date.now(),
          });
        }, 380);

        scheduleTimer(() => {
          setMonsterEngaged(false);
          setMonsterActionAnim('none');
          setHeroPose('idle');
          setAttackMotion('none');
          setVfxType('none');
        }, 1220);
      } else {
        // ADVANCED — Mist-Wraith Stalker: Turns INVISIBLE, teleports right in front of the hero & JUMPSCARES them!
        setMonsterActionAnim('wraith_vanish');

        scheduleTimer(() => {
          setMonsterEngaged(true);
        }, 220);

        scheduleTimer(() => {
          setMonsterActionAnim('wraith_scare');
          setHeroPose('shocked');
          setAttackMotion('shocked');
          setVfxType('monster_blitz');
          setHeroFloatingText({
            text: 'TERRIFIED! -1 SHIELD',
            color: 'text-rose-300',
            id: Date.now(),
          });
        }, 380);

        scheduleTimer(() => {
          setMonsterActionAnim('wraith_vanish');
        }, 1180);

        scheduleTimer(() => {
          setMonsterEngaged(false);
          setMonsterActionAnim('none');
          setHeroPose('idle');
          setAttackMotion('none');
          setVfxType('none');
        }, 1400);
      }
    } else {
      // Failed to help NPC: Villager turns mad, disappointed, or sad with realistic dialogue!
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
  };

  const handleNextEncounter = () => {
    if (runEnded !== 'none') return;
    if (hearts === 0) {
      if (!endedRef.current) {
        endedRef.current = true;
        setRunEnded('hearts');
        void onFailed(score, encounters.length, 'hearts');
      }
      return;
    }
    const nextIdx = currentIndex + 1;
    if (nextIdx >= encounters.length) {
      if (!endedRef.current) {
        endedRef.current = true;
        setRunEnded('completed');
        void onComplete(score, encounters.length);
      }
    } else {
      setHeroPose('run');
      setHeroWalkingOff(true);
      scheduleTimer(() => {
        setCurrentIndex(nextIdx);
      }, 560);
    }
  };

  const handleRestart = () => {
    clearScheduledTimers();
    endedRef.current = false;
    const freshRun = generateSyntaxValleyRun(tier);
    setEncounters(freshRun);
    setCutsceneStep(3);
    setCurrentIndex(0);
    setHearts(3);
    setScore(0);
    setRemainingSeconds(timerSeconds);
    setTabSwitches(0);
    setAntiCheatWarning(null);
    setRunEnded('none');
    setFeedback(null);
    setHeroEngaged(false);
    setHeroWalkingOff(false);
    setHeroJumpArc(false);
    setMonsterEngaged(false);
    setMonsterActionAnim('none');
    setNpcMood('neutral');
    setNpcBubbleText(null);
    setHeroPose(freshRun[0]?.kind === 'npc' ? 'casual' : 'idle');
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
          <PixelForestStageBackdrop tier={tier} scrolling={cutsceneStep === 0} />

          {cutsceneStep === 0 && (
            <div className="relative z-10 flex h-full w-full items-end justify-between px-6 sm:px-20 pb-3">
              <GiantAbominationSprite />
              <div className="relative flex items-end">
                <span className="pixel-dust absolute -left-3 bottom-3 h-2.5 w-2.5 bg-amber-200/75" />
                <span className="pixel-dust absolute -left-7 bottom-2 h-2 w-2 bg-stone-300/65" style={{ animationDelay: '0.25s' }} />
                {characterReady && (
                  <BattlePixelHero config={characterConfig} pose="run" hasSword={false} scale={2.2} />
                )}
              </div>
            </div>
          )}

          {cutsceneStep === 1 && (
            <div className="relative z-10 flex h-full w-full items-end justify-center gap-4 pb-4">
              {characterReady && (
                <BattlePixelHero config={characterConfig} pose="idle" hasSword={false} scale={2.3} />
              )}
              <div className="flex flex-col items-center mb-1">
                <PixelArcaneBlade className="h-14 w-14 pixel-sword-draw" />
                <div className="mt-1 h-5 w-14 border-2 border-stone-500 bg-stone-700 shadow-inner" />
              </div>
            </div>
          )}

          {cutsceneStep === 2 && (
            <div className="relative z-10 flex h-full w-full items-end justify-between px-10 sm:px-24 pb-4">
              {characterReady && (
                <BattlePixelHero config={characterConfig} pose="idle" hasSword={true} scale={2.3} />
              )}
              <AnimePixelSprite kind="monster" tier={tier} hitFlash={false} />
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

  // ── FAILED RUN SCREEN ──────────────────────────────────────────────────────
  if (runEnded === 'hearts' || runEnded === 'timeout' || runEnded === 'anticheat') {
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
  const enemyHpCurrent = feedback?.isCorrect ? 0 : monsterMaxHp;
  const npcTrustCurrent = feedback?.isCorrect ? 100 : 25;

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
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1" aria-label={`${hearts} hearts remaining`}>
            {[1, 2, 3].map((h) => (
              <Heart
                key={h}
                size={16}
                className={h <= hearts ? 'fill-rose-500 text-rose-400' : 'text-stone-700'}
              />
            ))}
          </div>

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

      {/* ── 2D HORIZONTAL SIDE-VIEW ANIME PIXEL-ART BATTLEFIELD ── */}
      <div className={`overflow-hidden border-2 ${frameBorder} bg-[#09120e] shadow-xl`}>
        <div className="relative h-64 w-full overflow-hidden border-b-2 border-black/70">
          <PixelForestStageBackdrop tier={tier} scrolling={heroPose === 'run'} />

          {/* Grounded Horizontal Side-View Combatants — Hero dashes into true melee sword contact! */}
          <div className="relative z-10 h-full w-full">
            {/* Left Side: Side-Facing Hero (Disarmed & Casual for NPCs, Armed & Combat-Ready for Monsters!) */}
            <div
              className={`absolute bottom-3 z-20 flex flex-col items-center transition-all ${
                heroWalkingOff ? 'duration-700 ease-in' : 'duration-300 ease-out'
              } ${
                attackMotion === 'hurt'
                  ? 'pixel-hurt-anim'
                  : attackMotion === 'shocked'
                    ? 'hero-anim-shocked'
                    : ''
              }`}
              style={{
                left: heroWalkingOff
                  ? '110%'
                  : heroEngaged
                    ? currentEncounter.kind === 'monster'
                      ? '68%'
                      : '63%'
                    : '8%',
                transform: heroJumpArc ? 'translateY(-44px)' : 'translateY(0px)',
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
              <FloatingHeadHpBar
                label="Adventurer"
                current={hearts}
                max={3}
                color="emerald"
                badge="PLMun"
              />
              {heroPose === 'run' && (
                <>
                  <span className="pixel-dust absolute left-0 bottom-3 h-2 w-2 bg-amber-200/75" />
                  <span className="pixel-dust absolute -left-3 bottom-2 h-1.5 w-1.5 bg-stone-300/60" style={{ animationDelay: '0.2s' }} />
                </>
              )}
              {characterReady && (
                <BattlePixelHero
                  config={characterConfig}
                  pose={heroPose}
                  hasSword={currentEncounter.kind === 'monster'}
                  scale={2.35}
                />
              )}
              {(vfxType === 'hurt' || vfxType === 'monster_claw' || vfxType === 'monster_slam' || vfxType === 'monster_blitz') && (
                <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                  <PixelSlashVfx variant={vfxType} />
                </div>
              )}
            </div>

            {/* Right Side: Signature Monster Counterattacks (Slime Hops / Troll Crazy Run / Wraith Vanish Jumpscare) */}
            <div
              className={`absolute bottom-3 z-20 flex flex-col items-center ${
                monsterActionAnim === 'wraith_vanish'
                  ? 'transition-opacity duration-200 opacity-0'
                  : monsterActionAnim === 'wraith_scare'
                    ? 'transition-opacity duration-150 opacity-100'
                    : 'transition-all duration-500 ease-out opacity-100'
              }`}
              style={{
                right: monsterEngaged ? '66%' : '8%',
              }}
            >
              {/* Dynamic NPC Speech Bubble: Idle Plea -> Happy Gratitude or Mad/Disappointed/Sad Reaction */}
              {currentEncounter.kind === 'npc' && (
                <div
                  className={`mb-1.5 max-w-[205px] border-2 px-2.5 py-1 text-center text-[9px] font-bold leading-3.5 shadow-[0_3px_0_rgba(0,0,0,0.65)] ${
                    npcMood === 'happy'
                      ? 'border-emerald-700 bg-emerald-100 text-emerald-950'
                      : npcMood === 'mad'
                        ? 'border-rose-700 bg-rose-100 text-rose-950'
                        : npcMood === 'disappointed' || npcMood === 'sad'
                          ? 'border-sky-800 bg-slate-200 text-slate-900'
                          : 'border-[#3b2511] bg-[#f7eccd] text-[#241508]'
                  }`}
                >
                  &ldquo;{npcBubbleText ?? NPC_IDLE_LINES[currentIndex % NPC_IDLE_LINES.length]}&rdquo;
                </div>
              )}

              {floatingText && (
                <span
                  key={floatingText.id}
                  className={`pixel-float-text mb-1 whitespace-nowrap text-[9px] sm:text-[10px] font-black uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] ${floatingText.color}`}
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  {floatingText.text}
                </span>
              )}
              {currentEncounter.kind === 'monster' ? (
                <FloatingHeadHpBar
                  label={monsterMeta.name}
                  current={enemyHpCurrent}
                  max={monsterMaxHp}
                  color="rose"
                  badge={monsterLv}
                />
              ) : (
                <FloatingHeadHpBar
                  label={currentEncounter.npcName || 'Villager'}
                  current={npcTrustCurrent}
                  max={100}
                  color="sky"
                  badge="NPC"
                />
              )}
              <div
                className={`relative flex items-center justify-center ${
                  monsterActionAnim === 'slime_hops'
                    ? 'monster-anim-slime-hops'
                    : monsterActionAnim === 'troll_crazy'
                      ? 'monster-anim-troll-crazy'
                      : monsterActionAnim === 'wraith_scare'
                        ? 'monster-anim-wraith-scare'
                        : ''
                }`}
              >
                <AnimePixelSprite
                  kind={currentEncounter.kind}
                  tier={tier}
                  hitFlash={hitFlash}
                  npcMood={npcMood}
                />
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
              <textarea
                rows={4}
                spellCheck={false}
                disabled={Boolean(feedback)}
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                placeholder="// Write your C++ statement here..."
                className="w-full border-2 border-fuchsia-700/70 bg-[#050c0a] p-3 font-mono text-xs text-lime-200 placeholder:text-stone-600 focus:border-amber-400 focus:outline-none disabled:opacity-70"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {currentEncounter.shuffledOptions.map((option, optIdx) => {
                const isSelected = selectedOptionId === option.id;
                const letter = ['A', 'B', 'C'][optIdx];
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedOptionId(option.id)}
                    className={`border-2 p-3 text-left font-mono text-xs transition ${
                      feedback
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

          {!feedback ? (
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
                {currentEncounter.kind === 'monster' ? 'Run C++ & Strike' : 'Answer Villager'}
              </span>
            </button>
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
                ) : (
                  <button
                    type="button"
                    onClick={handleNextEncounter}
                    disabled={heroPose === 'run'}
                    className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-5 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300 disabled:opacity-60"
                  >
                    {hearts === 0
                      ? 'View Run Summary'
                      : currentIndex + 1 >= encounters.length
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
