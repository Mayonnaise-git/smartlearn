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
  PixelCharacter,
  CharacterConfig,
} from '@/components/character/PixelCharacter';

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

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Crisp 8-Bit Pixel Art Syntax Blade */
function PixelSwordSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
      style={{ imageRendering: 'pixelated' }}
    >
      <rect x="2" y="13" width="2" height="2" fill="#d97706" />
      <rect x="3" y="11" width="2" height="2" fill="#78350f" />
      <rect x="4" y="10" width="2" height="2" fill="#92400e" />
      <rect x="3" y="8" width="2" height="2" fill="#fbbf24" />
      <rect x="5" y="9" width="2" height="2" fill="#f59e0b" />
      <rect x="6" y="11" width="2" height="2" fill="#fbbf24" />
      <rect x="6" y="8" width="2" height="2" fill="#e2e8f0" />
      <rect x="7" y="7" width="2" height="2" fill="#f8fafc" />
      <rect x="8" y="6" width="2" height="2" fill="#38bdf8" />
      <rect x="9" y="5" width="2" height="2" fill="#f8fafc" />
      <rect x="10" y="4" width="2" height="2" fill="#38bdf8" />
      <rect x="11" y="3" width="2" height="2" fill="#f8fafc" />
      <rect x="12" y="2" width="2" height="2" fill="#e2e8f0" />
      <rect x="13" y="1" width="2" height="2" fill="#ffffff" />
      <rect x="7" y="9" width="1" height="1" fill="#94a3b8" />
      <rect x="9" y="7" width="1" height="1" fill="#94a3b8" />
      <rect x="11" y="5" width="1" height="1" fill="#94a3b8" />
    </svg>
  );
}

/**
 * Authentic 8-Bit Pixel Art Sprites with Difficulty-Scaled Sizing:
 * - NPC Villager: Grounded human scale (h-16 w-16)
 * - Easy (Forest Slime): Small knee-high ooze (h-12 w-12)
 * - Intermediate (Horned River Troll): Large towering brute (h-24 w-24)
 * - Advanced (Mist-Wraith Stalker): Huge, terrifying skeletal-spectral horror (h-32 w-32)
 */
