'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Flame,
  Heart,
  LogOut,
  RotateCcw,
  Shield,
  Shuffle,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { BattlePixelHero } from '@/components/game/BattlePixelHero';
import {
  REALM_UI_TOKENS,
  RealmAspectStageShell,
  RealmTopHudBar,
} from '@/components/game/RealmUiStandard';
import {
  AZRAGOTH_ATTACK_VFX,
  BOSS_COMPANIONS,
  buildShuffledFinalExamDeck,
  type ArchiveTopicKey,
  type BossCompanion,
  type BossCompanionTier,
  type BossExamQuestion,
  type BossWeaponClass,
} from '@/lib/game-engine/boss-fight-data';
import type { CharacterConfig } from '@/components/character/PixelCharacter';

export interface AzragothBossResult {
  score: number;
  correctCount: number;
  totalQuestions: number;
  defeatedBoss: boolean;
  accuracy: number;
}

interface AzragothBossGameProps {
  characterConfig: CharacterConfig;
  characterReady: boolean;
  studentName?: string;
  onComplete?: (result: AzragothBossResult) => void;
  onExit: () => void;
}

/**
 * Exact ">" 5-character formation coordinates on the 1820x560 gothic cathedral floor:
 * - Slot 0 (Top Wing): Companion 1
 * - Slot 1 (Upper Mid): Companion 2
 * - Leader (Center Tip of ">"): Adventurer
 * - Slot 2 (Lower Mid): Companion 3
 * - Slot 3 (Bottom Wing): Companion 4
 */
const COMPANION_FORMATION_SLOTS = [
  { leftPct: 10.5, topPct: 33, zIndex: 21, slotLabel: 'TOP WING', keyHint: '1' },
  { leftPct: 19.5, topPct: 45, zIndex: 23, slotLabel: 'UPPER FLANK', keyHint: '2' },
  { leftPct: 19.5, topPct: 68, zIndex: 25, slotLabel: 'LOWER FLANK', keyHint: '3' },
  { leftPct: 10.5, topPct: 80, zIndex: 27, slotLabel: 'BOTTOM WING', keyHint: '4' },
] as const;

const LEADER_FORMATION_POS = { leftPct: 28.5, topPct: 56.5, zIndex: 24 };

const MAX_PARTY_HP = 15;
const TOTAL_EXAM_QUESTIONS = 50;

/**
 * Weapon hold offset relative to each companion sprite so the runed Realm 4 weapon
 * sits naturally in their hand in both idle and attack poses.
 */
function getWeaponHoldStyle(
  weaponClass: BossWeaponClass,
  isAttacking: boolean
): React.CSSProperties {
  switch (weaponClass) {
    case 'sword':
      return {
        right: isAttacking ? '-46%' : '-30%',
        top: isAttacking ? '24%' : '34%',
        width: '88%',
        transform: isAttacking ? 'rotate(-16deg) scale(1.12)' : 'rotate(-26deg)',
      };
    case 'staff':
      return {
        right: isAttacking ? '-42%' : '-28%',
        top: isAttacking ? '14%' : '22%',
        width: '92%',
        transform: isAttacking ? 'rotate(-10deg) scale(1.1)' : 'rotate(-62deg)',
      };
    case 'bow':
      return {
        right: isAttacking ? '-32%' : '-20%',
        top: isAttacking ? '22%' : '28%',
        width: '84%',
        transform: isAttacking ? 'rotate(90deg) scale(1.08)' : 'rotate(74deg)',
      };
    case 'dagger':
      return {
        right: isAttacking ? '-34%' : '-20%',
        top: isAttacking ? '34%' : '42%',
        width: '66%',
        transform: isAttacking ? 'rotate(6deg) scale(1.12)' : 'rotate(-18deg)',
      };
    case 'axe':
      return {
        right: isAttacking ? '-48%' : '-32%',
        top: isAttacking ? '22%' : '26%',
        width: '94%',
        transform: isAttacking ? 'rotate(24deg) scale(1.14)' : 'rotate(-36deg)',
      };
  }
}

/** Synthesize crisp retro WebAudio SFX without external audio files */
function playBossSfx(type: 'select' | 'hit' | 'bossHit' | 'victory' | 'defeat', muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'select') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.08);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.31);
    } else if (type === 'bossHit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.36);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'victory') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554, now + 0.12);
      osc.frequency.setValueAtTime(659, now + 0.24);
      osc.frequency.setValueAtTime(880, now + 0.36);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.start(now);
      osc.stop(now + 0.68);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.55);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.start(now);
      osc.stop(now + 0.6);
    }
  } catch {
    // Ignore audio context restriction errors
  }
}

