'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Check,
  Compass,
  Crown,
  Gift,
  LockKeyhole,
  MapPinned,
  ScrollText,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trophy,
} from 'lucide-react';
import type { SavedRealmProgress, GameScenario } from '@/lib/game-engine/types';
import type { TopicMasteryEvaluation } from '@/lib/ai/mastery-engine';
import { getTierLabel } from '@/lib/ai/mastery-engine';
import { PILOT_SUBJECTS } from '@/lib/constants';
import {
  PixelCharacter,
  type CharacterConfig,
} from '@/components/character/PixelCharacter';
import { BattlePixelHero } from '@/components/game/BattlePixelHero';

export type ProgressMapStageStatus =
  | 'mastered'
  | 'priority'
  | 'completed'
  | 'unlocked'
  | 'locked'
  | 'content';

export interface ProgressMapStageItem {
  topic: {
    id: string;
    subject_code: string;
    name: string;
    description: string;
    order_index: number;
    realm_title: string;
  };
  evaluation?: TopicMasteryEvaluation;
  scenario?: GameScenario;
  record?: SavedRealmProgress;
  status: ProgressMapStageStatus;
}

interface RpgProgressWorldMapProps {
  studentName: string;
  studentLevel: number;
  totalXp: number;
  earnedStars: number;
  maxStars: number;
  avgMastery: number;
  masteredCount: number;
  priorityCount: number;
  characterConfig: CharacterConfig;
  subjectCode: 'CP1' | 'DS' | 'DBM';
  onSubjectChange: (code: 'CP1' | 'DS' | 'DBM') => void;
  subjectName: string;
  termLabel: string;
  stages: ProgressMapStageItem[];
  selectedTopicId: string | null;
  onSelectTopic: (topicId: string) => void;
  loading: boolean;
  error: string;
}

interface MapCoordinate {
  x: number; // % of map width (0..100)
  y: number; // % of map height (0..100)
  landmark: string;
}

/**
 * Hand-calibrated landmark coordinates aligned directly onto the dirt footpaths
 * and landmarks of `/images/progress-map/bg-overworld-map.webp` (1344x756, 16:9).
 * Leaves the bottom-right forest corner (x: 72..99, y: 50..98) completely clear
 * for the parchment Current Objective scroll panel on desktop.
 */
const LANDMARK_SLOTS_5: MapCoordinate[] = [
  { x: 19, y: 81, landmark: 'Sunlit Forest Clearing' },
  { x: 47, y: 78, landmark: 'Mossy River Bridge' },
  { x: 58, y: 58, landmark: 'Cavern Fort Ruins' },
  { x: 37, y: 24, landmark: 'Highland Temple Ruins' },
  { x: 84, y: 26, landmark: 'Mountain Citadel' },
];

const LANDMARK_SLOTS_3: MapCoordinate[] = [
  { x: 20, y: 80, landmark: 'Sunlit Forest Clearing' },
  { x: 50, y: 58, landmark: 'Cavern Fort Ruins' },
  { x: 83, y: 27, landmark: 'Mountain Citadel' },
];

function getCoordinatesForCount(count: number): MapCoordinate[] {
  if (count <= 0) return [];
  if (count === 1) return [LANDMARK_SLOTS_5[4]];
  if (count === 2) return [LANDMARK_SLOTS_5[0], LANDMARK_SLOTS_5[4]];
  if (count === 3) return LANDMARK_SLOTS_3;
  if (count === 4) {
    return [
      LANDMARK_SLOTS_5[0],
      LANDMARK_SLOTS_5[1],
      LANDMARK_SLOTS_5[3],
      LANDMARK_SLOTS_5[4],
    ];
  }
  if (count === 5) return LANDMARK_SLOTS_5;

  // Fallback for subjects with > 5 topics: smoothly interpolate along the scenic route
  const anchors = LANDMARK_SLOTS_5;
  return Array.from({ length: count }, (_, idx) => {
    const t = idx / (count - 1);
    const scaled = t * (anchors.length - 1);
    const lo = Math.floor(scaled);
    const hi = Math.min(anchors.length - 1, lo + 1);
    const f = scaled - lo;
    return {
      x: Number((anchors[lo].x + (anchors[hi].x - anchors[lo].x) * f).toFixed(1)),
      y: Number((anchors[lo].y + (anchors[hi].y - anchors[lo].y) * f).toFixed(1)),
      landmark: anchors[lo].landmark,
    };
  });
}