function PixelSprite({
  kind,
  tier,
  hitFlash,
}: {
  kind: 'monster' | 'npc';
  tier: GameDifficultyTier;
  hitFlash: boolean;
}) {
  if (kind === 'npc') {
    return (
      <svg
        viewBox="0 0 16 18"
        shapeRendering="crispEdges"
        className={`h-16 w-16 pixel-idle-breathe ${hitFlash ? 'scale-105' : ''}`}
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        <rect x="3" y="17" width="10" height="1" fill="#000000" opacity="0.45" />
        <rect x="5" y="1" width="6" height="1" fill="#1e3a8a" />
        <rect x="4" y="2" width="8" height="2" fill="#1d4ed8" />
        <rect x="3" y="4" width="10" height="1" fill="#2563eb" />
        <rect x="5" y="5" width="6" height="4" fill="#fde68a" />
        <rect x="6" y="6" width="1" height="1" fill="#0f172a" />
        <rect x="9" y="6" width="1" height="1" fill="#0f172a" />
        <rect x="7" y="8" width="2" height="1" fill="#b45309" />
        <rect x="4" y="9" width="8" height="1" fill="#f59e0b" />
        <rect x="9" y="10" width="2" height="2" fill="#d97706" />
        <rect x="4" y="10" width="8" height="5" fill="#1e40af" />
        <rect x="5" y="10" width="2" height="5" fill="#2563eb" />
        <rect x="5" y="15" width="2" height="2" fill="#451a03" />
        <rect x="9" y="15" width="2" height="2" fill="#451a03" />
        <rect x="12" y="10" width="3" height="1" fill="#78350f" />
        <rect x="12" y="11" width="3" height="3" fill="#fde047" />
        <rect x="13" y="12" width="1" height="1" fill="#ffffff" />
        <rect x="12" y="14" width="3" height="1" fill="#78350f" />
      </svg>
    );
  }

  if (tier === 'easy') {
    /* EASY: Small knee-high 8-Bit Forest Slime */
    return (
      <svg
        viewBox="0 0 16 14"
        shapeRendering="crispEdges"
        className={`h-12 w-14 ${hitFlash ? 'pixel-hit-anim' : 'pixel-idle-breathe'}`}
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        <rect x="2" y="13" width="12" height="1" fill="#000000" opacity="0.45" />
        <rect x="5" y="2" width="6" height="1" fill="#052e16" />
        <rect x="3" y="3" width="10" height="1" fill="#052e16" />
        <rect x="2" y="4" width="12" height="2" fill="#052e16" />
        <rect x="1" y="6" width="14" height="5" fill="#052e16" />
        <rect x="2" y="11" width="12" height="1" fill="#052e16" />
        <rect x="5" y="3" width="6" height="1" fill="#4ade80" />
        <rect x="3" y="4" width="10" height="2" fill="#22c55e" />
        <rect x="2" y="6" width="12" height="4" fill="#22c55e" />
        <rect x="3" y="10" width="10" height="1" fill="#16a34a" />
        <rect x="4" y="4" width="2" height="1" fill="#bbf7d0" />
        <rect x="3" y="5" width="1" height="1" fill="#bbf7d0" />
        <rect x="4" y="7" width="2" height="2" fill="#052e16" />
        <rect x="10" y="7" width="2" height="2" fill="#052e16" />
        <rect x="4" y="7" width="1" height="1" fill="#ffffff" />
        <rect x="10" y="7" width="1" height="1" fill="#ffffff" />
        <rect x="7" y="9" width="2" height="1" fill="#052e16" />
      </svg>
    );
  }

  if (tier === 'intermediate') {
    /* INTERMEDIATE: Large towering 8-Bit Horned River Troll */
    return (
      <svg
        viewBox="0 0 20 20"
        shapeRendering="crispEdges"
        className={`h-24 w-24 ${hitFlash ? 'pixel-hit-anim' : 'pixel-idle-breathe'}`}
        style={{ imageRendering: 'pixelated' }}
        aria-hidden="true"
      >
        <rect x="3" y="19" width="14" height="1" fill="#000000" opacity="0.5" />
        <rect x="3" y="2" width="2" height="2" fill="#fef3c7" />
        <rect x="4" y="4" width="2" height="1" fill="#fde68a" />
        <rect x="13" y="2" width="2" height="2" fill="#fef3c7" />
        <rect x="12" y="4" width="2" height="1" fill="#fde68a" />
        <rect x="6" y="3" width="6" height="5" fill="#4d7c0f" />
        <rect x="5" y="4" width="8" height="4" fill="#65a30d" />
        <rect x="6" y="5" width="2" height="1" fill="#fbbf24" />
        <rect x="10" y="5" width="2" height="1" fill="#fbbf24" />
        <rect x="6" y="7" width="1" height="1" fill="#fef9c3" />
        <rect x="11" y="7" width="1" height="1" fill="#fef9c3" />
        <rect x="3" y="8" width="12" height="7" fill="#3f6212" />
        <rect x="4" y="9" width="10" height="5" fill="#4d7c0f" />
        <rect x="4" y="13" width="10" height="2" fill="#451a03" />
        <rect x="8" y="13" width="2" height="2" fill="#f59e0b" />
        <rect x="4" y="15" width="3" height="4" fill="#365314" />
        <rect x="11" y="15" width="3" height="4" fill="#365314" />
        <rect x="15" y="10" width="2" height="4" fill="#78350f" />
        <rect x="15" y="4" width="3" height="6" fill="#57534e" />
        <rect x="16" y="5" width="1" height="4" fill="#a8a29e" />
      </svg>
    );
  }

  /* ADVANCED: HUGE, TERRIFYING 28x32 Skeletal Mist-Wraith Stalker (gaunt shadow horror with scythe claws & ribcage) */
  return (
    <svg
      viewBox="0 0 28 32"
      shapeRendering="crispEdges"
      className={`h-32 w-32 drop-shadow-[0_0_16px_rgba(244,63,94,0.5)] ${hitFlash ? 'pixel-hit-anim' : 'pixel-idle-float'}`}
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* Abyssal ground shadow */}
      <rect x="5" y="30" width="18" height="2" fill="#2a0410" opacity="0.7" />

      {/* Jagged Spectral Crown / Horned Mist Spikes (NOT a wizard hat!) */}
      <rect x="9" y="1" width="1" height="3" fill="#4c0519" />
      <rect x="18" y="1" width="1" height="3" fill="#4c0519" />
      <rect x="11" y="2" width="6" height="2" fill="#09070d" />

      {/* Gaunt Skull-like Shadow Head */}
      <rect x="10" y="4" width="8" height="6" fill="#09070d" />
      <rect x="11" y="5" width="6" height="4" fill="#180814" />
      {/* Piercing Slanted Crimson Eyes */}
      <rect x="11" y="6" width="2" height="1" fill="#fb7185" />
      <rect x="12" y="7" width="1" height="1" fill="#f43f5e" />
      <rect x="15" y="6" width="2" height="1" fill="#fb7185" />
      <rect x="15" y="7" width="1" height="1" fill="#f43f5e" />
      {/* Hollow Skeletal Jaw Teeth */}
      <rect x="12" y="9" width="1" height="1" fill="#cbd5e1" opacity="0.75" />
      <rect x="14" y="9" width="1" height="1" fill="#cbd5e1" opacity="0.75" />
      <rect x="15" y="9" width="1" height="1" fill="#cbd5e1" opacity="0.55" />

      {/* Broad Jagged Shoulders & Tattered Abyssal Shroud */}
      <rect x="6" y="10" width="16" height="3" fill="#09070d" />
      <rect x="5" y="11" width="2" height="4" fill="#2a0a1a" />
      <rect x="21" y="11" width="2" height="4" fill="#2a0a1a" />
      <rect x="7" y="13" width="14" height="9" fill="#0f0814" />
      <rect x="8" y="13" width="12" height="8" fill="#1b0a1c" />

      {/* Glowing Exposed Spectral Ribcage */}
      <rect x="10" y="14" width="8" height="1" fill="#f43f5e" opacity="0.8" />
      <rect x="11" y="16" width="6" height="1" fill="#fb7185" opacity="0.7" />
      <rect x="12" y="18" width="4" height="1" fill="#f43f5e" opacity="0.65" />
      <rect x="13" y="14" width="2" height="6" fill="#09070d" />

      {/* Elongated Scythe-Claw Arms Reaching Outward */}
      <rect x="2" y="13" width="4" height="2" fill="#09070d" />
      <rect x="1" y="15" width="2" height="4" fill="#4c0519" />
      <rect x="0" y="18" width="2" height="3" fill="#f43f5e" />
      <rect x="2" y="19" width="1" height="2" fill="#fda4af" />

      <rect x="22" y="13" width="4" height="2" fill="#09070d" />
      <rect x="25" y="15" width="2" height="4" fill="#4c0519" />
      <rect x="26" y="18" width="2" height="3" fill="#f43f5e" />
      <rect x="25" y="19" width="1" height="2" fill="#fda4af" />

      {/* Shredded Floating Mist Tendrils */}
      <rect x="7" y="22" width="2" height="5" fill="#09070d" />
      <rect x="10" y="22" width="2" height="7" fill="#1b0a1c" />
      <rect x="13" y="22" width="2" height="6" fill="#2a0a1a" />
      <rect x="16" y="22" width="2" height="7" fill="#1b0a1c" />
      <rect x="19" y="22" width="2" height="5" fill="#09070d" />
      <rect x="10" y="28" width="1" height="1" fill="#f43f5e" opacity="0.6" />
      <rect x="17" y="28" width="1" height="1" fill="#f43f5e" opacity="0.6" />
    </svg>
  );
}

