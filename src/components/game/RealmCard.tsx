'use client';

import React from 'react';
import { GameDifficultyTier, GameScenario, SavedRealmProgress } from '@/lib/game-engine/types';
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
  Crown,
  Zap,
  BookOpen,
} from 'lucide-react';
import { TopicDifficultyRating } from '@/types';
import type { RealmAccessMode } from '@/lib/ai/syllabus';
import {
  AnimatedRealmThumbnail,
  hasCustomRealmThumbnail,
  REALM_INCANTATION_SYMBOLS,
} from '@/components/game/AnimatedRealmThumbnail';

export type RealmWorldMode = 'auto' | 'cursed' | 'purified' | 'mystery';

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
  completedTiersCount?: number;
  allTiersCompleted?: boolean;
  onOpenStudyScroll?: () => void;
  studyMaterialCount?: number;
  unreadStudyCount?: number;
  footerRule?: string | null;
  worldModeOverride?: RealmWorldMode;
}

type VisualRealmState = 'cursed' | 'purified' | 'sanctuary' | 'destroyed' | 'locked' | 'mystery';

/**
 * Computes progressive menace/atmosphere based on BOTH:
 * 1. Syllabus progression (Realm 1 Weeks 1-3 = simple -> Realm 5 Finals = menacing)
 * 2. Selected difficulty tier (Easy = simple/calm, Intermediate = stormy/charged, Advanced = menacing boss)
 */
function getAtmospherePalette(
  topicId: string,
  tier: GameDifficultyTier,
  visualState: VisualRealmState
) {
  if (visualState === 'sanctuary') {
    return {
      skyTop: '#164e3f',
      skyBottom: '#2d5a27',
      accentGlow: '#fde047',
      secondaryGlow: '#4ade80',
      stoneMain: '#385c48',
      stoneDark: '#1b3326',
      menaceLevel: 0,
    };
  }
  if (visualState === 'purified') {
    return {
      skyTop: '#0d3b2e',
      skyBottom: '#194d33',
      accentGlow: '#4ade80',
      secondaryGlow: '#86efac',
      stoneMain: '#2b473a',
      stoneDark: '#182b22',
      menaceLevel: 0,
    };
  }
  if (visualState === 'destroyed') {
    return {
      skyTop: '#161b17',
      skyBottom: '#101411',
      accentGlow: '#4d7c58',
      secondaryGlow: '#22c55e',
      stoneMain: '#262926',
      stoneDark: '#161816',
      menaceLevel: 0,
    };
  }
  if (visualState === 'locked') {
    return {
      skyTop: '#121318',
      skyBottom: '#0b0c0f',
      accentGlow: '#64748b',
      secondaryGlow: '#475569',
      stoneMain: '#23262e',
      stoneDark: '#15171d',
      menaceLevel: 0,
    };
  }

  // Open / Cursed state: escalates from simple (W1-3 / Easy) -> menacing (Finals / Advanced)
  const realmThreat =
    topicId === 'cp1_variables'
      ? 1
      : topicId === 'cp1_conditionals'
        ? 2
        : topicId === 'cp1_loops'
          ? 3
          : topicId === 'cp1_functions'
            ? 4
            : 5; // Finals: Array Catacombs (most menacing)

  const tierThreat = tier === 'easy' ? 0 : tier === 'intermediate' ? 1 : 2;
  const menaceLevel = Math.min(5, Math.max(1, Math.round((realmThreat + tierThreat * 1.5) / 1.4)));

  if (tier === 'advanced' || realmThreat === 5) {
    // Menacing Dread / Boss Eclipse palette
    return {
      skyTop: '#24070e',
      skyBottom: '#0c050a',
      accentGlow: '#f43f5e', // Crimson dread glow
      secondaryGlow: '#a855f7',
      stoneMain: '#291520',
      stoneDark: '#12080e',
      menaceLevel: Math.max(4, menaceLevel),
    };
  }

  if (tier === 'intermediate' || realmThreat >= 3) {
    // Charged Storm / Arcane Mid-tier palette
    return {
      skyTop: '#1e1030',
      skyBottom: '#0b0a17',
      accentGlow: '#c084fc', // Charged violet
      secondaryGlow: '#f59e0b',
      stoneMain: '#2a1f3d',
      stoneDark: '#140f20',
      menaceLevel: Math.max(2, menaceLevel),
    };
  }

  // Simple / Approachable Entry-level palette (Week 1-3 / Easy)
  return {
    skyTop: '#12262e',
    skyBottom: '#0a161c',
    accentGlow: '#38bdf8', // Calm arcane cyan
    secondaryGlow: '#34d399',
    stoneMain: '#243840',
    stoneDark: '#132026',
    menaceLevel: 1,
  };
}