function buildCurvedPathD(from: MapCoordinate, to: MapCoordinate): string {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  // Gentle organic curve bending along the terrain
  const cx = mx - dy * 0.14;
  const cy = my + dx * 0.08;
  return `M ${from.x} ${from.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${to.x} ${to.y}`;
}

export function RpgProgressWorldMap({
  studentName,
  studentLevel,
  totalXp,
  earnedStars,
  maxStars,
  avgMastery,
  masteredCount,
  priorityCount,
  characterConfig,
  subjectCode,
  onSubjectChange,
  subjectName,
  termLabel,
  stages,
  selectedTopicId,
  onSelectTopic,
  loading,
  error,
}: RpgProgressWorldMapProps) {
  const coords = useMemo(() => getCoordinatesForCount(stages.length), [stages.length]);

  // Determine the authoritative active node for the live player character:
  // 1) First priority (current learning need) stage
  // 2) Else first unlocked non-mastered stage
  // 3) Else last mastered/completed stage
  // 4) Else first stage
  const activeHeroIndex = useMemo(() => {
    const priorityIdx = stages.findIndex((s) => s.status === 'priority');
    if (priorityIdx !== -1) return priorityIdx;
    const unlockedIdx = stages.findIndex((s) => s.status === 'unlocked');
    if (unlockedIdx !== -1) return unlockedIdx;
    for (let i = stages.length - 1; i >= 0; i--) {
      if (stages[i].status === 'mastered' || stages[i].status === 'completed') return i;
    }
    return 0;
  }, [stages]);

  const selectedIndex = useMemo(() => {
    if (!selectedTopicId) return activeHeroIndex;
    const idx = stages.findIndex((s) => s.topic.id === selectedTopicId);
    return idx !== -1 ? idx : activeHeroIndex;
  }, [stages, selectedTopicId, activeHeroIndex]);

  const selectedStage = stages[selectedIndex] || null;
  const completedCount = stages.filter(
    (s) => s.status === 'mastered' || s.status === 'completed'
  ).length;
  const completionPct =
    stages.length > 0 ? Math.round((completedCount / stages.length) * 100) : 0;

  const xpIntoLevel = totalXp % 500;
  const levelBarPct = Math.min(100, Math.round((xpIntoLevel / 500) * 100));

  return (
    <div className="space-y-4">
      {/* ── MAIN RETRO PIXEL-ART FANTASY RPG WORLD MAP FRAME ── */}
      <section className="relative overflow-hidden rounded-sm border-2 border-[#c8a253] bg-[#0d1c19] shadow-[0_10px_28px_rgba(0,0,0,0.75)]">
        {/* ══ 1. COMPACT FANTASY RPG PLAYER PROGRESSION HEADER ══ */}
        <header className="relative z-20 flex flex-col gap-3 border-b-2 border-[#b48b3e] bg-gradient-to-b from-[#172e29] via-[#11231f] to-[#0c1a17] px-3 py-2.5 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Player Avatar, Level, XP, Stars, Mastery */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-sm border border-[#a9843b]/80 bg-[#0a1613]/90 px-2.5 py-1.5 shadow-inner">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-sm border-2 border-[#d4af5e] bg-[#1a2e28]">
                <div className="scale-[0.82]">
                  <PixelCharacter config={characterConfig} variant="portrait" animate={false} />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-sm bg-[#d4af5e] px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-[#1a1205]">
                    LVL {studentLevel}
                  </span>
                  <span className="max-w-[130px] truncate text-xs font-black uppercase tracking-wide text-[#f6e7c1]">
                    {studentName}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full border border-[#5e4a22] bg-[#08100e]">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-500"
                    style={{ width: `${levelBarPct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center gap-1.5 font-mono text-[9px] font-bold text-emerald-300">
                  <Shield size={10} className="text-sky-300" />
                  <span>MASTERY {loading ? '—' : `${avgMastery}%`}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-sm border border-[#7c612c]/70 bg-[#0a1613]/85 px-3 py-1.5 font-mono text-[10px]">
              <div className="flex items-center gap-1.5 text-amber-300">
                <Sparkles size={12} />
                <span className="font-black">XP: {loading ? '—' : totalXp.toLocaleString()}</span>
              </div>
              <span className="h-3.5 w-px bg-[#4a3a1c]" />
              <div className="flex items-center gap-1 text-yellow-300">
                <Star size={12} className="fill-yellow-300" />
                <span className="font-black">
                  STARS: {loading ? '—' : `${earnedStars}/${maxStars}`}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Ornate Fantasy Title Plaque */}
          <div className="flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-2 rounded-sm border-2 border-[#d4af5e] bg-gradient-to-b from-[#233a33] to-[#13241f] px-4 py-1 shadow-[0_3px_0_#07100e]">
              <span className="text-[#d4af5e]">◆</span>
              <h1 className="text-xs font-black uppercase tracking-[0.16em] text-[#f7e7be] sm:text-sm">
                {subjectName} · Progress Map
              </h1>
              <span className="text-[#d4af5e]">◆</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-widest text-[#d4c39a]">
              <span className="inline-flex items-center gap-1">
                <MapPinned size={10} className="text-amber-400" />
                {completedCount}/{stages.length} Realms Cleared ({completionPct}%)
              </span>
              <span className="text-[#7c612c]">·</span>
              <span className="inline-flex items-center gap-1 text-sky-300">
                <Calendar size={10} /> {termLabel}
              </span>
            </div>
          </div>

          {/* Right: Action Buttons matching Reference Chrome */}
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Link
              href={`/student/realm?subject=${subjectCode}`}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#a9843b] bg-[#17302a] px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#f3e3ba] transition hover:border-amber-300 hover:bg-[#1f423a]"
            >
              <ArrowLeft size={12} /> Back to Hub
            </Link>
            <Link
              href="/student/achievements"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#a9843b] bg-[#17302a] px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#f3e3ba] transition hover:border-amber-300 hover:bg-[#1f423a]"
            >
              <Gift size={12} className="text-amber-300" /> Rewards
            </Link>
          </div>
        </header>

        {/* ══ SUBJECT REALM SELECTOR RIBBON (Preserves CP1 / DS / DBM switcher) ══ */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#634d22] bg-[#0a1513] px-3 py-1.5 sm:px-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {PILOT_SUBJECTS.map((item) => {
              const active = subjectCode === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onSubjectChange(item.code as 'CP1' | 'DS' | 'DBM')}
                  className={`rounded-sm border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition ${
                    active
                      ? 'border-amber-300 bg-amber-400 text-amber-950 shadow-[0_2px_0_#78350f]'
                      : 'border-[#4a3a1c] bg-[#13241f] text-[#cbb88b] hover:border-amber-500/70 hover:text-amber-200'
                  }`}
                >
                  {item.code} · {item.name}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px] text-[#cbb88b]">
            <span className="text-emerald-300 font-bold">{masteredCount} Mastered</span>
            <span className="text-amber-300 font-bold">{priorityCount} Current Needs</span>
            <span className="hidden sm:inline text-slate-400">Click any landmark to inspect</span>
          </div>
        </div>

        {/* ══ 2. INTERACTIVE ILLUSTRATED PIXEL-ART OVERWORLD MAP ══ */}
        {loading ? (
          <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 bg-[#0a1513] p-8 text-center">
            <Compass size={28} className="animate-spin text-amber-400" />
            <p className="font-mono text-xs uppercase tracking-widest text-[#e5d2a3]">
              Charting your syllabus-aligned RPG overworld...
            </p>
          </div>
        ) : error ? (
          <div className="m-4 rounded-sm border-2 border-rose-700 bg-rose-950/60 p-4 text-sm text-rose-100">
            {error}
          </div>
        ) : (
          <div className="relative bg-[#091411]">
            {/* Horizontal scroll container on small mobile screens so map artwork is NEVER stretched or distorted */}
            <div className="overflow-x-auto lg:overflow-hidden">
              <div className="relative aspect-[16/9] min-w-[760px] w-full select-none lg:min-w-0">
                {/* Crisp Illustrated 16-bit Pixel-Art Fantasy Overworld Backdrop */}
                <img
                  src="/images/progress-map/bg-overworld-map.webp"
                  alt={`${subjectName} Fantasy RPG Overworld Map`}
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ imageRendering: 'pixelated' }}
                />

                {/* Subtle atmospheric edge vignette so markers & plaques pop cleanly */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 48%, transparent 56%, rgba(8,18,15,0.45) 100%)',
                  }}
                />

                {/* Winding Dotted RPG Trail SVG connecting stages in exact order_index */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                  aria-hidden="true"
                >
                  {coords.slice(0, -1).map((from, idx) => {
                    const to = coords[idx + 1];
                    const fromStage = stages[idx];
                    const isClearedSegment =
                      fromStage &&
                      (fromStage.status === 'mastered' || fromStage.status === 'completed');
                    const d = buildCurvedPathD(from, to);
                    return (
                      <g key={`path-${idx}`}>
                        {/* Dark outline under-stroke for crisp contrast over grass/rock */}
                        <path
                          d={d}
                          fill="none"
                          stroke="rgba(22, 16, 8, 0.72)"
                          strokeWidth="1.25"
                          strokeDasharray="1.8 1.4"
                          strokeLinecap="round"
                        />
                        {/* Active golden path vs muted parchment path */}
                        <path
                          d={d}
                          fill="none"
                          stroke={isClearedSegment ? '#fbbf24' : '#e2cfa3'}
                          strokeWidth="0.68"
                          strokeDasharray="1.8 1.4"
                          strokeLinecap="round"
                          opacity={isClearedSegment ? 0.96 : 0.72}
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* Interactive Stage Landmarks & Markers */}
                {stages.map((stage, idx) => {
                  const pos = coords[idx];
                  if (!pos) return null;
                  const isSelected = idx === selectedIndex;
                  const isHeroHere = idx === activeHeroIndex;
                  const isFinalCitadel = idx === stages.length - 1;
                  const isMastered = stage.status === 'mastered';
                  const isCompleted = stage.status === 'completed';
                  const isPriority = stage.status === 'priority';
                  const isLocked = stage.status === 'locked' || stage.status === 'content';
                  const starsEarned = stage.record?.stars ?? (isMastered ? 3 : 0);

                  return (
                    <div
                      key={stage.topic.id}
                      className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectTopic(stage.topic.id)}
                        className="group relative flex flex-col items-center focus:outline-none"
                        aria-label={`Realm ${idx + 1}: ${stage.topic.realm_title} (${stage.status})`}
                      >
                        {/* Live Student Pixel Hero standing on the Current Active Node! */}
                        {isHeroHere && !isLocked && (
                          <div className="pointer-events-none absolute -top-[68px] left-1/2 z-30 -translate-x-1/2 flex flex-col items-center">
                            <span className="mb-0.5 whitespace-nowrap rounded-sm border border-amber-300 bg-[#1a1205]/95 px-1.5 py-0.5 font-mono text-[8px] font-black uppercase tracking-wider text-amber-200 shadow-md">
                              YOU ARE HERE
                            </span>
                            <div className="drop-shadow-[0_6px_8px_rgba(0,0,0,0.85)]">
                              <BattlePixelHero
                                config={characterConfig}
                                pose="idle"
                                facing={1}
                                scale={1.12}
                                hasSword
                              />
                            </div>
                          </div>
                        )}

                        {/* Golden Halo Glow on Active / Selected / Mastered Nodes */}
                        {(isHeroHere || isSelected || isPriority) && !isLocked && (
                          <span
                            className={`pointer-events-none absolute -inset-2.5 rounded-full blur-md transition ${
                              isSelected
                                ? 'bg-amber-300/65 animate-pulse'
                                : 'bg-amber-400/45'
                            }`}
                          />
                        )}

                        {/* Main Stage Medallion */}
                        <div
                          className={`relative flex items-center justify-center transition-transform duration-200 group-hover:scale-110 ${
                            isFinalCitadel ? 'h-14 w-14 rounded-lg' : 'h-11 w-11 rounded-full'
                          } border-[3px] shadow-[0_5px_12px_rgba(0,0,0,0.78)] ${
                            isSelected
                              ? 'ring-2 ring-amber-200 ring-offset-2 ring-offset-[#13241f]'
                              : ''
                          } ${
                            isLocked
                              ? 'border-[#6d6252] bg-[#2a2520]/95 text-[#b5a793]'
                              : isFinalCitadel
                                ? isMastered
                                  ? 'border-amber-300 bg-gradient-to-b from-amber-500 to-amber-800 text-amber-50'
                                  : 'border-rose-400 bg-gradient-to-b from-[#691826] to-[#2c0910] text-amber-200'
                                : isMastered
                                  ? 'border-[#fde047] bg-gradient-to-b from-[#10b981] to-[#065f46] text-white'
                                  : isPriority
                                    ? 'border-[#fef08a] bg-gradient-to-b from-[#f59e0b] to-[#92400e] text-[#1f1203]'
                                    : isCompleted
                                      ? 'border-emerald-300 bg-gradient-to-b from-emerald-600 to-emerald-900 text-white'
                                      : 'border-sky-300 bg-gradient-to-b from-sky-600 to-sky-900 text-white'
                          }`}
                        >
                          {isLocked ? (
                            <LockKeyhole size={isFinalCitadel ? 22 : 18} />
                          ) : isFinalCitadel ? (
                            <Crown size={24} className="drop-shadow" />
                          ) : isMastered || isCompleted ? (
                            <Check size={22} strokeWidth={3} />
                          ) : isPriority ? (
                            <Swords size={19} />
                          ) : (
                            <span className="font-mono text-sm font-black">{idx + 1}</span>
                          )}
                        </div>

                        {/* Earned Stars Row (only when real stars exist or mastered) */}
                        {!isLocked && (isMastered || isCompleted || starsEarned > 0) && (
                          <div className="-mt-1.5 z-20 flex items-center gap-0.5 rounded-full border border-[#6e531f] bg-[#1a1307]/95 px-1.5 py-0.5 shadow">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                size={9}
                                className={
                                  s <= starsEarned
                                    ? 'fill-amber-300 text-amber-300'
                                    : 'text-stone-600'
                                }
                              />
                            ))}
                          </div>
                        )}

                        {/* Stage Name Plaque */}
                        <div
                          className={`mt-1 max-w-[148px] rounded-sm border px-2 py-0.5 text-center shadow-[0_3px_8px_rgba(0,0,0,0.85)] transition ${
                            isSelected
                              ? 'border-amber-300 bg-[#1c1406]/95 text-amber-200'
                              : isLocked
                                ? 'border-[#574d3e] bg-[#171411]/90 text-stone-300'
                                : 'border-[#8f6f33] bg-[#121e1b]/92 text-[#f6e8c3]'
                          }`}
                        >
                          <div className="font-mono text-[8px] font-black uppercase tracking-widest text-amber-400">
                            REALM {String(idx + 1).padStart(2, '0')}
                            {isFinalCitadel ? ' · CITADEL' : ''}
                          </div>
                          <div className="truncate text-[10px] font-black leading-tight">
                            {stage.topic.realm_title}
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                })}

                {/* ══ 3. PARCHMENT "CURRENT OBJECTIVE" SCROLL PANEL (Desktop Overlay in Bottom-Right Clear Forest Corner) ══ */}
                {selectedStage && (
                  <aside className="hidden lg:flex absolute bottom-3 right-3 z-30 w-[308px] flex-col overflow-hidden rounded-sm border-[3px] border-[#6b4822] bg-gradient-to-b from-[#f6ebd0] via-[#efe0ba] to-[#e4cf9f] text-[#2b1c0e] shadow-[0_12px_28px_rgba(0,0,0,0.85)]">
                    <ObjectiveScrollContent
                      stage={selectedStage}
                      stageIndex={selectedIndex}
                      subjectCode={subjectCode}
                    />
                  </aside>
                )}
              </div>
            </div>

            {/* Mobile & Tablet Objective Panel (docked cleanly below the pannable map so nothing overlaps!) */}
            {selectedStage && (
              <div className="border-t-2 border-[#b48b3e] bg-[#0c1a17] p-3 lg:hidden">
                <div className="overflow-hidden rounded-sm border-[3px] border-[#6b4822] bg-gradient-to-b from-[#f6ebd0] via-[#efe0ba] to-[#e4cf9f] text-[#2b1c0e] shadow-xl">
                  <ObjectiveScrollContent
                    stage={selectedStage}
                    stageIndex={selectedIndex}
                    subjectCode={subjectCode}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══ 4. SYNCHRONIZED BOTTOM PROGRESSION TRACKER BAR ══ */}
        <footer className="relative z-20 flex flex-col gap-2 border-t-2 border-[#b48b3e] bg-gradient-to-b from-[#142823] to-[#0b1714] px-3 py-2 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="hidden xl:flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-widest text-[#b8a77d]">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
            <span>REAL-TIME SYNC ACTIVE · ROLE: STUDENT · PLMUN ADVENTURER</span>
          </div>

          {/* Synchronized Stage Number Track */}
          <div className="flex flex-1 items-center justify-center gap-1 overflow-x-auto py-0.5">
            {stages.map((stage, idx) => {
              const isSelected = idx === selectedIndex;
              const isHeroHere = idx === activeHeroIndex;
              const isDone = stage.status === 'mastered' || stage.status === 'completed';
              const isLocked = stage.status === 'locked' || stage.status === 'content';
              return (
                <React.Fragment key={`track-${stage.topic.id}`}>
                  {idx > 0 && (
                    <span
                      className={`h-0.5 w-4 sm:w-7 shrink-0 ${
                        stages[idx - 1].status === 'mastered' ||
                        stages[idx - 1].status === 'completed'
                          ? 'bg-amber-400'
                          : 'bg-[#435852]'
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectTopic(stage.topic.id)}
                    title={`Realm ${idx + 1}: ${stage.topic.realm_title}`}
                    className={`flex h-7 min-w-[28px] shrink-0 items-center justify-center gap-1 rounded-full border px-2 font-mono text-[10px] font-black transition ${
                      isSelected
                        ? 'border-amber-200 bg-amber-400 text-amber-950 scale-105 shadow-[0_0_10px_rgba(251,191,36,0.75)]'
                        : isDone
                          ? 'border-emerald-400/80 bg-emerald-900/90 text-emerald-100 hover:border-amber-300'
                          : isHeroHere
                            ? 'border-amber-400 bg-amber-950/90 text-amber-200 hover:bg-amber-900'
                            : isLocked
                              ? 'border-[#4b473e] bg-[#1a1b19] text-stone-400 hover:border-stone-400'
                              : 'border-sky-500/70 bg-sky-950/80 text-sky-200 hover:border-amber-300'
                    }`}
                  >
                    {isLocked ? (
                      <LockKeyhole size={10} />
                    ) : isDone ? (
                      <Check size={10} strokeWidth={3} />
                    ) : null}
                    <span>{idx + 1}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          <div className="flex items-center justify-center sm:justify-end gap-2 font-mono text-[9px] font-black uppercase tracking-wider text-[#d4c39a]">
            <span className="rounded-sm border border-[#5e4a22] bg-[#0a1513] px-2 py-0.5 text-amber-300">
              OVERWORLD MAP
            </span>
            <span className="rounded-sm border border-[#5e4a22] bg-[#0a1513] px-2 py-0.5 text-emerald-300">
              {stages.length} SYLLABUS REALMS
            </span>
          </div>
        </footer>
      </section>

      <p className="flex items-start gap-2 text-[10px] leading-5 text-amber-100/55">
        <Sparkles size={13} className="mt-0.5 shrink-0 text-amber-400" />
        This RPG overworld map directly reflects your live PLMun CITCS syllabus timeline, Program
        Competencies (PO1–PO5), Course Learning Outcomes, and Supabase Adventure Mode progress.
        Difficulty tiers and stages unlock strictly by authoritative mastery rules.
      </p>
    </div>
  );
}

/**
 * Shared Parchment Current Objective Panel content rendered inside the desktop
 * map overlay and the mobile/tablet docked card. Uses 100% real stage data.
 */
function ObjectiveScrollContent({
  stage,
  stageIndex,
  subjectCode,
}: {
  stage: ProgressMapStageItem;
  stageIndex: number;
  subjectCode: 'CP1' | 'DS' | 'DBM';
}) {
  const { topic, evaluation, scenario, record, status } = stage;
  const isLocked = status === 'locked' || status === 'content';
  const isMastered = status === 'mastered';
  const isPriority = status === 'priority';

  return (
    <>
      {/* Ornate Dark-Wood Header Strip */}
      <div className="flex items-center justify-between gap-2 border-b-2 border-[#6b4822] bg-gradient-to-r from-[#3b2511] via-[#4c3118] to-[#3b2511] px-3 py-1.5 text-[#f9e7ba]">
        <div className="flex items-center gap-1.5">
          <ScrollText size={13} className="text-amber-300" />
          <span className="font-mono text-[10px] font-black uppercase tracking-[0.18em]">
            Current Objective
          </span>
        </div>
        <span className="rounded-sm border border-amber-400/50 bg-black/35 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200">
          REALM {String(stageIndex + 1).padStart(2, '0')}
        </span>
      </div>

      {/* Parchment Body */}
      <div className="space-y-2 px-3.5 py-2.5 text-xs">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wide text-[#2a1909] leading-tight">
            {topic.realm_title}
          </h2>
          <p className="mt-0.5 text-[11px] font-bold text-[#61401c]">{topic.name}</p>
        </div>

        {/* Authoritative CLO, Syllabus Week & PO Competency Badges */}
        {evaluation && (
          <div className="flex flex-wrap items-center gap-1">
            <span className="rounded-sm border border-[#8c6434] bg-[#e2cda0] px-1.5 py-0.5 font-mono text-[9px] font-black text-[#3b240c]">
              {evaluation.alignment.cloCode} · {evaluation.alignment.termPeriod.toUpperCase()} W
              {evaluation.alignment.weekStart}–W{evaluation.alignment.weekEnd}
            </span>
            {evaluation.competencies.map((c) => (
              <span
                key={c.id}
                className="rounded-sm border border-[#4a6b4e] bg-[#d8e8d3] px-1.5 py-0.5 font-mono text-[9px] font-black text-[#1d3b22]"
              >
                {c.code}
              </span>
            ))}
            {isPriority && (
              <span className="rounded-sm border border-amber-700 bg-amber-300/80 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase text-amber-950">
                Priority Need
              </span>
            )}
          </div>
        )}

        {/* Real Mastery & Tier Breakdown */}
        {evaluation && (
          <div className="rounded-sm border border-[#bfa472] bg-[#ead8ae]/85 px-2.5 py-1.5 space-y-1 text-[10px]">
            <div className="flex items-center justify-between font-bold text-[#2b1c0e]">
              <span>Mastery:</span>
              <span className="font-mono font-black text-[#0f5c3e]">
                {evaluation.masteryScore}% ({evaluation.masteryLevel.toUpperCase()})
              </span>
            </div>
            <div className="flex items-center justify-between text-[#4c3419]">
              <span>Assigned Tier:</span>
              <span className="font-bold text-[#7a460b]">
                {getTierLabel(evaluation.recommendedTier)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#4c3419]">
              <span>Unlocked Tiers:</span>
              <span className="font-mono font-bold uppercase text-[#2a4d69]">
                {evaluation.unlockedTiers.join(' → ')}
              </span>
            </div>
            {evaluation.nextUnlockRule && (
              <p className="border-t border-[#cbb382] pt-1 text-[9.5px] leading-snug text-[#593d1d]">
                {evaluation.nextUnlockRule}
              </p>
            )}
          </div>
        )}

        {/* Real Saved Record & Relic Reward */}
        <div className="rounded-sm border border-[#bfa472] bg-[#f4e8ca] px-2.5 py-1.5 text-[10px]">
          <div className="font-mono text-[9px] font-black uppercase tracking-wider text-[#6e4a1f]">
            Progress &amp; Rewards
          </div>
          {record ? (
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono font-bold text-[#2b1c0e]">
              <span>Best: {record.bestScore}%</span>
              <span>{record.xp} XP</span>
              <span className="inline-flex items-center gap-0.5 text-[#9a6308]">
                <Star size={10} className="fill-amber-500 text-amber-600" />
                {record.stars}/3
              </span>
              {record.relicUnlocked && (
                <span className="inline-flex items-center gap-1 text-[#0f5c3e]">
                  <Trophy size={10} /> Relic Earned
                </span>
              )}
            </div>
          ) : (
            <p className="mt-0.5 text-[10px] text-[#5e4426]">
              {scenario?.relicReward
                ? `Unconquered · Relic: ${scenario.relicReward.name}`
                : 'No completed runs recorded yet.'}
            </p>
          )}
        </div>

        {/* Authoritative Stage Entry Action (strictly respects locked-stage restrictions!) */}
        {isLocked ? (
          <div className="flex items-center justify-center gap-2 rounded-sm border-2 border-[#7f3c3c] bg-[#421a1a] px-3 py-2 text-center font-mono text-[10px] font-black uppercase tracking-wider text-rose-200">
            <LockKeyhole size={13} className="shrink-0 text-rose-300" />
            <span>{evaluation?.lockReason || 'Locked by Syllabus'}</span>
          </div>
        ) : scenario ? (
          <Link
            href={`/student/realm?subject=${subjectCode}&scenario=${encodeURIComponent(scenario.id)}`}
            className="flex w-full items-center justify-center gap-2 rounded-sm border-2 border-[#8c5a12] bg-gradient-to-b from-[#fbd358] via-[#eab12a] to-[#c98816] px-3 py-2 font-mono text-xs font-black uppercase tracking-wider text-[#261504] shadow-[0_3px_0_#663f09] transition hover:brightness-105 active:translate-y-0.5"
          >
            <Swords size={14} />
            <span>
              {isMastered
                ? `Replay Realm ${stageIndex + 1}`
                : `Enter Adventure (Realm ${stageIndex + 1})`}
            </span>
          </Link>
        ) : (
          <div className="rounded-sm border border-[#9d8356] bg-[#dfd0ac] px-3 py-2 text-center font-mono text-[10px] font-bold uppercase text-[#5e4426]">
            Realm Encounter Coming Soon
          </div>
        )}
      </div>
    </>
  );
}
