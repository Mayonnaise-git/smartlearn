'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Crown,
  Flame,
  Heart,
  Lock,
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
  AZRAGOTH_ATTACK_CONFIGS,
  AzragothBossAnimator,
  PHASE_ATTACK_POOLS,
  type AzragothAttackId,
  type AzragothTransitionType,
} from '@/components/game/AzragothBossAnimator';
import { CompanionAnimator } from '@/components/game/CompanionAnimator';
import {
  ACTION_SHEET_VISIBLE_HEIGHT_RATIO,
  buildDynamicBattleChoreography,
  getCompanionAnimationConfig,
  getWeaponClassProfile,
  type WorldChoreoStep,
} from '@/lib/game-engine/companion-animation-registry';
import {
  REALM_UI_TOKENS,
  RealmAspectStageShell,
  RealmTopHudBar,
} from '@/components/game/RealmUiStandard';
import {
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
  bestStreak: number;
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
 * Perspective ground-plane calibration for the 1820x560 gothic cathedral stone floor
 * (walkable floor tiles span y = 60%..100% in 1-point perspective).
 * All characters share ONE world-space camera perspective formula:
 *   depthScale(y) = (y - GROUND_HORIZON_PCT) / (REF_GROUND_PCT - GROUND_HORIZON_PCT)
 * Standard humanoids share ONE consistent head-to-foot height at REF_GROUND_PCT (y = 80%).
 */
const GROUND_HORIZON_PCT = 34;
const REF_GROUND_PCT = 80;
const STANDARD_HUMANOID_HEIGHT_PCT = 21.5;

// BattlePixelHero visible character occupies 126/160 (0.7875) of its canvas height with 6/160 (3.75%) bottom pad
const LEADER_VISIBLE_HEIGHT_RATIO = 126 / 160;
const LEADER_BOTTOM_PAD_PCT = (6 / 160) * 100;

function getPerspectiveDepthScale(groundYPct: number): number {
  return (groundYPct - GROUND_HORIZON_PCT) / (REF_GROUND_PCT - GROUND_HORIZON_PCT);
}

/**
 * Global Ground-Plane Y-Axis Depth Sorting:
 * Every battlefield character (companions, Adventurer Leader, Azragoth) derives its
 * rendering z-index strictly from its ground-contact feet Y coordinate (never head height
 * or temporary attack/hover overrides). Farther back (smaller Y) = renders behind.
 */
function getGroundDepthZIndex(groundYPct: number): number {
  return Math.round(groundYPct * 10);
}

const AZRAGOTH_GROUND_Y_PCT = 82;

/**
 * Four distinct, collision-free melee contact lanes along Azragoth's front perimeter
 * so melee companions physically engage at true weapon reach without stacking or
 * clipping into Azragoth's torso (even during 4-companion Sovereign Overdrive).
 */
const MELEE_CONTACT_LANES = [
  { xPct: 55.5, yPct: 69 },   // Slot 0 (Top Wing)
  { xPct: 59.5, yPct: 75 },   // Slot 1 (Upper Flank)
  { xPct: 58.5, yPct: 86 },   // Slot 2 (Lower Flank)
  { xPct: 53.5, yPct: 92 },   // Slot 3 (Bottom Wing)
] as const;

/**
 * Special body-type exception:
 * Waraxe/Warhammer wielders ('axe') have a noticeably heavier, taller, and broader build
 * than ordinary humanoid characters (who all share the same standard height & proportions).
 */
function getBodyBuildScale(weaponClass: BossWeaponClass): { heightMult: number; widthMult: number } {
  if (weaponClass === 'axe') {
    return { heightMult: 1.12, widthMult: 1.16 };
  }
  return { heightMult: 1.0, widthMult: 1.0 };
}

/**
 * Grounded ">" 5-character formation on the 1820x560 gothic cathedral stone floor:
 * - Slot 0 (Top Wing, upper-left, back floor row): farthest from camera
 * - Slot 1 (Upper Flank, upper-middle, mid-back floor row)
 * - Leader (Center Tip of ">", mid-depth floor row)
 * - Slot 2 (Lower Flank, lower-middle, mid-front floor row)
 * - Slot 3 (Bottom Wing, lower-left, foreground floor row): closest to camera
 */
const COMPANION_FORMATION_SLOTS = [
  {
    leftPct: 15,
    topPct: 67,
    depthScale: getPerspectiveDepthScale(67),
    zIndex: 20,
    slotLabel: 'TOP WING',
    keyHint: '1',
    plaquePos: 'above' as const,
  },
  {
    leftPct: 27.5,
    topPct: 71.5,
    depthScale: getPerspectiveDepthScale(71.5),
    zIndex: 22,
    slotLabel: 'UPPER FLANK',
    keyHint: '2',
    plaquePos: 'above' as const,
  },
  {
    leftPct: 21.5,
    topPct: 90,
    depthScale: getPerspectiveDepthScale(90),
    zIndex: 26,
    slotLabel: 'LOWER FLANK',
    keyHint: '3',
    plaquePos: 'above' as const,
  },
  {
    leftPct: 8.5,
    topPct: 95.5,
    depthScale: getPerspectiveDepthScale(95.5),
    zIndex: 28,
    slotLabel: 'BOTTOM WING',
    keyHint: '4',
    plaquePos: 'above' as const,
  },
] as const;

const LEADER_FORMATION_POS = {
  leftPct: 36,
  topPct: REF_GROUND_PCT,
  depthScale: getPerspectiveDepthScale(REF_GROUND_PCT),
  zIndex: 24,
};

const LOCKED_VOID_COMPANIONS = [
  { id: 'void-1', name: '??? · Void Blade', weaponLabel: 'Void Sword', silhouette: '/images/boss-fight/companions/c-10-idle.png' },
  { id: 'void-2', name: '??? · Rift Weaver', weaponLabel: 'Void Staff', silhouette: '/images/boss-fight/companions/c-11-idle.png' },
  { id: 'void-3', name: '??? · Eclipse Archer', weaponLabel: 'Void Bow', silhouette: '/images/boss-fight/companions/c-12-idle.png' },
  { id: 'void-4', name: '??? · Abyssal Breaker', weaponLabel: 'Void Hammer', silhouette: '/images/boss-fight/companions/c-14-idle.png' },
] as const;

function getSquadSynergyTitle(party: BossCompanion[]): { title: string; subtitle: string } {
  if (party.length < 4) {
    return { title: 'Recruiting Party...', subtitle: 'Select 4 companions' };
  }
  const uniqueTiers = new Set(party.map((c) => c.tier));
  const uniqueWeapons = new Set(party.map((c) => c.weaponClass));

  if (uniqueTiers.size === 1) {
    const tier = party[0].tier;
    const map: Record<BossCompanionTier, { title: string; subtitle: string }> = {
      dusk: { title: 'Dusk Vanguard', subtitle: '4× Easy / Dusk Synergy' },
      dread: { title: 'Dread Legion', subtitle: '4× Interm. / Dread Synergy' },
      blight: { title: 'Blight Reapers', subtitle: '4× Adv. / Blight Synergy' },
      eden: { title: 'Radiant Eden Crusade', subtitle: '4× Purified / Eden Synergy' },
    };
    return map[tier];
  }
  if (uniqueWeapons.size === 1) {
    const w = party[0].weaponLabel;
    return { title: `Quad ${w} Storm`, subtitle: `4× ${w} Specialist Squad` };
  }
  if (uniqueWeapons.size === 4) {
    return { title: 'Balanced Grand Arsenal', subtitle: '4 Distinct Weapon Classes' };
  }
  if (uniqueTiers.size === 4) {
    return { title: 'Four-Realm Coalition', subtitle: 'Dusk · Dread · Blight · Eden' };
  }
  return { title: 'Sovereign Strike Party', subtitle: 'Custom Mixed Formation' };
}

function getBossPhaseInfo(hp: number): { phaseNum: 1 | 2 | 3; name: string; badgeClass: string } {
  if (hp <= 17) {
    return {
      phaseNum: 3,
      name: 'PHASE III · CATACLYSM OF DECAY',
      badgeClass: 'border-fuchsia-400 bg-fuchsia-950/90 text-fuchsia-200',
    };
  }
  if (hp <= 34) {
    return {
      phaseNum: 2,
      name: 'PHASE II · PRIMORDIAL AWAKENING',
      badgeClass: 'border-rose-400 bg-rose-950/90 text-rose-200',
    };
  }
  return {
    phaseNum: 1,
    name: 'PHASE I · THE WHISPERING ROT',
    badgeClass: 'border-amber-500/80 bg-amber-950/85 text-amber-200',
  };
}

const MAX_PARTY_HP = 15;
const TOTAL_EXAM_QUESTIONS = 50;

/**
 * Realistic weapon grip anchoring relative to the tight-cropped character sprite height:
 * sizes by height (width: auto) so weapons stay consistent across idle & attack poses.
 */
function getWeaponHoldStyle(
  weaponClass: BossWeaponClass,
  isAttacking: boolean
): React.CSSProperties {
  switch (weaponClass) {
    case 'sword':
      return {
        left: isAttacking ? '74%' : '68%',
        top: isAttacking ? '44%' : '57%',
        height: '28%',
        width: 'auto',
        maxWidth: 'none',
        transformOrigin: '18% 52%',
        transform: isAttacking ? 'rotate(10deg) scale(1.08)' : 'rotate(-42deg)',
      };
    case 'staff':
      return {
        left: isAttacking ? '68%' : '58%',
        top: isAttacking ? '38%' : '50%',
        height: '32%',
        width: 'auto',
        maxWidth: 'none',
        transformOrigin: '42% 50%',
        transform: isAttacking ? 'rotate(-22deg) scale(1.06)' : 'rotate(-78deg)',
      };
    case 'bow':
      return {
        left: isAttacking ? '66%' : '54%',
        top: isAttacking ? '38%' : '45%',
        height: '32%',
        width: 'auto',
        maxWidth: 'none',
        transformOrigin: '50% 50%',
        transform: isAttacking ? 'rotate(90deg) scale(1.06)' : 'rotate(82deg)',
      };
    case 'dagger':
      return {
        left: isAttacking ? '76%' : '70%',
        top: isAttacking ? '48%' : '61%',
        height: '20%',
        width: 'auto',
        maxWidth: 'none',
        transformOrigin: '20% 52%',
        transform: isAttacking ? 'rotate(8deg) scale(1.1)' : 'rotate(-26deg)',
      };
    case 'axe':
      return {
        left: isAttacking ? '68%' : '60%',
        top: isAttacking ? '42%' : '52%',
        height: '36%',
        width: 'auto',
        maxWidth: 'none',
        transformOrigin: '22% 52%',
        transform: isAttacking ? 'rotate(24deg) scale(1.1)' : 'rotate(-54deg)',
      };
  }
}

/** Shared singleton WebAudio context (prevents browser AudioContext pool exhaustion & autoplay-policy silence) */
let sharedBossAudioCtx: AudioContext | null = null;

function getSharedBossAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedBossAudioCtx || sharedBossAudioCtx.state === 'closed') {
      sharedBossAudioCtx = new AudioCtx();
    }
    if (sharedBossAudioCtx.state === 'suspended') {
      void sharedBossAudioCtx.resume().catch(() => {});
    }
    return sharedBossAudioCtx;
  } catch {
    return null;
  }
}