/** Layered 8-Bit Pixel-Art Forest Backdrop synced to Difficulty (supports running scroll!) */
function PixelForestBackdrop({
  tier,
  scrolling = false,
}: {
  tier: GameDifficultyTier;
  scrolling?: boolean;
}) {
  const palette =
    tier === 'advanced'
      ? {
          sky1: '#18050c',
          sky2: '#260a16',
          sky3: '#360f1e',
          moon: '#f43f5e',
          moonHole: '#18050c',
          treeBack: '#1f0b18',
          treeFront: '#2e1022',
          trunk: '#1c0f13',
          grass: '#3b0f1f',
          dirt: '#1f0c12',
          stone: '#4c1d2c',
        }
      : tier === 'intermediate'
        ? {
            sky1: '#0c1424',
            sky2: '#132038',
            sky3: '#1c2d4a',
            moon: '#c084fc',
            moonHole: '#0c1424',
            treeBack: '#102630',
            treeFront: '#15383c',
            trunk: '#291d14',
            grass: '#1d4d3e',
            dirt: '#241a12',
            stone: '#3b4a59',
          }
        : {
            sky1: '#0a221d',
            sky2: '#103429',
            sky3: '#174836',
            moon: '#fde68a',
            moonHole: '#0a221d',
            treeBack: '#0f3d28',
            treeFront: '#165b38',
            trunk: '#422612',
            grass: '#228048',
            dirt: '#3b2412',
            stone: '#4d6b57',
          };

  return (
    <svg
      viewBox="0 0 320 120"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="320" height="32" fill={palette.sky1} />
      <rect x="0" y="32" width="320" height="32" fill={palette.sky2} />
      <rect x="0" y="64" width="320" height="32" fill={palette.sky3} />

      {[18, 54, 96, 134, 188, 222, 294].map((x, idx) => (
        <rect
          key={x}
          x={x}
          y={10 + (idx % 3) * 10}
          width="2"
          height="2"
          fill="#ffffff"
          opacity="0.55"
        />
      ))}

      <rect x="260" y="10" width="16" height="16" fill={palette.moon} />
      <rect x="258" y="12" width="20" height="12" fill={palette.moon} />
      <rect x="262" y="8" width="12" height="20" fill={palette.moon} />
      {tier === 'advanced' && (
        <rect x="262" y="12" width="12" height="12" fill={palette.moonHole} />
      )}
      {tier === 'easy' && (
        <rect x="266" y="10" width="10" height="12" fill={palette.moonHole} />
      )}

      {/* Back Layer Trees */}
      {[10, 62, 118, 174, 232, 286].map((x) => (
        <g key={`tb-${x}`}>
          <rect x={x + 8} y="34" width="4" height="6" fill={palette.treeBack} />
          <rect x={x + 4} y="40" width="12" height="10" fill={palette.treeBack} />
          <rect x={x} y="50" width="20" height="14" fill={palette.treeBack} />
          <rect x={x - 4} y="64" width="28" height="26" fill={palette.treeBack} />
        </g>
      ))}

      {/* Front Layer Trees (scrolls during running cutscene/advance!) */}
      <g className={scrolling ? 'pixel-ground-scroll' : undefined}>
        {[-4, 42, 92, 152, 208, 264, 316, 362].map((x) => (
          <g key={`tf-${x}`}>
            <rect x={x + 10} y="44" width="4" height="6" fill={palette.treeFront} />
            <rect x={x + 6} y="50" width="12" height="10" fill={palette.treeFront} />
            <rect x={x + 2} y="60" width="20" height="12" fill={palette.treeFront} />
            <rect x={x - 2} y="72" width="28" height="16" fill={palette.treeFront} />
            <rect x={x + 9} y="88" width="6" height="8" fill={palette.trunk} />
          </g>
        ))}
      </g>

      {/* Grass & Scrolling Cobblestone Path */}
      <rect x="0" y="92" width="320" height="6" fill={palette.grass} />
      <rect x="0" y="98" width="320" height="22" fill={palette.dirt} />
      <g className={scrolling ? 'pixel-ground-scroll' : undefined}>
        {[12, 48, 86, 132, 170, 214, 256, 292, 336, 372].map((x) => (
          <rect key={`st-${x}`} x={x} y="104" width="14" height="4" fill={palette.stone} opacity="0.65" />
        ))}
      </g>
    </svg>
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

  // Alive avatar acting states: 'idle' | 'running' | 'attacking' | 'hurt' | 'cheering'
  const [avatarAction, setAvatarAction] = useState<'idle' | 'running' | 'attacking' | 'hurt' | 'cheering'>('idle');
  const [floatingText, setFloatingText] = useState<{ text: string; color: string; id: number } | null>(null);
  const [hitFlash, setHitFlash] = useState(false);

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
    setFloatingText(null);
  }, [currentIndex, currentEncounter]);

  // Cutscene auto-advance (3.8s per scene so animations breathe)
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
      message = isCorrect
        ? `${currentEncounter.npcName}: "Thank you, adventurer! That fixed our C++ issue!"`
        : `${currentEncounter.npcName}: "Hmm, that doesn't compile right..." (-1 Shield)`;
    }

    const nextScore = isCorrect ? score + 1 : score;
    const nextHearts = isCorrect ? hearts : Math.max(0, hearts - 1);

    setScore(nextScore);
    setHearts(nextHearts);

    // Trigger alive acting animation + floating combat/dialogue text
    if (isCorrect) {
      setAvatarAction(currentEncounter.kind === 'monster' ? 'attacking' : 'cheering');
      setHitFlash(true);
      setFloatingText({
        text: currentEncounter.kind === 'monster' ? 'CRITICAL SLASH!' : '+HELPED!',
        color: currentEncounter.kind === 'monster' ? 'text-amber-300' : 'text-emerald-300',
        id: Date.now(),
      });
    } else {
      setAvatarAction('hurt');
      setFloatingText({
        text: '-1 SHIELD',
        color: 'text-rose-400',
        id: Date.now(),
      });
    }

    window.setTimeout(() => {
      setAvatarAction('idle');
    }, 650);

    setFeedback({
      isCorrect,
      message,
      explanation: currentEncounter.question.explanation,
      sampleSolution,
    });

    if (nextHearts === 0 && !endedRef.current) {
      endedRef.current = true;
      setRunEnded('hearts');
      void onFailed(nextScore, encounters.length, 'hearts');
    }
  };

  const handleNextEncounter = () => {
    if (runEnded !== 'none') return;
    const nextIdx = currentIndex + 1;
    if (nextIdx >= encounters.length) {
      if (!endedRef.current) {
        endedRef.current = true;
        setRunEnded('completed');
        void onComplete(score, encounters.length);
      }
    } else {
      // Brief lively running stride along the forest trail before next encounter
      setAvatarAction('running');
      window.setTimeout(() => {
        setAvatarAction('idle');
        setCurrentIndex(nextIdx);
      }, 520);
    }
  };

  const handleRestart = () => {
    endedRef.current = false;
    setEncounters(generateSyntaxValleyRun(tier));
    setCutsceneStep(3);
    setCurrentIndex(0);
    setHearts(3);
    setScore(0);
    setRemainingSeconds(timerSeconds);
    setTabSwitches(0);
    setAntiCheatWarning(null);
    setRunEnded('none');
    setFeedback(null);
    setAvatarAction('idle');
  };

  // ── ANIMATED 8-BIT CINEMATIC CUTSCENE ──────────────────────────────────────
  if (cutsceneStep < 3) {
    const scenes = [
      {
        chapter: 'SCENE 1 / 3 · THE CHASE',
        speaker: 'NARRATOR',
        text: `Branches snap behind you! A towering ${monsterMeta.name} stalks through the pines as you sprint down the Syntax Valley trail...`,
      },
      {
        chapter: 'SCENE 2 / 3 · THE SYNTAX BLADE',
        speaker: 'DISCOVERY',
        text: 'You skid to a halt before a mossy rune stone—an 8-bit Syntax Blade gleams inside! You pull it free with a flash of C++ light!',
      },
      {
        chapter: 'SCENE 3 / 3 · STAND YOUR GROUND',
        speaker: 'SYNTAX VALLEY',
        text: `Monsters challenge you to LIVE C++ CODING duels; villagers ask MULTIPLE-CHOICE help. Survive ${monsterMeta.encounterCount} random encounters!`,
      },
    ];
    const scene = scenes[cutsceneStep];

    return (
      <div className={`overflow-hidden border-2 ${frameBorder} bg-[#070d0a] shadow-2xl`}>
        <div className="flex items-center justify-between bg-black px-4 py-2.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span
              className="text-[9px] font-bold uppercase tracking-widest text-amber-300"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              {scene.chapter}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCutsceneStep(3)}
            className="inline-flex items-center gap-1 border border-stone-700 bg-stone-900 px-2.5 py-1 text-[9px] font-bold uppercase text-stone-200 hover:border-amber-400 hover:text-amber-300"
          >
            Skip <FastForward size={11} />
          </button>
        </div>

        {/* Animated 8-Bit Widescreen Viewport */}
        <div className="relative h-56 w-full overflow-hidden">
          <PixelForestBackdrop tier={tier} scrolling={cutsceneStep === 0} />

          {/* Scene 0: Active Sprint + Dust Puffs + Stalking Monster Behind */}
          {cutsceneStep === 0 && (
            <div className="relative z-10 flex h-full w-full items-end justify-between px-10 sm:px-24 pb-4">
              <div className="pixel-stalk-lunge opacity-90">
                <PixelSprite kind="monster" tier={tier} hitFlash={false} />
              </div>
              <div className="relative flex items-end">
                {/* Running pixel dust puffs */}
                <span className="pixel-dust absolute -left-4 bottom-2 h-2.5 w-2.5 bg-amber-200/70" />
                <span className="pixel-dust absolute -left-7 bottom-1 h-2 w-2 bg-stone-300/60" style={{ animationDelay: '0.25s' }} />
                <div className="pixel-run-stride">
                  {characterReady && <PixelCharacter config={characterConfig} size={0.23} animate={true} />}
                </div>
              </div>
            </div>
          )}

          {/* Scene 1: Drawing the Gleaming Syntax Blade from the Rune Stone */}
          {cutsceneStep === 1 && (
            <div className="relative z-10 flex h-full w-full items-end justify-center gap-5 pb-4">
              <div className="pixel-idle-breathe">
                {characterReady && <PixelCharacter config={characterConfig} size={0.24} animate={true} />}
              </div>
              <div className="flex flex-col items-center">
                <PixelSwordSvg className="h-12 w-12 pixel-sword-draw" />
                <div className="mt-1 h-5 w-12 border-2 border-stone-500 bg-stone-700 shadow-inner" />
              </div>
            </div>
          )}

          {/* Scene 2: Ready Standoff with Sword Raised */}
          {cutsceneStep === 2 && (
            <div className="relative z-10 flex h-full w-full items-end justify-between px-12 sm:px-28 pb-4">
              <div className="flex items-end gap-0.5 pixel-idle-breathe">
                {characterReady && <PixelCharacter config={characterConfig} size={0.23} animate={true} />}
                <PixelSwordSvg className="h-9 w-9 mb-4" />
              </div>
              <PixelSprite kind="monster" tier={tier} hitFlash={false} />
            </div>
          )}
        </div>

        {/* Classic 8-Bit RPG Dialogue Box */}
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

  const avatarMotionClass =
    avatarAction === 'running'
      ? 'pixel-run-stride'
      : avatarAction === 'attacking'
        ? 'pixel-dash-anim'
        : avatarAction === 'hurt'
          ? 'pixel-hurt-anim'
          : avatarAction === 'cheering'
            ? 'pixel-idle-float'
            : 'pixel-idle-breathe';

  return (
    <div className="space-y-4">
      {/* ── TOP 8-BIT HUD BAR ── */}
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

      {/* ── 8-BIT PIXEL BATTLE / DIALOGUE ARENA ── */}
      <div className={`overflow-hidden border-2 ${frameBorder} bg-[#09120e] shadow-xl`}>
        <div className="relative h-52 w-full overflow-hidden border-b-2 border-black/70">
          <PixelForestBackdrop tier={tier} scrolling={avatarAction === 'running'} />

          {/* Top-left & Top-right pixel status tags */}
          <div className="absolute left-3 top-2.5 z-20 flex items-center gap-2">
            <span className="border border-white/15 bg-black/75 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-200">
              {currentEncounter.kind === 'monster'
                ? monsterMeta.name
                : `${currentEncounter.npcName} (${currentEncounter.npcRole})`}
            </span>
          </div>
          <div className="absolute right-3 top-2.5 z-20">
            <span
              className={`border px-2 py-0.5 text-[9px] font-black uppercase ${
                currentEncounter.mode === 'coding'
                  ? 'border-fuchsia-400/80 bg-fuchsia-950/90 text-fuchsia-200'
                  : 'border-sky-400/80 bg-sky-950/90 text-sky-200'
              }`}
            >
              {currentEncounter.mode === 'coding' ? 'Monster · C++ Coding' : 'Villager · Multiple Choice'}
            </span>
          </div>

          {/* Grounded Sprites on the Cobblestone Trail */}
          <div className="relative z-10 flex h-full w-full items-end justify-between px-10 sm:px-24 pb-3">
            {/* Left: Grounded Alive Avatar + 8-Bit Sword + Running Dust */}
            <div className={`relative flex items-end gap-0.5 ${avatarMotionClass}`}>
              {avatarAction === 'running' && (
                <>
                  <span className="pixel-dust absolute -left-3 bottom-3 h-2 w-2 bg-amber-200/75" />
                  <span className="pixel-dust absolute -left-6 bottom-2 h-1.5 w-1.5 bg-stone-300/60" style={{ animationDelay: '0.2s' }} />
                </>
              )}
              <div className="flex flex-col items-center">
                {characterReady && <PixelCharacter config={characterConfig} size={0.23} animate={true} />}
                <div className="h-1.5 w-10 rounded-full bg-black/45 -mt-0.5" />
                <span className="mt-1 border border-emerald-700/70 bg-black/80 px-2 py-0.5 text-[8px] font-black uppercase text-emerald-200">
                  Adventurer
                </span>
              </div>
              <PixelSwordSvg
                className={`h-9 w-9 mb-6 ${avatarAction === 'attacking' ? 'pixel-slash-anim' : ''}`}
              />
            </div>

            {/* Center Slash Arc & Floating Combat/Dialogue Text */}
            <div className="relative mb-12 flex flex-col items-center">
              {floatingText && (
                <span
                  key={floatingText.id}
                  className={`pixel-float-text whitespace-nowrap text-[10px] font-black uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] ${floatingText.color}`}
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  {floatingText.text}
                </span>
              )}
              {avatarAction === 'attacking' && (
                <svg
                  viewBox="0 0 40 40"
                  shapeRendering="crispEdges"
                  className="pixel-slash-arc h-14 w-14"
                  aria-hidden="true"
                >
                  <path d="M6 34 L34 6" stroke="#38bdf8" strokeWidth="4" />
                  <path d="M12 34 L34 12" stroke="#fef08a" strokeWidth="2.5" />
                </svg>
              )}
              {!floatingText && avatarAction !== 'attacking' && (
                currentEncounter.kind === 'monster' ? (
                  <span
                    className="hidden sm:inline-block border border-rose-500/70 bg-black/80 px-2 py-1 text-[8px] font-black uppercase text-rose-300"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    VS
                  </span>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1 border border-sky-500/70 bg-black/80 px-2 py-1 text-[8px] font-black uppercase text-sky-200">
                    <MessageSquare size={10} /> TALK
                  </span>
                )
              )}
            </div>

            {/* Right: Difficulty-Scaled 8-Bit Monster or Villager */}
            <div className="flex flex-col items-center">
              <PixelSprite
                kind={currentEncounter.kind}
                tier={tier}
                hitFlash={hitFlash}
              />
              <span className="mt-1 border border-amber-600/70 bg-black/80 px-2 py-0.5 text-[8px] font-black uppercase text-amber-200">
                {currentEncounter.kind === 'monster' ? monsterMeta.name : currentEncounter.npcName}
              </span>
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
                {currentEncounter.kind === 'npc' ? 'Villager Dialogue · Multiple Choice' : 'Monster Battle · Live C++ Coding'}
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

          {/* Input: Monster = Live C++ Coding | NPC = Multiple Choice */}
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

          {/* Action / Feedback */}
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
                <button
                  type="button"
                  onClick={handleNextEncounter}
                  disabled={avatarAction === 'running'}
                  className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-5 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300 disabled:opacity-60"
                >
                  {currentIndex + 1 >= encounters.length ? 'Finish Syntax Valley' : 'Run Ahead'}{' '}
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
