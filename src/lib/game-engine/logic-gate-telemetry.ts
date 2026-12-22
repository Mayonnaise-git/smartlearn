/**
 * Lightweight per-student telemetry & achievement tracker for Logic Gate Keep (CP1-CLO2).
 * Tracks aggregate milestones (Impostors Unmasked, Flawless Clears, Bosses Vanquished,
 * Best Streak, and recent missed CP1-CLO2 concept tags — NEVER raw Q&A keys).
 */

import type { LogicGateShiftMeta } from '@/components/game/LogicGateKeepGame';

export interface LogicGateStudentTelemetry {
  totalImpostorsUnmasked: number;
  totalAlliesAdmitted: number;
  flawlessClears: number;
  bossesVanquished: number;
  bestStreak: number;
  recentMissedConcepts: string[];
  updatedAt: string;
}

const DEFAULT_TELEMETRY: LogicGateStudentTelemetry = {
  totalImpostorsUnmasked: 0,
  totalAlliesAdmitted: 0,
  flawlessClears: 0,
  bossesVanquished: 0,
  bestStreak: 0,
  recentMissedConcepts: [],
  updatedAt: '',
};

function storageKey(profileId: string): string {
  return `smartlearn_lgk_telemetry_v1::${profileId}`;
}

export function loadLogicGateTelemetry(profileId: string): LogicGateStudentTelemetry {
  if (typeof window === 'undefined' || !profileId) return DEFAULT_TELEMETRY;
  try {
    const raw = window.localStorage.getItem(storageKey(profileId));
    if (!raw) return DEFAULT_TELEMETRY;
    const parsed = JSON.parse(raw) as Partial<LogicGateStudentTelemetry>;
    return {
      totalImpostorsUnmasked: Number(parsed.totalImpostorsUnmasked) || 0,
      totalAlliesAdmitted: Number(parsed.totalAlliesAdmitted) || 0,
      flawlessClears: Number(parsed.flawlessClears) || 0,
      bossesVanquished: Number(parsed.bossesVanquished) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      recentMissedConcepts: Array.isArray(parsed.recentMissedConcepts)
        ? parsed.recentMissedConcepts.slice(0, 10)
        : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return DEFAULT_TELEMETRY;
  }
}

export function recordLogicGateTelemetry(
  profileId: string,
  meta: LogicGateShiftMeta
): LogicGateStudentTelemetry {
  const prev = loadLogicGateTelemetry(profileId);
  const mergedMissed = Array.from(
    new Set([...meta.missedConcepts, ...prev.recentMissedConcepts])
  ).slice(0, 8);

  const next: LogicGateStudentTelemetry = {
    totalImpostorsUnmasked: prev.totalImpostorsUnmasked + Math.max(0, meta.impostorsUnmasked),
    totalAlliesAdmitted: prev.totalAlliesAdmitted + Math.max(0, meta.alliesAdmitted),
    flawlessClears:
      prev.flawlessClears + (meta.bossVanquished && meta.accuracy === 100 ? 1 : 0),
    bossesVanquished: prev.bossesVanquished + (meta.bossVanquished ? 1 : 0),
    bestStreak: Math.max(prev.bestStreak, meta.bestStreak),
    recentMissedConcepts: mergedMissed,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined' && profileId) {
    try {
      window.localStorage.setItem(storageKey(profileId), JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}