/** Unlock/resume shared WebAudio synchronously inside a direct user click/keypress gesture */
function unlockBossAudio(muted: boolean) {
  if (muted) return;
  getSharedBossAudioCtx();
}

/** Synthesize crisp retro WebAudio SFX using the shared AudioContext (never leaks or goes silent) */
function playBossSfx(
  type: 'select' | 'hit' | 'bossHit' | 'victory' | 'defeat',
  muted: boolean,
  weaponClass?: BossWeaponClass
) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = getSharedBossAudioCtx();
    if (!ctx) return;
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
      if (weaponClass === 'sword') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(170, now + 0.24);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.27);
      } else if (weaponClass === 'staff') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.32);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (weaponClass === 'bow') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.18);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (weaponClass === 'axe') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.32);
        gain.gain.setValueAtTime(0.17, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.36);
      } else {
        // Dagger or default quick slash
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.1);
        osc.frequency.exponentialRampToValueAtTime(150, now + 0.24);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.27);
      }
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

/** Dramatic Web Audio evolution roar when Azragoth mutates into Phase II or Phase III */
function playPhaseTransitionSfx(targetPhase: 2 | 3, muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const ctx = getSharedBossAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    if (targetPhase === 2) {
      // Molten Volcanic Awakening roar (extended to match dramatic evolution pause)
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(95, now);
      osc1.frequency.exponentialRampToValueAtTime(220, now + 0.55);
      osc1.frequency.exponentialRampToValueAtTime(58, now + 1.85);
      osc2.frequency.setValueAtTime(142, now);
      osc2.frequency.exponentialRampToValueAtTime(340, now + 0.65);
      osc2.frequency.exponentialRampToValueAtTime(80, now + 1.85);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.95);
    } else {
      // Cosmic Void Cataclysm reality tear (extended to match dramatic evolution pause)
      osc1.type = 'sine';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(58, now);
      osc1.frequency.exponentialRampToValueAtTime(34, now + 2.05);
      osc2.frequency.setValueAtTime(520, now);
      osc2.frequency.exponentialRampToValueAtTime(140, now + 0.8);
      osc2.frequency.exponentialRampToValueAtTime(680, now + 1.35);
      osc2.frequency.exponentialRampToValueAtTime(96, now + 2.05);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 2.15);
    osc2.stop(now + 2.15);
  } catch {
    // Ignore audio context errors
  }
}