export function AzragothBossGame({
  characterConfig,
  characterReady,
  studentName = 'Adventurer',
  onComplete,
  onExit,
}: AzragothBossGameProps) {
  // ── Phase: 'recruit' -> 'battle' -> 'victory' | 'defeat'
  const [phase, setPhase] = useState<'recruit' | 'battle' | 'victory' | 'defeat'>('recruit');

  // ── Companion Recruitment State (Pick ANY 4 of the 20 companions — zero weapon restriction)
  const [selectedIds, setSelectedIds] = useState<number[]>([0, 6, 12, 19]);
  const [tierFilter, setTierFilter] = useState<'all' | BossCompanionTier>('all');

  // ── Battle State
  const [deck, setDeck] = useState<BossExamQuestion[]>(() => buildShuffledFinalExamDeck());
  const [questionIndex, setQuestionIndex] = useState(0);
  const [partyHp, setPartyHp] = useState(MAX_PARTY_HP);
  const [bossHp, setBossHp] = useState(TOTAL_EXAM_QUESTIONS);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [muted, setMuted] = useState(false);

  // Per-archive breakdown for end-of-exam review diagnostics
  const [archiveStats, setArchiveStats] = useState<
    Record<ArchiveTopicKey, { correct: number; total: number }>
  >({
    cp1_variables: { correct: 0, total: 0 },
    cp1_conditionals: { correct: 0, total: 0 },
    cp1_loops: { correct: 0, total: 0 },
    cp1_functions: { correct: 0, total: 0 },
    cp1_arrays: { correct: 0, total: 0 },
  });

  // ── Interactive Stage & Jelly Animation State
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [animLock, setAnimLock] = useState(false);
  const [attackingSlot, setAttackingSlot] = useState<number | null>(null);
  const [activeWeaponVfx, setActiveWeaponVfx] = useState<{
    src: string;
    weaponClass: BossWeaponClass;
    patternIdx: number;
    fromSlot: number;
    accentHex: string;
    key: number;
  } | null>(null);
  const [activeBossVfx, setActiveBossVfx] = useState<{
    src: string;
    name: string;
    key: number;
  } | null>(null);
  const [bossState, setBossState] = useState<'idle' | 'hurt' | 'attack' | 'defeat'>('idle');
  const [partyHurt, setPartyHurt] = useState(false);
  const [stageShake, setStageShake] = useState<'none' | 'light' | 'heavy'>('none');
  const [damageFloat, setDamageFloat] = useState<{
    text: string;
    side: 'boss' | 'party';
    color: string;
    key: number;
  } | null>(null);
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean;
    companionName: string;
    attackStyle: string;
    correctAnswer: string;
    explanation: string;
  } | null>(null);

  const vfxCounterRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const recruitedParty: BossCompanion[] = useMemo(
    () =>
      selectedIds
        .map((id) => BOSS_COMPANIONS.find((c) => c.id === id))
        .filter((c): c is BossCompanion => Boolean(c)),
    [selectedIds]
  );

  const filteredRoster = useMemo(
    () =>
      tierFilter === 'all'
        ? BOSS_COMPANIONS
        : BOSS_COMPANIONS.filter((c) => c.tier === tierFilter),
    [tierFilter]
  );

  const currentQuestion: BossExamQuestion | undefined = deck[questionIndex];

  const toggleRecruit = (id: number) => {
    playBossSfx('select', muted);
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const randomizeSquad = () => {
    playBossSfx('select', muted);
    const pool = [...BOSS_COMPANIONS.map((c) => c.id)];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setSelectedIds(pool.slice(0, 4));
  };

  const startBossBattle = () => {
    if (selectedIds.length !== 4) return;
    clearTimers();
    playBossSfx('hit', muted);
    setDeck(buildShuffledFinalExamDeck());
    setQuestionIndex(0);
    setPartyHp(MAX_PARTY_HP);
    setBossHp(TOTAL_EXAM_QUESTIONS);
    setCorrectCount(0);
    setStreak(0);
    setBestStreak(0);
    setArchiveStats({
      cp1_variables: { correct: 0, total: 0 },
      cp1_conditionals: { correct: 0, total: 0 },
      cp1_loops: { correct: 0, total: 0 },
      cp1_functions: { correct: 0, total: 0 },
      cp1_arrays: { correct: 0, total: 0 },
    });
    setBossState('idle');
    setPartyHurt(false);
    setLastFeedback(null);
    setAnimLock(false);
    setPhase('battle');
  };

  const handleCompanionClick = useCallback(
    (slotIdx: number) => {
      if (phase !== 'battle' || animLock || !currentQuestion) return;
      const companion = recruitedParty[slotIdx];
      if (!companion) return;

      setAnimLock(true);
      setHoveredSlot(null);
      const isCorrect = slotIdx === currentQuestion.correctIndex;
      const vfxKey = ++vfxCounterRef.current;

      // Update per-archive stats
      setArchiveStats((prev) => ({
        ...prev,
        [currentQuestion.topicId]: {
          correct: prev[currentQuestion.topicId].correct + (isCorrect ? 1 : 0),
          total: prev[currentQuestion.topicId].total + 1,
        },
      }));

      // Cycle across all 3 unique weapon attack VFX patterns!
      const patternIdx = (questionIndex + slotIdx) % 3;

      if (isCorrect) {
        // 1) Companion launches jelly attack + weapon VFX
        setAttackingSlot(slotIdx);
        playBossSfx('hit', muted);
        setActiveWeaponVfx({
          src: companion.vfxPatterns[patternIdx],
          weaponClass: companion.weaponClass,
          patternIdx,
          fromSlot: slotIdx,
          accentHex: companion.accentHex,
          key: vfxKey,
        });

        const nextCorrect = correctCount + 1;
        const nextStreak = streak + 1;
        const nextBossHp = Math.max(0, bossHp - 1);
        setCorrectCount(nextCorrect);
        setStreak(nextStreak);
        setBestStreak((prev) => Math.max(prev, nextStreak));

        setLastFeedback({
          isCorrect: true,
          companionName: companion.name,
          attackStyle: companion.attackStyleLabel,
          correctAnswer: currentQuestion.choices[currentQuestion.correctIndex],
          explanation: currentQuestion.explanation,
        });

        // 2) Boss hit impact + screen shake + damage pop
        const t1 = window.setTimeout(() => {
          setBossState('hurt');
          setBossHp(nextBossHp);
          setStageShake('light');
          setDamageFloat({
            text: nextStreak >= 3 ? `CRIT -1! (${nextStreak}x)` : `-1 HP!`,
            side: 'boss',
            color: companion.accentHex,
            key: vfxKey,
          });
        }, 260);

        // 3) Advance to next question or Victory
        const t2 = window.setTimeout(() => {
          setAttackingSlot(null);
          setActiveWeaponVfx(null);
          setStageShake('none');
          setDamageFloat(null);

          if (questionIndex + 1 >= deck.length) {
            setBossState('defeat');
            playBossSfx('victory', muted);
            setPhase('victory');
            setAnimLock(false);
            onComplete?.({
              score: Math.round((nextCorrect / deck.length) * 100),
              correctCount: nextCorrect,
              totalQuestions: deck.length,
              defeatedBoss: true,
              accuracy: Math.round((nextCorrect / deck.length) * 100),
            });
          } else {
            setBossState('idle');
            setQuestionIndex((prev) => prev + 1);
            setAnimLock(false);
          }
        }, 1100);

        timersRef.current.push(t1, t2);
      } else {
        // Wrong answer: companion attempts lunge, Azragoth counters with one of its 4 eldritch VFX!
        const bossAttack = AZRAGOTH_ATTACK_VFX[questionIndex % AZRAGOTH_ATTACK_VFX.length];
        setAttackingSlot(slotIdx);
        setBossState('attack');
        playBossSfx('bossHit', muted);
        setStreak(0);

        const nextPartyHp = Math.max(0, partyHp - 1);

        setLastFeedback({
          isCorrect: false,
          companionName: companion.name,
          attackStyle: bossAttack.name,
          correctAnswer: currentQuestion.choices[currentQuestion.correctIndex],
          explanation: currentQuestion.explanation,
        });

        const t1 = window.setTimeout(() => {
          setAttackingSlot(null);
          setActiveBossVfx({
            src: bossAttack.src,
            name: bossAttack.name,
            key: vfxKey,
          });
          setPartyHurt(true);
          setPartyHp(nextPartyHp);
          setStageShake('heavy');
          setDamageFloat({
            text: `-${1} PARTY HP`,
            side: 'party',
            color: '#fb7185',
            key: vfxKey,
          });
        }, 220);

        const t2 = window.setTimeout(() => {
          setActiveBossVfx(null);
          setPartyHurt(false);
          setBossState('idle');
          setStageShake('none');
          setDamageFloat(null);

          if (nextPartyHp <= 0) {
            playBossSfx('defeat', muted);
            setPhase('defeat');
            setAnimLock(false);
            onComplete?.({
              score: Math.round((correctCount / deck.length) * 100),
              correctCount,
              totalQuestions: deck.length,
              defeatedBoss: false,
              accuracy: Math.round((correctCount / Math.max(1, questionIndex + 1)) * 100),
            });
          } else if (questionIndex + 1 >= deck.length) {
            setBossState('defeat');
            playBossSfx('victory', muted);
            setPhase('victory');
            setAnimLock(false);
            onComplete?.({
              score: Math.round((correctCount / deck.length) * 100),
              correctCount,
              totalQuestions: deck.length,
              defeatedBoss: true,
              accuracy: Math.round((correctCount / deck.length) * 100),
            });
          } else {
            setQuestionIndex((prev) => prev + 1);
            setAnimLock(false);
          }
        }, 1250);

        timersRef.current.push(t1, t2);
      }
    },
    [
      phase,
      animLock,
      currentQuestion,
      recruitedParty,
      questionIndex,
      muted,
      correctCount,
      streak,
      bossHp,
      partyHp,
      deck.length,
      onComplete,
    ]
  );

  // Keyboard shortcuts 1–4 for quick companion attack selection
  useEffect(() => {
    if (phase !== 'battle') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '4') {
        handleCompanionClick(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleCompanionClick]);

  const bossHpPct = Math.max(0, Math.round((bossHp / TOTAL_EXAM_QUESTIONS) * 100));
  const partyHpPct = Math.max(0, Math.round((partyHp / MAX_PARTY_HP) * 100));

  return (
    <div className={REALM_UI_TOKENS.rootStack}>
      {/* ── SILKY JELLY & WEAPON COMBAT KEYFRAME SUITE ── */}
      <style jsx global>{`
        @keyframes bossJellyIdle {
          0%, 100% { transform: scaleX(1) scaleY(1) translateY(0px); }
          35% { transform: scaleX(1.045) scaleY(0.955) translateY(2px); }
          70% { transform: scaleX(0.97) scaleY(1.035) translateY(-2px); }
        }
        @keyframes bossJellyHover {
          0%, 100% { transform: scaleX(1.06) scaleY(1.06) translateY(-4px); }
          50% { transform: scaleX(1.11) scaleY(0.98) translateY(-8px); }
        }
        @keyframes azragothJellyBreathe {
          0%, 100% { transform: scaleX(1) scaleY(1) translateY(0px); }
          45% { transform: scaleX(1.035) scaleY(0.968) translateY(4px); }
          80% { transform: scaleX(0.98) scaleY(1.025) translateY(-2px); }
        }
        @keyframes azragothAttackSwell {
          0% { transform: scale(1) translateX(0px); filter: brightness(1); }
          30% { transform: scaleX(1.14) scaleY(0.9) translateX(12px); filter: brightness(1.35) saturate(1.4); }
          60% { transform: scaleX(0.94) scaleY(1.1) translateX(-28px); filter: brightness(1.5) drop-shadow(0 0 28px rgba(244,63,94,0.95)); }
          100% { transform: scale(1) translateX(0px); filter: brightness(1); }
        }
        @keyframes azragothHurtJelly {
          0% { transform: scale(1) translateX(0px); filter: brightness(1); }
          20% { transform: scaleX(0.84) scaleY(1.18) translateX(26px); filter: brightness(2.1) contrast(1.25); }
          55% { transform: scaleX(1.09) scaleY(0.9) translateX(10px); filter: brightness(1.35); }
          80% { transform: scaleX(0.96) scaleY(1.04) translateX(-4px); filter: brightness(1.05); }
          100% { transform: scale(1) translateX(0px); filter: brightness(1); }
        }
        @keyframes companionDashSlash {
          0% { transform: translate(0, 0) scaleX(1) scaleY(1); }
          22% { transform: translate(-10px, 3px) scaleX(0.86) scaleY(1.14); }
          52% { transform: translate(115px, -8px) scaleX(1.18) scaleY(0.88); }
          78% { transform: translate(90px, 0px) scaleX(0.95) scaleY(1.05); }
          100% { transform: translate(0, 0) scaleX(1) scaleY(1); }
        }
        @keyframes companionBlinkDagger {
          0% { transform: translate(0, 0) scale(1); opacity: 1; }
          18% { transform: translate(30px, 0) scaleX(1.3) scaleY(0.75); opacity: 0.35; }
          45% { transform: translate(230px, -6px) scaleX(1.12) scaleY(0.92); opacity: 1; }
          72% { transform: translate(200px, 4px) scaleX(0.92) scaleY(1.08); opacity: 0.9; }
          100% { transform: translate(0, 0) scale(1); opacity: 1; }
        }
        @keyframes companionLeapSmash {
          0% { transform: translate(0, 0) scale(1); }
          20% { transform: translate(-8px, 6px) scaleX(1.16) scaleY(0.82); }
          48% { transform: translate(110px, -52px) scaleX(0.9) scaleY(1.15); }
          70% { transform: translate(165px, 6px) scaleX(1.22) scaleY(0.78); }
          100% { transform: translate(0, 0) scale(1); }
        }
        @keyframes companionCastRanged {
          0% { transform: translate(0, 0) scale(1); }
          25% { transform: translate(-12px, -4px) scaleX(0.9) scaleY(1.12); }
          55% { transform: translate(24px, -6px) scaleX(1.14) scaleY(0.9); }
          100% { transform: translate(0, 0) scale(1); }
        }
        @keyframes vfxShootRight {
          0% { transform: translate(-50%, -50%) translateX(-160px) scale(0.55); opacity: 0; }
          22% { transform: translate(-50%, -50%) translateX(-40px) scale(1.12); opacity: 1; }
          72% { transform: translate(-50%, -50%) translateX(80px) scale(1.04); opacity: 1; }
          100% { transform: translate(-50%, -50%) translateX(130px) scale(0.85); opacity: 0; }
        }
        @keyframes vfxImpactPop {
          0% { transform: translate(-50%, -50%) scale(0.35) rotate(-8deg); opacity: 0; }
          28% { transform: translate(-50%, -50%) scale(1.22) rotate(3deg); opacity: 1; }
          72% { transform: translate(-50%, -50%) scale(1.05) rotate(0deg); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(1.32); opacity: 0; }
        }
        @keyframes bossVfxSweepLeft {
          0% { transform: translate(-50%, -50%) translateX(180px) scale(0.65); opacity: 0; }
          20% { transform: translate(-50%, -50%) translateX(40px) scale(1.15); opacity: 1; }
          75% { transform: translate(-50%, -50%) translateX(-95px) scale(1.05); opacity: 1; }
          100% { transform: translate(-50%, -50%) translateX(-150px) scale(0.9); opacity: 0; }
        }
        @keyframes partyHurtRecoil {
          0%, 100% { transform: translateX(0); filter: brightness(1); }
          25% { transform: translateX(-14px) scaleX(0.9) scaleY(1.1); filter: brightness(1.8) sepia(1) hue-rotate(-50deg) saturate(4); }
          65% { transform: translateX(-6px); filter: brightness(1.25); }
        }
        @keyframes bossStageShakeLight {
          0%, 100% { transform: translate(0, 0); }
          25% { transform: translate(-5px, 3px); }
          50% { transform: translate(5px, -3px); }
          75% { transform: translate(-3px, -2px); }
        }
        @keyframes bossStageShakeHeavy {
          0%, 100% { transform: translate(0, 0); }
          15% { transform: translate(-11px, 6px); }
          35% { transform: translate(11px, -6px); }
          55% { transform: translate(-8px, -4px); }
          75% { transform: translate(7px, 4px); }
        }
        @keyframes floatDamagePop {
          0% { transform: translate(-50%, 10px) scale(0.6); opacity: 0; }
          25% { transform: translate(-50%, -14px) scale(1.2); opacity: 1; }
          80% { transform: translate(-50%, -34px) scale(1); opacity: 1; }
          100% { transform: translate(-50%, -48px) scale(0.9); opacity: 0; }
        }
        .pixel-crisp {
          image-rendering: pixelated;
          image-rendering: crisp-edges;
          filter: contrast(1.06) saturate(1.08);
        }
        .jelly-idle {
          animation: bossJellyIdle 2.3s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
          transform-origin: bottom center;
        }
        .jelly-hover {
          animation: bossJellyHover 0.85s cubic-bezier(0.34, 1.56, 0.64, 1) infinite;
          transform-origin: bottom center;
        }
        .azragoth-breathe {
          animation: azragothJellyBreathe 3.1s ease-in-out infinite;
          transform-origin: bottom center;
        }
        .azragoth-attack {
          animation: azragothAttackSwell 0.85s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          transform-origin: bottom center;
        }
        .azragoth-hurt {
          animation: azragothHurtJelly 0.65s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          transform-origin: bottom center;
        }
      `}</style>

      {/* ── TOP HUD BAR (Exact Realm 1–5 Unified HUD Shell) ── */}
      <RealmTopHudBar
        borderClass="border-rose-600/80"
        bgClass="bg-[#160812]"
        left={
          <>
            <span className="inline-flex items-center gap-1.5 border border-rose-500/80 bg-rose-950/90 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-200">
              <Skull size={12} className="text-rose-400" /> BOSS REALM · AZRAGOTH
            </span>
            <div className={REALM_UI_TOKENS.hudDivider} />
            <span className="text-[11px] font-black text-amber-200">
              FINAL EXAM ({TOTAL_EXAM_QUESTIONS} QUESTIONS · ALL 5 ARCHIVES)
            </span>
          </>
        }
        right={
          <>
            {phase === 'battle' && (
              <>
                <span className="inline-flex items-center gap-1 border border-amber-500/70 bg-amber-950/70 px-2 py-0.5 text-[10px] font-black text-amber-200">
                  <Zap size={11} /> STREAK {streak}x
                </span>
                <span className="inline-flex items-center gap-1 border border-emerald-500/70 bg-emerald-950/70 px-2 py-0.5 text-[10px] font-black text-emerald-200">
                  Q {Math.min(questionIndex + 1, deck.length)} / {deck.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearTimers();
                    setPhase('recruit');
                  }}
                  className="inline-flex items-center gap-1 border border-sky-500/70 bg-sky-950/80 px-2 py-1 text-[10px] font-black uppercase text-sky-200 hover:bg-sky-900"
                >
                  <Users size={11} /> Change Party
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className={REALM_UI_TOKENS.hudIconBtn}
              title={muted ? 'Unmute SFX' : 'Mute SFX'}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button type="button" onClick={onExit} className={REALM_UI_TOKENS.hudExitBtn}>
              <LogOut size={12} /> Exit
            </button>
          </>
        }
      />

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* PHASE 1: COMPANION RECRUITMENT HALL (PICK ANY 4 OF 20 COMPANIONS)   */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {phase === 'recruit' && (
        <div className={`${REALM_UI_TOKENS.unifiedFrame} flex flex-1 min-h-0 flex-col bg-[#0c0710] overflow-hidden`}>
          {/* Recruitment Header + Filter Strip */}
          <div className="shrink-0 border-b border-rose-900/70 bg-gradient-to-r from-[#1d0a16] via-[#130a18] to-[#1a0b12] px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Users size={15} className="text-amber-300" />
                  <h2 className="text-sm font-black uppercase tracking-wider text-amber-100">
                    Companion Recruitment Guild &mdash; Assemble Your 4-Hero Party
                  </h2>
                </div>
                <p className="mt-0.5 text-[11px] text-rose-200/80">
                  Recruit <strong className="text-amber-300">any 4 companions</strong> from all 20 runed weapon wielders (no weapon-type restrictions!) to flank your Adventurer Leader against <strong className="text-rose-300">Azragoth, the Primordial Decay</strong>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', 'All 20'],
                    ['dusk', 'Easy · Dusk'],
                    ['dread', 'Interm. · Dread'],
                    ['blight', 'Adv. · Blight'],
                    ['eden', 'Purified · Eden'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTierFilter(key)}
                    className={`border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition ${
                      tierFilter === key
                        ? 'border-amber-400 bg-amber-400 text-amber-950'
                        : 'border-stone-700 bg-stone-900/90 text-stone-300 hover:border-amber-400/70'
                    }`}
                  >
                    {label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={randomizeSquad}
                  className="inline-flex items-center gap-1 border border-sky-500/80 bg-sky-950/80 px-2.5 py-1 text-[10px] font-black uppercase text-sky-200 hover:bg-sky-900"
                >
                  <Shuffle size={11} /> Random 4
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="inline-flex items-center gap-1 border border-stone-700 bg-stone-900 px-2.5 py-1 text-[10px] font-black uppercase text-stone-300 hover:border-rose-500 hover:text-rose-200"
                >
                  <Trash2 size={11} /> Clear
                </button>
              </div>
            </div>
          </div>

          {/* 20-Companion Roster Grid (Scrollable) */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
              {filteredRoster.map((comp) => {
                const slotIdx = selectedIds.indexOf(comp.id);
                const isSelected = slotIdx !== -1;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => toggleRecruit(comp.id)}
                    className={`group relative flex flex-col items-center rounded-sm border-2 p-2.5 text-center transition-all duration-150 ${
                      isSelected
                        ? `${comp.borderClass} bg-gradient-to-b from-[#231428] to-[#120916] shadow-[0_0_18px_-4px_${comp.accentHex}] -translate-y-0.5`
                        : 'border-stone-800 bg-[#120c17] hover:border-amber-400/70 hover:bg-[#1a1122]'
                    }`}
                  >
                    {/* Top Row: Tier Badge + Selected Slot Number */}
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className={`border px-1.5 py-0.5 text-[8px] font-black uppercase ${comp.badgeClass}`}>
                        {comp.tierLabel}
                      </span>
                      {isSelected ? (
                        <span className="inline-flex items-center gap-0.5 border border-amber-300 bg-amber-400 px-1.5 py-0.5 text-[8.5px] font-black text-amber-950">
                          <Check size={9} /> SLOT {slotIdx + 1}
                        </span>
                      ) : (
                        <span className="text-[8.5px] font-bold uppercase text-stone-500 group-hover:text-amber-300">
                          + Recruit
                        </span>
                      )}
                    </div>

                    {/* Live Jelly Sprite + Embedded Runed Weapon */}
                    <div className="relative my-2 flex h-24 w-24 items-end justify-center">
                      <div
                        className="absolute bottom-1 h-3 w-16 rounded-full bg-black/60 blur-[2px]"
                      />
                      <div className={`relative h-20 w-20 ${isSelected ? 'jelly-hover' : 'jelly-idle'}`}>
                        <img
                          src={comp.idleSprite}
                          alt={comp.name}
                          className="pixel-crisp h-full w-full object-contain"
                          draggable={false}
                        />
                        <img
                          src={comp.weaponSprite}
                          alt={comp.weaponLabel}
                          style={getWeaponHoldStyle(comp.weaponClass, false)}
                          className="pixel-crisp pointer-events-none absolute object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
                          draggable={false}
                        />
                      </div>
                    </div>

                    {/* Name & Weapon Class */}
                    <div className="w-full truncate text-[12px] font-black text-amber-100">
                      {comp.name}
                    </div>
                    <div className="w-full truncate text-[9.5px] text-stone-400">
                      {comp.title}
                    </div>

                    <div className="mt-1.5 flex w-full items-center justify-between gap-1 border-t border-white/10 pt-1.5 text-[8.5px] font-bold">
                      <span className="text-amber-300 uppercase">{comp.weaponLabel}</span>
                      <span className="truncate text-stone-400">{comp.attackStyleLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Recruited Party Bar & Launch Button */}
          <div className="shrink-0 border-t-2 border-rose-700/70 bg-[#140914] px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* 4 Companion Slots + Center Leader Preview */}
              <div className="flex flex-wrap items-center gap-2">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const comp = recruitedParty[slotIdx];
                  return (
                    <div
                      key={slotIdx}
                      onClick={() => comp && toggleRecruit(comp.id)}
                      className={`flex h-12 w-36 cursor-pointer items-center gap-2 border px-2 transition ${
                        comp
                          ? `${comp.borderClass} bg-[#1f1024] hover:border-rose-400`
                          : 'border-dashed border-stone-700 bg-stone-950/60'
                      }`}
                    >
                      {comp ? (
                        <>
                          <img
                            src={comp.idleSprite}
                            alt={comp.name}
                            className="pixel-crisp h-9 w-9 shrink-0 object-contain"
                          />
                          <div className="min-w-0 flex-1 text-left">
                            <div className="truncate text-[10px] font-black text-amber-100">
                              {slotIdx + 1}. {comp.name}
                            </div>
                            <div className="truncate text-[8.5px] font-bold text-amber-300/90 uppercase">
                              {comp.weaponLabel} · {comp.tier}
                            </div>
                          </div>
                        </>
                      ) : (
                        <span className="w-full text-center text-[9.5px] font-bold uppercase text-stone-500">
                          Slot {slotIdx + 1} · Empty
                        </span>
                      )}
                    </div>
                  );
                })}

                <div className="hidden xl:flex h-12 items-center gap-2 border border-amber-500/70 bg-amber-950/40 px-2.5 text-[10px] font-black text-amber-200">
                  <Crown size={13} className="text-amber-300" />
                  <span>Leader: {studentName}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={selectedIds.length !== 4}
                onClick={startBossBattle}
                className={`inline-flex items-center gap-2 border-2 px-5 py-2.5 text-xs font-black uppercase tracking-wider transition ${
                  selectedIds.length === 4
                    ? 'border-rose-400 bg-rose-600 text-white shadow-[0_4px_0_#4c0519,0_0_20px_-2px_rgba(244,63,94,0.7)] hover:bg-rose-500 active:translate-y-0.5'
                    : 'cursor-not-allowed border-stone-700 bg-stone-800 text-stone-500'
                }`}
              >
                <Swords size={15} />
                {selectedIds.length === 4
                  ? 'Deploy Party & Face Azragoth'
                  : `Select ${4 - selectedIds.length} More Companion${4 - selectedIds.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* PHASE 2: TOUCHABLE 5-HERO ">" FORMATION BOSS BATTLE (1820×560)      */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {phase !== 'recruit' && (
        <div
          className={`${REALM_UI_TOKENS.unifiedFrame}`}
          style={{
            animation:
              stageShake === 'heavy'
                ? 'bossStageShakeHeavy 0.42s ease-in-out'
                : stageShake === 'light'
                  ? 'bossStageShakeLight 0.28s ease-in-out'
                  : undefined,
          }}
        >
          {/* Exact 1820:560 Panoramic Gothic Cathedral Battlefield matching Realms 1–5 */}
          <RealmAspectStageShell bgClass="bg-[#09050b]" borderClass="border-b-2 border-rose-900/70">
            <div className="relative aspect-[1820/560] w-full overflow-hidden select-none">
              {/* Arena Background */}
              <img
                src="/images/boss-fight/bg-boss-azragoth.webp"
                alt="Azragoth Cathedral Arena"
                className="pixel-crisp absolute inset-0 h-full w-full object-cover"
                draggable={false}
              />
              {/* Atmospheric Vignette */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse at center, transparent 48%, rgba(8,3,12,0.68) 100%)',
                }}
              />

              {/* Top-Left Party HP Bar + Top-Right Azragoth Boss HP Bar */}
              <div className="pointer-events-none absolute left-3 right-3 top-2.5 z-40 flex items-start justify-between gap-4">
                {/* Party HP */}
                <div className="w-56 sm:w-64 border-2 border-emerald-500/80 bg-[#071510]/90 px-2.5 py-1.5 shadow-[0_3px_0_#000]">
                  <div className="flex items-center justify-between text-[9.5px] font-black uppercase text-emerald-200">
                    <span className="inline-flex items-center gap-1">
                      <Heart size={10} className="fill-rose-400 text-rose-400" /> {studentName}&apos;s Party
                    </span>
                    <span className="font-mono text-amber-300">
                      {partyHp} / {MAX_PARTY_HP} HP
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden border border-black bg-stone-900">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-300"
                      style={{ width: `${partyHpPct}%` }}
                    />
                  </div>
                </div>

                {/* Center Archive Pill */}
                {currentQuestion && phase === 'battle' && (
                  <div className="hidden md:flex flex-col items-center border-2 border-amber-400/80 bg-[#140914]/92 px-3 py-1 shadow-[0_3px_0_#000]">
                    <span className="text-[8.5px] font-black uppercase tracking-widest text-amber-300">
                      {currentQuestion.cloCode} · {currentQuestion.archiveName}
                    </span>
                    <span className="text-[9px] font-bold text-stone-300">
                      Tap or Hover a Companion to Strike · Keys 1–4
                    </span>
                  </div>
                )}

                {/* Boss HP */}
                <div className="w-60 sm:w-72 border-2 border-rose-500/90 bg-[#1c070f]/92 px-2.5 py-1.5 shadow-[0_3px_0_#000]">
                  <div className="flex items-center justify-between text-[9.5px] font-black uppercase text-rose-200">
                    <span className="inline-flex items-center gap-1">
                      <Flame size={10} className="text-rose-400" /> AZRAGOTH, PRIMORDIAL DECAY
                    </span>
                    <span className="font-mono text-amber-300">
                      {bossHp} / {TOTAL_EXAM_QUESTIONS}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden border border-black bg-stone-950">
                    <div
                      className="h-full bg-gradient-to-r from-rose-700 via-red-500 to-amber-400 transition-all duration-300"
                      style={{ width: `${bossHpPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* ── ADVENTURER LEADER (CENTER TIP OF ">" FORMATION) ── */}
              <div
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${LEADER_FORMATION_POS.leftPct}%`,
                  top: `${LEADER_FORMATION_POS.topPct}%`,
                  zIndex: LEADER_FORMATION_POS.zIndex,
                  animation: partyHurt ? 'partyHurtRecoil 0.55s ease-out' : undefined,
                }}
              >
                <div className="mb-1 flex justify-center">
                  <span className="inline-flex items-center gap-1 border border-amber-400/90 bg-[#1a0f07]/95 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-amber-200 shadow-[0_2px_0_#000]">
                    <Crown size={9} className="text-amber-300" /> LEADER
                  </span>
                </div>
                <div className="relative flex flex-col items-center">
                  <div className="jelly-idle">
                    {characterReady ? (
                      <BattlePixelHero
                        config={characterConfig}
                        pose={
                          partyHurt
                            ? 'hurt'
                            : attackingSlot !== null
                              ? 'cheer'
                              : 'idle'
                        }
                        scale={2.45}
                      />
                    ) : (
                      <div className="h-20 w-14 rounded bg-amber-500/30" />
                    )}
                  </div>
                  <div className="mt-[-4px] h-2.5 w-14 rounded-full bg-black/65 blur-[2px]" />
                </div>
              </div>

              {/* ── 4 TOUCHABLE RECRUITED COMPANIONS IN ">" FORMATION ── */}
              {recruitedParty.map((comp, slotIdx) => {
                const pos = COMPANION_FORMATION_SLOTS[slotIdx];
                const isHovered = hoveredSlot === slotIdx && !animLock && phase === 'battle';
                const isAttacking = attackingSlot === slotIdx;
                const choiceText = currentQuestion?.choices[slotIdx] ?? '';

                const attackAnimName =
                  comp.weaponClass === 'dagger'
                    ? 'companionBlinkDagger 0.85s cubic-bezier(0.34, 1.56, 0.64, 1)'
                    : comp.weaponClass === 'axe'
                      ? 'companionLeapSmash 0.9s cubic-bezier(0.34, 1.56, 0.64, 1)'
                      : comp.weaponClass === 'sword'
                        ? 'companionDashSlash 0.85s cubic-bezier(0.34, 1.56, 0.64, 1)'
                        : 'companionCastRanged 0.78s cubic-bezier(0.34, 1.56, 0.64, 1)';

                return (
                  <button
                    key={`${comp.id}-${slotIdx}`}
                    type="button"
                    disabled={animLock || phase !== 'battle'}
                    onMouseEnter={() => !animLock && setHoveredSlot(slotIdx)}
                    onMouseLeave={() => setHoveredSlot((prev) => (prev === slotIdx ? null : prev))}
                    onFocus={() => !animLock && setHoveredSlot(slotIdx)}
                    onBlur={() => setHoveredSlot((prev) => (prev === slotIdx ? null : prev))}
                    onClick={() => handleCompanionClick(slotIdx)}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none disabled:cursor-default"
                    style={{
                      left: `${pos.leftPct}%`,
                      top: `${pos.topPct}%`,
                      zIndex: isAttacking ? 36 : isHovered ? 34 : pos.zIndex,
                    }}
                  >
                    <div
                      className="relative flex flex-col items-center"
                      style={{
                        animation: isAttacking
                          ? attackAnimName
                          : partyHurt
                            ? 'partyHurtRecoil 0.55s ease-out'
                            : undefined,
                      }}
                    >
                      {/* Touchable Answer Speech Banner right on the Companion */}
                      {phase === 'battle' && currentQuestion && (
                        <div
                          className={`mb-1 max-w-[210px] sm:max-w-[235px] border-2 px-2 py-1 text-left transition-all duration-150 ${
                            isHovered || isAttacking
                              ? 'scale-105 bg-[#120b1b] text-white'
                              : 'border-stone-600/90 bg-[#0b0912]/92 text-stone-100 hover:border-amber-400'
                          }`}
                          style={{
                            borderColor: isHovered || isAttacking ? comp.accentHex : undefined,
                            boxShadow:
                              isHovered || isAttacking
                                ? `0 0 18px ${comp.glowRgba}, 0 3px 0 #000`
                                : '0 3px 0 #000',
                          }}
                        >
                          <div className="flex items-center justify-between gap-1.5 text-[8px] font-black uppercase tracking-wider">
                            <span style={{ color: comp.accentHex }}>
                              [{pos.keyHint}] {comp.name}
                            </span>
                            {isHovered && (
                              <span className="inline-flex items-center gap-0.5 text-amber-300">
                                <Swords size={8} /> STRIKE
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] sm:text-[11px] font-bold leading-tight text-white">
                            {choiceText}
                          </div>
                        </div>
                      )}

                      {/* Companion Sprite + Embedded Runed Weapon with Jelly Physics & Hover Aura */}
                      <div
                        className={`relative h-16 w-16 sm:h-20 sm:w-20 transition-all duration-150 ${
                          isAttacking ? '' : isHovered ? 'jelly-hover' : 'jelly-idle'
                        }`}
                        style={{
                          filter:
                            isHovered || isAttacking
                              ? `drop-shadow(0 0 14px ${comp.glowRgba}) drop-shadow(0 0 4px #ffffff) brightness(1.16)`
                              : 'drop-shadow(0 4px 5px rgba(0,0,0,0.85))',
                        }}
                      >
                        <img
                          src={isAttacking ? comp.attackSprite : comp.idleSprite}
                          alt={comp.name}
                          className="pixel-crisp h-full w-full object-contain"
                          draggable={false}
                        />
                        <img
                          src={comp.weaponSprite}
                          alt={comp.weaponLabel}
                          style={getWeaponHoldStyle(comp.weaponClass, isAttacking)}
                          className="pixel-crisp pointer-events-none absolute object-contain"
                          draggable={false}
                        />
                      </div>

                      {/* Ground Glow Ring when Hovered */}
                      <div
                        className="mt-[-4px] h-2.5 w-14 rounded-full transition-all duration-150"
                        style={{
                          background:
                            isHovered || isAttacking
                              ? `radial-gradient(ellipse, ${comp.glowRgba} 0%, transparent 72%)`
                              : 'rgba(0,0,0,0.65)',
                          boxShadow:
                            isHovered || isAttacking ? `0 0 12px ${comp.glowRgba}` : undefined,
                        }}
                      />
                    </div>
                  </button>
                );
              })}

              {/* ── AZRAGOTH, THE PRIMORDIAL DECAY (OPPOSITE RIGHT SIDE) ── */}
              <div
                className="pointer-events-none absolute bottom-[4%] right-[1.5%] z-20 flex flex-col items-end"
                style={{ width: '40%', maxWidth: '520px' }}
              >
                <img
                  src="/images/boss-fight/azragoth-idle.webp"
                  alt="Azragoth, the Primordial Decay"
                  className={`pixel-crisp w-full object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.92)] transition-opacity duration-700 ${
                    bossState === 'attack'
                      ? 'azragoth-attack'
                      : bossState === 'hurt'
                        ? 'azragoth-hurt'
                        : bossState === 'defeat'
                          ? 'opacity-20 grayscale translate-y-6 scale-90 transition-all duration-700'
                          : 'azragoth-breathe'
                  }`}
                  draggable={false}
                />
              </div>

              {/* ── COMPANION WEAPON ATTACK VFX OVERLAY (ALL 3 PATTERNS × 20 WEAPONS) ── */}
              {activeWeaponVfx && (
                <img
                  key={activeWeaponVfx.key}
                  src={activeWeaponVfx.src}
                  alt="Weapon Attack VFX"
                  className="pixel-crisp pointer-events-none absolute z-35 w-[34%] max-w-[440px] object-contain"
                  style={{
                    left:
                      activeWeaponVfx.weaponClass === 'bow' ||
                      activeWeaponVfx.weaponClass === 'staff'
                        ? '58%'
                        : '67%',
                    top:
                      activeWeaponVfx.weaponClass === 'axe' && activeWeaponVfx.patternIdx === 0
                        ? '62%'
                        : '52%',
                    filter: `drop-shadow(0 0 18px ${activeWeaponVfx.accentHex})`,
                    animation:
                      activeWeaponVfx.weaponClass === 'bow' ||
                      (activeWeaponVfx.weaponClass === 'staff' && activeWeaponVfx.patternIdx === 0) ||
                      (activeWeaponVfx.weaponClass === 'sword' && activeWeaponVfx.patternIdx === 1)
                        ? 'vfxShootRight 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards'
                        : 'vfxImpactPop 0.74s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
                  }}
                  draggable={false}
                />
              )}

              {/* ── AZRAGOTH BOSS RETALIATION VFX OVERLAY (4 ELDRITCH ATTACKS) ── */}
              {activeBossVfx && (
                <img
                  key={activeBossVfx.key}
                  src={activeBossVfx.src}
                  alt={activeBossVfx.name}
                  className="pixel-crisp pointer-events-none absolute z-35 w-[42%] max-w-[520px] object-contain"
                  style={{
                    left: '40%',
                    top: '55%',
                    filter: 'drop-shadow(0 0 22px rgba(244, 63, 94, 0.9))',
                    animation: 'bossVfxSweepLeft 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                  }}
                  draggable={false}
                />
              )}

              {/* ── FLOATING DAMAGE NUMBERS ── */}
              {damageFloat && (
                <div
                  key={damageFloat.key}
                  className="pointer-events-none absolute z-45 text-xl sm:text-2xl font-black uppercase tracking-wider drop-shadow-[0_3px_0_#000]"
                  style={{
                    left: damageFloat.side === 'boss' ? '74%' : '22%',
                    top: damageFloat.side === 'boss' ? '34%' : '42%',
                    color: damageFloat.color,
                    animation: 'floatDamagePop 0.85s ease-out forwards',
                  }}
                >
                  {damageFloat.text}
                </div>
              )}

              {/* ── VICTORY / DEFEAT OVERLAY INSIDE STAGE ── */}
              {(phase === 'victory' || phase === 'defeat') && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/78 p-4 backdrop-blur-[2px]">
                  <div
                    className={`w-full max-w-xl border-2 p-5 text-center shadow-2xl ${
                      phase === 'victory'
                        ? 'border-amber-400 bg-gradient-to-b from-[#1a1507] to-[#0a140f]'
                        : 'border-rose-500 bg-gradient-to-b from-[#240911] to-[#0c060a]'
                    }`}
                  >
                    <div className="flex justify-center">
                      {phase === 'victory' ? (
                        <Crown size={36} className="text-amber-300" />
                      ) : (
                        <Skull size={36} className="text-rose-400" />
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-black uppercase tracking-wider text-amber-100">
                      {phase === 'victory'
                        ? 'Azragoth Vanquished · Sovereign Final Exam Cleared!'
                        : 'Party Overwhelmed by Primordial Decay'}
                    </h3>
                    <p className="mt-1 text-xs text-stone-300">
                      Score: <strong className="text-amber-300">{correctCount} / {deck.length}</strong> (
                      {Math.round((correctCount / deck.length) * 100)}%) &middot; Best Streak:{' '}
                      <strong className="text-emerald-300">{bestStreak}x</strong>
                    </p>

                    {/* Per-Archive Final Exam Diagnostic Breakdown */}
                    <div className="mt-3 grid grid-cols-5 gap-1.5 text-left">
                      {(
                        [
                          ['cp1_variables', 'CLO1 · Valley'],
                          ['cp1_conditionals', 'CLO2 · Keep'],
                          ['cp1_loops', 'CLO3 · Loops'],
                          ['cp1_functions', 'CLO4 · Forge'],
                          ['cp1_arrays', 'CLO5 · Arrays'],
                        ] as const
                      ).map(([key, label]) => {
                        const st = archiveStats[key];
                        const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
                        return (
                          <div
                            key={key}
                            className="border border-white/10 bg-black/50 p-1.5 text-center"
                          >
                            <div className="truncate text-[8px] font-black uppercase text-stone-400">
                              {label}
                            </div>
                            <div
                              className={`mt-0.5 text-xs font-black ${
                                pct >= 80
                                  ? 'text-emerald-300'
                                  : pct >= 50
                                    ? 'text-amber-300'
                                    : 'text-rose-300'
                              }`}
                            >
                              {st.correct}/{st.total}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={startBossBattle}
                        className="inline-flex items-center gap-1.5 border-2 border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase text-amber-950 hover:bg-amber-300"
                      >
                        <RotateCcw size={13} /> Retry Boss Exam
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhase('recruit')}
                        className="inline-flex items-center gap-1.5 border border-sky-400 bg-sky-950/90 px-4 py-2 text-xs font-black uppercase text-sky-200 hover:bg-sky-900"
                      >
                        <Users size={13} /> Recruit New Party
                      </button>
                      <button
                        type="button"
                        onClick={onExit}
                        className="inline-flex items-center gap-1.5 border border-stone-600 bg-stone-900 px-4 py-2 text-xs font-black uppercase text-stone-200 hover:border-amber-400"
                      >
                        <LogOut size={13} /> Back to Realms
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </RealmAspectStageShell>

          {/* ── BOTTOM FINAL EXAM QUESTION & COMBAT LOG PANEL (NO MULTIPLE-CHOICE BUTTONS!) ── */}
          <div className="flex flex-1 min-h-0 flex-col justify-between bg-[#0e0914] px-4 py-3">
            {currentQuestion && phase === 'battle' && (
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-rose-500/80 bg-rose-950/80 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-rose-200">
                      FINAL EXAM Q{questionIndex + 1} OF {deck.length}
                    </span>
                    <span className="border border-amber-500/70 bg-amber-950/70 px-2 py-0.5 text-[9px] font-black uppercase text-amber-200">
                      {currentQuestion.cloCode} · {currentQuestion.archiveName}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-300/90">
                      Click the companion on screen holding the right answer to attack!
                    </span>
                  </div>

                  <p className="mt-1.5 text-sm sm:text-base font-black leading-snug text-amber-50">
                    {currentQuestion.prompt}
                  </p>
                </div>

                {currentQuestion.codeSnippet && (
                  <pre className="shrink-0 overflow-x-auto border border-emerald-700/70 bg-[#050d0a] px-3 py-2 font-mono text-[11px] leading-4 text-emerald-300 shadow-inner">
                    {currentQuestion.codeSnippet}
                  </pre>
                )}
              </div>
            )}

            {/* Live Strike / Retaliation Explanation Bar */}
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/10 pt-2 text-[11px]">
              {lastFeedback ? (
                <div
                  className={`flex min-w-0 flex-1 items-center gap-2 ${
                    lastFeedback.isCorrect ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {lastFeedback.isCorrect ? (
                    <Sparkles size={14} className="shrink-0 text-amber-300" />
                  ) : (
                    <Shield size={14} className="shrink-0 text-rose-400" />
                  )}
                  <span className="truncate">
                    <strong className="uppercase">
                      {lastFeedback.isCorrect
                        ? `${lastFeedback.companionName} landed ${lastFeedback.attackStyle}!`
                        : `Azragoth countered with ${lastFeedback.attackStyle}! Correct: "${lastFeedback.correctAnswer}"`}
                    </strong>{' '}
                    &mdash; <span className="text-stone-300">{lastFeedback.explanation}</span>
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-stone-400">
                  <Swords size={13} className="text-amber-300" />
                  <span>
                    Hover any recruited companion on the battlefield to highlight their attack target, then click (or press 1–4) to unleash their runed weapon!
                  </span>
                </div>
              )}

              <div className="shrink-0 font-mono text-[10px] text-stone-400">
                Accuracy: <strong className="text-amber-300">{correctCount}</strong> /{' '}
                {Math.max(1, questionIndex + (lastFeedback ? 1 : 0))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
