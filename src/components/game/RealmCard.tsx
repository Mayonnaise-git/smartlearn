'use client';

import React from 'react';
import { GameScenario, SavedRealmProgress } from '@/lib/game-engine/types';
import {
  CheckCircle2,
  Trophy,
  Star,
  ShieldAlert,
  Gamepad2,
  ArrowRight,
  Lock,
  Flame,
  Sprout,
  Skull,
} from 'lucide-react';
import { TopicDifficultyRating } from '@/types';
import type { RealmAccessMode } from '@/lib/ai/syllabus';

interface RealmCardProps {
  scenario: GameScenario;
  index: number;
  savedProgress?: SavedRealmProgress;
  studentDifficulty?: TopicDifficultyRating;
  onSelect: (scenarioId: string) => void;
  isLocked?: boolean;
  accessMode?: RealmAccessMode;
  lockReason?: string | null;
  scheduleTag?: string;
  opensWeek?: number;
}

type VisualRealmState = 'cursed' | 'purified' | 'destroyed' | 'locked';

function RealmLandmarkSvg({
  topicId,
  visualState,
}: {
  topicId: string;
  visualState: VisualRealmState;
}) {
  const isPurified = visualState === 'purified';
  const isDestroyed = visualState === 'destroyed';
  const isCursed = visualState === 'cursed';
  const isLocked = visualState === 'locked';

  // Atmospheric palette driven by realm state
  const skyTop = isPurified
    ? '#0c3b2e'
    : isDestroyed
      ? '#161b17'
      : isLocked
        ? '#121318'
        : '#1a0c24'; // Cursed twilight
  const skyBottom = isPurified
    ? '#194d33'
    : isDestroyed
      ? '#101411'
      : isLocked
        ? '#0b0c0f'
        : '#090b12';
  const accentGlow = isPurified
    ? '#4ade80'
    : isDestroyed
      ? '#4d7c58'
      : isLocked
        ? '#64748b'
        : '#c084fc'; // Eerie cursed violet
  const stoneMain = isPurified
    ? '#2b473a'
    : isDestroyed
      ? '#262926'
      : isLocked
        ? '#23262e'
        : '#271e33';
  const stoneDark = isPurified
    ? '#182b22'
    : isDestroyed
      ? '#161816'
      : isLocked
        ? '#15171d'
        : '#16101f';

  return (
    <svg
      viewBox="0 0 320 176"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="h-full w-full"
    >
      <defs>
        <linearGradient id={`sky-${topicId}-${visualState}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBottom} />
        </linearGradient>
        <radialGradient id={`glow-${topicId}-${visualState}`} cx="50%" cy="56%" r="48%">
          <stop offset="0%" stopColor={accentGlow} stopOpacity={isLocked ? 0.14 : isDestroyed ? 0.18 : 0.36} />
          <stop offset="100%" stopColor={accentGlow} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sky Backdrop */}
      <rect width="320" height="176" fill={`url(#sky-${topicId}-${visualState})`} />

      {/* Subtle Ambient Aura behind landmark */}
      <ellipse
        cx="160"
        cy="98"
        rx="125"
        ry="72"
        fill={`url(#glow-${topicId}-${visualState})`}
        className={isCursed ? 'realm-curse-glow' : undefined}
      />

      {/* Horizon silhouette */}
      <path
        d="M0 144 Q65 124 125 138 T245 132 T320 140 L320 176 L0 176 Z"
        fill={stoneDark}
        opacity="0.9"
      />

      {/* ── UNIQUE ARCHITECTURE PER REALM ── */}
      {topicId === 'cp1_variables' && (
        /* 1. SYNTAX VALLEY: Twin Rune Obelisks & Floating Crystal */
        <g>
          {/* Left & Right Obelisks */}
          <polygon points="74,154 84,54 102,44 110,154" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          <polygon points="210,154 218,44 236,54 246,154" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          {/* Glowing Rune Slits on Obelisks */}
          <rect x="91" y="72" width="4" height="36" rx="2" fill={accentGlow} opacity={isLocked ? 0.25 : 0.85} className={isCursed ? 'realm-curse-glow' : undefined} />
          <rect x="225" y="72" width="4" height="36" rx="2" fill={accentGlow} opacity={isLocked ? 0.25 : 0.85} className={isCursed ? 'realm-curse-glow' : undefined} />
          {/* Stone Bridge */}
          <path d="M52 152 Q160 128 268 152 L268 164 Q160 142 52 164 Z" fill={stoneMain} />
          {/* Center Floating Crystal */}
          <polygon
            points="160,54 176,84 160,114 144,84"
            fill={accentGlow}
            opacity={isLocked ? 0.25 : isDestroyed ? 0.35 : 0.85}
            className={isCursed ? 'realm-curse-glow' : undefined}
          />
          <polygon points="160,64 169,84 160,104 151,84" fill="#ffffff" opacity={isLocked || isDestroyed ? 0.1 : 0.35} />
        </g>
      )}

      {topicId === 'cp1_conditionals' && (
        /* 2. LOGIC GATE KEEP: Twin Battlement Watchtowers & Portcullis Arch */
        <g>
          {/* Left Tower */}
          <rect x="64" y="48" width="44" height="108" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          <rect x="58" y="40" width="12" height="12" fill={stoneMain} />
          <rect x="78" y="40" width="14" height="12" fill={stoneMain} />
          <rect x="100" y="40" width="12" height="12" fill={stoneMain} />
          {/* Right Tower */}
          <rect x="212" y="48" width="44" height="108" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          <rect x="208" y="40" width="12" height="12" fill={stoneMain} />
          <rect x="228" y="40" width="14" height="12" fill={stoneMain} />
          <rect x="250" y="40" width="12" height="12" fill={stoneMain} />
          {/* Central Gate Wall & Archway */}
          <rect x="108" y="72" width="104" height="84" fill={stoneMain} />
          <path d="M132 156 L132 104 A28 28 0 0 1 188 104 L188 156 Z" fill={stoneDark} />
          {/* Portcullis Bars */}
          <line x1="146" y1="82" x2="146" y2="156" stroke={accentGlow} strokeWidth="2" opacity={isLocked ? 0.2 : 0.65} />
          <line x1="160" y1="78" x2="160" y2="156" stroke={accentGlow} strokeWidth="2" opacity={isLocked ? 0.2 : 0.65} />
          <line x1="174" y1="82" x2="174" y2="156" stroke={accentGlow} strokeWidth="2" opacity={isLocked ? 0.2 : 0.65} />
          <line x1="132" y1="112" x2="188" y2="112" stroke={accentGlow} strokeWidth="2" opacity={isLocked ? 0.2 : 0.55} />
          {/* Tower Lantern Slits */}
          <rect x="83" y="76" width="6" height="16" rx="3" fill={accentGlow} opacity={isLocked ? 0.2 : 0.9} className={isCursed ? 'realm-curse-glow' : undefined} />
          <rect x="231" y="76" width="6" height="16" rx="3" fill={accentGlow} opacity={isLocked ? 0.2 : 0.9} className={isCursed ? 'realm-curse-glow' : undefined} />
        </g>
      )}

      {topicId === 'cp1_loops' && (
        /* 3. LOOPING LABYRINTH: Concentric Ancient Stone Arches & Hanging Pendulum */
        <g>
          <path d="M56 158 L56 96 A104 72 0 0 1 264 96 L264 158 Z" fill="none" stroke={stoneMain} strokeWidth="14" />
          <path d="M88 158 L88 104 A72 52 0 0 1 232 104 L232 158 Z" fill="none" stroke={stoneMain} strokeWidth="10" opacity="0.85" />
          <path d="M118 158 L118 112 A42 34 0 0 1 202 112 L202 158 Z" fill={stoneDark} stroke={accentGlow} strokeWidth="2" opacity={isLocked ? 0.35 : 0.85} />
          {/* Labyrinth Rune Ring */}
          <circle cx="160" cy="108" r="18" fill="none" stroke={accentGlow} strokeWidth="2.5" strokeDasharray="6 4" opacity={isLocked ? 0.25 : 0.9} className={isCursed ? 'realm-curse-glow' : undefined} />
          <circle cx="160" cy="108" r="6" fill={accentGlow} opacity={isLocked ? 0.2 : 0.85} />
        </g>
      )}

      {topicId === 'cp1_functions' && (
        /* 4. FUNCTION FORGE: Stone Furnace Arch, Chimney Pillars & Anvil */
        <g>
          {/* Forge Hall Frame */}
          <polygon points="78,158 92,46 228,46 242,158" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          {/* Furnace Mouth */}
          <path d="M122 158 L122 102 A38 36 0 0 1 198 102 L198 158 Z" fill={stoneDark} />
          {/* Glowing Forge Hearth */}
          <ellipse cx="160" cy="134" rx="28" ry="14" fill={accentGlow} opacity={isLocked ? 0.15 : isDestroyed ? 0.25 : 0.75} className={isCursed ? 'realm-curse-glow' : undefined} />
          {/* Anvil Silhouette in front */}
          <path d="M138 144 L182 144 L176 152 L170 152 L174 162 L146 162 L150 152 L144 152 Z" fill="#1f2428" stroke={accentGlow} strokeWidth="1.2" opacity="0.9" />
          {/* Side Rune Vents */}
          <rect x="98" y="86" width="12" height="28" fill={stoneDark} stroke={accentGlow} strokeWidth="1" opacity="0.6" />
          <rect x="210" y="86" width="12" height="28" fill={stoneDark} stroke={accentGlow} strokeWidth="1" opacity="0.6" />
        </g>
      )}

      {topicId === 'cp1_arrays' && (
        /* 5. ARRAY CATACOMBS: Indexed Vault Chambers [0] [1] [2] */
        <g>
          {/* Catacomb Roof */}
          <rect x="44" y="46" width="232" height="18" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          {/* 4 Vault Pillars creating 3 Indexed Cells */}
          {[56, 122, 188, 254].map((x) => (
            <rect key={x} x={x} y="64" width="14" height="94" fill={stoneMain} stroke={stoneDark} strokeWidth="1.5" />
          ))}
          {/* 3 Recessed Crystal Alcoves */}
          {[78, 144, 210].map((x, idx) => (
            <g key={x}>
              <path d={`M${x} 154 L${x} 94 A18 16 0 0 1 ${x + 36} 94 L${x + 36} 154 Z`} fill={stoneDark} />
              <polygon
                points={`${x + 18},88 ${x + 26},108 ${x + 18},128 ${x + 10},108`}
                fill={accentGlow}
                opacity={isLocked ? 0.2 : isDestroyed ? 0.3 : 0.78}
                className={isCursed ? 'realm-curse-glow' : undefined}
              />
              <text
                x={x + 18}
                y="146"
                textAnchor="middle"
                fill={accentGlow}
                fontSize="10"
                fontFamily="monospace"
                fontWeight="bold"
                opacity={isLocked ? 0.35 : 0.85}
              >
                [{idx}]
              </text>
            </g>
          ))}
        </g>
      )}

      {/* ── STATE LAYER A: CURSED MIST (Open & Unconquered) ── */}
      {isCursed && (
        <g className="realm-mist" opacity="0.7">
          <ellipse cx="90" cy="148" rx="75" ry="18" fill="#581c87" opacity="0.45" />
          <ellipse cx="220" cy="152" rx="85" ry="16" fill="#7e22ce" opacity="0.38" />
          <circle cx="110" cy="70" r="2" fill="#e9d5ff" className="realm-firefly" />
          <circle cx="215" cy="82" r="1.8" fill="#d8b4fe" className="realm-firefly" style={{ animationDelay: '1.6s' }} />
        </g>
      )}

      {/* ── STATE LAYER B: DESTROYED RUINS + OVERGROWN NATURE (Professor Closed) ── */}
      {isDestroyed && (
        <g>
          {/* Shattered Crack Fractures across structure */}
          <path d="M126 42 L142 74 L132 102 L152 136" fill="none" stroke="#090a09" strokeWidth="3.5" />
          <path d="M196 52 L182 88 L194 114 L178 148" fill="none" stroke="#090a09" strokeWidth="3" />
          <path d="M84 96 L112 112 L100 132" fill="none" stroke="#090a09" strokeWidth="2.5" />
          {/* Fallen Rubble Stones */}
          <polygon points="96,158 112,146 124,158" fill="#2c312c" />
          <polygon points="188,160 204,148 218,160" fill="#252925" />
          {/* Overgrown Wild Vines & Moss Reclaiming the Ruins */}
          <g className="realm-vine">
            <path d="M62 28 Q78 68 68 112 Q84 134 74 162" fill="none" stroke="#22c55e" strokeWidth="3" opacity="0.85" />
            <ellipse cx="74" cy="64" rx="7" ry="3.5" fill="#4ade80" transform="rotate(-25 74 64)" />
            <ellipse cx="64" cy="96" rx="7" ry="3.5" fill="#16a34a" transform="rotate(20 64 96)" />
            <ellipse cx="78" cy="128" rx="6.5" ry="3.2" fill="#4ade80" transform="rotate(-18 78 128)" />
          </g>
          <g className="realm-vine" style={{ animationDelay: '1.5s' }}>
            <path d="M258 24 Q240 66 250 108 Q236 134 244 160" fill="none" stroke="#16a34a" strokeWidth="3" opacity="0.85" />
            <ellipse cx="244" cy="58" rx="7" ry="3.5" fill="#4ade80" transform="rotate(22 244 58)" />
            <ellipse cx="254" cy="94" rx="7" ry="3.5" fill="#22c55e" transform="rotate(-24 254 94)" />
            <ellipse cx="239" cy="126" rx="6.5" ry="3.2" fill="#86efac" transform="rotate(18 239 126)" />
          </g>
          {/* Moss patches at base */}
          <ellipse cx="132" cy="156" rx="28" ry="8" fill="#15803d" opacity="0.7" />
          <ellipse cx="204" cy="158" rx="34" ry="8" fill="#166534" opacity="0.75" />
        </g>
      )}

      {/* ── STATE LAYER C: PURIFIED + BLOOMING NATURE (Conquered / Finished) ── */}
      {isPurified && (
        <g>
          {/* Warm Dawn Sunlight Rays */}
          <polygon points="118,0 202,0 250,176 70,176" fill="#fef08a" opacity="0.08" />
          {/* Lush Blooming Vines & Flowers */}
          <g className="realm-vine">
            <path d="M54 20 Q72 62 60 110 Q78 136 66 164" fill="none" stroke="#4ade80" strokeWidth="3" />
            <ellipse cx="66" cy="56" rx="7.5" ry="3.8" fill="#86efac" transform="rotate(-20 66 56)" />
            <ellipse cx="58" cy="92" rx="7" ry="3.5" fill="#22c55e" transform="rotate(24 58 92)" />
            <circle cx="72" cy="78" r="3" fill="#fde047" />
            <circle cx="64" cy="126" r="2.8" fill="#f472b6" />
          </g>
          <g className="realm-vine" style={{ animationDelay: '1.2s' }}>
            <path d="M266 20 Q248 64 258 112 Q242 138 252 164" fill="none" stroke="#4ade80" strokeWidth="3" />
            <ellipse cx="252" cy="60" rx="7.5" ry="3.8" fill="#86efac" transform="rotate(22 252 60)" />
            <ellipse cx="262" cy="98" rx="7" ry="3.5" fill="#22c55e" transform="rotate(-22 262 98)" />
            <circle cx="248" cy="82" r="3" fill="#fde047" />
            <circle cx="255" cy="130" r="2.8" fill="#f472b6" />
          </g>
          {/* Lush Grass Mound & Golden Fireflies */}
          <path d="M0 164 Q80 148 160 162 T320 158 L320 176 L0 176 Z" fill="#15803d" opacity="0.75" />
          <circle cx="116" cy="112" r="2.2" fill="#fef08a" className="realm-firefly" />
          <circle cx="176" cy="90" r="2" fill="#bbf7d0" className="realm-firefly" style={{ animationDelay: '1.3s' }} />
          <circle cx="212" cy="118" r="2.2" fill="#fde047" className="realm-firefly" style={{ animationDelay: '2.5s' }} />
        </g>
      )}

      {/* ── STATE LAYER D: IRON CHAINS (Future Syllabus Week Locked) ── */}
      {isLocked && (
        <g opacity="0.9">
          {Array.from({ length: 12 }, (_, i) => {
            const x1 = -6 + i * 30;
            const y1 = -6 + i * 16.5;
            const y2 = 178 - i * 16.5;
            return (
              <g key={i}>
                <rect
                  x={x1}
                  y={y1}
                  width="24"
                  height="10"
                  rx="5"
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="3.5"
                  transform={`rotate(29 ${x1 + 12} ${y1 + 5})`}
                />
                <rect
                  x={x1}
                  y={y2}
                  width="24"
                  height="10"
                  rx="5"
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="3.5"
                  transform={`rotate(-29 ${x1 + 12} ${y2 + 5})`}
                />
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}

export function RealmCard({
  scenario,
  index,
  savedProgress,
  studentDifficulty,
  onSelect,
  isLocked = false,
  accessMode = 'auto',
  lockReason = null,
  scheduleTag,
  opensWeek,
}: RealmCardProps) {
  const isCompleted = !isLocked && Boolean(savedProgress?.completed);
  const isDestroyed = isLocked && accessMode === 'closed';
  const visualState: VisualRealmState = isDestroyed
    ? 'destroyed'
    : isLocked
      ? 'locked'
      : isCompleted
        ? 'purified'
        : 'cursed';

  const bestScore = savedProgress?.bestScore;
  const xp = savedProgress?.xp;
  const stars = savedProgress?.stars || 0;
  const relicUnlocked = !isLocked && savedProgress?.relicUnlocked;

  const cardBorder =
    visualState === 'purified'
      ? 'border-emerald-500/80 bg-gradient-to-b from-[#0d2419] to-[#07130d] hover:border-emerald-300'
      : visualState === 'destroyed'
        ? 'border-stone-700 bg-gradient-to-b from-[#171b17] to-[#0d100d]'
        : visualState === 'locked'
          ? 'border-slate-700/80 bg-gradient-to-b from-[#14161c] to-[#0a0b0f]'
          : 'border-purple-500/60 bg-gradient-to-b from-[#181024] to-[#0b0a12] hover:border-purple-300';

  return (
    <div
      className={`group relative flex flex-col justify-between overflow-hidden border-2 text-left transition-all duration-200 ${cardBorder} ${
        !isLocked ? 'hover:-translate-y-0.5' : ''
      } shadow-[0_6px_0_#050806]`}
    >
      {/* ── REALM ILLUSTRATION STAGE ── */}
      <div className="relative h-44 w-full overflow-hidden border-b-2 border-black/60">
        <RealmLandmarkSvg topicId={scenario.topicId} visualState={visualState} />

        {/* Top-left Realm Slot Tag */}
        <div className="absolute left-3 top-2.5 z-10 flex items-center gap-1.5">
          <span className="border border-white/15 bg-black/75 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-amber-300">
            REALM 0{index + 1}
          </span>
          {scheduleTag && (
            <span className="border border-white/10 bg-black/70 px-1.5 py-0.5 text-[8px] font-bold uppercase text-stone-200">
              {scheduleTag}
            </span>
          )}
        </div>

        {/* Top-right Atmospheric State Pill */}
        <div className="absolute right-3 top-2.5 z-10">
          {visualState === 'purified' && (
            <span className="inline-flex items-center gap-1 border border-emerald-400/70 bg-emerald-950/90 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-emerald-200">
              <Sprout size={11} /> PURIFIED
            </span>
          )}
          {visualState === 'cursed' && (
            <span className="inline-flex items-center gap-1 border border-purple-400/70 bg-purple-950/90 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-purple-200">
              <Flame size={11} /> CURSED · OPEN
            </span>
          )}
          {visualState === 'destroyed' && (
            <span className="inline-flex items-center gap-1 border border-emerald-700/80 bg-stone-950/90 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-emerald-300/90">
              <Skull size={10} /> RUINED · CLOSED
            </span>
          )}
          {visualState === 'locked' && (
            <span className="inline-flex items-center gap-1 border border-slate-500/70 bg-slate-950/90 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-slate-200">
              <Lock size={10} /> LOCKED
            </span>
          )}
        </div>

        {/* Overlay Banner ONLY when Locked (Not Yet Opened) or Destroyed (Professor Closed/Ended) */}
        {visualState === 'locked' && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/35">
            <div className="-rotate-3 border-y-2 border-amber-400/85 bg-[#12141c]/95 px-5 py-1.5 text-center shadow-xl">
              <div className="flex items-center justify-center gap-1.5 text-amber-300">
                <Lock size={12} />
                <span
                  className="text-[10px] font-black uppercase tracking-[0.2em]"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  {accessMode === 'locked'
                    ? 'LOCKED'
                    : opensWeek
                      ? `OPENS WEEK ${opensWeek}`
                      : 'LOCKED'}
                </span>
              </div>
              <p className="mt-0.5 text-[8px] font-bold uppercase tracking-widest text-slate-300">
                {accessMode === 'locked' ? 'Not Yet Opened by Professor' : 'Upcoming Syllabus Realm'}
              </p>
            </div>
          </div>
        )}

        {visualState === 'destroyed' && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/30">
            <div className="border-y-2 border-emerald-500/70 bg-[#101511]/95 px-5 py-1.5 text-center shadow-xl">
              <div className="flex items-center justify-center gap-1.5 text-emerald-300">
                <Sprout size={12} />
                <span
                  className="text-[10px] font-black uppercase tracking-[0.18em]"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  REALM CLOSED
                </span>
              </div>
              <p className="mt-0.5 text-[8px] font-bold uppercase tracking-widest text-stone-300">
                Overgrown Ruins · Closed by Professor
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── CARD BODY ── */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`border px-2 py-0.5 text-[8px] font-bold uppercase ${
                visualState === 'purified'
                  ? 'border-emerald-600/70 bg-emerald-950/70 text-emerald-300'
                  : visualState === 'cursed'
                    ? 'border-purple-600/70 bg-purple-950/70 text-purple-200'
                    : 'border-stone-700 bg-stone-900 text-stone-400'
              }`}
            >
              {scenario.conceptBadge}
            </span>
            <span className="text-[10px] font-mono text-stone-400">
              {scenario.mechanicLabel}
            </span>
          </div>

          <h3
            className={`mt-2.5 text-lg font-black transition ${
              isLocked
                ? 'text-stone-300'
                : visualState === 'purified'
                  ? 'text-emerald-200 group-hover:text-emerald-100'
                  : 'text-purple-100 group-hover:text-amber-200'
            }`}
          >
            {scenario.realmName}
          </h3>
          <p className="mt-0.5 text-xs font-semibold text-amber-300/85">
            {scenario.title}
          </p>

          <p className={`mt-2.5 text-xs leading-5 ${isLocked ? 'text-stone-400' : 'text-stone-300/90'}`}>
            {scenario.introStory}
          </p>

          {isLocked ? (
            <div
              className={`mt-3 flex items-start gap-2 border px-3 py-2 text-[10px] leading-4 ${
                visualState === 'destroyed'
                  ? 'border-emerald-900/70 bg-emerald-950/25 text-emerald-200/80'
                  : 'border-slate-700/80 bg-slate-900/50 text-slate-300'
              }`}
            >
              {visualState === 'destroyed' ? (
                <Sprout size={13} className="mt-0.5 shrink-0 text-emerald-400" />
              ) : (
                <Lock size={13} className="mt-0.5 shrink-0 text-amber-400" />
              )}
              <span>{lockReason || 'This realm is currently closed.'}</span>
            </div>
          ) : (
            studentDifficulty && (
              <div
                className={`mt-3 flex items-center gap-2 border px-2.5 py-1.5 text-[9px] font-bold ${
                  visualState === 'purified'
                    ? 'border-emerald-600/70 bg-emerald-950/60 text-emerald-200'
                    : studentDifficulty === 'struggling'
                      ? 'border-amber-500/80 bg-amber-950/60 text-amber-200'
                      : studentDifficulty === 'moderate'
                        ? 'border-cyan-600/80 bg-cyan-950/60 text-cyan-200'
                        : 'border-purple-500/70 bg-purple-950/60 text-purple-200'
                }`}
              >
                {visualState === 'purified' ? (
                  <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                ) : (
                  <ShieldAlert size={13} className="text-amber-400 shrink-0" />
                )}
                <span>
                  {visualState === 'purified'
                    ? 'REALM RESTORED · Nature flourishes here'
                    : studentDifficulty === 'struggling'
                      ? 'CURSED · Foundational Trial (5 Encounters)'
                      : studentDifficulty === 'moderate'
                        ? 'CURSED · Intermediate Trial (8 Encounters)'
                        : 'CURSED · Advanced Trial (10 Encounters)'}
                </span>
              </div>
            )
          )}
        </div>

        {/* ── FOOTER: STATS + ACTION ── */}
        <div className="mt-5 border-t border-stone-800/80 pt-3">
          {!isLocked && savedProgress && typeof bestScore === 'number' ? (
            <div className="mb-3 flex items-center justify-between text-[10px] font-mono">
              <div className="flex items-center gap-1.5 text-lime-300 font-black">
                <Trophy size={13} />
                <span>
                  BEST: {bestScore}% &middot; {xp} XP
                </span>
              </div>
              <div className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    size={12}
                    className={s <= stars ? 'fill-amber-400 text-amber-400' : 'text-stone-700'}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="mb-3 text-[10px] font-mono text-stone-500">
              {visualState === 'destroyed'
                ? 'CLOSED BY PROFESSOR · NATURE RECLAIMED'
                : visualState === 'locked'
                  ? `LOCKED UNTIL SYLLABUS WEEK ${opensWeek ?? '—'}`
                  : 'UNCONQUERED REALM · BREAK THE CURSE'}
            </div>
          )}

          {relicUnlocked && scenario.relicReward && (
            <div className="mb-3 flex items-center gap-2 rounded border border-amber-800/40 bg-amber-950/30 px-2 py-1 text-[9px] text-amber-200">
              <span>{scenario.relicReward.icon}</span>
              <span className="font-bold">{scenario.relicReward.name}</span>
            </div>
          )}

          {isLocked ? (
            <button
              type="button"
              disabled
              className="flex w-full cursor-not-allowed items-center justify-center gap-2 border-2 border-stone-700 bg-stone-900 py-2.5 text-xs font-black uppercase text-stone-500"
            >
              <Lock size={14} />
              <span>{visualState === 'destroyed' ? 'REALM CLOSED' : 'REALM LOCKED'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelect(scenario.id)}
              className={`flex w-full items-center justify-center gap-2 border-2 py-2.5 text-xs font-black uppercase transition ${
                visualState === 'purified'
                  ? 'border-emerald-400 bg-emerald-500 text-emerald-950 hover:bg-emerald-400 shadow-[0_3px_0_#065f46]'
                  : 'border-amber-400 bg-amber-500 text-amber-950 hover:bg-amber-400 shadow-[0_3px_0_#92400e]'
              }`}
            >
              <Gamepad2 size={15} />
              <span>{visualState === 'purified' ? 'REVISIT REALM' : 'ENTER & PURIFY'}</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