/** Unique per-skill Web Audio SFX for Phase II (4-7) & Phase III (8-11), keeping Phase I (0-3) untouched */
function playBossAttackSfx(attackId: AzragothAttackId, stage: 'cast' | 'impact', muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  if (attackId <= 3) {
    if (stage === 'impact') playBossSfx('bossHit', muted);
    return;
  }
  try {
    const ctx = getSharedBossAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const makeTone = (
      type: OscillatorType,
      fStart: number,
      fMid: number,
      fEnd: number,
      dur: number,
      vol: number,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fMid), now + delay + dur * 0.45);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + delay + dur);
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    if (attackId === 4) {
      // Molten Horn Rain
      if (stage === 'cast') {
        makeTone('sawtooth', 720, 340, 180, 0.28, 0.08, 0);
        makeTone('sawtooth', 640, 290, 150, 0.26, 0.07, 0.14);
      } else {
        makeTone('square', 170, 82, 42, 0.34, 0.14, 0);
        makeTone('sawtooth', 260, 110, 52, 0.28, 0.1, 0.08);
      }
    } else if (attackId === 5) {
      // Bile Maw Eruption
      if (stage === 'cast') {
        makeTone('sawtooth', 220, 480, 310, 0.32, 0.09, 0);
      } else {
        makeTone('triangle', 380, 160, 74, 0.38, 0.14, 0);
        makeTone('sine', 540, 280, 120, 0.26, 0.09, 0.07);
      }
    } else if (attackId === 6) {
      // Crimson Spine Impale
      if (stage === 'cast') {
        makeTone('triangle', 92, 68, 48, 0.32, 0.12, 0);
      } else {
        makeTone('sawtooth', 120, 520, 90, 0.32, 0.15, 0);
        makeTone('square', 280, 95, 45, 0.28, 0.11, 0.05);
      }
    } else if (attackId === 7) {
      // Solar Crown Nova
      if (stage === 'cast') {
        makeTone('sine', 310, 620, 440, 0.34, 0.09, 0);
      } else {
        makeTone('sawtooth', 420, 180, 58, 0.42, 0.14, 0);
        makeTone('triangle', 680, 260, 95, 0.36, 0.1, 0.04);
      }
    } else if (attackId === 8) {
      // Abyssal Claw Rend
      if (stage === 'cast') {
        makeTone('sawtooth', 920, 410, 190, 0.22, 0.09, 0);
        makeTone('sawtooth', 1080, 460, 210, 0.22, 0.09, 0.14);
      } else {
        makeTone('square', 640, 140, 48, 0.38, 0.14, 0);
        makeTone('sawtooth', 1240, 320, 110, 0.28, 0.09, 0.04);
      }
    } else if (attackId === 9) {
      // Singularity Gravity Well
      if (stage === 'cast') {
        makeTone('sine', 85, 190, 420, 0.42, 0.11, 0);
      } else {
        makeTone('sine', 160, 48, 28, 0.48, 0.17, 0);
        makeTone('sawtooth', 340, 110, 44, 0.36, 0.11, 0.04);
      }
    } else if (attackId === 10) {
      // Gaze of a Thousand Eyes
      if (stage === 'cast') {
        makeTone('sine', 540, 720, 880, 0.32, 0.08, 0);
        makeTone('triangle', 660, 840, 990, 0.32, 0.06, 0.05);
      } else {
        makeTone('sawtooth', 880, 340, 120, 0.38, 0.13, 0);
        makeTone('square', 520, 180, 68, 0.36, 0.1, 0.05);
      }
    } else {
      // Eclipse Cataclysm (11)
      if (stage === 'cast') {
        makeTone('sine', 440, 220, 110, 0.36, 0.1, 0);
      } else {
        makeTone('sawtooth', 130, 52, 30, 0.5, 0.17, 0);
        makeTone('square', 260, 88, 42, 0.42, 0.12, 0.04);
      }
    }
  } catch {
    // Ignore audio context errors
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
  const [tierFilter, setTierFilter] = useState<'all' | BossCompanionTier | 'void'>('all');

  // ── Battle State
  const [deck, setDeck] = useState<BossExamQuestion[]>(() => buildShuffledFinalExamDeck());
  const [questionIndex, setQuestionIndex] = useState(0);
  const [partyHp, setPartyHp] = useState(MAX_PARTY_HP);
  const [bossHp, setBossHp] = useState(TOTAL_EXAM_QUESTIONS);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [overdriveCharge, setOverdriveCharge] = useState(0);
  const [overdriveActive, setOverdriveActive] = useState(false);
  const [phaseBanner, setPhaseBanner] = useState<string | null>(null);
  const [bossHitFlash, setBossHitFlash] = useState(false);
  const [wrongStudyPause, setWrongStudyPause] = useState(false);
  const [showHintAnswer, setShowHintAnswer] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setShowHintAnswer(false);
  }, [questionIndex, phase]);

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

  // ── Interactive Stage & Class Animation State
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [hoveredRecruitId, setHoveredRecruitId] = useState<number | null>(null);
  const [slotAttackKeys, setSlotAttackKeys] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [animLock, setAnimLock] = useState(false);
  const [attackingSlots, setAttackingSlots] = useState<number[]>([]);
  const [activeWeaponVfxs, setActiveWeaponVfxs] = useState<
    Array<{
      src: string;
      weaponClass: BossWeaponClass;
      patternIdx: number;
      fromSlot: number;
      accentHex: string;
      isRanged: boolean;
      originXPct: number;
      originYPct: number;
      targetXPct: number;
      targetYPct: number;
      key: number;
    }>
  >([]);
  const [activeBossAttack, setActiveBossAttack] = useState<{
    id: AzragothAttackId;
    key: number;
  } | null>(null);
  const [activeBossTransition, setActiveBossTransition] = useState<{
    type: AzragothTransitionType;
    targetPhase: 2 | 3;
    key: number;
  } | null>(null);
  const [visualBossPhase, setVisualBossPhase] = useState<1 | 2 | 3>(1);
  const pendingTransitionCompleteRef = useRef<(() => void) | null>(null);
  const [bossState, setBossState] = useState<'idle' | 'windup' | 'attack' | 'hurt' | 'defeat'>('idle');
  const [bossHurtKey, setBossHurtKey] = useState(0);
  const phaseAttackCounterRef = useRef<Record<1 | 2 | 3, number>>({ 1: 0, 2: 0, 3: 0 });
  const [partyHurt, setPartyHurt] = useState(false);
  const [hurtAnimKey, setHurtAnimKey] = useState(0);
  const [stageShake, setStageShake] = useState<'none' | 'light' | 'heavy'>('none');
  const [activeChoreos, setActiveChoreos] = useState<Partial<Record<number, WorldChoreoStep[]>>>({});
  const slotButtonRefs = useRef<(HTMLButtonElement | null)[]>([null, null, null, null]);
  const pendingImpactsRef = useRef<Partial<Record<number, () => void>>>({});
  const pendingBossImpactRef = useRef<(() => void) | null>(null);
  const pendingBossCompleteRef = useRef<(() => void) | null>(null);
  const impactFiredKeysRef = useRef<Set<number>>(new Set());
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
      tierFilter === 'void'
        ? []
        : tierFilter === 'all'
          ? BOSS_COMPANIONS
          : BOSS_COMPANIONS.filter((c) => c.tier === tierFilter),
    [tierFilter]
  );

  const squadSynergy = useMemo(() => getSquadSynergyTitle(recruitedParty), [recruitedParty]);
  const bossPhaseInfo = useMemo(() => getBossPhaseInfo(bossHp), [bossHp]);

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
    setOverdriveCharge(0);
    setOverdriveActive(false);
    setPhaseBanner('PHASE I · THE WHISPERING ROT');
    setBossHitFlash(false);
    setWrongStudyPause(false);
    setArchiveStats({
      cp1_variables: { correct: 0, total: 0 },
      cp1_conditionals: { correct: 0, total: 0 },
      cp1_loops: { correct: 0, total: 0 },
      cp1_functions: { correct: 0, total: 0 },
      cp1_arrays: { correct: 0, total: 0 },
    });
    setBossState('idle');
    setBossHurtKey(0);
    setActiveBossAttack(null);
    setActiveBossTransition(null);
    setVisualBossPhase(1);
    pendingTransitionCompleteRef.current = null;
    phaseAttackCounterRef.current = { 1: 0, 2: 0, 3: 0 };
    setAttackingSlots([]);
    setActiveWeaponVfxs([]);
    setActiveChoreos({});
    pendingImpactsRef.current = {};
    pendingBossImpactRef.current = null;
    pendingBossCompleteRef.current = null;
    setPartyHurt(false);
    setLastFeedback(null);
    setAnimLock(false);
    setPhase('battle');
    const tBanner = window.setTimeout(() => setPhaseBanner(null), 1600);
    timersRef.current.push(tBanner);
  };

  const continueAfterWrongPause = useCallback(() => {
    if (!wrongStudyPause) return;
    setWrongStudyPause(false);
    setAnimLock(false);
    setQuestionIndex((prev) => prev + 1);
  }, [wrongStudyPause]);

  const handleCompanionClick = useCallback(
    (slotIdx: number) => {
      if (phase !== 'battle' || animLock || wrongStudyPause || !currentQuestion) return;
      const companion = recruitedParty[slotIdx];
      if (!companion) return;

      unlockBossAudio(muted);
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
        const nextCorrect = correctCount + 1;
        const nextStreak = streak + 1;
        const nextBestStreak = Math.max(bestStreak, nextStreak);
        const nextBossHp = Math.max(0, bossHp - 1);
        const nextCharge = overdriveCharge + 1;
        const triggeredOverdrive = nextCharge >= 5;
        const prevPhaseNum = getBossPhaseInfo(bossHp).phaseNum;
        const nextPhaseInfo = getBossPhaseInfo(nextBossHp);

        // 1) Build individual world-space choreography for each attacking companion
        // On Sovereign Overdrive (5x streak), all 4 companions attack individually in a staggered 4-strike chain!
        const slotsToRun = triggeredOverdrive
          ? [slotIdx, ...[0, 1, 2, 3].filter((idx) => idx !== slotIdx)]
          : [slotIdx];
        const staggerStepMs = triggeredOverdrive ? 260 : 0;

        pendingImpactsRef.current = {};
        impactFiredKeysRef.current = new Set();
        setActiveWeaponVfxs([]);
        setActiveChoreos({});
        setAttackingSlots([]);

        const isPhaseEvolution = nextPhaseInfo.phaseNum !== prevPhaseNum && nextBossHp > 0;
        let bossDamageApplied = false;
        let maxEndMs = triggeredOverdrive ? 1850 : 1280;

        const finishTurnAdvance = () => {
          pendingImpactsRef.current = {};
          pendingTransitionCompleteRef.current = null;
          setActiveChoreos({});
          setAttackingSlots([]);
          setOverdriveActive(false);
          setActiveWeaponVfxs([]);
          setActiveBossTransition(null);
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
              bestStreak: nextBestStreak,
              defeatedBoss: true,
              accuracy: Math.round((nextCorrect / deck.length) * 100),
            });
          } else {
            setBossState('idle');
            setQuestionIndex((prev) => prev + 1);
            setAnimLock(false);
          }
        };

        slotsToRun.forEach((sIdx, orderIdx) => {
          const c = recruitedParty[sIdx];
          const startSlot = COMPANION_FORMATION_SLOTS[sIdx];
          const contactLane = MELEE_CONTACT_LANES[sIdx];
          if (!c || !startSlot || !contactLane) return;

          const cIsRanged = c.weaponClass === 'bow' || c.weaponClass === 'staff';
          const cUseJump = !cIsRanged && (orderIdx % 2 === 1 || sIdx === 0 || sIdx === 3);
          const built = buildDynamicBattleChoreography({
            weaponClass: c.weaponClass,
            startX: startSlot.leftPct,
            startY: startSlot.topPct,
            targetX: contactLane.xPct,
            targetY: contactLane.yPct,
            useJumpAttack: cUseJump,
          });

          const launchDelayMs = orderIdx * staggerStepMs;
          const strikeVfxKey = ++vfxCounterRef.current;
          const isFinalStrike = orderIdx === slotsToRun.length - 1;
          maxEndMs = Math.max(maxEndMs, launchDelayMs + built.totalMs + 160);

          const vfxOriginX = cIsRanged ? startSlot.leftPct + 9.5 : contactLane.xPct + 4.5;
          const vfxOriginY = cIsRanged ? startSlot.topPct - 14 : contactLane.yPct - 14;
          const vfxTargetX = 69;
          const vfxTargetY = Math.min(72, Math.max(46, contactLane.yPct - 16));

          const applyStrikeImpact = () => {
            playBossSfx(triggeredOverdrive && isFinalStrike ? 'victory' : 'hit', muted, c.weaponClass);
            setBossHitFlash(true);
            setBossState('hurt');
            setBossHurtKey((k) => k + 1);
            setStageShake(
              (triggeredOverdrive && isFinalStrike) || patternIdx === 2 || c.weaponClass === 'axe'
                ? 'heavy'
                : 'light'
            );

            if (!bossDamageApplied) {
              bossDamageApplied = true;
              setBossHp(nextBossHp);
              setDamageFloat({
                text: triggeredOverdrive
                  ? `OVERDRIVE! -1 HP`
                  : nextStreak >= 3
                    ? `CRIT -1! (${nextStreak}x)`
                    : `-1 HP!`,
                side: 'boss',
                color: triggeredOverdrive ? '#fde047' : companion.accentHex,
                key: strikeVfxKey,
              });
            }

            const tFlashOff = window.setTimeout(() => setBossHitFlash(false), 95);
            timersRef.current.push(tFlashOff);
          };

          const launchSlotAttack = () => {
            pendingImpactsRef.current[sIdx] = () => {
              if (impactFiredKeysRef.current.has(strikeVfxKey)) return;
              impactFiredKeysRef.current.add(strikeVfxKey);

              setActiveWeaponVfxs((prev) => [
                ...prev,
                {
                  src: c.vfxPatterns[triggeredOverdrive ? 2 : patternIdx],
                  weaponClass: c.weaponClass,
                  patternIdx: triggeredOverdrive ? 2 : patternIdx,
                  fromSlot: sIdx,
                  accentHex: c.accentHex,
                  isRanged: cIsRanged,
                  originXPct: vfxOriginX,
                  originYPct: vfxOriginY,
                  targetXPct: vfxTargetX,
                  targetYPct: vfxTargetY,
                  key: strikeVfxKey,
                },
              ]);

              if (cIsRanged) {
                const tProjHit = window.setTimeout(applyStrikeImpact, 220);
                timersRef.current.push(tProjHit);
              } else {
                applyStrikeImpact();
              }
            };

            setActiveChoreos((prev) => ({ ...prev, [sIdx]: built.steps }));
            setAttackingSlots((prev) => (prev.includes(sIdx) ? prev : [...prev, sIdx]));
            setSlotAttackKeys((prev) => {
              const next: [number, number, number, number] = [...prev] as [number, number, number, number];
              next[sIdx] += 1;
              return next;
            });

            // Clean up individual slot attack state once its own choreography finishes
            const tSlotDone = window.setTimeout(() => {
              setAttackingSlots((prev) => prev.filter((id) => id !== sIdx));
              setActiveChoreos((prev) => {
                if (!(sIdx in prev)) return prev;
                const copy = { ...prev };
                delete copy[sIdx];
                return copy;
              });
            }, built.totalMs + 60);
            timersRef.current.push(tSlotDone);
          };

          if (launchDelayMs === 0) {
            launchSlotAttack();
          } else {
            const tLaunch = window.setTimeout(launchSlotAttack, launchDelayMs);
            timersRef.current.push(tLaunch);
          }
        });

        if (triggeredOverdrive) {
          setOverdriveActive(true);
          setOverdriveCharge(0);
        } else {
          setOverdriveCharge(nextCharge);
        }

        setCorrectCount(nextCorrect);
        setStreak(nextStreak);
        setBestStreak(nextBestStreak);

        setLastFeedback({
          isCorrect: true,
          companionName: triggeredOverdrive ? `${studentName} & Full Party` : companion.name,
          attackStyle: triggeredOverdrive
            ? 'SOVEREIGN OVERDRIVE · 4× CHAIN ASSAULT!'
            : companion.attackStyleLabel,
          correctAnswer: currentQuestion.choices[currentQuestion.correctIndex],
          explanation: currentQuestion.explanation,
        });

        // 3) Advance to next question or Victory — or pause for the full Phase II / III Evolution Cut-in!
        const t2 = window.setTimeout(() => {
          if (isPhaseEvolution) {
            // Clear companion strike visuals cleanly, then showcase the FULL slow Phase Evolution with a dramatic hold
            pendingImpactsRef.current = {};
            setActiveChoreos({});
            setAttackingSlots([]);
            setOverdriveActive(false);
            setActiveWeaponVfxs([]);
            setDamageFloat(null);

            const targetPhase = nextPhaseInfo.phaseNum as 2 | 3;
            const transitionType: AzragothTransitionType =
              targetPhase === 2 ? 'p1_to_p2' : 'p2_to_p3';

            playPhaseTransitionSfx(targetPhase, muted);
            setStageShake('heavy');
            setPhaseBanner(nextPhaseInfo.name);
            setActiveBossTransition({
              type: transitionType,
              targetPhase,
              key: ++vfxCounterRef.current,
            });

            let evolutionDone = false;
            pendingTransitionCompleteRef.current = () => {
              if (evolutionDone) return;
              evolutionDone = true;
              setVisualBossPhase(targetPhase);
              setActiveBossTransition(null);
              setStageShake('none');

              // Dramatic hold on the newly awakened Phase II / Phase III form so the player clearly sees it
              const tHold = window.setTimeout(() => {
                setPhaseBanner(null);
                finishTurnAdvance();
              }, 850);
              timersRef.current.push(tHold);
            };
          } else {
            finishTurnAdvance();
          }
        }, maxEndMs);

        timersRef.current.push(t2);
      } else {
        // Wrong answer: Phase-specific 16-frame animated Azragoth attack sequence (Phase I, II, or III)
        const currentPhaseNum = getBossPhaseInfo(bossHp).phaseNum;
        const pool = PHASE_ATTACK_POOLS[currentPhaseNum];
        const poolIdx = phaseAttackCounterRef.current[currentPhaseNum] % pool.length;
        phaseAttackCounterRef.current[currentPhaseNum] += 1;
        const chosenAttackId = pool[poolIdx];
        const bossAttackCfg = AZRAGOTH_ATTACK_CONFIGS[chosenAttackId];

        pendingImpactsRef.current = {};
        setActiveChoreos({});
        setAttackingSlots([]);
        setActiveWeaponVfxs([]);
        setActiveBossTransition(null);
        setBossState('attack');
        setStreak(0);
        setOverdriveCharge(0);

        playBossAttackSfx(chosenAttackId, 'cast', muted);

        const nextPartyHp = Math.max(0, partyHp - 1);

        setLastFeedback({
          isCorrect: false,
          companionName: companion.name,
          attackStyle: bossAttackCfg.name,
          correctAnswer: currentQuestion.choices[currentQuestion.correctIndex],
          explanation: currentQuestion.explanation,
        });

        // Guarded exact-frame impact event fired by AzragothBossAnimator on the true contact frame
        let bossImpactTriggered = false;
        pendingBossImpactRef.current = () => {
          if (bossImpactTriggered) return;
          bossImpactTriggered = true;
          playBossAttackSfx(chosenAttackId, 'impact', muted);
          setPartyHurt(true);
          setHurtAnimKey((k) => k + 1);
          setPartyHp(nextPartyHp);
          setStageShake('heavy');
          setDamageFloat({
            text: `-${1} PARTY HP`,
            side: 'party',
            color: currentPhaseNum === 3 ? '#e879f9' : currentPhaseNum === 2 ? '#fb923c' : '#fb7185',
            key: vfxKey,
          });
        };

        // Guarded exact-completion recovery event fired by AzragothBossAnimator after final frame
        let bossCompleteTriggered = false;
        pendingBossCompleteRef.current = () => {
          if (bossCompleteTriggered) return;
          bossCompleteTriggered = true;
          pendingBossImpactRef.current = null;
          pendingBossCompleteRef.current = null;
          setActiveBossAttack(null);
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
              bestStreak,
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
              bestStreak,
              defeatedBoss: true,
              accuracy: Math.round((correctCount / deck.length) * 100),
            });
          } else {
            // Pause briefly on mistakes so the student can read the C++ explanation before continuing!
            setWrongStudyPause(true);
          }
        };

        // Launch the phase-specific 16-frame animated Azragoth attack sequence immediately
        setActiveBossAttack({
          id: chosenAttackId,
          key: vfxKey,
        });
      }
    },
    [
      phase,
      animLock,
      wrongStudyPause,
      currentQuestion,
      recruitedParty,
      questionIndex,
      muted,
      correctCount,
      streak,
      bestStreak,
      overdriveCharge,
      studentName,
      bossHp,
      partyHp,
      deck.length,
      onComplete,
    ]
  );

  // Keyboard shortcuts 1–4 for companion attacks, Space/Enter to continue after wrong-answer study pause
  useEffect(() => {
    if (phase !== 'battle') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (wrongStudyPause && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        continueAfterWrongPause();
        return;
      }
      if (e.key >= '1' && e.key <= '4') {
        handleCompanionClick(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, wrongStudyPause, continueAfterWrongPause, handleCompanionClick]);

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
        @keyframes azragothWindup {
          0% { transform: scale(1) translateX(0px); filter: brightness(1); }
          100% { transform: scaleX(0.92) scaleY(1.08) translateX(14px); filter: brightness(1.45) drop-shadow(0 0 26px rgba(244,63,94,0.95)); }
        }
        @keyframes vfxProjectileTravel {
          0% { left: var(--vfx-start-x); top: var(--vfx-start-y); transform: translate(-50%, -50%) scale(0.65); opacity: 0.95; }
          68% { left: var(--vfx-end-x); top: var(--vfx-end-y); transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
          100% { left: var(--vfx-end-x); top: var(--vfx-end-y); transform: translate(-50%, -50%) scale(1.25); opacity: 0; }
        }
        @keyframes vfxMeleeSlash {
          0% { transform: translate(-50%, -50%) scale(0.45) rotate(-10deg); opacity: 0; }
          22% { transform: translate(-50%, -50%) scale(1.15) rotate(2deg); opacity: 1; }
          75% { transform: translate(-50%, -50%) scale(1.04) rotate(0deg); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(1.22); opacity: 0; }
        }
        @keyframes bossBeamExtend {
          0% { transform: scaleX(0.08) scaleY(0.7); opacity: 0; }
          18% { transform: scaleX(0.62) scaleY(1.04); opacity: 1; }
          44% { transform: scaleX(1.04) scaleY(1.12); opacity: 1; }
          82% { transform: scaleX(1.02) scaleY(1.02); opacity: 0.94; }
          100% { transform: scaleX(0.96) scaleY(0.65); opacity: 0; }
        }
        @keyframes bossFloorSurge {
          0% { transform: translateX(22%) scale(0.55); opacity: 0; }
          22% { transform: translateX(4%) scale(1.02); opacity: 1; }
          74% { transform: translateX(-16%) scale(1.1); opacity: 1; }
          100% { transform: translateX(-24%) scale(0.98); opacity: 0; }
        }
        @keyframes partyWideImpactFlash {
          0% { opacity: 0; transform: scale(0.92); }
          18% { opacity: 0.9; transform: scale(1.02); }
          55% { opacity: 0.45; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.04); }
        }
        @keyframes partyHurtRecoil {
          0%, 100% { transform: translateX(0); filter: brightness(1); }
          25% { transform: translateX(-8px) scaleX(0.95) scaleY(1.05); filter: brightness(1.14) drop-shadow(0 0 8px rgba(244,63,94,0.85)); }
          65% { transform: translateX(-3px); filter: brightness(1.06) drop-shadow(0 0 4px rgba(244,63,94,0.5)); }
        }
        @keyframes leaderHurtInPlace {
          0%, 100% { transform: translate(0, 0) scale(1); filter: brightness(1); }
          22% { transform: translate(0, 0) scaleX(0.95) scaleY(1.05); filter: brightness(1.12) drop-shadow(0 0 8px rgba(244,63,94,0.85)); }
          55% { transform: translate(0, 0) scaleX(1.03) scaleY(0.97); filter: brightness(1.05) drop-shadow(0 0 4px rgba(244,63,94,0.5)); }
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
        }
        /* Stable grounded standing baseline — no excessive bouncing or wriggling */
        .jelly-idle {
          transform-origin: bottom center;
        }
        .jelly-hover {
          transform-origin: bottom center;
        }
        .azragoth-breathe {
          animation: azragothJellyBreathe 3.1s ease-in-out infinite;
          transform-origin: bottom center;
        }
        .azragoth-windup {
          animation: azragothWindup 0.26s ease-out forwards;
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
                    ['all', 'All (20+4)'],
                    ['dusk', 'Easy · Dusk'],
                    ['dread', 'Interm. · Dread'],
                    ['blight', 'Adv. · Blight'],
                    ['eden', 'Purified · Eden'],
                    ['void', 'Void (Locked)'],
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
                    onMouseEnter={() => setHoveredRecruitId(comp.id)}
                    onMouseLeave={() =>
                      setHoveredRecruitId((prev) => (prev === comp.id ? null : prev))
                    }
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

                    {/* Centralized Data-Driven Companion Animator (WIELDING_IDLE default, WALKING on hover) */}
                    <div className="relative my-2 flex h-24 w-24 items-end justify-center">
                      <div
                        className="absolute bottom-0.5 h-3 w-14 rounded-full bg-black/65 blur-[2px]"
                      />
                      <div
                        className={`relative z-10 flex items-end justify-center ${
                          getCompanionAnimationConfig(comp.id)?.animations.wielding_idle
                            ? 'h-24 w-24'
                            : 'h-20'
                        }`}
                      >
                        <CompanionAnimator
                          characterId={comp.id}
                          requestedState={hoveredRecruitId === comp.id ? 'WALKING' : 'WIELDING_IDLE'}
                          widthMult={comp.weaponClass === 'axe' ? 1.12 : 1}
                          filter="drop-shadow(0 2px 4px rgba(0,0,0,0.85))"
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

              {/* 4 Sealed Void Companion Silhouettes (unlocks with Void Realms) */}
              {(tierFilter === 'all' || tierFilter === 'void') &&
                LOCKED_VOID_COMPANIONS.map((vc) => (
                  <div
                    key={vc.id}
                    className="relative flex flex-col items-center rounded-sm border-2 border-purple-900/70 bg-gradient-to-b from-[#13081f] to-[#08040e] p-2.5 text-center opacity-80 select-none"
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="border border-purple-500/70 bg-purple-950/90 px-1.5 py-0.5 text-[8px] font-black uppercase text-purple-200">
                        VOID TIER
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[8px] font-black uppercase text-fuchsia-300">
                        <Lock size={9} /> SEALED
                      </span>
                    </div>
                    <div className="relative my-2 flex h-24 w-24 items-end justify-center">
                      <div className="absolute bottom-1 h-3 w-16 rounded-full bg-purple-950/80 blur-[2px]" />
                      <img
                        src={vc.silhouette}
                        alt={vc.name}
                        className="pixel-crisp h-20 w-20 object-contain brightness-0 contrast-200 opacity-55 drop-shadow-[0_0_8px_rgba(192,132,252,0.55)]"
                        draggable={false}
                      />
                      <Lock size={22} className="absolute top-1/2 -translate-y-1/2 text-fuchsia-300/90 drop-shadow-[0_2px_4px_#000]" />
                    </div>
                    <div className="w-full truncate text-[12px] font-black text-purple-200/80">
                      {vc.name}
                    </div>
                    <div className="w-full truncate text-[9px] text-purple-300/60">
                      Unlocks with Void Realms
                    </div>
                    <div className="mt-1.5 flex w-full items-center justify-between gap-1 border-t border-purple-500/20 pt-1.5 text-[8.5px] font-bold">
                      <span className="text-fuchsia-300 uppercase">{vc.weaponLabel}</span>
                      <span className="truncate text-purple-400/70">Locked</span>
                    </div>
                  </div>
                ))}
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
                          <div className="flex h-10 w-10 shrink-0 items-end justify-center overflow-hidden">
                            <CompanionAnimator
                              characterId={comp.id}
                              requestedState="WIELDING_IDLE"
                              widthMult={1}
                            />
                          </div>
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

                <div className="hidden xl:flex h-12 flex-col justify-center border border-amber-500/70 bg-amber-950/40 px-2.5 text-left">
                  <div className="flex items-center gap-1.5 text-[10px] font-black text-amber-200">
                    <Crown size={12} className="text-amber-300" />
                    <span>{squadSynergy.title}</span>
                  </div>
                  <div className="text-[8.5px] font-bold text-amber-300/80">
                    Leader: {studentName} · {squadSynergy.subtitle}
                  </div>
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
              {/* Dynamic Boss Phase Atmospheric Vignette & Low-HP Heartbeat */}
              <div
                className="pointer-events-none absolute inset-0 transition-all duration-700"
                style={{
                  background:
                    bossPhaseInfo.phaseNum === 3
                      ? 'radial-gradient(ellipse at 65% 55%, rgba(244,63,94,0.16) 0%, rgba(45,6,34,0.45) 55%, rgba(8,2,12,0.82) 100%)'
                      : bossPhaseInfo.phaseNum === 2
                        ? 'radial-gradient(ellipse at 65% 55%, rgba(244,63,94,0.08) 0%, rgba(24,5,20,0.28) 55%, rgba(8,3,12,0.74) 100%)'
                        : 'radial-gradient(ellipse at center, transparent 48%, rgba(8,3,12,0.68) 100%)',
                  boxShadow:
                    partyHp <= 4 && phase === 'battle'
                      ? 'inset 0 0 48px rgba(244,63,94,0.55)'
                      : undefined,
                }}
              />

              {/* Dramatic Phase Evolution Spotlight Vignette */}
              {activeBossTransition && phase === 'battle' && (
                <div
                  className="pointer-events-none absolute inset-0 z-[790] transition-opacity duration-500"
                  style={{
                    background:
                      activeBossTransition.targetPhase === 3
                        ? 'radial-gradient(ellipse at 76% 52%, rgba(192,38,211,0.12) 0%, rgba(18,4,28,0.68) 54%, rgba(4,1,8,0.88) 100%)'
                        : 'radial-gradient(ellipse at 76% 52%, rgba(249,115,22,0.12) 0%, rgba(28,8,10,0.62) 54%, rgba(6,2,6,0.84) 100%)',
                  }}
                />
              )}

              {/* Mid-Battle Boss Phase Transition Banner & Sovereign Overdrive Flash Banner */}
              {(phaseBanner || overdriveActive) && phase === 'battle' && (
                <div className="pointer-events-none absolute inset-x-0 top-[18%] z-[990] flex justify-center">
                  <div
                    className={`border-y-2 bg-black/88 px-8 py-2 text-center ${
                      overdriveActive
                        ? 'border-amber-300 shadow-[0_0_36px_rgba(251,191,36,0.8)]'
                        : activeBossTransition?.targetPhase === 3
                          ? 'border-fuchsia-400 shadow-[0_0_40px_rgba(217,70,239,0.8)]'
                          : 'border-rose-400/90 shadow-[0_0_32px_rgba(244,63,94,0.65)]'
                    }`}
                  >
                    <div className="text-[9px] font-black uppercase tracking-[0.28em] text-amber-300">
                      {overdriveActive
                        ? '5-STREAK CHAIN ATTACK · ALL-OUT ASSAULT'
                        : activeBossTransition
                          ? activeBossTransition.targetPhase === 3
                            ? 'FINAL FORM AWAKENS · PHASE TRANSITION'
                            : 'AZRAGOTH EVOLVES · PHASE TRANSITION'
                          : 'AZRAGOTH, THE PRIMORDIAL DECAY'}
                    </div>
                    <div
                      className={`text-sm sm:text-base font-black uppercase tracking-[0.2em] ${
                        overdriveActive
                          ? 'text-amber-100'
                          : activeBossTransition?.targetPhase === 3
                            ? 'text-fuchsia-200'
                            : 'text-rose-100'
                      }`}
                    >
                      {overdriveActive ? '⚡ SOVEREIGN OVERDRIVE! ⚡' : phaseBanner}
                    </div>
                  </div>
                </div>
              )}

              {/* Wrong-Answer Study Pause Floating Continue Banner inside Stage */}
              {wrongStudyPause && phase === 'battle' && (
                <div className="absolute inset-x-0 bottom-3 z-[990] flex justify-center px-3">
                  <button
                    type="button"
                    onClick={continueAfterWrongPause}
                    className="inline-flex items-center gap-2 border-2 border-amber-300 bg-[#1a0b12]/95 px-5 py-2 text-xs font-black uppercase tracking-wider text-amber-200 shadow-[0_4px_0_#000,0_0_24px_rgba(251,191,36,0.55)] hover:bg-amber-400 hover:text-amber-950 active:translate-y-0.5"
                  >
                    <Shield size={14} className="text-rose-400" />
                    Review Explanation Below &mdash; Press Space or Click to Continue
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}

              {/* Top-Left Party HP + Overdrive Gauge | Center Archive Pill | Top-Right Azragoth Boss HP + Phase */}
              <div className="pointer-events-none absolute left-3 right-3 top-2.5 z-[980] flex items-start justify-between gap-4">
                {/* Party HP & Sovereign Overdrive Gauge */}
                <div className="w-56 sm:w-64 border-2 border-emerald-500/80 bg-[#071510]/90 px-2.5 py-1.5 shadow-[0_3px_0_#000]">
                  <div className="flex items-center justify-between text-[9.5px] font-black uppercase text-emerald-200">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Heart size={10} className="fill-rose-400 text-rose-400 shrink-0" /> {squadSynergy.title}
                    </span>
                    <span className="font-mono text-amber-300 shrink-0">
                      {partyHp}/{MAX_PARTY_HP}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden border border-black bg-stone-900">
                    <div
                      className={`h-full transition-all duration-300 ${
                        partyHp <= 4
                          ? 'bg-gradient-to-r from-rose-600 to-amber-400'
                          : 'bg-gradient-to-r from-emerald-500 to-lime-400'
                      }`}
                      style={{ width: `${partyHpPct}%` }}
                    />
                  </div>
                  {/* 5-Pip Sovereign Overdrive Gauge */}
                  <div className="mt-1 flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-0.5 text-[7.5px] font-black uppercase tracking-wider text-amber-300">
                      <Zap size={8} /> Overdrive
                    </span>
                    <div className="flex flex-1 items-center gap-1">
                      {[0, 1, 2, 3, 4].map((pip) => (
                        <div
                          key={pip}
                          className={`h-1.5 flex-1 border border-black transition-all duration-200 ${
                            overdriveActive || pip < overdriveCharge
                              ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]'
                              : 'bg-stone-800'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-[7.5px] font-bold text-amber-200">
                      {overdriveActive ? 'MAX!' : `${overdriveCharge}/5`}
                    </span>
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

                {/* Boss HP & Phase Badge */}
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
                  <div className="mt-1 flex items-center justify-between text-[7.5px] font-black uppercase tracking-wider">
                    <span className={`border px-1.5 py-0.25 ${bossPhaseInfo.badgeClass}`}>
                      {bossPhaseInfo.name}
                    </span>
                    <span className="text-stone-400">50-Q EXAM</span>
                  </div>
                </div>
              </div>

              {/* ── ADVENTURER LEADER (LOCKED IN CENTER OF ">" FORMATION, NEVER DISPLACED) ── */}
              <div
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
                style={{
                  left: `${LEADER_FORMATION_POS.leftPct}%`,
                  top: `${LEADER_FORMATION_POS.topPct}%`,
                  height: `${((STANDARD_HUMANOID_HEIGHT_PCT * LEADER_FORMATION_POS.depthScale) / LEADER_VISIBLE_HEIGHT_RATIO).toFixed(2)}%`,
                  zIndex: getGroundDepthZIndex(LEADER_FORMATION_POS.topPct),
                }}
              >
                <div
                  className="relative flex h-full items-end justify-center"
                  style={{
                    transformOrigin: 'bottom center',
                    animation: overdriveActive
                      ? 'companionDashSlash 0.9s cubic-bezier(0.34, 1.56, 0.64, 1)'
                      : partyHurt
                        ? 'leaderHurtInPlace 0.55s ease-out'
                        : undefined,
                  }}
                >
                  {/* Ground Contact Shadow Anchored Directly Beneath Both Feet (Zero Vertical Shift) */}
                  <div
                    className="pointer-events-none absolute bottom-[-3px] left-1/2 z-0 h-[10%] w-[58%] -translate-x-1/2 rounded-full bg-black/70 blur-[2px]"
                  />

                  {overdriveActive && (
                    <div className="pointer-events-none absolute -inset-3 z-0 rounded-full border-2 border-amber-300/90 bg-amber-400/20 blur-[1px] animate-ping" />
                  )}

                  <div
                    className="relative z-10 h-full"
                    style={{
                      transform: `translateY(${LEADER_BOTTOM_PAD_PCT.toFixed(2)}%)`,
                      transformOrigin: 'bottom center',
                      filter: overdriveActive
                        ? 'drop-shadow(0 0 10px rgba(251,191,36,0.75))'
                        : overdriveCharge === 4
                          ? 'drop-shadow(0 0 8px rgba(251,191,36,0.55))'
                          : 'drop-shadow(0 3px 4px rgba(0,0,0,0.85))',
                    }}
                  >
                    {characterReady ? (
                      <BattlePixelHero
                        config={characterConfig}
                        pose={
                          partyHurt
                            ? 'hurt'
                            : overdriveActive || attackingSlots.length > 0
                              ? 'cheer'
                              : 'idle'
                        }
                        scale={2.0}
                        className="!h-full !w-auto block"
                      />
                    ) : (
                      <div className="h-full aspect-[66/60] rounded bg-amber-500/30" />
                    )}
                  </div>

                  {/* LEADER Badge Positioned Absolutely Below Ground Anchor (Never Lifts Feet) */}
                  <span className="absolute top-[calc(100%+3px)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap inline-flex items-center gap-0.5 border border-amber-400/90 bg-[#1a0f07]/95 px-1.5 py-0.25 text-[7.5px] font-black uppercase tracking-wider text-amber-200 shadow-[0_2px_0_#000]">
                    <Crown size={8} className="text-amber-300" /> {overdriveActive ? 'OVERDRIVE!' : 'LEADER'}
                  </span>
                </div>
              </div>

              {/* ── 4 TOUCHABLE RECRUITED COMPANIONS IN GROUNDED ">" PERSPECTIVE FORMATION ── */}
              {recruitedParty.map((comp, slotIdx) => {
                const pos = COMPANION_FORMATION_SLOTS[slotIdx];
                const animConfig = getCompanionAnimationConfig(comp.id);
                const build = animConfig?.classProfile.bodyBuild ?? getBodyBuildScale(comp.weaponClass);
                const hasAnimatedSheet = Boolean(
                  animConfig?.animations.wielding_idle || animConfig?.animations.attack
                );
                const charHeightPct =
                  STANDARD_HUMANOID_HEIGHT_PCT * pos.depthScale * build.heightMult;
                const visibleRatio =
                  animConfig?.animations.wielding_idle?.visibleHeightRatio ??
                  animConfig?.animations.attack?.visibleHeightRatio ??
                  ACTION_SHEET_VISIBLE_HEIGHT_RATIO;
                const containerHeightPct = hasAnimatedSheet
                  ? charHeightPct / visibleRatio
                  : charHeightPct;
                const isHovered = hoveredSlot === slotIdx && !animLock && !wrongStudyPause && phase === 'battle';
                const isAttacking = attackingSlots.includes(slotIdx);
                const choiceText = currentQuestion?.choices[slotIdx] ?? '';

                const attackAnimName =
                  comp.weaponClass === 'dagger'
                    ? 'companionBlinkDagger 0.85s cubic-bezier(0.34, 1.56, 0.64, 1)'
                    : comp.weaponClass === 'axe'
                      ? 'companionLeapSmash 0.9s cubic-bezier(0.34, 1.56, 0.64, 1)'
                      : comp.weaponClass === 'sword'
                        ? 'companionDashSlash 0.85s cubic-bezier(0.34, 1.56, 0.64, 1)'
                        : 'companionCastRanged 0.78s cubic-bezier(0.34, 1.56, 0.64, 1)';

                // Fixed-size answer box strictly centered above each companion's visible head
                const plaqueBottomStyle = hasAnimatedSheet
                  ? `calc(${(visibleRatio * 100).toFixed(1)}% + 4px)`
                  : 'calc(100% + 4px)';

                return (
                  <button
                    key={`${comp.id}-${slotIdx}`}
                    ref={(el) => {
                      slotButtonRefs.current[slotIdx] = el;
                    }}
                    type="button"
                    disabled={animLock || wrongStudyPause || phase !== 'battle'}
                    onMouseEnter={() => !animLock && !wrongStudyPause && setHoveredSlot(slotIdx)}
                    onMouseLeave={() => setHoveredSlot((prev) => (prev === slotIdx ? null : prev))}
                    onFocus={() => !animLock && !wrongStudyPause && setHoveredSlot(slotIdx)}
                    onBlur={() => setHoveredSlot((prev) => (prev === slotIdx ? null : prev))}
                    onClick={() => handleCompanionClick(slotIdx)}
                    className="group absolute -translate-x-1/2 -translate-y-full cursor-pointer focus:outline-none disabled:cursor-default"
                    style={{
                      left: `${pos.leftPct}%`,
                      top: `${pos.topPct}%`,
                      height: `${containerHeightPct.toFixed(2)}%`,
                      zIndex: getGroundDepthZIndex(pos.topPct),
                    }}
                  >
                    <div
                      className="relative flex h-full items-end justify-center"
                      style={{
                        animation:
                          !hasAnimatedSheet && isAttacking
                            ? attackAnimName
                            : !hasAnimatedSheet && partyHurt
                              ? 'partyHurtRecoil 0.55s ease-out'
                              : undefined,
                      }}
                    >
                      {/* Fixed-Size Answer Box Strictly Above Each Companion's Head */}
                      {phase === 'battle' && currentQuestion && (
                        <div
                          title={`[${pos.keyHint}] ${comp.name}: ${choiceText}`}
                          className={`absolute left-1/2 z-30 flex h-[36px] sm:h-[40px] w-[88px] sm:w-[94px] lg:w-[104px] xl:w-[112px] -translate-x-1/2 flex-col justify-center overflow-hidden border-2 px-1.5 py-0.5 text-left transition-all duration-150 ${
                            isHovered || isAttacking
                              ? 'scale-[1.03] bg-[#120b1b] text-white'
                              : 'border-stone-600/90 bg-[#0b0912]/94 text-stone-100 hover:border-amber-400'
                          }`}
                          style={{
                            bottom: plaqueBottomStyle,
                            borderColor: isHovered || isAttacking ? comp.accentHex : undefined,
                            boxShadow:
                              isHovered || isAttacking
                                ? `0 0 18px ${comp.glowRgba}, 0 3px 0 #000`
                                : '0 3px 0 #000',
                          }}
                        >
                          <div className="flex items-center justify-between gap-1 text-[7px] sm:text-[7.5px] font-black uppercase leading-none tracking-wider">
                            <span className="truncate" style={{ color: comp.accentHex }}>
                              [{pos.keyHint}] {comp.name}
                            </span>
                            {isHovered && (
                              <Swords size={8} className="shrink-0 text-amber-300" />
                            )}
                          </div>
                          <div className="mt-0.5 line-clamp-2 break-words font-mono text-[8px] sm:text-[9px] font-bold leading-[1.15] text-white">
                            {choiceText}
                          </div>
                        </div>
                      )}

                      {/* Weapon-Specific Hover Telegraph ("Tell") */}
                      {isHovered && (
                        <>
                          {comp.weaponClass === 'bow' && (
                            <div
                              className="pointer-events-none absolute left-[85%] top-[42%] z-20 h-[2px] w-44 origin-left"
                              style={{
                                backgroundImage: `repeating-linear-gradient(to right, ${comp.accentHex} 0 8px, transparent 8px 14px)`,
                                boxShadow: `0 0 8px ${comp.glowRgba}`,
                              }}
                            />
                          )}
                          {comp.weaponClass === 'staff' && (
                            <div
                              className="pointer-events-none absolute bottom-[-4px] left-1/2 z-0 h-[18%] w-[135%] -translate-x-1/2 rounded-full border-2 border-dashed opacity-90 animate-pulse"
                              style={{ borderColor: comp.accentHex, boxShadow: `0 0 12px ${comp.glowRgba}` }}
                            />
                          )}
                          {comp.weaponClass === 'dagger' && (
                            <div
                              className="pointer-events-none absolute inset-0 z-0 flex items-end justify-center -translate-x-2.5 opacity-30 blur-[1px]"
                            >
                              <CompanionAnimator
                                characterId={comp.id}
                                requestedState="WIELDING_IDLE"
                                combatReady
                                widthMult={build.widthMult}
                              />
                            </div>
                          )}
                        </>
                      )}

                      {/* Centralized Data-Driven Companion Animator (Embedded Ground Contact Shadow + Zero Weapon Duplication) */}
                      <div className="relative z-10 flex h-full items-end justify-center">
                        <CompanionAnimator
                          characterId={comp.id}
                          requestedState={isAttacking ? 'ATTACKING' : partyHurt ? 'HURT' : 'WIELDING_IDLE'}
                          useBattleChoreography
                          worldChoreography={activeChoreos[slotIdx]}
                          onWorldPositionChange={(xPct, yPct) => {
                            const btn = slotButtonRefs.current[slotIdx];
                            if (!btn) return;
                            const liveScale = getPerspectiveDepthScale(yPct);
                            const liveCharH = STANDARD_HUMANOID_HEIGHT_PCT * liveScale * build.heightMult;
                            const liveContH = hasAnimatedSheet ? liveCharH / visibleRatio : liveCharH;
                            btn.style.left = `${xPct.toFixed(2)}%`;
                            btn.style.top = `${yPct.toFixed(2)}%`;
                            btn.style.height = `${liveContH.toFixed(2)}%`;
                            btn.style.zIndex = String(getGroundDepthZIndex(yPct));
                          }}
                          onImpact={
                            isAttacking
                              ? () => {
                                  pendingImpactsRef.current[slotIdx]?.();
                                }
                              : undefined
                          }
                          combatReady={isHovered}
                          actionTriggerKey={slotAttackKeys[slotIdx]}
                          hurtTriggerKey={hurtAnimKey}
                          widthMult={build.widthMult}
                          showGroundShadow
                          shadowGlowRgba={isHovered || isAttacking ? comp.glowRgba : undefined}
                          filter={
                            isHovered || isAttacking
                              ? `drop-shadow(0 0 8px ${comp.glowRgba}) contrast(1.04)`
                              : 'drop-shadow(0 1px 2px rgba(0,0,0,0.65)) contrast(1.04)'
                          }
                        />
                      </div>
                    </div>
                  </button>
                );
              })}

              {/* ── AZRAGOTH, THE PRIMORDIAL DECAY (PHASE I / II / III ATTACKS, HURT & EVOLUTION TRANSITIONS) ── */}
              <AzragothBossAnimator
                activeAttackId={activeBossAttack?.id ?? null}
                attackTriggerKey={activeBossAttack?.key ?? 0}
                hurtTriggerKey={bossHurtKey}
                activeTransition={activeBossTransition?.type ?? null}
                transitionTriggerKey={activeBossTransition?.key ?? 0}
                bossState={bossState}
                bossPhaseNum={visualBossPhase}
                bossHitFlash={bossHitFlash}
                groundZIndex={getGroundDepthZIndex(AZRAGOTH_GROUND_Y_PCT)}
                onImpact={() => pendingBossImpactRef.current?.()}
                onComplete={() => pendingBossCompleteRef.current?.()}
                onTransitionComplete={() => {
                  if (pendingTransitionCompleteRef.current) {
                    pendingTransitionCompleteRef.current();
                  } else {
                    setActiveBossTransition(null);
                    setStageShake('none');
                  }
                }}
              />

              {/* ── WEAPON-ORIGINATED ATTACK VFX OVERLAYS (INDIVIDUAL PER-COMPANION MELEE & RANGED VFX) ── */}
              {activeWeaponVfxs.map((vfx) => (
                <img
                  key={vfx.key}
                  src={vfx.src}
                  alt="Weapon Attack VFX"
                  className="pixel-crisp pointer-events-none absolute w-[26%] max-w-[340px] object-contain"
                  style={
                    {
                      zIndex: 960 + vfx.fromSlot,
                      left: `${vfx.originXPct}%`,
                      top: `${vfx.originYPct}%`,
                      '--vfx-start-x': `${vfx.originXPct}%`,
                      '--vfx-start-y': `${vfx.originYPct}%`,
                      '--vfx-end-x': `${vfx.targetXPct}%`,
                      '--vfx-end-y': `${vfx.targetYPct}%`,
                      filter: `drop-shadow(0 0 16px ${vfx.accentHex})`,
                      animation: vfx.isRanged
                        ? 'vfxProjectileTravel 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards'
                        : 'vfxMeleeSlash 0.56s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
                    } as React.CSSProperties
                  }
                  draggable={false}
                />
              ))}

              {/* ── FLOATING DAMAGE NUMBERS (DEDICATED LANE ABOVE HIGHEST COMPANION CARD) ── */}
              {damageFloat && (
                <div
                  key={damageFloat.key}
                  className="pointer-events-none absolute whitespace-nowrap rounded border border-black/70 bg-black/65 px-2.5 py-0.5 text-lg sm:text-xl font-black uppercase tracking-wider drop-shadow-[0_3px_0_#000]"
                  style={{
                    zIndex: 970,
                    left: damageFloat.side === 'boss' ? '74%' : '23%',
                    top: damageFloat.side === 'boss' ? '34%' : '18%',
                    color: damageFloat.color,
                    animation: 'floatDamagePop 0.85s ease-out forwards',
                  }}
                >
                  {damageFloat.text}
                </div>
              )}

              {/* ── VICTORY / DEFEAT OVERLAY INSIDE STAGE ── */}
              {(phase === 'victory' || phase === 'defeat') && (
                <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-black/78 p-4 backdrop-blur-[2px]">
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
                    <button
                      type="button"
                      onClick={() => setShowHintAnswer((prev) => !prev)}
                      className="border border-cyan-400/80 bg-cyan-950/85 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-900/90"
                    >
                      {showHintAnswer ? 'HIDE HINT' : 'HINT'}
                    </button>
                    {showHintAnswer && (
                      <span className="border border-emerald-400/90 bg-emerald-950/90 px-2 py-0.5 font-mono text-[10px] font-black text-emerald-200">
                        ANSWER: [{currentQuestion.correctIndex + 1}] {recruitedParty[currentQuestion.correctIndex]?.name ?? ''} — {currentQuestion.choices[currentQuestion.correctIndex]}
                      </span>
                    )}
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

            {/* Live Strike / Retaliation Explanation Bar (Pauses on Wrong Answers so Students Study!) */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-2 text-[11px]">
              {wrongStudyPause && lastFeedback ? (
                <div className="flex w-full flex-wrap items-center justify-between gap-3 border border-rose-500/80 bg-rose-950/55 px-3 py-2">
                  <div className="flex min-w-0 flex-1 items-start gap-2 text-rose-100">
                    <Shield size={15} className="mt-0.5 shrink-0 text-rose-400" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                        Azragoth Countered ({lastFeedback.attackStyle}) &mdash; Correct Answer:{' '}
                        <span className="font-mono text-amber-300">&ldquo;{lastFeedback.correctAnswer}&rdquo;</span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-stone-200">
                        {lastFeedback.explanation}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={continueAfterWrongPause}
                    className="inline-flex shrink-0 items-center gap-1 border-2 border-amber-400 bg-amber-400 px-3.5 py-1.5 text-[10.5px] font-black uppercase tracking-wider text-amber-950 shadow-[0_2px_0_#000] hover:bg-amber-300 active:translate-y-0.5"
                  >
                    Study &amp; Continue <ChevronRight size={13} />
                  </button>
                </div>
              ) : (
                <>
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
                            : `Azragoth struck the whole party with ${lastFeedback.attackStyle}! Correct: "${lastFeedback.correctAnswer}"`}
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
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