function RealmLandmarkSvg({
  topicId,
  tier,
  visualState,
}: {
  topicId: string;
  tier: GameDifficultyTier;
  visualState: VisualRealmState;
}) {
  const isSanctuary = visualState === 'sanctuary';
  const isPurified = visualState === 'purified' || isSanctuary;
  const isDestroyed = visualState === 'destroyed';
  const isCursed = visualState === 'cursed';
  const isLocked = visualState === 'locked';

  const {
    skyTop,
    skyBottom,
    accentGlow,
    secondaryGlow,
    stoneMain,
    stoneDark,
    menaceLevel,
  } = getAtmospherePalette(topicId, tier, visualState);

  const isMenacing = isCursed && menaceLevel >= 4;
  const isCharged = isCursed && menaceLevel >= 2 && menaceLevel < 4;

  return (
    <svg
      viewBox="0 0 320 176"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="h-full w-full"
    >
      <defs>
        <linearGradient id={`sky-${topicId}-${tier}-${visualState}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBottom} />
        </linearGradient>
        <radialGradient id={`glow-${topicId}-${tier}-${visualState}`} cx="50%" cy="54%" r="50%">
          <stop
            offset="0%"
            stopColor={accentGlow}
            stopOpacity={isLocked ? 0.14 : isDestroyed ? 0.18 : isSanctuary ? 0.48 : 0.36}
          />
          <stop offset="100%" stopColor={accentGlow} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sky Backdrop */}
      <rect width="320" height="176" fill={`url(#sky-${topicId}-${tier}-${visualState})`} />

      {/* Celestial Backdrop Element: Calm Moon (Simple) -> Blood Eclipse (Menacing) -> Golden Sunburst (Sanctuary) */}
      {isSanctuary && (
        <g>
          <circle cx="160" cy="48" r="34" fill="#fde047" opacity="0.22" className="realm-curse-glow" />
          <circle cx="160" cy="48" r="20" fill="#fef08a" opacity="0.55" />
          <polygon points="102,0 218,0 278,176 42,176" fill="#fde047" opacity="0.11" />
        </g>
      )}
      {isMenacing && (
        <g>
          {/* Dread Crimson Eclipse Moon */}
          <circle cx="160" cy="42" r="24" fill="#f43f5e" opacity="0.75" className="realm-curse-glow" />
          <circle cx="160" cy="42" r="19" fill="#18050a" />
          {/* Crackling Storm Lightning Bolts */}
          <polyline
            points="44,8 56,36 48,40 62,74"
            fill="none"
            stroke="#fda4af"
            strokeWidth="1.6"
            opacity="0.75"
            className="realm-curse-glow"
          />
          <polyline
            points="276,10 262,38 270,42 256,76"
            fill="none"
            stroke="#fda4af"
            strokeWidth="1.6"
            opacity="0.75"
            className="realm-curse-glow"
          />
        </g>
      )}
      {isCharged && (
        <g>
          <circle cx="256" cy="36" r="14" fill={accentGlow} opacity="0.28" />
          <polyline
            points="266,14 256,38 263,40 252,62"
            fill="none"
            stroke={secondaryGlow}
            strokeWidth="1.2"
            opacity="0.55"
            className="realm-curse-glow"
          />
        </g>
      )}
      {isCursed && menaceLevel === 1 && (
        /* Simple calm crescent moon for Week 1-3 / Easy */
        <g opacity="0.6">
          <circle cx="256" cy="36" r="12" fill="#bae6fd" />
          <circle cx="261" cy="33" r="11" fill={skyTop} />
        </g>
      )}

      {/* Ambient Aura */}
      <ellipse
        cx="160"
        cy="98"
        rx="128"
        ry="72"
        fill={`url(#glow-${topicId}-${tier}-${visualState})`}
        className={isCursed ? 'realm-curse-glow' : undefined}
      />

      {/* Horizon silhouette (jagged peaks when menacing, gentle hills when simple/purified) */}
      {isMenacing ? (
        <polygon
          points="0,176 0,136 34,114 68,140 108,118 160,138 214,112 258,136 292,108 320,132 320,176"
          fill={stoneDark}
        />
      ) : (
        <path
          d="M0 144 Q65 126 125 138 T245 132 T320 140 L320 176 L0 176 Z"
          fill={stoneDark}
          opacity="0.92"
        />
      )}

      {/* ── UNIQUE ARCHITECTURE PER REALM ── */}
      {topicId === 'cp1_variables' && (
        /* 1. SYNTAX VALLEY: Simple Twin Obelisks & Crystal (grows jagged horns/runes on Advanced) */
        <g>
          <polygon points="74,154 84,56 102,46 110,154" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          <polygon points="210,154 218,46 236,56 246,154" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          <rect x="91" y="72" width="4" height="36" rx="2" fill={accentGlow} opacity={isLocked ? 0.25 : 0.85} className={isCursed ? 'realm-curse-glow' : undefined} />
          <rect x="225" y="72" width="4" height="36" rx="2" fill={accentGlow} opacity={isLocked ? 0.25 : 0.85} className={isCursed ? 'realm-curse-glow' : undefined} />
          <path d="M52 152 Q160 128 268 152 L268 164 Q160 142 52 164 Z" fill={stoneMain} />
          <polygon
            points="160,54 176,84 160,114 144,84"
            fill={accentGlow}
            opacity={isLocked ? 0.25 : isDestroyed ? 0.35 : 0.88}
            className={isCursed ? 'realm-curse-glow' : undefined}
          />
          <polygon points="160,64 169,84 160,104 151,84" fill="#ffffff" opacity={isLocked || isDestroyed ? 0.1 : 0.35} />
        </g>
      )}

      {topicId === 'cp1_conditionals' && (
        /* 2. LOGIC GATE KEEP: Twin Watchtowers & Portcullis Arch */
        <g>
          <rect x="64" y="48" width="44" height="108" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          <rect x="58" y="40" width="12" height="12" fill={stoneMain} />
          <rect x="78" y="40" width="14" height="12" fill={stoneMain} />
          <rect x="100" y="40" width="12" height="12" fill={stoneMain} />
          <rect x="212" y="48" width="44" height="108" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          <rect x="208" y="40" width="12" height="12" fill={stoneMain} />
          <rect x="228" y="40" width="14" height="12" fill={stoneMain} />
          <rect x="250" y="40" width="12" height="12" fill={stoneMain} />
          <rect x="108" y="72" width="104" height="84" fill={stoneMain} />
          <path d="M132 156 L132 104 A28 28 0 0 1 188 104 L188 156 Z" fill={stoneDark} />
          <line x1="146" y1="82" x2="146" y2="156" stroke={accentGlow} strokeWidth="2" opacity={isLocked ? 0.2 : 0.7} />
          <line x1="160" y1="78" x2="160" y2="156" stroke={accentGlow} strokeWidth="2" opacity={isLocked ? 0.2 : 0.7} />
          <line x1="174" y1="82" x2="174" y2="156" stroke={accentGlow} strokeWidth="2" opacity={isLocked ? 0.2 : 0.7} />
          <line x1="132" y1="112" x2="188" y2="112" stroke={accentGlow} strokeWidth="2" opacity={isLocked ? 0.2 : 0.6} />
          <rect x="83" y="76" width="6" height="16" rx="3" fill={accentGlow} opacity={isLocked ? 0.2 : 0.9} className={isCursed ? 'realm-curse-glow' : undefined} />
          <rect x="231" y="76" width="6" height="16" rx="3" fill={accentGlow} opacity={isLocked ? 0.2 : 0.9} className={isCursed ? 'realm-curse-glow' : undefined} />
        </g>
      )}

      {topicId === 'cp1_loops' && (
        /* 3. LOOPING LABYRINTH: Concentric Stone Maze Arches */
        <g>
          <path d="M56 158 L56 96 A104 72 0 0 1 264 96 L264 158 Z" fill="none" stroke={stoneMain} strokeWidth="14" />
          <path d="M88 158 L88 104 A72 52 0 0 1 232 104 L232 158 Z" fill="none" stroke={stoneMain} strokeWidth="10" opacity="0.88" />
          <path d="M118 158 L118 112 A42 34 0 0 1 202 112 L202 158 Z" fill={stoneDark} stroke={accentGlow} strokeWidth="2" opacity={isLocked ? 0.35 : 0.85} />
          <circle cx="160" cy="108" r="18" fill="none" stroke={accentGlow} strokeWidth="2.5" strokeDasharray="6 4" opacity={isLocked ? 0.25 : 0.9} className={isCursed ? 'realm-curse-glow' : undefined} />
          <circle cx="160" cy="108" r="6" fill={accentGlow} opacity={isLocked ? 0.2 : 0.88} />
        </g>
      )}

      {topicId === 'cp1_functions' && (
        /* 4. FUNCTION FORGE: Volcanic Furnace Hall & Anvil */
        <g>
          <polygon points="78,158 92,46 228,46 242,158" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          <path d="M122 158 L122 102 A38 36 0 0 1 198 102 L198 158 Z" fill={stoneDark} />
          <ellipse cx="160" cy="134" rx="28" ry="14" fill={accentGlow} opacity={isLocked ? 0.15 : isDestroyed ? 0.25 : 0.8} className={isCursed ? 'realm-curse-glow' : undefined} />
          <path d="M138 144 L182 144 L176 152 L170 152 L174 162 L146 162 L150 152 L144 152 Z" fill="#1f2428" stroke={accentGlow} strokeWidth="1.2" opacity="0.95" />
          <rect x="98" y="86" width="12" height="28" fill={stoneDark} stroke={accentGlow} strokeWidth="1" opacity="0.65" />
          <rect x="210" y="86" width="12" height="28" fill={stoneDark} stroke={accentGlow} strokeWidth="1" opacity="0.65" />
        </g>
      )}

      {topicId === 'cp1_arrays' && (
        /* 5. ARRAY CATACOMBS (FINALS): Menacing Obsidian Horned Vault & Indexed Monoliths [0][1][2] */
        <g>
          {/* Jagged Obsidian Spires flanking the Catacombs */}
          <polygon points="34,158 46,32 58,158" fill={stoneDark} stroke={accentGlow} strokeWidth="1" opacity="0.85" />
          <polygon points="262,158 274,32 286,158" fill={stoneDark} stroke={accentGlow} strokeWidth="1" opacity="0.85" />
          {/* Horned Vault Crown */}
          <polygon points="44,64 56,38 96,52 160,34 224,52 264,38 276,64" fill={stoneMain} stroke={stoneDark} strokeWidth="2" />
          {[56, 122, 188, 254].map((x) => (
            <rect key={x} x={x} y="64" width="14" height="94" fill={stoneMain} stroke={stoneDark} strokeWidth="1.5" />
          ))}
          {[78, 144, 210].map((x, idx) => (
            <g key={x}>
              <path d={`M${x} 154 L${x} 94 A18 16 0 0 1 ${x + 36} 94 L${x + 36} 154 Z`} fill={stoneDark} />
              <polygon
                points={`${x + 18},88 ${x + 26},108 ${x + 18},128 ${x + 10},108`}
                fill={accentGlow}
                opacity={isLocked ? 0.2 : isDestroyed ? 0.3 : 0.85}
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
                opacity={isLocked ? 0.35 : 0.9}
              >
                [{idx}]
              </text>
            </g>
          ))}
        </g>
      )}

      {/* ── STATE LAYER A: CURSED ATMOSPHERE (Scales with Difficulty & Realm Menace) ── */}
      {isCursed && (
        <g className="realm-mist" opacity={isMenacing ? 0.85 : 0.6}>
          <ellipse cx="90" cy="150" rx="80" ry="18" fill={accentGlow} opacity={isMenacing ? 0.35 : 0.22} />
          <ellipse cx="224" cy="152" rx="88" ry="16" fill={secondaryGlow} opacity={isMenacing ? 0.32 : 0.18} />
          <circle cx="110" cy="76" r="2" fill={accentGlow} className="realm-firefly" />
          <circle cx="215" cy="84" r="1.8" fill={secondaryGlow} className="realm-firefly" style={{ animationDelay: '1.5s' }} />
          {isMenacing && (
            <>
              <circle cx="152" cy="64" r="2.2" fill="#fda4af" className="realm-firefly" style={{ animationDelay: '0.7s' }} />
              <circle cx="84" cy="112" r="2" fill="#f43f5e" className="realm-firefly" style={{ animationDelay: '2.1s' }} />
            </>
          )}
        </g>
      )}

      {/* ── STATE LAYER B: DESTROYED RUINS + OVERGROWN NATURE (Professor Closed) ── */}
      {isDestroyed && (
        <g>
          <path d="M126 42 L142 74 L132 102 L152 136" fill="none" stroke="#090a09" strokeWidth="3.5" />
          <path d="M196 52 L182 88 L194 114 L178 148" fill="none" stroke="#090a09" strokeWidth="3" />
          <path d="M84 96 L112 112 L100 132" fill="none" stroke="#090a09" strokeWidth="2.5" />
          <polygon points="96,158 112,146 124,158" fill="#2c312c" />
          <polygon points="188,160 204,148 218,160" fill="#252925" />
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
          <ellipse cx="132" cy="156" rx="28" ry="8" fill="#15803d" opacity="0.7" />
          <ellipse cx="204" cy="158" rx="34" ry="8" fill="#166534" opacity="0.75" />
        </g>
      )}

      {/* ── STATE LAYER C: PURIFIED / GOLDEN SANCTUARY NATURE (Finished / All 3 Tiers Mastered) ── */}
      {isPurified && (
        <g>
          <polygon points="118,0 202,0 250,176 70,176" fill="#fef08a" opacity={isSanctuary ? 0.14 : 0.08} />
          <g className="realm-vine">
            <path d="M54 20 Q72 62 60 110 Q78 136 66 164" fill="none" stroke="#4ade80" strokeWidth="3" />
            <ellipse cx="66" cy="56" rx="7.5" ry="3.8" fill="#86efac" transform="rotate(-20 66 56)" />
            <ellipse cx="58" cy="92" rx="7" ry="3.5" fill="#22c55e" transform="rotate(24 58 92)" />
            <circle cx="72" cy="78" r="3.2" fill="#fde047" />
            <circle cx="64" cy="126" r="3" fill="#f472b6" />
          </g>
          <g className="realm-vine" style={{ animationDelay: '1.2s' }}>
            <path d="M266 20 Q248 64 258 112 Q242 138 252 164" fill="none" stroke="#4ade80" strokeWidth="3" />
            <ellipse cx="252" cy="60" rx="7.5" ry="3.8" fill="#86efac" transform="rotate(22 252 60)" />
            <ellipse cx="262" cy="98" rx="7" ry="3.5" fill="#22c55e" transform="rotate(-22 262 98)" />
            <circle cx="248" cy="82" r="3.2" fill="#fde047" />
            <circle cx="255" cy="130" r="3" fill="#f472b6" />
          </g>
          <path d="M0 164 Q80 148 160 162 T320 158 L320 176 L0 176 Z" fill="#15803d" opacity="0.82" />
          <circle cx="116" cy="112" r="2.2" fill="#fef08a" className="realm-firefly" />
          <circle cx="176" cy="90" r="2.2" fill="#bbf7d0" className="realm-firefly" style={{ animationDelay: '1.2s' }} />
          <circle cx="212" cy="118" r="2.4" fill="#fde047" className="realm-firefly" style={{ animationDelay: '2.3s' }} />
          {isSanctuary && (
            /* Extra radiant golden blooms & sparkles when ALL 3 difficulties are mastered */
            <g>
              <circle cx="136" cy="156" r="3.5" fill="#fde047" />
              <circle cx="160" cy="152" r="4" fill="#f472b6" />
              <circle cx="186" cy="156" r="3.5" fill="#fef08a" />
              <circle cx="94" cy="76" r="2.5" fill="#fde047" className="realm-firefly" style={{ animationDelay: '0.5s' }} />
              <circle cx="228" cy="72" r="2.5" fill="#fde047" className="realm-firefly" style={{ animationDelay: '1.9s' }} />
            </g>
          )}
        </g>
      )}

      {/* ── STATE LAYER D: IRON CHAINS (Future Syllabus Week or Professor Locked) ── */}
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
  completedTiersCount = 0,
  allTiersCompleted = false,
  onOpenStudyScroll,
  studyMaterialCount = 0,
  unreadStudyCount = 0,
  footerRule = null,
  worldModeOverride = 'auto',
}: RealmCardProps) {
  const isMysteryMode = worldModeOverride === 'mystery';
  const isCursedReplayMode = worldModeOverride === 'cursed' && !isLocked;
  const isPurifiedMode = worldModeOverride === 'purified' && !isLocked;
  const effectiveLocked = isMysteryMode || isLocked;

  const isCompleted = !effectiveLocked && Boolean(savedProgress?.completed);
  const isDestroyed = !isMysteryMode && isLocked && accessMode === 'closed';
  const visualState: VisualRealmState = isMysteryMode
    ? 'mystery'
    : isDestroyed
      ? 'destroyed'
      : isLocked
        ? 'locked'
        : isCursedReplayMode
          ? 'cursed'
          : isPurifiedMode
            ? allTiersCompleted
              ? 'sanctuary'
              : 'purified'
            : allTiersCompleted
              ? 'sanctuary'
              : isCompleted
                ? 'purified'
                : 'cursed';

  const incantation =
    REALM_INCANTATION_SYMBOLS[scenario.topicId] || REALM_INCANTATION_SYMBOLS.cp1_variables;

  const bestScore = savedProgress?.bestScore;
  const xp = savedProgress?.xp;
  const stars = savedProgress?.stars || 0;
  const relicUnlocked = !effectiveLocked && savedProgress?.relicUnlocked;
  const isMenacingOpen =
    visualState === 'cursed' &&
    (isCursedReplayMode || scenario.difficultyTier === 'advanced' || scenario.topicId === 'cp1_arrays');

  const cardBorder =
    visualState === 'mystery'
      ? 'border-purple-500/80 bg-gradient-to-b from-[#160a24] via-[#0c0615] to-[#06030a] shadow-[0_6px_0_#040108,0_0_24px_-6px_rgba(168,85,247,0.48)]'
      : visualState === 'sanctuary'
      ? 'border-amber-400 bg-gradient-to-b from-[#133326] via-[#0c2419] to-[#08170f] hover:border-yellow-300 shadow-[0_6px_0_#04100a,0_0_24px_-4px_rgba(250,204,21,0.38)]'
      : visualState === 'purified'
        ? 'border-emerald-500/80 bg-gradient-to-b from-[#0d2419] to-[#07130d] hover:border-emerald-300 shadow-[0_6px_0_#050806]'
        : visualState === 'destroyed'
          ? 'border-stone-700 bg-gradient-to-b from-[#171b17] to-[#0d100d] shadow-[0_6px_0_#050806]'
          : visualState === 'locked'
            ? 'border-slate-700/80 bg-gradient-to-b from-[#14161c] to-[#0a0b0f] shadow-[0_6px_0_#050806]'
            : isMenacingOpen
              ? 'border-rose-600/80 bg-gradient-to-b from-[#230b14] to-[#0e060b] hover:border-rose-400 shadow-[0_6px_0_#090205,0_0_22px_-6px_rgba(244,63,94,0.38)]'
              : scenario.difficultyTier === 'intermediate'
                ? 'border-purple-500/70 bg-gradient-to-b from-[#181024] to-[#0b0a12] hover:border-purple-300 shadow-[0_6px_0_#050806]'
                : 'border-sky-600/60 bg-gradient-to-b from-[#102129] to-[#081217] hover:border-sky-400 shadow-[0_6px_0_#050806]';

  return (
    <div
      className={`group relative flex h-[540px] flex-col overflow-hidden border-2 text-left transition-all duration-200 ${cardBorder} ${
        !effectiveLocked ? 'hover:-translate-y-0.5' : ''
      }`}
    >
      {/* ── REALM ILLUSTRATION STAGE ── */}
      <div className="relative h-36 w-full shrink-0 overflow-hidden border-b-2 border-black/60">
        {visualState === 'mystery' || hasCustomRealmThumbnail(scenario.topicId) ? (
          <AnimatedRealmThumbnail
            topicId={scenario.topicId}
            tier={scenario.difficultyTier}
            visualState={visualState}
            alt={`${scenario.realmName} (${visualState === 'mystery' ? '??? Sealed' : scenario.difficultyTier})`}
          />
        ) : (
          <RealmLandmarkSvg
            topicId={scenario.topicId}
            tier={scenario.difficultyTier}
            visualState={visualState}
          />
        )}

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
          {visualState === 'sanctuary' && (
            <span className="inline-flex items-center gap-1 border border-amber-300 bg-amber-950/95 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-amber-200">
              <Crown size={11} className="text-yellow-300" /> ALL 3 MASTERED
            </span>
          )}
          {visualState === 'purified' && (
            <span className="inline-flex items-center gap-1 border border-emerald-400/70 bg-emerald-950/90 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-emerald-200">
              <Sprout size={11} /> PURIFIED ({completedTiersCount}/3)
            </span>
          )}
          {visualState === 'mystery' && (
            <span className="inline-flex items-center gap-1 border border-purple-400/85 bg-purple-950/95 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-purple-200 shadow-[0_0_10px_rgba(168,85,247,0.45)]">
              <Lock size={10} className="text-fuchsia-300" /> ??? · SEALED
            </span>
          )}
          {visualState === 'cursed' && (
            <span
              className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[8px] font-black uppercase tracking-wider ${
                isMenacingOpen
                  ? 'border-rose-400/80 bg-rose-950/90 text-rose-200'
                  : scenario.difficultyTier === 'intermediate'
                    ? 'border-purple-400/70 bg-purple-950/90 text-purple-200'
                    : 'border-sky-400/70 bg-sky-950/90 text-sky-200'
              }`}
            >
              {isMenacingOpen ? <Skull size={11} /> : scenario.difficultyTier === 'intermediate' ? <Zap size={11} /> : <Flame size={11} />}
              {isCursedReplayMode
                ? 'CURSED REPLAY'
                : isMenacingOpen
                  ? 'MENACING'
                  : scenario.difficultyTier === 'intermediate'
                    ? 'CURSED · MID'
                    : 'OPEN · ENTRY'}
            </span>
          )}
          {visualState === 'mystery' && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-purple-950/20">
            <div className="border-y border-purple-400/80 bg-[#0d0518]/90 px-4 py-1.5 text-center shadow-[0_0_20px_rgba(168,85,247,0.5)]">
              <div className="flex items-center justify-center gap-1.5 text-purple-200">
                <Lock size={11} className="text-fuchsia-300" />
                <span
                  className="text-[9.5px] font-black uppercase tracking-[0.22em]"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  ??? · SEALED
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[8px] font-bold uppercase tracking-widest text-purple-300/85">
                {incantation.sealTitle} · INCANTATION ACTIVE
              </p>
            </div>
          </div>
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

        {visualState === 'mystery' && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-purple-950/20">
            <div className="border-y border-purple-400/80 bg-[#0d0518]/90 px-4 py-1.5 text-center shadow-[0_0_20px_rgba(168,85,247,0.5)]">
              <div className="flex items-center justify-center gap-1.5 text-purple-200">
                <Lock size={11} className="text-fuchsia-300" />
                <span
                  className="text-[9.5px] font-black uppercase tracking-[0.22em]"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  ??? · SEALED
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[8px] font-bold uppercase tracking-widest text-purple-300/85">
                {incantation.sealTitle} · INCANTATION ACTIVE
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

      {/* ── CARD BODY (FITS ONE SCREEN CLEANLY — ZERO OVERLAP, ZERO SHIFTING) ── */}
      <div className="flex flex-1 flex-col justify-between px-3.5 py-3">
        <div>
          <div className="flex h-5 items-center justify-between gap-1.5 overflow-hidden">
            <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
              <span
                className={`shrink-0 border px-1.5 py-0.5 text-[7.5px] font-bold uppercase whitespace-nowrap ${
                  visualState === 'mystery'
                    ? 'border-purple-500/80 bg-purple-950/80 text-purple-200'
                    : visualState === 'sanctuary'
                    ? 'border-amber-400/80 bg-amber-950/70 text-amber-200'
                    : visualState === 'purified'
                      ? 'border-emerald-600/70 bg-emerald-950/70 text-emerald-300'
                      : isMenacingOpen
                        ? 'border-rose-600/80 bg-rose-950/70 text-rose-200'
                        : visualState === 'cursed'
                          ? 'border-purple-600/70 bg-purple-950/70 text-purple-200'
                          : 'border-stone-700 bg-stone-900 text-stone-400'
                }`}
              >
                {visualState === 'mystery' ? incantation.sealTitle : scenario.conceptBadge}
              </span>
              <span className="truncate text-[9.5px] font-mono text-stone-400">
                {visualState === 'mystery' ? '??? · Sealed Beyond' : scenario.mechanicLabel}
              </span>
            </div>

            {/* 3-Tier Completion Pips */}
            {!effectiveLocked && (
              <div className="flex shrink-0 items-center gap-1" title={`${completedTiersCount} of 3 difficulty tiers completed`}>
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={`h-2 w-2 rounded-full border ${
                      step <= completedTiersCount
                        ? visualState === 'sanctuary'
                          ? 'border-yellow-200 bg-yellow-300'
                          : 'border-emerald-300 bg-emerald-400'
                        : 'border-stone-600 bg-stone-800'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <h3
            title={scenario.realmName}
            className={`mt-1.5 truncate text-[15px] font-black leading-5 transition ${
              visualState === 'mystery'
                ? 'text-purple-200'
                : isLocked
                ? 'text-stone-300'
                : visualState === 'sanctuary'
                  ? 'text-amber-200 group-hover:text-yellow-100'
                  : visualState === 'purified'
                    ? 'text-emerald-200 group-hover:text-emerald-100'
                    : isMenacingOpen
                      ? 'text-rose-100 group-hover:text-amber-200'
                      : 'text-sky-100 group-hover:text-amber-200'
            }`}
          >
            {scenario.realmName}
          </h3>
          <p
            title={scenario.title}
            className={`mt-0.5 truncate text-[11px] font-semibold leading-4 ${
              visualState === 'mystery' ? 'text-purple-300/75 font-mono' : 'text-amber-300/85'
            }`}
          >
            {visualState === 'mystery' ? '??? · Something Stirs Behind the Seal' : scenario.title}
          </p>

          <p
            title={scenario.introStory}
            className={`mt-2 h-[74px] overflow-hidden text-[11px] leading-[18px] ${
              visualState === 'mystery'
                ? 'text-purple-200/70 italic'
                : isLocked
                  ? 'text-stone-400'
                  : 'text-stone-300/90'
            }`}
          >
            {visualState === 'mystery'
              ? `Bound in hollow stillness by ancient ${scenario.conceptBadge.toLowerCase()} chains (${incantation.glyphs.join(' · ')}). Complete every realm to awaken what waits beyond the blank expanse.`
              : scenario.introStory}
          </p>

          {visualState === 'mystery' ? (
            <div className="mt-2.5 flex h-9 items-center gap-2 overflow-hidden border border-purple-500/70 bg-purple-950/55 px-2.5 font-mono text-[9.5px] font-bold leading-tight text-purple-200">
              <Lock size={13} className="shrink-0 text-fuchsia-300" />
              <span className="truncate">
                RUNES: {incantation.glyphs.join('  ·  ')}
              </span>
            </div>
          ) : isLocked ? (
            <div
              className={`mt-2.5 flex h-9 items-center gap-2 overflow-hidden border px-2.5 text-[10px] leading-tight ${
                visualState === 'destroyed'
                  ? 'border-emerald-900/70 bg-emerald-950/25 text-emerald-200/80'
                  : 'border-slate-700/80 bg-slate-900/50 text-slate-300'
              }`}
            >
              {visualState === 'destroyed' ? (
                <Sprout size={13} className="shrink-0 text-emerald-400" />
              ) : (
                <Lock size={13} className="shrink-0 text-amber-400" />
              )}
              <span className="line-clamp-2">{lockReason || 'This realm is currently closed.'}</span>
            </div>
          ) : (
            <div
              className={`mt-2.5 flex h-9 items-center gap-2 overflow-hidden border px-2.5 text-[9.5px] font-bold leading-tight ${
                visualState === 'sanctuary'
                  ? 'border-amber-400/80 bg-amber-950/60 text-amber-200'
                  : visualState === 'purified'
                    ? 'border-emerald-600/70 bg-emerald-950/60 text-emerald-200'
                    : isMenacingOpen
                      ? 'border-rose-500/80 bg-rose-950/60 text-rose-200'
                      : studentDifficulty === 'moderate'
                        ? 'border-purple-500/70 bg-purple-950/60 text-purple-200'
                        : 'border-sky-600/70 bg-sky-950/60 text-sky-200'
              }`}
            >
              {visualState === 'sanctuary' ? (
                <Crown size={13} className="text-yellow-300 shrink-0" />
              ) : visualState === 'purified' ? (
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
              ) : (
                <ShieldAlert size={13} className={isMenacingOpen ? 'text-rose-400 shrink-0' : 'text-amber-400 shrink-0'} />
              )}
              <span className="truncate">
                {visualState === 'sanctuary'
                  ? 'GOLDEN SANCTUARY · All 3 Difficulties Mastered!'
                  : visualState === 'purified'
                    ? `TIER PURIFIED · ${completedTiersCount}/3 Difficulties Completed`
                    : scenario.topicId === 'cp1_variables'
                      ? studentDifficulty === 'struggling'
                        ? 'ENTRY TRIAL · Slime Forest (10 Encounters)'
                        : studentDifficulty === 'moderate'
                          ? 'STORM TRIAL · Horned River Troll (15 Encounters)'
                          : 'BOSS GAUNTLET · Mist-Wraith Stalker (20 Encounters)'
                      : studentDifficulty === 'struggling'
                        ? 'ENTRY TRIAL · Foundational (5 Encounters)'
                        : studentDifficulty === 'moderate'
                          ? 'STORM TRIAL · Intermediate (8 Encounters)'
                          : 'BOSS GAUNTLET · Advanced (10 Encounters)'}
              </span>
            </div>
          )}
        </div>

        {/* ── FOOTER: STATS + RELIC SLOT + ACTION + RULE (FIXED HEIGHT, CLEAN SPACING) ── */}
        <div className="mt-2.5 shrink-0 border-t border-stone-800/80 pt-2.5">
          {!effectiveLocked && savedProgress && typeof bestScore === 'number' ? (
            <div className="mb-2 flex h-4 items-center justify-between text-[10px] font-mono">
              <div className="flex items-center gap-1.5 text-lime-300 font-black">
                <Trophy size={12} />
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
            <div className="mb-2 flex h-4 items-center truncate text-[10px] font-mono text-stone-500">
              {visualState === 'mystery'
                ? 'SEALED BY INCANTATION · AWAITING ALL REALMS'
                : visualState === 'destroyed'
                  ? 'CLOSED BY PROFESSOR · NATURE RECLAIMED'
                  : visualState === 'locked'
                    ? `LOCKED UNTIL SYLLABUS WEEK ${opensWeek ?? '—'}`
                    : isMenacingOpen
                      ? 'DREAD TRIAL · CONQUER TO PURIFY'
                      : 'UNCONQUERED REALM · BREAK THE CURSE'}
            </div>
          )}

          {/* Fixed-height Relic Slot (always present so cards never stretch or shrink) */}
          {visualState === 'mystery' ? (
            <div className="mb-2.5 flex h-7 items-center gap-2 overflow-hidden rounded border border-purple-700/60 bg-purple-950/35 px-2 text-[9px] text-purple-300/85 font-mono">
              <Lock size={10} className="shrink-0 text-fuchsia-300" />
              <span className="truncate font-bold">??? · Sealed Beyond the Abyss</span>
            </div>
          ) : relicUnlocked && scenario.relicReward ? (
            <div className="mb-2.5 flex h-7 items-center gap-2 overflow-hidden rounded border border-amber-800/50 bg-amber-950/35 px-2 text-[9px] text-amber-200">
              <span className="shrink-0">{scenario.relicReward.icon}</span>
              <span className="truncate font-bold">{scenario.relicReward.name}</span>
            </div>
          ) : (
            <div className="mb-2.5 flex h-7 items-center gap-2 overflow-hidden rounded border border-stone-800/70 bg-black/25 px-2 text-[9px] text-stone-500">
              <Lock size={10} className="shrink-0 text-stone-500" />
              <span className="truncate font-medium">
                {scenario.relicReward
                  ? `Relic: ${scenario.relicReward.name}`
                  : 'Relic sealed in this realm'}
              </span>
            </div>
          )}

          {visualState === 'mystery' ? (
            <button
              type="button"
              disabled
              className="flex h-10 w-full cursor-not-allowed items-center justify-center gap-2 border-2 border-purple-700/80 bg-purple-950/70 text-xs font-black uppercase tracking-wider text-purple-300/90"
            >
              <Lock size={14} className="text-fuchsia-300" />
              <span>??? · INCANTATION LOCKED</span>
            </button>
          ) : isLocked ? (
            <button
              type="button"
              disabled
              className="flex h-10 w-full cursor-not-allowed items-center justify-center gap-2 border-2 border-stone-700 bg-stone-900 text-xs font-black uppercase text-stone-500"
            >
              <Lock size={14} />
              <span>{visualState === 'destroyed' ? 'REALM CLOSED' : 'REALM LOCKED'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelect(scenario.id)}
              className={`flex h-10 w-full items-center justify-center gap-2 border-2 text-xs font-black uppercase transition ${
                isCursedReplayMode
                  ? 'border-rose-400 bg-rose-600 text-white hover:bg-rose-500 shadow-[0_3px_0_#881337]'
                  : visualState === 'sanctuary'
                    ? 'border-yellow-300 bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 hover:brightness-110 shadow-[0_3px_0_#92400e]'
                    : visualState === 'purified'
                      ? 'border-emerald-400 bg-emerald-500 text-emerald-950 hover:bg-emerald-400 shadow-[0_3px_0_#065f46]'
                      : isMenacingOpen
                        ? 'border-rose-400 bg-rose-600 text-white hover:bg-rose-500 shadow-[0_3px_0_#881337]'
                        : 'border-amber-400 bg-amber-500 text-amber-950 hover:bg-amber-400 shadow-[0_3px_0_#92400e]'
              }`}
            >
              <Gamepad2 size={15} />
              <span>
                {isCursedReplayMode
                  ? 'REPLAY CURSED REALM'
                  : visualState === 'sanctuary'
                    ? 'REVISIT SANCTUARY'
                    : visualState === 'purified'
                      ? 'REVISIT REALM'
                      : isMenacingOpen
                        ? 'CHALLENGE BOSS REALM'
                        : 'ENTER & PURIFY'}
              </span>
              <ArrowRight size={14} />
            </button>
          )}

          {/* Subtle Rule / Status Line Inside the Card Bottom */}
          <p
            title={footerRule || undefined}
            className="mt-2 h-4 truncate text-[9.5px] leading-4 text-stone-400/90"
          >
            {footerRule || '\u00A0'}
          </p>
        </div>
      </div>
    </div>
  );
}
