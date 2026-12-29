'use client';

import React, { useEffect, useRef } from 'react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import { APOTHECARY_TIERS, type ApothecaryEncounter } from '@/lib/game-engine/array-apothecary-bank';
import { RealmAspectStageShell } from '@/components/game/RealmUiStandard';

export type ApothecaryStageOutcome = 'idle' | 'sweeping' | 'correct' | 'wrong';

type NoteSpriteKind = 'eighth' | 'beamed' | 'clef' | 'star';
type SteamSpriteKind = 'steamCloud' | 'steamIvory' | 'mistCyan' | 'mistGold';
type CandleSpriteKind = 'candleTall' | 'candlePair' | 'candleHalo';
type VfxSpriteKind = 'valve' | SteamSpriteKind | 'glint' | 'orb' | 'ember' | 'wisp' | CandleSpriteKind;

interface SteamSpritePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: SteamSpriteKind;
  size: number;
  scale: number;
  alpha: number;
  rot: number;
  vRot: number;
}

interface WindowSkyItem {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
}

interface FloatingNote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: NoteSpriteKind;
  alpha: number;
  size: number;
  scale: number;
  rot: number;
  vRot: number;
}

interface StaffNote {
  x: number;
  pitchFrac: number; // 0 (bottom line) .. 1 (top line)
  kind: NoteSpriteKind;
  age: number;
  isPlayerNote: boolean;
}

interface ChimeRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
}

interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface BrazierSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

interface GlassShard {
  originX: number;
  originY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  w: number;
  h: number;
  isLiquid: boolean;
  color: string;
}

interface ShatterState {
  index: number;
  elapsed: number; // 0..0.48 shatter outward, 0.48..1.25 magical rewind re-assembly
  shards: GlassShard[];
  restoreChimeFired: boolean;
}

interface ArrayApothecaryStageProps {
  tier: GameDifficultyTier;
  isPurified: boolean;
  encounter: ApothecaryEncounter;
  bpm: number;
  beatPhaseRef: React.MutableRefObject<number>;
  beatCountRef: React.MutableRefObject<number>;
  activeSweepIndex: number | null;
  selectedVialIndex: number | null;
  sequenceProgress: number[];
  outcome: ApothecaryStageOutcome;
  shatterEvent: { index: number; id: number } | null;
  beatCallout: { text: string; color: string; id: number } | null;
  harmonyStreak: number;
  interactive: boolean;
  onTapVial: (index: number) => void;
  onGlideVial?: (index: number) => void;
  onGlassRestore?: () => void;
}

const STAGE_W = 1820;
const STAGE_H = 560;

// Vibrant elixir palettes per tube index [0..4]
const VIAL_PALETTES = [
  { fill: '#10b981', glow: '#34d399', top: '#a7f3d0', dark: '#065f46' }, // [0] Emerald
  { fill: '#38bdf8', glow: '#7dd3fc', top: '#e0f2fe', dark: '#0c4a6e' }, // [1] Sapphire
  { fill: '#f59e0b', glow: '#fcd34d', top: '#fef3c7', dark: '#78350f' }, // [2] Amber
  { fill: '#f43f5e', glow: '#fda4af', top: '#ffe4e6', dark: '#881337' }, // [3] Ruby
  { fill: '#a855f7', glow: '#d8b4fe', top: '#f3e8ff', dark: '#581c87' }, // [4] Amethyst
];

// Console layout anchored cleanly onto the central stone dais of the 1820x560 stage
const CONSOLE_W = 540;
const CONSOLE_H = 252;
const CONSOLE_X = (STAGE_W - CONSOLE_W) / 2;
const CONSOLE_Y = 274;

// Pixel-exact measured centers of the 5 brass rings, 5 golden plates & pressure gauge on organ-console.png (751x351)
const SOCKET_X_FRACS = [0.2304, 0.3722, 0.508, 0.6478, 0.7883];
const PLATE_CENTER_Y = CONSOLE_Y + CONSOLE_H * 0.4046;
const TUBE_BASE_Y = CONSOLE_Y + CONSOLE_H * 0.299;
const TUBE_W = 60;
const TUBE_H = 202;

const GAUGE_CX = CONSOLE_X + CONSOLE_W * 0.9447;
const GAUGE_CY = CONSOLE_Y + CONSOLE_H * 0.1396;
const GAUGE_R = CONSOLE_W * 0.036;

const VALVE_CX = CONSOLE_X + CONSOLE_W * 0.026;
const VALVE_CY = CONSOLE_Y + CONSOLE_H * 0.5256;
const VALVE_SIZE = CONSOLE_W * 0.0535;

type StageThemeKey = 'dusk' | 'dread' | 'blight' | 'eden';

function getStageThemeKey(tier: GameDifficultyTier, isPurified: boolean): StageThemeKey {
  if (isPurified) return 'eden';
  if (tier === 'intermediate') return 'dread';
  if (tier === 'advanced') return 'blight';
  return 'dusk';
}

interface FloatingCandlePlacement {
  x: number;
  y: number;
  h: number;
  kind: CandleSpriteKind;
  phase: number;
  flameOffsetFrac: number;
  glowRadius: number;
  swayAmp: number;
}

interface GrimoirePlacement {
  x: number;
  y: number;
  w: number;
  shadowY: number;
}

// Per-difficulty Levitating Musical Grimoire placement matched to each conservatory's dais & props
const GRIMOIRE_LAYOUTS: Record<StageThemeKey, GrimoirePlacement> = {
  // Easy (Dusk): beside the organ's right brass elbow over the twilight stone floor
  dusk: { x: 1208, y: 398, w: 84, shadowY: 464 },
  // Intermediate (Dread): elevated slightly to clear the glowing volcanic lava cracks on the dais
  dread: { x: 1216, y: 374, w: 86, shadowY: 458 },
  // Advanced (Blight): hovering in the right arcane mist bay clear of the pillar thorns & crystals
  blight: { x: 1204, y: 382, w: 88, shadowY: 462 },
  // Purified (Eden): framed gracefully in the sunbeam bay right of the organ on white marble
  eden: { x: 1218, y: 390, w: 86, shadowY: 464 },
};

// Symmetrical Ornate Golden Fire Braziers (left & right flanks across all 4 Conservatory stages!)
const BRAZIER_SPOTS = [
  { x: 172, botY: 550, w: 126, h: 189, frameOffset: 0 },
  { x: 1648, botY: 550, w: 126, h: 189, frameOffset: 3 },
];
const BRAZIER_BOT_FRAC = 388 / 396;
const BRAZIER_FRAME_COUNT = 6;

// Wall torch light bloom anchors across the conservatory arches (left & right flanks)
const TORCH_SPOTS = [
  { x: 95, y: 245 },
  { x: 256, y: 250 },
  { x: 500, y: 225 },
  { x: 1320, y: 225 },
  { x: 1565, y: 250 },
  { x: 1725, y: 245 },
];

// Enchanted side-shelf glint landmarks (left hanging tuning forks + right brass armillary sphere)
const SHELF_GLINTS = [
  { x: 546, y: 274, phase: 0 },
  { x: 564, y: 294, phase: 1.6 },
  { x: 1255, y: 268, phase: 0.8 },
  { x: 1295, y: 215, phase: 2.3 },
];

// Per-difficulty asymmetric Floating Enchanted Candles matched to each stage's actual alcoves, vaults & bays
const CANDLE_LAYOUTS: Record<StageThemeKey, FloatingCandlePlacement[]> = {
  // Easy (Dusk): nestled inside the far pointed stone alcoves, vaulted ceiling bays & window spandrels
  dusk: [
    { x: 158, y: 304, h: 50, kind: 'candleTall', phase: 0.3, flameOffsetFrac: -0.32, glowRadius: 56, swayAmp: 0.025 },
    { x: 338, y: 162, h: 50, kind: 'candlePair', phase: 1.7, flameOffsetFrac: -0.26, glowRadius: 62, swayAmp: 0.032 },
    { x: 604, y: 406, h: 50, kind: 'candleHalo', phase: 2.9, flameOffsetFrac: -0.25, glowRadius: 60, swayAmp: 0.028 },
    { x: 658, y: 186, h: 40, kind: 'candleHalo', phase: 4.1, flameOffsetFrac: -0.24, glowRadius: 48, swayAmp: 0.038 },
    { x: 1168, y: 158, h: 46, kind: 'candleTall', phase: 0.9, flameOffsetFrac: -0.3, glowRadius: 52, swayAmp: 0.034 },
    { x: 1484, y: 188, h: 48, kind: 'candlePair', phase: 2.4, flameOffsetFrac: -0.26, glowRadius: 60, swayAmp: 0.03 },
    { x: 1656, y: 282, h: 48, kind: 'candleTall', phase: 3.6, flameOffsetFrac: -0.32, glowRadius: 54, swayAmp: 0.026 },
  ],
  // Intermediate (Dread): hovering inside the open dark vaulted bays, clear of torches, obsidian spikes & lava cracks
  dread: [
    { x: 168, y: 176, h: 48, kind: 'candleTall', phase: 0.5, flameOffsetFrac: -0.32, glowRadius: 58, swayAmp: 0.03 },
    { x: 416, y: 120, h: 48, kind: 'candlePair', phase: 1.9, flameOffsetFrac: -0.26, glowRadius: 60, swayAmp: 0.034 },
    { x: 598, y: 368, h: 48, kind: 'candleHalo', phase: 3.1, flameOffsetFrac: -0.25, glowRadius: 58, swayAmp: 0.028 },
    { x: 656, y: 146, h: 42, kind: 'candleTall', phase: 4.4, flameOffsetFrac: -0.3, glowRadius: 50, swayAmp: 0.036 },
    { x: 1152, y: 174, h: 44, kind: 'candleHalo', phase: 1.1, flameOffsetFrac: -0.24, glowRadius: 52, swayAmp: 0.032 },
    { x: 1408, y: 124, h: 48, kind: 'candlePair', phase: 2.7, flameOffsetFrac: -0.26, glowRadius: 60, swayAmp: 0.032 },
    { x: 1660, y: 196, h: 46, kind: 'candleTall', phase: 3.9, flameOffsetFrac: -0.32, glowRadius: 56, swayAmp: 0.028 },
  ],
  // Advanced (Blight): floating in the misty corridors above the violet crystal clusters & upper vaulted arches
  blight: [
    { x: 192, y: 132, h: 46, kind: 'candlePair', phase: 0.7, flameOffsetFrac: -0.26, glowRadius: 58, swayAmp: 0.032 },
    { x: 332, y: 248, h: 50, kind: 'candleTall', phase: 2.1, flameOffsetFrac: -0.32, glowRadius: 60, swayAmp: 0.028 },
    { x: 602, y: 392, h: 50, kind: 'candleHalo', phase: 3.3, flameOffsetFrac: -0.25, glowRadius: 62, swayAmp: 0.03 },
    { x: 668, y: 172, h: 42, kind: 'candleTall', phase: 4.6, flameOffsetFrac: -0.3, glowRadius: 50, swayAmp: 0.036 },
    { x: 1158, y: 148, h: 42, kind: 'candleHalo', phase: 1.3, flameOffsetFrac: -0.24, glowRadius: 50, swayAmp: 0.035 },
    { x: 1488, y: 236, h: 50, kind: 'candleTall', phase: 2.8, flameOffsetFrac: -0.32, glowRadius: 60, swayAmp: 0.028 },
    { x: 1648, y: 138, h: 46, kind: 'candlePair', phase: 4.0, flameOffsetFrac: -0.26, glowRadius: 58, swayAmp: 0.03 },
  ],
  // Purified (Eden): lifted cleanly into the sunlit side vaults & rune spandrels, well above flasks, armillary & braziers
  eden: [
    { x: 196, y: 108, h: 44, kind: 'candleTall', phase: 0.4, flameOffsetFrac: -0.32, glowRadius: 52, swayAmp: 0.026 },
    { x: 350, y: 186, h: 48, kind: 'candlePair', phase: 1.8, flameOffsetFrac: -0.26, glowRadius: 58, swayAmp: 0.03 },
    { x: 598, y: 388, h: 48, kind: 'candleHalo', phase: 3.0, flameOffsetFrac: -0.25, glowRadius: 56, swayAmp: 0.026 },
    { x: 654, y: 164, h: 38, kind: 'candleHalo', phase: 4.2, flameOffsetFrac: -0.24, glowRadius: 46, swayAmp: 0.034 },
    { x: 1170, y: 168, h: 42, kind: 'candleTall', phase: 1.0, flameOffsetFrac: -0.3, glowRadius: 48, swayAmp: 0.03 },
    { x: 1476, y: 172, h: 48, kind: 'candlePair', phase: 2.5, flameOffsetFrac: -0.26, glowRadius: 58, swayAmp: 0.028 },
    { x: 1612, y: 112, h: 44, kind: 'candleTall', phase: 3.7, flameOffsetFrac: -0.32, glowRadius: 52, swayAmp: 0.025 },
  ],
};

// Stained-glass equalizer bars inside the gothic arched window
const EQ_COUNT = 14;

export function ArrayApothecaryStage({
  tier,
  isPurified,
  encounter,
  bpm,
  beatPhaseRef,
  beatCountRef,
  activeSweepIndex,
  selectedVialIndex,
  sequenceProgress,
  outcome,
  shatterEvent,
  beatCallout,
  harmonyStreak,
  interactive,
  onTapVial,
  onGlideVial,
  onGlassRestore,
}: ArrayApothecaryStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tierCfg = APOTHECARY_TIERS[tier];

  // Loaded sprite refs
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const consoleImgRef = useRef<HTMLImageElement | null>(null);
  const cylinderImgRef = useRef<HTMLImageElement | null>(null);
  const grimoireImgRef = useRef<HTMLImageElement | null>(null);
  const grimoirePulseRef = useRef(0);
  const grimoireJellyYRef = useRef(1);
  const grimoireJellyVelRef = useRef(0);
  const candleJellyYRef = useRef(1);
  const candleJellyVelRef = useRef(0);
  const brazierFramesRef = useRef<(HTMLImageElement | null)[]>(Array(BRAZIER_FRAME_COUNT).fill(null));
  const brazierJellyYRef = useRef(1);
  const brazierJellyVelRef = useRef(0);
  const noteSpritesRef = useRef<Record<NoteSpriteKind, HTMLImageElement | null>>({
    eighth: null,
    beamed: null,
    clef: null,
    star: null,
  });
  const vfxSpritesRef = useRef<Record<VfxSpriteKind, HTMLImageElement | null>>({
    valve: null,
    steamCloud: null,
    steamIvory: null,
    mistCyan: null,
    mistGold: null,
    glint: null,
    orb: null,
    ember: null,
    wisp: null,
    candleTall: null,
    candlePair: null,
    candleHalo: null,
  });

  // Smooth spring-physics jelly state per vial [0..4] + whole-organ console bop
  const hoverVialRef = useRef<number | null>(null);
  const hoverGlowRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const jellyScaleYRef = useRef<number[]>([1, 1, 1, 1, 1]);
  const jellyVelYRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const liquidTiltRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const vialSplashRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const displayHeightsRef = useRef<number[]>([0.4, 0.5, 0.6, 0.45, 0.7]);

  // Whole-organ beat bop, ticking gauge needle & spinning left brass valve wheel
  const consoleBopYRef = useRef(1);
  const consoleBopVelRef = useRef(0);
  const gaugeAngleRef = useRef(-0.65);
  const valveAngleRef = useRef(0);
  const valveVelRef = useRef(0);
  const blightFlashRef = useRef(0);
  const lastProcessedBeatRef = useRef(-1);

  // Stained-glass equalizer bars (smooth spring heights)
  const eqHeightsRef = useRef<number[]>(Array(EQ_COUNT).fill(0.18));
  const eqTargetsRef = useRef<number[]>(Array(EQ_COUNT).fill(0.18));

  // Glowing musical staff notes (ambient drifting + player-struck lock-in notes)
  const staffNotesRef = useRef<StaffNote[]>([
    { x: 0.25, pitchFrac: 0.35, kind: 'eighth', age: 0, isPlayerNote: false },
    { x: 0.55, pitchFrac: 0.72, kind: 'beamed', age: 0, isPlayerNote: false },
    { x: 0.82, pitchFrac: 0.48, kind: 'eighth', age: 0, isPlayerNote: false },
  ]);

  // Shatter -> magical re-assembly, particles, steam & window sky items
  const shatterRef = useRef<ShatterState | null>(null);
  const notesRef = useRef<FloatingNote[]>([]);
  const ringsRef = useRef<ChimeRing[]>([]);
  const motesRef = useRef<AmbientMote[]>([]);
  const brazierSparksRef = useRef<BrazierSpark[]>([]);
  const steamRef = useRef<SteamSpritePuff[]>([]);
  const skyItemsRef = useRef<WindowSkyItem[]>([]);
  const shakeRef = useRef(0);
  const calloutRef = useRef<{ text: string; color: string; alpha: number; y: number } | null>(null);

  const propsRef = useRef({
    tier,
    isPurified,
    encounter,
    bpm,
    activeSweepIndex,
    selectedVialIndex,
    sequenceProgress,
    outcome,
    harmonyStreak,
    interactive,
    onGlassRestore,
  });
  propsRef.current = {
    tier,
    isPurified,
    encounter,
    bpm,
    activeSweepIndex,
    selectedVialIndex,
    sequenceProgress,
    outcome,
    harmonyStreak,
    interactive,
    onGlassRestore,
  };

  // Load stage background
  useEffect(() => {
    const bgSrc = isPurified ? tierCfg.stageBgPurified : tierCfg.stageBgCursed;
    const bg = new Image();
    bg.onload = () => {
      bgImgRef.current = bg;
    };
    bg.src = bgSrc;
    if (bg.complete && bg.naturalWidth > 0) {
      bgImgRef.current = bg;
    }
  }, [isPurified, tierCfg.stageBgCursed, tierCfg.stageBgPurified]);

  // Load organ console, crystal cylinder, 4 note sprites & 9 new pixel-art VFX sprites
  useEffect(() => {
    const loadImg = (src: string, onLoad: (img: HTMLImageElement) => void) => {
      const img = new Image();
      img.onload = () => onLoad(img);
      img.src = src;
      if (img.complete && img.naturalWidth > 0) {
        onLoad(img);
      }
    };
    loadImg('/images/array-apothecary/organ-console.webp', (i) => (consoleImgRef.current = i));
    loadImg('/images/array-apothecary/crystal-cylinder.webp', (i) => (cylinderImgRef.current = i));
    loadImg('/images/array-apothecary/grimoire.png', (i) => (grimoireImgRef.current = i));
    loadImg('/images/array-apothecary/note-eighth.png', (i) => (noteSpritesRef.current.eighth = i));
    loadImg('/images/array-apothecary/note-beamed.png', (i) => (noteSpritesRef.current.beamed = i));
    loadImg('/images/array-apothecary/note-clef.png', (i) => (noteSpritesRef.current.clef = i));
    loadImg('/images/array-apothecary/note-star.png', (i) => (noteSpritesRef.current.star = i));
    loadImg('/images/array-apothecary/valve-wheel.webp', (i) => (vfxSpritesRef.current.valve = i));
    loadImg('/images/array-apothecary/steam-cloud.png', (i) => (vfxSpritesRef.current.steamCloud = i));
    loadImg('/images/array-apothecary/steam-ivory.png', (i) => (vfxSpritesRef.current.steamIvory = i));
    loadImg('/images/array-apothecary/mist-cyan.png', (i) => (vfxSpritesRef.current.mistCyan = i));
    loadImg('/images/array-apothecary/mist-gold.png', (i) => (vfxSpritesRef.current.mistGold = i));
    loadImg('/images/array-apothecary/vfx-glint.png', (i) => (vfxSpritesRef.current.glint = i));
    loadImg('/images/array-apothecary/vfx-orb.png', (i) => (vfxSpritesRef.current.orb = i));
    loadImg('/images/array-apothecary/vfx-ember.png', (i) => (vfxSpritesRef.current.ember = i));
    loadImg('/images/array-apothecary/vfx-wisp.png', (i) => (vfxSpritesRef.current.wisp = i));
    loadImg('/images/array-apothecary/candle-tall.webp', (i) => (vfxSpritesRef.current.candleTall = i));
    loadImg('/images/array-apothecary/candle-pair.webp', (i) => (vfxSpritesRef.current.candlePair = i));
    loadImg('/images/array-apothecary/candle-halo.webp', (i) => (vfxSpritesRef.current.candleHalo = i));
    for (let f = 0; f < BRAZIER_FRAME_COUNT; f++) {
      const idx = f;
      loadImg(`/images/array-apothecary/brazier-${idx + 1}.webp`, (i) => {
        brazierFramesRef.current[idx] = i;
      });
    }
  }, []);

  // Spawn glass shatter -> magical rewind animation when a wrong note hits
  useEffect(() => {
    if (!shatterEvent) return;
    const idx = Math.max(0, Math.min(4, shatterEvent.index));
    const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[idx];
    const pal = VIAL_PALETTES[idx % VIAL_PALETTES.length];
    const shards: GlassShard[] = [];

    for (let s = 0; s < 18; s++) {
      const oy = TUBE_BASE_Y - 30 - Math.random() * (TUBE_H - 55);
      const ox = cx + (Math.random() - 0.5) * (TUBE_W - 14);
      const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const speed = 130 + Math.random() * 220;
      shards.push({
        originX: ox,
        originY: oy,
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed * (Math.random() > 0.5 ? 1 : -1) * 0.75 + (ox - cx) * 5,
        vy: -80 - Math.random() * 190,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        w: 6 + Math.random() * 10,
        h: 8 + Math.random() * 14,
        isLiquid: false,
        color: s % 3 === 0 ? '#e0f2fe' : '#bae6fd',
      });
    }

    for (let d = 0; d < 14; d++) {
      const oy = TUBE_BASE_Y - 35 - Math.random() * 90;
      const ox = cx + (Math.random() - 0.5) * 32;
      shards.push({
        originX: ox,
        originY: oy,
        x: ox,
        y: oy,
        vx: (Math.random() - 0.5) * 260,
        vy: -110 - Math.random() * 170,
        rot: 0,
        vRot: 0,
        w: 5 + Math.random() * 6,
        h: 5 + Math.random() * 6,
        isLiquid: true,
        color: d % 2 === 0 ? pal.glow : pal.fill,
      });
    }

    shatterRef.current = {
      index: idx,
      elapsed: 0,
      shards,
      restoreChimeFired: false,
    };
    shakeRef.current = 14;
  }, [shatterEvent]);

  // Trigger splash, jelly bounce, equalizer spike & pixel note sprites when sequencer sweeps
  useEffect(() => {
    if (activeSweepIndex === null || activeSweepIndex < 0 || activeSweepIndex >= 5) return;
    vialSplashRef.current[activeSweepIndex] = 1;
    jellyVelYRef.current[activeSweepIndex] = -2.6;
    liquidTiltRef.current[activeSweepIndex] = (Math.random() > 0.5 ? 1 : -1) * 5;

    // Spike matching stained-glass equalizer bars
    const eqCenter = Math.round(((activeSweepIndex + 0.5) / 5) * (EQ_COUNT - 1));
    for (let k = -1; k <= 1; k++) {
      const idx = eqCenter + k;
      if (idx >= 0 && idx < EQ_COUNT) {
        eqTargetsRef.current[idx] = Math.max(eqTargetsRef.current[idx], k === 0 ? 0.95 : 0.65);
      }
    }

    const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[activeSweepIndex];
    const cy = TUBE_BASE_Y - TUBE_H * 0.65;
    const pal = VIAL_PALETTES[activeSweepIndex % VIAL_PALETTES.length];
    ringsRef.current.push({
      x: cx,
      y: cy,
      radius: 16,
      maxRadius: 94,
      color: pal.glow,
      alpha: 0.95,
      lineWidth: 2.8,
    });
    const kinds: NoteSpriteKind[] = ['eighth', 'beamed', 'star'];
    for (let k = 0; k < 2; k++) {
      notesRef.current.push({
        x: cx + (Math.random() - 0.5) * 32,
        y: cy - 22,
        vx: (Math.random() - 0.5) * 28,
        vy: -52 - Math.random() * 38,
        kind: kinds[(activeSweepIndex + k) % kinds.length],
        alpha: 1,
        size: 26 + Math.random() * 10,
        scale: 0.4,
        rot: (Math.random() - 0.5) * 0.35,
        vRot: (Math.random() - 0.5) * 0.8,
      });
    }
  }, [activeSweepIndex]);

  // Celebratory golden pixel-art note shower on correct completion
  useEffect(() => {
    if (outcome === 'correct') {
      grimoirePulseRef.current = 1;
      const kinds: NoteSpriteKind[] = ['eighth', 'beamed', 'star', 'clef'];
      for (let i = 0; i < 10; i++) {
        notesRef.current.push({
          x: STAGE_W * 0.36 + Math.random() * (STAGE_W * 0.28),
          y: 235 + Math.random() * 55,
          vx: (Math.random() - 0.5) * 58,
          vy: -68 - Math.random() * 54,
          kind: kinds[i % kinds.length],
          alpha: 1,
          size: 28 + Math.random() * 12,
          scale: 0.35,
          rot: (Math.random() - 0.5) * 0.4,
          vRot: (Math.random() - 0.5) * 0.9,
        });
      }
    }
  }, [outcome]);

  // Trigger a magical page-turn flare on the Levitating Grimoire whenever the measure advances
  useEffect(() => {
    grimoirePulseRef.current = Math.max(grimoirePulseRef.current, 0.85);
  }, [encounter.id]);

  // Trigger floating rhythm beat callout
  useEffect(() => {
    if (!beatCallout) return;
    calloutRef.current = {
      text: beatCallout.text,
      color: beatCallout.color,
      alpha: 1,
      y: 94,
    };
  }, [beatCallout]);

  // Initialize ambient conservatory stardust
  useEffect(() => {
    const arr: AmbientMote[] = [];
    for (let i = 0; i < 32; i++) {
      arr.push({
        x: Math.random() * STAGE_W,
        y: Math.random() * STAGE_H,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 14,
        size: 2 + Math.random() * 3.5,
        alpha: 0.25 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
    motesRef.current = arr;

    const sky: WindowSkyItem[] = [];
    for (let i = 0; i < 14; i++) {
      sky.push({
        x: STAGE_W / 2 - 205 + Math.random() * 410,
        y: 70 + Math.random() * 195,
        size: 14 + Math.random() * 12,
        phase: Math.random() * Math.PI * 2,
        speed: 1.5 + Math.random() * 2.2,
      });
    }
    skyItemsRef.current = sky;
  }, []);

  // Main 60 FPS Sharpened & Jelly-Smooth Canvas Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(render);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const {
        tier: curTier,
        isPurified: curPurified,
        encounter: curEnc,
        activeSweepIndex: curSweep,
        selectedVialIndex: curSelVial,
        sequenceProgress: curSeq,
        outcome: curOutcome,
        harmonyStreak: curStreak,
        interactive: curInteractive,
        onGlassRestore: restoreCb,
      } = propsRef.current;

      const t = now / 1000;
      const beatPhase = beatPhaseRef.current;
      const beatCount = beatCountRef.current;
      const beatInBar = ((beatCount % 4) + 4) % 4;
      const distToSnap = Math.min(beatPhase, 1 - beatPhase);
      const beatPulse = Math.pow(Math.max(0, 1 - distToSnap * 3.2), 2.1);
      const feverBoost = curStreak >= 2 ? 1 + Math.min(0.75, curStreak * 0.12) : 1;

      // ── BEAT-EDGE TRIGGERS (once per musical beat!) ──
      if (beatCount !== lastProcessedBeatRef.current) {
        lastProcessedBeatRef.current = beatCount;
        const isKick = beatInBar === 0 || beatInBar === 2;
        // #2 Whole-organ crisp jelly bop on kick (beats 1 & 3), gentle lift on snare (2 & 4)
        consoleBopVelRef.current = isKick ? -0.42 : 0.22;

        // Subtle rhythmic jelly micro-bounce across all 5 vials, floating candles & grimoire
        for (let i = 0; i < 5; i++) {
          jellyVelYRef.current[i] += isKick ? -0.48 : 0.24;
        }
        candleJellyVelRef.current += isKick ? -0.55 : 0.3;
        grimoireJellyVelRef.current += isKick ? -0.68 : 0.36;
        brazierJellyVelRef.current += isKick ? -0.72 : 0.42;

        // Spawn warm rising golden fire sparks from both animated braziers on the beat!
        const sparkCount = isKick ? (curStreak >= 4 ? 3 : 2) : 1;
        for (const br of BRAZIER_SPOTS) {
          for (let s = 0; s < sparkCount; s++) {
            brazierSparksRef.current.push({
              x: br.x + (Math.random() - 0.5) * 44,
              y: br.botY - br.h * 0.58 - Math.random() * 24,
              vx: (Math.random() - 0.5) * 26,
              vy: -42 - Math.random() * 48 - (isKick ? 14 : 0),
              size: 2.2 + Math.random() * 2.4,
              alpha: 0.92,
              phase: Math.random() * Math.PI * 2,
              color: s % 2 === 0 ? '#fef08a' : '#fb923c',
            });
          }
        }
        if (brazierSparksRef.current.length > 64) {
          brazierSparksRef.current.splice(0, brazierSparksRef.current.length - 64);
        }

        // #1 Stained-glass equalizer beat pulse (kick boosts center bass bars, snare boosts outer sparkle bars)
        for (let e = 0; e < EQ_COUNT; e++) {
          const norm = Math.abs(e - (EQ_COUNT - 1) / 2) / ((EQ_COUNT - 1) / 2); // 0 center, 1 edge
          const base = isKick
            ? 0.28 + (1 - norm) * 0.52 + Math.random() * 0.16
            : 0.22 + norm * 0.44 + Math.random() * 0.18;
          eqTargetsRef.current[e] = Math.min(1, base * (curStreak >= 4 ? 1.15 : 1));
        }

        // #2 Downbeat pixel-art steam puffs from gauge & valve + rising elixir mist from open cylinder rims!
        if (beatInBar === 0) {
          steamRef.current.push(
            {
              x: GAUGE_CX + 4,
              y: GAUGE_CY - 12,
              vx: 10 + Math.random() * 12,
              vy: -32 - Math.random() * 14,
              kind: 'steamCloud',
              size: 26,
              scale: 0.45,
              alpha: 0.82,
              rot: (Math.random() - 0.5) * 0.2,
              vRot: (Math.random() - 0.5) * 0.4,
            },
            {
              x: VALVE_CX - 6,
              y: VALVE_CY - 10,
              vx: -14 - Math.random() * 10,
              vy: -28 - Math.random() * 12,
              kind: 'steamIvory',
              size: 32,
              scale: 0.4,
              alpha: 0.72,
              rot: 0,
              vRot: (Math.random() - 0.5) * 0.3,
            }
          );
          if (!curPurified && curTier === 'advanced') {
            blightFlashRef.current = 0.26;
          }
        }

        const mistIdx = beatCount % 5;
        const mCx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[mistIdx];
        steamRef.current.push({
          x: mCx + (Math.random() - 0.5) * 14,
          y: TUBE_BASE_Y - TUBE_H + 4,
          vx: (Math.random() - 0.5) * 8,
          vy: -26 - Math.random() * 12,
          kind: mistIdx % 2 === 0 ? 'mistGold' : 'mistCyan',
          size: 30,
          scale: 0.4,
          alpha: 0.62,
          rot: (Math.random() - 0.5) * 0.15,
          vRot: (Math.random() - 0.5) * 0.25,
        });

        // #5 Combo Fever 2x+: Expanding golden harmonic soundwave ring on every downbeat!
        if (curStreak >= 2 && beatInBar === 0) {
          ringsRef.current.push({
            x: STAGE_W / 2,
            y: 230,
            radius: 48,
            maxRadius: 340,
            color: curStreak >= 6 ? '#fde047' : '#fbbf24',
            alpha: 0.55,
            lineWidth: 2.5,
          });
        }

        // #5 Combo Fever 6x+: Sparkling pixel-art note shower on every beat!
        if (curStreak >= 6) {
          notesRef.current.push({
            x: STAGE_W * 0.34 + Math.random() * (STAGE_W * 0.32),
            y: 120 + Math.random() * 90,
            vx: (Math.random() - 0.5) * 30,
            vy: -38 - Math.random() * 32,
            kind: beatInBar % 2 === 0 ? 'star' : 'beamed',
            alpha: 0.95,
            size: 24 + Math.random() * 8,
            scale: 0.35,
            rot: (Math.random() - 0.5) * 0.3,
            vRot: (Math.random() - 0.5) * 0.6,
          });
        }
      }

      // Smooth spring update for whole-organ console bop
      const cForce = (1 - consoleBopYRef.current) * 165;
      const cDamp = -consoleBopVelRef.current * 14;
      consoleBopVelRef.current += (cForce + cDamp) * dt;
      consoleBopYRef.current += consoleBopVelRef.current * dt;
      const cScaleY = Math.max(0.96, Math.min(1.035, consoleBopYRef.current));
      const cScaleX = 1 / Math.sqrt(cScaleY);

      // Extra-smooth underdamped jelly spring updates for floating candles & levitating grimoire
      const canForce = (1 - candleJellyYRef.current) * 190;
      const canDamp = -candleJellyVelRef.current * 9.8;
      candleJellyVelRef.current += (canForce + canDamp) * dt;
      candleJellyYRef.current += candleJellyVelRef.current * dt;
      const candleSy = Math.max(0.91, Math.min(1.11, candleJellyYRef.current));
      const candleSx = 1 / Math.sqrt(candleSy);

      const grForce = (1 - grimoireJellyYRef.current) * 205;
      const grDamp = -grimoireJellyVelRef.current * 9.2;
      grimoireJellyVelRef.current += (grForce + grDamp) * dt;
      grimoireJellyYRef.current += grimoireJellyVelRef.current * dt;
      const grimoireSy = Math.max(0.88, Math.min(1.15, grimoireJellyYRef.current));
      const grimoireSx = 1 / Math.sqrt(grimoireSy);

      // Beat-synced underdamped jelly spring for the left & right animated fire braziers
      const brForce = (1 - brazierJellyYRef.current) * 215;
      const brDamp = -brazierJellyVelRef.current * 9.6;
      brazierJellyVelRef.current += (brForce + brDamp) * dt;
      brazierJellyYRef.current += brazierJellyVelRef.current * dt;
      const brazierSy = Math.max(0.92, Math.min(1.1, brazierJellyYRef.current));
      const brazierSx = 1 / Math.sqrt(brazierSy);

      // Smooth ticking pressure gauge needle & spinning left brass valve wheel
      const targetNeedle = beatInBar % 2 === 0 ? -0.78 : 0.78;
      gaugeAngleRef.current += (targetNeedle - gaugeAngleRef.current) * Math.min(1, dt * 13);
      valveAngleRef.current += valveVelRef.current * dt;
      valveVelRef.current *= Math.pow(0.05, dt);
      if (blightFlashRef.current > 0.005) {
        blightFlashRef.current *= Math.pow(0.015, dt);
      } else {
        blightFlashRef.current = 0;
      }

      // Smooth spring decay for stained-glass equalizer bars
      for (let e = 0; e < EQ_COUNT; e++) {
        eqTargetsRef.current[e] = Math.max(0.12, eqTargetsRef.current[e] - dt * 0.95);
        eqHeightsRef.current[e] += (eqTargetsRef.current[e] - eqHeightsRef.current[e]) * Math.min(1, dt * 16);
      }

      if (shakeRef.current > 0.1) {
        shakeRef.current *= Math.pow(0.03, dt);
      } else {
        shakeRef.current = 0;
      }

      // Advance shatter -> magical re-assembly animation
      const sh = shatterRef.current;
      if (sh) {
        sh.elapsed += dt;
        if (sh.elapsed < 0.48) {
          for (const p of sh.shards) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 680 * dt;
            p.rot += p.vRot * dt;
          }
        } else if (sh.elapsed < 1.25) {
          if (!sh.restoreChimeFired) {
            sh.restoreChimeFired = true;
            restoreCb?.();
            const rx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[sh.index];
            for (let k = 0; k < 8; k++) {
              notesRef.current.push({
                x: rx + (Math.random() - 0.5) * 60,
                y: TUBE_BASE_Y - 30 - Math.random() * (TUBE_H - 40),
                vx: (Math.random() - 0.5) * 24,
                vy: -38 - Math.random() * 28,
                kind: 'star',
                alpha: 1,
                size: 20 + Math.random() * 8,
                scale: 0.3,
                rot: 0,
                vRot: (Math.random() - 0.5) * 1.4,
              });
            }
          }
          const pull = Math.min(1, dt * 11);
          for (const p of sh.shards) {
            p.x += (p.originX - p.x) * pull;
            p.y += (p.originY - p.y) * pull;
            p.rot *= 1 - pull;
          }
        } else {
          jellyVelYRef.current[sh.index] = 2.4;
          vialSplashRef.current[sh.index] = 0.95;
          shatterRef.current = null;
        }
      }

      ctx.save();
      if (shakeRef.current > 0) {
        ctx.translate(
          (Math.random() - 0.5) * shakeRef.current * 1.4,
          (Math.random() - 0.5) * shakeRef.current
        );
      }

      // 1. Background stage image
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      const bgImg = bgImgRef.current;
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, STAGE_W, STAGE_H);
      }

      // #1 STAINED-GLASS EQUALIZER BARS inside the central gothic arched window!
      {
        const eqAreaW = 420;
        const eqStartX = (STAGE_W - eqAreaW) / 2;
        const eqBaseY = 308;
        const eqMaxH = 195;
        const barW = 18;
        const gap = (eqAreaW - EQ_COUNT * barW) / (EQ_COUNT - 1);
        const eqColorTop = curPurified
          ? '#fef08a'
          : curTier === 'intermediate'
            ? '#fb923c'
            : curTier === 'advanced'
              ? '#e879f9'
              : '#7dd3fc';
        const eqColorBot = curPurified
          ? 'rgba(245, 158, 11, 0.08)'
          : curTier === 'intermediate'
            ? 'rgba(239, 68, 68, 0.08)'
            : curTier === 'advanced'
              ? 'rgba(139, 92, 246, 0.08)'
              : 'rgba(56, 189, 248, 0.08)';

        ctx.save();
        // Clip inside gothic window arch silhouette
        ctx.beginPath();
        ctx.ellipse(STAGE_W / 2, 295, 228, 220, 0, Math.PI, 0);
        ctx.lineTo(STAGE_W / 2 + 228, 315);
        ctx.lineTo(STAGE_W / 2 - 228, 315);
        ctx.closePath();
        ctx.clip();

        // Living Window Sky per tier using our custom pixel-art VFX sprites!
        if (curPurified) {
          for (let b = -1; b <= 1; b++) {
            const bx = STAGE_W / 2 + b * 90 + Math.sin(t * 0.7 + b) * 18;
            const sg = ctx.createLinearGradient(bx, 50, bx + 40, 310);
            sg.addColorStop(0, `rgba(254, 240, 138, ${0.16 + beatPulse * 0.06})`);
            sg.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.moveTo(bx - 22, 40);
            ctx.lineTo(bx + 22, 40);
            ctx.lineTo(bx + 65, 315);
            ctx.lineTo(bx - 15, 315);
            ctx.closePath();
            ctx.fill();
          }
        } else if (curTier === 'easy') {
          const gImg = vfxSpritesRef.current.glint;
          if (gImg && gImg.complete && gImg.naturalWidth > 0) {
            for (const sk of skyItemsRef.current) {
              const tw = Math.pow(0.5 + 0.5 * Math.sin(t * sk.speed + sk.phase), 3);
              if (tw < 0.08) continue;
              const sz = sk.size * (0.65 + tw * 0.55);
              ctx.globalAlpha = tw * 0.72;
              ctx.drawImage(gImg, sk.x - sz / 2, sk.y - sz / 2, sz, sz);
            }
          }
        } else if (curTier === 'intermediate') {
          const eImg = vfxSpritesRef.current.ember;
          if (eImg && eImg.complete && eImg.naturalWidth > 0) {
            for (const sk of skyItemsRef.current) {
              const ey = 315 - ((t * 34 * (0.5 + sk.speed * 0.2) + sk.phase * 42) % 250);
              const ex = sk.x + Math.sin(t * 2 + sk.phase) * 16;
              const sz = sk.size * 0.95;
              ctx.globalAlpha = 0.65 + beatPulse * 0.28;
              ctx.drawImage(eImg, ex - sz / 2, ey - sz / 2, sz, sz * 1.2);
            }
          }
        } else {
          if (blightFlashRef.current > 0.01) {
            ctx.fillStyle = `rgba(216, 180, 254, ${blightFlashRef.current})`;
            ctx.fillRect(STAGE_W / 2 - 230, 50, 460, 265);
          }
          const wImg = vfxSpritesRef.current.wisp;
          if (wImg && wImg.complete && wImg.naturalWidth > 0) {
            for (const sk of skyItemsRef.current) {
              const wy = sk.y + Math.sin(t * 1.4 + sk.phase) * 12;
              const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * sk.speed + sk.phase));
              const sz = sk.size * 1.05;
              ctx.globalAlpha = tw * 0.68;
              ctx.drawImage(wImg, sk.x - sz / 2, wy - sz / 2, sz, sz * 1.2);
            }
          }
        }
        ctx.globalAlpha = 1;

        for (let e = 0; e < EQ_COUNT; e++) {
          const h = eqHeightsRef.current[e] * eqMaxH;
          const bx = eqStartX + e * (barW + gap);
          const by = eqBaseY - h;
          const g = ctx.createLinearGradient(bx, by, bx, eqBaseY);
          g.addColorStop(0, eqColorTop);
          g.addColorStop(1, eqColorBot);
          ctx.globalAlpha = 0.24 + eqHeightsRef.current[e] * 0.26;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(bx, by, barW, h, [8, 8, 2, 2]);
          ctx.fill();

          // Bright starlight cap at the top of each equalizer bar
          ctx.globalAlpha = 0.42 + eqHeightsRef.current[e] * 0.35;
          ctx.fillStyle = '#fef9c3';
          ctx.fillRect(bx + 2, by, barW - 4, 3);
        }
        ctx.restore();
      }

      // #5 COMBO FEVER 4x+: Diagonal cathedral spotlights streaming through the gothic arch!
      if (curStreak >= 4) {
        const spotAlpha = curStreak >= 6 ? 0.16 + beatPulse * 0.08 : 0.09 + beatPulse * 0.05;
        ctx.save();
        for (let s = -1; s <= 1; s += 2) {
          const sway = Math.sin(t * 1.4 + s) * 35;
          const grad = ctx.createLinearGradient(STAGE_W / 2 + s * 110, 0, STAGE_W / 2 + s * 40 + sway, 460);
          grad.addColorStop(0, curStreak >= 6 ? `rgba(253, 224, 71, ${spotAlpha})` : `rgba(125, 211, 252, ${spotAlpha})`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(STAGE_W / 2 + s * 150, 0);
          ctx.lineTo(STAGE_W / 2 + s * 60, 0);
          ctx.lineTo(STAGE_W / 2 - s * 40 + sway, 470);
          ctx.lineTo(STAGE_W / 2 + s * 220 + sway, 470);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // #5 COMBO FEVER 6x+: Prismatic starlight aura behind the organ
      if (curStreak >= 6) {
        const aura = ctx.createRadialGradient(
          STAGE_W / 2,
          255,
          30,
          STAGE_W / 2,
          255,
          330
        );
        aura.addColorStop(0, `rgba(253, 224, 71, ${0.18 + beatPulse * 0.14})`);
        aura.addColorStop(0.55, `rgba(192, 132, 252, ${0.1 + beatPulse * 0.08})`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.fillRect(STAGE_W / 2 - 340, 0, 680, 520);
      }

      // Volumetric Arch Light Beams & Soft Carved Pillar Runes across the wide flanks
      {
        const beamRGB = curPurified
          ? '254, 240, 138'
          : curTier === 'intermediate'
            ? '251, 146, 60'
            : curTier === 'advanced'
              ? '216, 180, 254'
              : '125, 211, 252';
        ctx.save();
        for (const side of [-1, 1]) {
          const topX = side < 0 ? 230 : STAGE_W - 230;
          const sway = Math.sin(t * 0.8 + side) * 22;
          const bg = ctx.createLinearGradient(topX, 0, topX + side * -90 + sway, 460);
          const alpha = 0.055 + beatPulse * 0.03 + (curOutcome === 'correct' ? 0.04 : 0);
          bg.addColorStop(0, `rgba(${beamRGB}, ${alpha})`);
          bg.addColorStop(1, `rgba(${beamRGB}, 0)`);
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(topX - 45, 0);
          ctx.lineTo(topX + 45, 0);
          ctx.lineTo(topX + side * -170 + sway, 490);
          ctx.lineTo(topX + side * -20 + sway, 490);
          ctx.closePath();
          ctx.fill();
        }
        // Subtle bass-reactive carved rune glints on the two front stone pillars
        const runeAlpha = 0.14 + beatPulse * 0.24 + Math.min(0.28, curStreak * 0.04);
        ctx.strokeStyle = `rgba(${beamRGB}, ${runeAlpha})`;
        ctx.lineWidth = 1.6;
        for (const px of [456, 1364]) {
          for (let r = 0; r < 3; r++) {
            const ry = 218 + r * 42;
            const pulse = 1 + Math.sin(t * 2.2 + r + px) * 0.12;
            ctx.beginPath();
            ctx.moveTo(px, ry - 9 * pulse);
            ctx.lineTo(px + 6 * pulse, ry);
            ctx.lineTo(px, ry + 9 * pulse);
            ctx.lineTo(px - 6 * pulse, ry);
            ctx.closePath();
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // #2 BEAT-PULSING TORCHLIGHT BLOOMS on the left & right wall sconces (flare on beats 2 & 4!)
      {
        const isSnareBeat = beatInBar === 1 || beatInBar === 3;
        const torchIntensity = isSnareBeat ? 0.18 + beatPulse * 0.16 : 0.1 + beatPulse * 0.06;
        const torchRGB = curPurified
          ? '253, 224, 71'
          : curTier === 'intermediate'
            ? '251, 146, 60'
            : curTier === 'advanced'
              ? '192, 132, 252'
              : '167, 139, 250';

        for (const sp of TORCH_SPOTS) {
          const r = 68 + beatPulse * (isSnareBeat ? 26 : 10);
          const tg = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, r);
          tg.addColorStop(0, `rgba(${torchRGB}, ${torchIntensity})`);
          tg.addColorStop(1, `rgba(${torchRGB}, 0)`);
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Enchanted Side-Shelf Pixel-Art Glints (Left tuning forks + Right armillary sphere)
      {
        const gImg = vfxSpritesRef.current.glint;
        if (gImg && gImg.complete && gImg.naturalWidth > 0) {
          ctx.save();
          for (const gl of SHELF_GLINTS) {
            const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * 3.1 + gl.phase), 3) * (0.55 + beatPulse * 0.45);
            if (pulse < 0.08) continue;
            const sz = 18 + pulse * 14;
            ctx.globalAlpha = pulse * 0.92;
            ctx.drawImage(gImg, gl.x - sz / 2, gl.y - sz / 2, sz, sz);
          }
          ctx.restore();
        }
      }

      // Floating Enchanted Candles positioned specifically for the active difficulty/theme!
      {
        const themeKey = getStageThemeKey(curTier, curPurified);
        const candleList = CANDLE_LAYOUTS[themeKey];
        const correctBoost = curOutcome === 'correct' ? 0.16 : 0;
        const bounceRGB =
          themeKey === 'dread'
            ? '249, 115, 22'
            : themeKey === 'blight'
              ? '192, 132, 252'
              : themeKey === 'eden'
                ? '253, 224, 71'
                : '251, 191, 36';
        for (const fc of candleList) {
          const cImg = vfxSpritesRef.current[fc.kind];
          const bob = Math.sin(t * 1.75 + fc.phase) * 5.2 + Math.cos(t * 0.9 + fc.phase) * 1.6 - beatPulse * 3.8;
          const cy = fc.y + bob;
          const cx = fc.x + Math.sin(t * 1.05 + fc.phase) * 2.1;
          const flicker = 0.87 + 0.13 * Math.sin(t * 11.2 + fc.phase * 3.3);
          const drawH = fc.h * (1 + beatPulse * 0.03);
          const glowY = cy + drawH * fc.flameOffsetFrac;
          const glowR = (fc.glowRadius + beatPulse * 14 + Math.min(18, curStreak * 2.5)) * flicker;

          // Broad soft warm bounce-light onto the surrounding stone wall / alcove
          const bounce = ctx.createRadialGradient(cx, glowY + 8, 4, cx, glowY + 8, glowR * 1.65);
          bounce.addColorStop(0, `rgba(${bounceRGB}, ${0.14 + beatPulse * 0.08 + correctBoost * 0.6})`);
          bounce.addColorStop(1, `rgba(${bounceRGB}, 0)`);
          ctx.fillStyle = bounce;
          ctx.beginPath();
          ctx.arc(cx, glowY + 8, glowR * 1.65, 0, Math.PI * 2);
          ctx.fill();

          // Tight bright golden flame core glow
          const fg = ctx.createRadialGradient(cx, glowY, 2, cx, glowY, glowR);
          fg.addColorStop(0, `rgba(254, 240, 138, ${0.42 + beatPulse * 0.18 + correctBoost})`);
          fg.addColorStop(0.45, `rgba(${bounceRGB}, ${0.18 + beatPulse * 0.08})`);
          fg.addColorStop(1, `rgba(${bounceRGB}, 0)`);
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(cx, glowY, glowR, 0, Math.PI * 2);
          ctx.fill();

          if (cImg && cImg.complete && cImg.naturalWidth > 0) {
            const drawW = drawH * (cImg.naturalWidth / cImg.naturalHeight);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(Math.sin(t * 1.15 + fc.phase) * fc.swayAmp);
            ctx.scale(candleSx, candleSy);
            ctx.drawImage(cImg, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();
          }
        }

        // Render rising golden fire sparks from both braziers
        for (let i = brazierSparksRef.current.length - 1; i >= 0; i--) {
          const sp = brazierSparksRef.current[i];
          sp.x += (sp.vx + Math.sin(t * 5.2 + sp.phase) * 16) * dt;
          sp.y += sp.vy * dt;
          sp.vy *= Math.pow(0.68, dt);
          sp.alpha -= 0.72 * dt;
          if (sp.alpha <= 0.02) {
            brazierSparksRef.current.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = Math.max(0, sp.alpha);
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 6;
          ctx.fillStyle = sp.color;
          const sz = sp.size * (0.65 + sp.alpha * 0.45);
          ctx.fillRect(Math.round(sp.x - sz / 2), Math.round(sp.y - sz / 2), sz, sz);
          ctx.restore();
        }
      }

      // Animated 6-Frame Ornate Fire Braziers (left & right flanks, dead-centered, beat-synced jelly & smooth crossfade!)
      {
        const bFrames = brazierFramesRef.current;
        const speedMult = curStreak >= 4 ? 2.6 : 2.0; // frames per beat (smooth 6-frame loop following the game's BPM!)
        const continuousFrame = (beatCount + beatPhase) * speedMult;
        const correctBoost = curOutcome === 'correct' ? 0.22 : 0;

        for (const br of BRAZIER_SPOTS) {
          const fPos = (continuousFrame + br.frameOffset) % BRAZIER_FRAME_COUNT;
          const idxA = Math.floor(fPos) % BRAZIER_FRAME_COUNT;
          const idxB = (idxA + 1) % BRAZIER_FRAME_COUNT;
          const frac = fPos - Math.floor(fPos);
          // Smoothly crossfade during the final 30% of each frame slot for ultra-fluid flame motion
          const blendB = frac > 0.7 ? (frac - 0.7) / 0.3 : 0;
          const imgA = bFrames[idxA];
          const imgB = bFrames[idxB];

          // Grounded contact shadow directly beneath the brass pedestal
          ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
          ctx.beginPath();
          ctx.ellipse(br.x, br.botY - 1, br.w * 0.34 * brazierSx, 8.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Warm beat-pulsing firelight bloom cast onto surrounding shelves & stone floor
          const flameY = br.botY - br.h * 0.68;
          const flicker = 0.9 + 0.1 * Math.sin(t * 13.5 + br.frameOffset * 2.1);
          const glowR = (108 + beatPulse * 28 + Math.min(26, curStreak * 3.5)) * flicker;
          const bglow = ctx.createRadialGradient(br.x, flameY, 6, br.x, flameY, glowR);
          bglow.addColorStop(0, `rgba(254, 240, 138, ${0.32 + beatPulse * 0.16 + correctBoost})`);
          bglow.addColorStop(0.45, `rgba(251, 146, 60, ${0.18 + beatPulse * 0.1 + correctBoost * 0.5})`);
          bglow.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = bglow;
          ctx.beginPath();
          ctx.arc(br.x, flameY, glowR, 0, Math.PI * 2);
          ctx.fill();

          // Draw brazier pivoted at exact pedestal floor anchor (br.x, br.botY) with volume-preserving jelly bounce
          if (imgA && imgA.complete && imgA.naturalWidth > 0) {
            const drawX = -br.w / 2;
            const drawY = -br.h * BRAZIER_BOT_FRAC;
            ctx.save();
            ctx.translate(br.x, br.botY);
            ctx.scale(brazierSx, brazierSy);
            if (blendB > 0.01 && imgB && imgB.complete && imgB.naturalWidth > 0) {
              ctx.globalAlpha = 1 - blendB * 0.5;
              ctx.drawImage(imgA, drawX, drawY, br.w, br.h);
              ctx.globalAlpha = blendB;
              ctx.drawImage(imgB, drawX, drawY, br.w, br.h);
            } else {
              ctx.drawImage(imgA, drawX, drawY, br.w, br.h);
            }
            ctx.restore();
          }
        }

        // Render rising golden fire sparks from both braziers
        for (let i = brazierSparksRef.current.length - 1; i >= 0; i--) {
          const sp = brazierSparksRef.current[i];
          sp.x += (sp.vx + Math.sin(t * 5.2 + sp.phase) * 16) * dt;
          sp.y += sp.vy * dt;
          sp.vy *= Math.pow(0.68, dt);
          sp.alpha -= 0.72 * dt;
          if (sp.alpha <= 0.02) {
            brazierSparksRef.current.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = Math.max(0, sp.alpha);
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 6;
          ctx.fillStyle = sp.color;
          const sz = sp.size * (0.65 + sp.alpha * 0.45);
          ctx.fillRect(Math.round(sp.x - sz / 2), Math.round(sp.y - sz / 2), sz, sz);
          ctx.restore();
        }
      }

      // #3 GLOWING 5-LINE MUSICAL STAFF ACROSS THE UPPER GOTHIC ARCH (centered so top-left HUD never overlaps!)
      {
        const staffLeft = STAGE_W / 2 - 196;
        const staffRight = STAGE_W / 2 + 196;
        const staffW = staffRight - staffLeft;
        const staffTop = 36;
        const lineGap = 10.5;

        ctx.save();
        // 5 delicate gently-curving golden staff lines
        for (let l = 0; l < 5; l++) {
          const ly = staffTop + l * lineGap;
          const lGrad = ctx.createLinearGradient(staffLeft, ly, staffRight, ly);
          lGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
          lGrad.addColorStop(0.18, `rgba(251, 191, 36, ${0.28 + beatPulse * 0.16})`);
          lGrad.addColorStop(0.82, `rgba(251, 191, 36, ${0.28 + beatPulse * 0.16})`);
          lGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.strokeStyle = lGrad;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(staffLeft, ly + 4);
          ctx.quadraticCurveTo(STAGE_W / 2, ly - 8 - beatPulse * 2.5, staffRight, ly + 4);
          ctx.stroke();
        }

        // Bobbing pixel-art Treble Clef on the left of the staff
        const clefImg = noteSpritesRef.current.clef;
        if (clefImg && clefImg.complete && clefImg.naturalWidth > 0) {
          const clefH = 54 * (1 + beatPulse * 0.06);
          const clefW = clefH * (clefImg.naturalWidth / clefImg.naturalHeight);
          ctx.globalAlpha = 0.85;
          ctx.drawImage(
            clefImg,
            staffLeft + 26 - clefW / 2,
            staffTop + 20 - clefH / 2 + Math.sin(t * 2.5) * 2.5,
            clefW,
            clefH
          );
        }

        // Drift & draw staff notes (ambient + player-struck!)
        for (let i = staffNotesRef.current.length - 1; i >= 0; i--) {
          const sn = staffNotesRef.current[i];
          sn.age += dt;
          sn.x += dt * (sn.isPlayerNote ? 0.14 : 0.065);
          if (sn.x > 1.02) {
            if (sn.isPlayerNote) {
              staffNotesRef.current.splice(i, 1);
              continue;
            } else {
              sn.x = 0.12;
              sn.pitchFrac = 0.15 + Math.random() * 0.7;
            }
          }
          const nx = staffLeft + sn.x * staffW;
          const archLift = Math.sin(sn.x * Math.PI) * 7;
          const ny = staffTop + (1 - sn.pitchFrac) * (lineGap * 4) - archLift;
          const edgeFade = Math.min(1, sn.x * 5, (1 - sn.x) * 5);
          const popScale = sn.isPlayerNote ? Math.min(1.15, 0.5 + sn.age * 4.5) : 1;
          const img = noteSpritesRef.current[sn.kind];
          if (img && img.complete && img.naturalWidth > 0) {
            const nh = (sn.isPlayerNote ? 34 : 24) * popScale * (1 + beatPulse * 0.06);
            const nw = nh * (img.naturalWidth / img.naturalHeight);
            ctx.globalAlpha = edgeFade * (sn.isPlayerNote ? 0.96 : 0.58);
            ctx.drawImage(img, nx - nw / 2, ny - nh / 2, nw, nh);
          }
        }
        ctx.restore();
      }

      // Subtle vignette at outer corners for HUD legibility
      const vig = ctx.createRadialGradient(
        STAGE_W / 2,
        STAGE_H * 0.52,
        240,
        STAGE_W / 2,
        STAGE_H * 0.5,
        STAGE_W * 0.62
      );
      vig.addColorStop(0, 'rgba(6, 10, 22, 0)');
      vig.addColorStop(1, 'rgba(4, 7, 16, 0.38)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // 2. Ambient conservatory stardust pulsing to the beat
      const moteColor = curPurified
        ? '#fde68a'
        : curTier === 'intermediate'
          ? '#fb923c'
          : curTier === 'advanced'
            ? '#d8b4fe'
            : '#7dd3fc';

      for (const m of motesRef.current) {
        m.x += m.vx * dt;
        m.y += m.vy * dt * (1 + beatPulse * 0.8 * feverBoost);
        if (m.y < -10) {
          m.y = STAGE_H + 10;
          m.x = Math.random() * STAGE_W;
        }
        if (m.x < -10) m.x = STAGE_W + 10;
        if (m.x > STAGE_W + 10) m.x = -10;
        const tw = 0.45 + 0.55 * Math.sin(t * 2.4 + m.phase);
        ctx.globalAlpha = Math.min(1, m.alpha * tw * (1 + beatPulse * 0.35));
        ctx.fillStyle = moteColor;
        const sz = m.size * (1 + beatPulse * 0.28);
        ctx.fillRect(Math.round(m.x), Math.round(m.y), sz, sz);
      }
      ctx.globalAlpha = 1;

      // Pixel-Art Brass Steam Puffs & Rising Elixir Mist
      for (let i = steamRef.current.length - 1; i >= 0; i--) {
        const sp = steamRef.current[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.rot += sp.vRot * dt;
        sp.scale += (1.25 - sp.scale) * Math.min(1, dt * 3.4);
        sp.alpha -= 0.52 * dt;
        if (sp.alpha <= 0.01) {
          steamRef.current.splice(i, 1);
          continue;
        }
        const img = vfxSpritesRef.current[sp.kind];
        if (img && img.complete && img.naturalWidth > 0) {
          const nh = sp.size * sp.scale;
          const nw = nh * (img.naturalWidth / img.naturalHeight);
          ctx.save();
          ctx.globalAlpha = Math.max(0, sp.alpha);
          ctx.translate(sp.x, sp.y);
          ctx.rotate(sp.rot);
          ctx.drawImage(img, -nw / 2, -nh / 2, nw, nh);
          ctx.restore();
        }
      }

      // Rotating Runic Resonance Circle projected on the stone dais beneath the organ console
      {
        const ringColor =
          curOutcome === 'correct'
            ? '110, 231, 183'
            : curOutcome === 'wrong'
              ? '251, 113, 133'
              : curPurified
                ? '253, 224, 71'
                : curTier === 'intermediate'
                  ? '251, 146, 60'
                  : curTier === 'advanced'
                    ? '216, 180, 254'
                    : '125, 211, 252';
        const rAlpha =
          (curOutcome === 'correct' ? 0.55 : 0.24) + beatPulse * 0.18 + Math.min(0.16, curStreak * 0.025);
        ctx.save();
        ctx.translate(STAGE_W / 2, CONSOLE_Y + CONSOLE_H - 18);
        ctx.scale(1, 0.165);
        const outerR = 355 + beatPulse * 10;
        ctx.strokeStyle = `rgba(${ringColor}, ${rAlpha})`;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(t * 0.26);
        ctx.lineWidth = 2.2;
        ctx.setLineDash([28, 20]);
        ctx.beginPath();
        ctx.arc(0, 0, outerR * 0.89, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          const rx = Math.cos(ang) * outerR * 0.945;
          const ry = Math.sin(ang) * outerR * 0.945;
          ctx.fillStyle = `rgba(254, 243, 199, ${rAlpha * 1.15})`;
          ctx.beginPath();
          ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Soft dais shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
      ctx.beginPath();
      ctx.ellipse(
        STAGE_W / 2,
        CONSOLE_Y + CONSOLE_H - 12,
        CONSOLE_W * 0.48 * cScaleX,
        22,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Levitating Musical Grimoire positioned specifically for each difficulty/theme!
      {
        const themeKey = getStageThemeKey(curTier, curPurified);
        const gLayout = GRIMOIRE_LAYOUTS[themeKey];
        grimoirePulseRef.current = Math.max(0, grimoirePulseRef.current - dt * 1.5);
        const gp = grimoirePulseRef.current;
        const bob = Math.sin(t * 2.05) * 6 - beatPulse * 5.2;
        const gx = gLayout.x + Math.sin(t * 1.1) * 2.8;
        const gy = gLayout.y + bob;
        const gImg = grimoireImgRef.current;

        // Soft levitation shadow grounded naturally on the stone floor right beneath the book
        const shadowScale = 1 - bob * 0.015;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.ellipse(gLayout.x, gLayout.shadowY, 30 * shadowScale, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Magical aura glow rising from the open pages (tinted to each difficulty's palette)
        const auraRGB =
          themeKey === 'dread'
            ? '251, 146, 60'
            : themeKey === 'blight'
              ? '192, 132, 252'
              : themeKey === 'eden'
                ? '253, 224, 71'
                : '56, 189, 248';
        const gGlowR = 54 + beatPulse * 14 + gp * 34;
        const gGlow = ctx.createRadialGradient(gx, gy - 8, 6, gx, gy - 8, gGlowR);
        gGlow.addColorStop(
          0,
          gp > 0.1
            ? `rgba(254, 240, 138, ${0.32 + gp * 0.4})`
            : `rgba(${auraRGB}, ${0.22 + beatPulse * 0.12})`
        );
        gGlow.addColorStop(1, `rgba(${auraRGB}, 0)`);
        ctx.fillStyle = gGlow;
        ctx.beginPath();
        ctx.arc(gx, gy - 8, gGlowR, 0, Math.PI * 2);
        ctx.fill();

        if (gImg && gImg.complete && gImg.naturalWidth > 0) {
          const gScale = 1 + beatPulse * 0.035 + gp * 0.13;
          const gw = gLayout.w * gScale;
          const gh = gw * (gImg.naturalHeight / gImg.naturalWidth);
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(Math.sin(t * 1.35) * 0.042 + gp * Math.sin(t * 18) * 0.06);
          ctx.scale(grimoireSx, grimoireSy);
          ctx.drawImage(gImg, -gw / 2, -gh / 2, gw, gh);
          ctx.restore();
        }
      }

      // ── WHOLE-ORGAN BEAT-BOUNCING GROUP (Console + Pressure Gauge + 4-Beat Jewels + 5 Cylinders!) ──
      ctx.save();
      ctx.translate(STAGE_W / 2, CONSOLE_Y + CONSOLE_H - 8);
      ctx.scale(cScaleX, cScaleY);
      ctx.translate(-STAGE_W / 2, -(CONSOLE_Y + CONSOLE_H - 8));

      // Draw Wooden & Brass Organ Console Base
      const cImg = consoleImgRef.current;
      if (cImg && cImg.complete && cImg.naturalWidth > 0) {
        ctx.drawImage(cImg, CONSOLE_X, CONSOLE_Y, CONSOLE_W, CONSOLE_H);
      } else {
        ctx.fillStyle = '#3b2416';
        ctx.fillRect(CONSOLE_X + 30, CONSOLE_Y + 30, CONSOLE_W - 60, CONSOLE_H - 40);
      }

      // Reactive Spinning Left Brass Pipe Valve Wheel Sprite (dead-centered & perspective-matched!)
      {
        const vImg = vfxSpritesRef.current.valve;
        if (vImg && vImg.complete && vImg.naturalWidth > 0) {
          ctx.save();
          ctx.translate(VALVE_CX, VALVE_CY);
          // Slight horizontal perspective squash to match the side pipe's 3/4 view
          ctx.scale(0.92, 1.0);
          ctx.rotate(valveAngleRef.current);
          ctx.drawImage(vImg, -VALVE_SIZE / 2, -VALVE_SIZE / 2, VALVE_SIZE, VALVE_SIZE);
          ctx.restore();
        }
      }

      // #2 TICKING BRASS PRESSURE GAUGE METRONOME NEEDLE on the console's right dial!
      {
        ctx.save();
        ctx.translate(GAUGE_CX, GAUGE_CY);
        // Clean circular cream-ivory dial face repaint so the animated needle reads razor-sharp
        ctx.fillStyle = '#f5ecd4';
        ctx.beginPath();
        ctx.arc(0, 0, GAUGE_R * 0.68, 0, Math.PI * 2);
        ctx.fill();

        // Ticking crimson-brass needle
        ctx.rotate(gaugeAngleRef.current);
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -GAUGE_R * 0.56);
        ctx.stroke();

        // Center brass pivot pin
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // #6 4-BEAT VISUAL COUNT-IN BRASS JEWELS built right into the lower front trim of the organ!
      {
        const jewelY = CONSOLE_Y + CONSOLE_H * 0.892;
        const jewelSpacing = 32;
        const startX = STAGE_W / 2 - (jewelSpacing * 1.5);
        for (let b = 0; b < 4; b++) {
          const jx = startX + b * jewelSpacing;
          const isActive = b === beatInBar;
          const isDownbeat = b === 0;
          const r = isActive ? 5.2 + beatPulse * 1.6 : 4;

          ctx.save();
          // Recessed antique-brass bezel
          ctx.fillStyle = '#29170a';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(jx, jewelY, 6.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Luminous jewel core
          if (isActive) {
            ctx.shadowColor = isDownbeat ? '#fde047' : '#38bdf8';
            ctx.shadowBlur = 12;
            ctx.fillStyle = isDownbeat ? '#fef08a' : '#7dd3fc';
          } else {
            ctx.fillStyle = 'rgba(71, 85, 105, 0.55)';
          }
          ctx.beginPath();
          ctx.arc(jx, jewelY, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Golden sequencer light-bar sweep beam behind tubes when active
      if (curSweep !== null && curSweep >= 0 && curSweep < 5) {
        const sx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[curSweep];
        const beam = ctx.createLinearGradient(sx, TUBE_BASE_Y - TUBE_H - 35, sx, TUBE_BASE_Y + 15);
        beam.addColorStop(0, 'rgba(251, 191, 36, 0)');
        beam.addColorStop(0.5, 'rgba(251, 191, 36, 0.44)');
        beam.addColorStop(1, 'rgba(251, 191, 36, 0.08)');
        ctx.fillStyle = beam;
        ctx.fillRect(sx - 44, TUBE_BASE_Y - TUBE_H - 35, 88, TUBE_H + 50);
      }

      const vials = curEnc.vials;
      const maxVal = Math.max(100, ...vials);

      // 4. Draw 5 Crystal Cylinders seated flush inside the 5 measured brass rings with extra-smooth JELLY physics!
      for (let i = 0; i < 5; i++) {
        const val = vials[i] ?? 0;
        const targetFrac = Math.max(0.18, Math.min(0.86, val / maxVal));
        displayHeightsRef.current[i] +=
          (targetFrac - displayHeightsRef.current[i]) * Math.min(1, dt * 8.5);

        vialSplashRef.current[i] *= Math.pow(0.025, dt);
        liquidTiltRef.current[i] *= Math.pow(0.04, dt);
        const splash = vialSplashRef.current[i];
        const tilt = liquidTiltRef.current[i];

        const isHovered = curInteractive && hoverVialRef.current === i;
        const isSwept = curSweep === i;
        const isSelected = curSelVial === i;
        const seqStepNums: number[] = [];
        curSeq.forEach((vIdx, stepIdx) => {
          if (vIdx === i) seqStepNums.push(stepIdx + 1);
        });
        const inSequence = seqStepNums.length > 0;

        const targetGlow = isHovered || isSwept || isSelected || inSequence ? 1 : 0;
        hoverGlowRef.current[i] += (targetGlow - hoverGlowRef.current[i]) * Math.min(1, dt * 15);
        const glowAmt = hoverGlowRef.current[i];

        // Extra-smooth underdamped spring-physics JELLY bounce (k = 225, damping = 10.6)
        const restScaleY = isHovered ? 1.06 : 1 + beatPulse * 0.02 * feverBoost;
        const springForce = (restScaleY - jellyScaleYRef.current[i]) * 225;
        const damping = -jellyVelYRef.current[i] * 10.6;
        jellyVelYRef.current[i] += (springForce + damping) * dt;
        jellyScaleYRef.current[i] += jellyVelYRef.current[i] * dt;
        const sy = Math.max(0.81, Math.min(1.19, jellyScaleYRef.current[i]));
        const sxScale = 1 / Math.sqrt(sy);

        const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[i];
        const tubeLeft = cx - TUBE_W / 2;
        const tubeTop = TUBE_BASE_Y - TUBE_H;
        const pal = VIAL_PALETTES[i % VIAL_PALETTES.length];

        const isShattering = sh && sh.index === i;
        let tubeAlpha = 1;
        if (isShattering) {
          if (sh.elapsed < 0.55) {
            tubeAlpha = 0;
          } else {
            tubeAlpha = Math.min(1, (sh.elapsed - 0.55) / 0.65);
          }
        }

        // Pixel-centered engraved index label [0]..[4] on each golden brass plate
        ctx.font = '900 15px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isHovered || isSwept || inSequence ? '#78350f' : '#2b1808';
        ctx.fillText(`[${i}]`, cx, PLATE_CENTER_Y);

        if (tubeAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = tubeAlpha;
          ctx.translate(cx, TUBE_BASE_Y);
          ctx.scale(sxScale, sy);
          ctx.translate(-cx, -TUBE_BASE_Y);

          // Smooth rounded luminous aura hugging the glass silhouette
          if (glowAmt > 0.02) {
            const borderCol =
              isSelected && curOutcome === 'wrong'
                ? '#f87171'
                : (isSelected && curOutcome === 'correct') || inSequence
                  ? '#34d399'
                  : pal.glow;

            ctx.save();
            ctx.shadowColor = borderCol;
            ctx.shadowBlur = 20 * glowAmt;
            ctx.strokeStyle = borderCol;
            ctx.globalAlpha = tubeAlpha * (0.35 + 0.65 * glowAmt);
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.roundRect(tubeLeft - 3, tubeTop - 2, TUBE_W + 6, TUBE_H + 4, 24);
            ctx.stroke();

            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#fef9c3';
            ctx.globalAlpha = tubeAlpha * 0.6 * glowAmt;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.roundRect(tubeLeft - 1, tubeTop, TUBE_W + 2, TUBE_H, 22);
            ctx.stroke();
            ctx.restore();
          }

          // Animated glowing potion liquid with elastic wave slosh
          const innerLeft = tubeLeft + 9;
          const innerW = TUBE_W - 18;
          const innerTop = tubeTop + 31;
          const innerBottom = TUBE_BASE_Y - 23;
          const innerH = innerBottom - innerTop;
          const liqH = innerH * displayHeightsRef.current[i];
          const liqTop = innerBottom - liqH;

          ctx.save();
          ctx.beginPath();
          ctx.rect(innerLeft, innerTop, innerW, innerH);
          ctx.clip();

          const lGrad = ctx.createLinearGradient(innerLeft, liqTop, innerLeft, innerBottom);
          lGrad.addColorStop(0, pal.glow);
          lGrad.addColorStop(0.35, pal.fill);
          lGrad.addColorStop(1, pal.dark);

          ctx.fillStyle = lGrad;
          ctx.beginPath();
          ctx.moveTo(innerLeft, innerBottom);
          const waveAmp = 2.4 + splash * 7.2 + beatPulse * 2.8 * feverBoost;
          for (let wx = 0; wx <= innerW; wx += 3) {
            const fracX = wx / innerW - 0.5;
            const wy =
              liqTop +
              fracX * tilt * 2.2 +
              Math.sin(t * 5.2 + i * 1.4 + wx * 0.14) * waveAmp;
            ctx.lineTo(innerLeft + wx, wy);
          }
          ctx.lineTo(innerLeft + innerW, innerBottom);
          ctx.closePath();
          ctx.fill();

          // Bright meniscus surface shimmer
          ctx.fillStyle = pal.top;
          ctx.globalAlpha = tubeAlpha * 0.8;
          ctx.beginPath();
          ctx.ellipse(cx, liqTop + 1.5, innerW * 0.48, 4.4, 0, 0, Math.PI * 2);
          ctx.fill();

          // Rising luminous bubbles
          for (let b = 0; b < 5; b++) {
            const bProg = (t * (0.48 + b * 0.11) + i * 0.37 + b * 0.21) % 1;
            const bx = innerLeft + 7 + ((b * 11 + i * 7) % (innerW - 14));
            const by = innerBottom - bProg * Math.max(12, liqH - 6);
            ctx.globalAlpha = tubeAlpha * (1 - bProg) * 0.8;
            ctx.beginPath();
            ctx.arc(bx, by, 1.8 + (b % 2), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Translucent Crystal Cylinder Sprite OVER the liquid
          const tImg = cylinderImgRef.current;
          if (tImg && tImg.complete && tImg.naturalWidth > 0) {
            ctx.drawImage(tImg, tubeLeft, tubeTop, TUBE_W, TUBE_H);
          }

          // Smooth Closing Golden Rim Ring right on top of the brass cylinder rim
          if (curInteractive && !isShattering) {
            const rimY = tubeTop + 10;
            const ringRx = 25 + (1 - beatPhase) * 20;
            const ringRy = 8 + (1 - beatPhase) * 7;
            const isFocused = isHovered || hoverVialRef.current === null;
            const ringAlpha =
              (isHovered ? 0.94 : isFocused ? 0.46 : 0.16) * (0.25 + 0.75 * beatPhase);
            ctx.save();
            ctx.strokeStyle = distToSnap < 0.14 ? '#fef08a' : '#fbbf24';
            ctx.globalAlpha = tubeAlpha * ringAlpha;
            ctx.lineWidth = isHovered ? 2.8 : 1.8;
            ctx.beginPath();
            ctx.ellipse(cx, rimY, ringRx, ringRy, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Crisp numeric value badge floating above cylinder rim
          const badgeY = tubeTop - 22;
          ctx.fillStyle =
            isHovered || isSwept
              ? 'rgba(251, 191, 36, 0.96)'
              : inSequence
                ? 'rgba(16, 185, 129, 0.94)'
                : 'rgba(10, 16, 32, 0.88)';
          ctx.strokeStyle = isHovered || isSwept ? '#fef3c7' : inSequence ? '#a7f3d0' : pal.glow;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(cx - 24, badgeY - 13, 48, 24, 12);
          ctx.fill();
          ctx.stroke();

          ctx.font = '900 15px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isHovered || isSwept || inSequence ? '#0f172a' : '#f8fafc';
          ctx.fillText(String(val), cx, badgeY - 1);

          // Beat-step lock-in pill (e.g., ♪1)
          if (inSequence) {
            const label = `♪${seqStepNums.join(',')}`;
            const pillW = Math.max(36, label.length * 9 + 14);
            ctx.fillStyle = '#064e3b';
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(cx - pillW / 2, badgeY - 37, pillW, 18, 9);
            ctx.fill();
            ctx.stroke();
            ctx.font = '900 11px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.fillStyle = '#a7f3d0';
            ctx.fillText(label, cx, badgeY - 28);
          }

          ctx.restore();
        }
      }

      // Harmonic Energy Arcs linking played potions ([0] -> [2] -> [4]) with pixel-art Starlight Pulse Orb!
      if (curSeq.length >= 2) {
        ctx.save();
        const rimY = TUBE_BASE_Y - TUBE_H + 10;
        const orbImg = vfxSpritesRef.current.orb;
        for (let s = 0; s < curSeq.length - 1; s++) {
          const iA = curSeq[s];
          const iB = curSeq[s + 1];
          const xA = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[iA];
          const xB = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[iB];
          const midX = (xA + xB) / 2;
          const arcLift = Math.max(26, Math.abs(xB - xA) * 0.28) + beatPulse * 6;
          const ctrlY = rimY - arcLift;

          const grad = ctx.createLinearGradient(xA, rimY, xB, rimY);
          grad.addColorStop(0, '#fde047');
          grad.addColorStop(0.5, '#7dd3fc');
          grad.addColorStop(1, '#34d399');

          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 10;
          ctx.strokeStyle = grad;
          ctx.globalAlpha = 0.72 + beatPulse * 0.24;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(xA, rimY);
          ctx.quadraticCurveTo(midX, ctrlY, xB, rimY);
          ctx.stroke();

          const u = (t * 1.4 + s * 0.33) % 1;
          const inv = 1 - u;
          const px = inv * inv * xA + 2 * inv * u * midX + u * u * xB;
          const py = inv * inv * rimY + 2 * inv * u * ctrlY + u * u * rimY;
          if (orbImg && orbImg.complete && orbImg.naturalWidth > 0) {
            const osz = 22 + beatPulse * 5;
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 0.96;
            ctx.drawImage(orbImg, px - osz / 2, py - osz / 2, osz, osz);
          }
        }
        ctx.restore();
      }

      ctx.restore(); // End Whole-Organ Beat-Bouncing Group

      // Flying glass shards & spilling elixir droplets during Shatter -> Re-Assembly
      if (sh) {
        const isRewinding = sh.elapsed >= 0.48;
        const shardAlpha = isRewinding ? Math.max(0, 1 - (sh.elapsed - 0.55) / 0.65) : 1;
        ctx.save();
        ctx.globalAlpha = shardAlpha;
        for (const p of sh.shards) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          if (p.isLiquid) {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.w * 0.55, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = p.color;
            ctx.strokeStyle = isRewinding ? '#fde047' : '#ffffff';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(0, -p.h / 2);
            ctx.lineTo(p.w / 2, 0);
            ctx.lineTo(0, p.h / 2);
            ctx.lineTo(-p.w / 2, -p.h * 0.15);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.restore();
      }

      // 5. Expanding Chime & Harmonic Soundwave Rings
      for (let i = ringsRef.current.length - 1; i >= 0; i--) {
        const ring = ringsRef.current[i];
        ring.radius += (ring.maxRadius > 150 ? 220 : 150) * dt;
        ring.alpha -= (ring.maxRadius > 150 ? 0.65 : 1.55) * dt;
        if (ring.alpha <= 0) {
          ringsRef.current.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = Math.max(0, ring.alpha);
        ctx.lineWidth = ring.lineWidth;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 6. Floating 16-Bit Pixel-Art Musical Note Sprites!
      for (let i = notesRef.current.length - 1; i >= 0; i--) {
        const n = notesRef.current[i];
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.rot += n.vRot * dt;
        n.scale += (1 - n.scale) * Math.min(1, dt * 12);
        n.alpha -= 0.85 * dt;
        if (n.alpha <= 0) {
          notesRef.current.splice(i, 1);
          continue;
        }
        const img = noteSpritesRef.current[n.kind];
        if (img && img.complete && img.naturalWidth > 0) {
          const nh = n.size * n.scale;
          const nw = nh * (img.naturalWidth / img.naturalHeight);
          ctx.save();
          ctx.globalAlpha = Math.max(0, n.alpha);
          ctx.translate(n.x, n.y);
          ctx.rotate(n.rot);
          ctx.drawImage(img, -nw / 2, -nh / 2, nw, nh);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;

      // 7. Subtle Floating Harmony Feedback Callout
      if (calloutRef.current) {
        calloutRef.current.y -= 24 * dt;
        calloutRef.current.alpha -= 0.88 * dt;
        if (calloutRef.current.alpha <= 0) {
          calloutRef.current = null;
        } else {
          ctx.save();
          ctx.globalAlpha = Math.min(1, calloutRef.current.alpha);
          ctx.font = '900 24px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#050814';
          ctx.fillText(calloutRef.current.text, STAGE_W / 2 + 2, calloutRef.current.y + 2);
          ctx.fillStyle = calloutRef.current.color;
          ctx.fillText(calloutRef.current.text, STAGE_W / 2, calloutRef.current.y);
          ctx.restore();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [beatPhaseRef, beatCountRef]);

  const getLogicalPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * STAGE_W;
    const y = ((e.clientY - rect.top) / rect.height) * STAGE_H;
    return { x, y };
  };

  // Generous touch-friendly hitboxes aligned to the 5 exact socket centers
  const hitTestVial = (x: number, y: number): number | null => {
    for (let i = 0; i < 5; i++) {
      const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[i];
      const left = cx - TUBE_W / 2 - 12;
      const right = cx + TUBE_W / 2 + 12;
      const top = TUBE_BASE_Y - TUBE_H - 42;
      const bottom = CONSOLE_Y + CONSOLE_H * 0.62;
      if (x >= left && x <= right && y >= top && y <= bottom) {
        return i;
      }
    }
    return null;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLogicalPos(e);
    const hit = hitTestVial(x, y);
    if (hoverVialRef.current !== hit) {
      const prev = hoverVialRef.current;
      hoverVialRef.current = hit;
      if (hit !== null) {
        // Elastic jelly upward pop + gentle liquid slosh in glide direction!
        jellyVelYRef.current[hit] = 1.85;
        vialSplashRef.current[hit] = Math.max(vialSplashRef.current[hit], 0.55);
        liquidTiltRef.current[hit] = prev !== null && prev < hit ? 4.5 : -4.5;
        onGlideVial?.(hit);
      }
    }
  };

  const handlePointerLeave = () => {
    hoverVialRef.current = null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    const { x, y } = getLogicalPos(e);
    const hit = hitTestVial(x, y);
    if (hit !== null) {
      // Snappy jelly squash-and-rebound + liquid slosh + valve spin + grimoire/candle/brazier bounce + equalizer spike!
      jellyVelYRef.current[hit] = -3.6;
      grimoireJellyVelRef.current += 2.2;
      candleJellyVelRef.current += 1.4;
      brazierJellyVelRef.current += 1.85;
      grimoirePulseRef.current = Math.max(grimoirePulseRef.current, 0.45);
      vialSplashRef.current[hit] = 1;
      liquidTiltRef.current[hit] = (Math.random() > 0.5 ? 1 : -1) * 6.5;
      valveVelRef.current += 9.5;

      // Spike matching equalizer bars
      const eqCenter = Math.round(((hit + 0.5) / 5) * (EQ_COUNT - 1));
      for (let k = -1; k <= 1; k++) {
        const idx = eqCenter + k;
        if (idx >= 0 && idx < EQ_COUNT) {
          eqTargetsRef.current[idx] = Math.max(eqTargetsRef.current[idx], k === 0 ? 0.96 : 0.68);
        }
      }

      // Lock a glowing pixel-art note onto the musical staff at this potion's pitch height!
      const val = encounter.vials[hit] ?? 50;
      staffNotesRef.current.push({
        x: 0.16 + hit * 0.16,
        pitchFrac: Math.max(0.08, Math.min(0.92, val / 100)),
        kind: 'star',
        age: 0,
        isPlayerNote: true,
      });

      const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[hit];
      const pal = VIAL_PALETTES[hit % VIAL_PALETTES.length];
      ringsRef.current.push({
        x: cx,
        y: TUBE_BASE_Y - TUBE_H + 14,
        radius: 18,
        maxRadius: 88,
        color: pal.glow,
        alpha: 0.95,
        lineWidth: 2.8,
      });
      notesRef.current.push({
        x: cx,
        y: TUBE_BASE_Y - TUBE_H - 12,
        vx: (Math.random() - 0.5) * 26,
        vy: -56,
        kind: hit % 2 === 0 ? 'eighth' : 'beamed',
        alpha: 1,
        size: 30,
        scale: 0.35,
        rot: (Math.random() - 0.5) * 0.28,
        vRot: (Math.random() - 0.5) * 0.7,
      });
      onTapVial(hit);
    }
  };

  return (
    <RealmAspectStageShell
      ambientBgSrc={
        isPurified
          ? '/images/array-apothecary/stage-eden.webp'
          : tier === 'advanced'
            ? '/images/array-apothecary/stage-blight.webp'
            : tier === 'intermediate'
              ? '/images/array-apothecary/stage-dread.webp'
              : '/images/array-apothecary/stage-dusk.webp'
      }
      bgClass="bg-[#050814]"
      borderClass="border-b border-indigo-500/40"
    >
      <div className="relative aspect-[1820/560] w-full sm:h-full sm:w-auto sm:max-w-full overflow-hidden shadow-[0_0_28px_rgba(0,0,0,0.75)]">
        <canvas
          ref={canvasRef}
          width={STAGE_W}
          height={STAGE_H}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onPointerDown={handlePointerDown}
          style={{ touchAction: 'manipulation' }}
          className={`block h-full w-full select-none ${
            interactive ? 'cursor-pointer' : 'cursor-default'
          }`}
        />

      {/* Translucent Frosted Stage HUD Overlays (low opacity so conservatory & musical staff stay unobstructed!) */}
      <div className="pointer-events-none absolute left-1.5 top-1.5 sm:left-2.5 sm:top-2.5 z-30 max-w-[54%] sm:max-w-[29%] rounded-sm border border-slate-500/40 bg-[#070d18]/45 px-2 py-1 sm:px-2.5 sm:py-1.5 shadow-md backdrop-blur-[3px]">
        <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider leading-tight text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          Array Apothecary · {encounter.title}
        </div>
        <p className="hidden sm:block mt-0.5 whitespace-normal break-words text-[10.5px] italic leading-snug text-amber-50/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          &ldquo;{encounter.dialogue}&rdquo;
        </p>
      </div>
      <div className="pointer-events-none absolute right-1.5 top-1.5 sm:right-2.5 sm:top-2.5 z-30 max-w-[40%] sm:max-w-[26%] rounded-sm border border-sky-500/40 bg-[#071526]/45 px-2 py-0.5 sm:px-2.5 sm:py-1 text-right text-[9px] sm:text-[10px] font-bold text-sky-100 shadow-md backdrop-blur-[3px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        {tierCfg.cloCode}
      </div>

      {/* Subtle Translucent Bottom Pills (hidden on narrow mobile so braziers stay clear) */}
      {interactive && (
        <div className="hidden sm:block pointer-events-none absolute bottom-2 left-2.5 z-20 rounded-sm border border-amber-400/35 bg-[#070d1d]/45 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-100 backdrop-blur-[3px]">
          ♪ TAP {encounter.targetSequence.length} POTIONS IN ORDER ON THE BEAT (OR PRESS 0–4)
        </div>
      )}

      {/* BPM Tempo Pill (bottom-right) */}
      <div className="hidden sm:block pointer-events-none absolute bottom-2 right-2.5 z-20 rounded-sm border border-indigo-400/35 bg-[#070d1d]/45 px-2.5 py-1 font-mono text-[10px] font-bold text-sky-100 backdrop-blur-[3px]">
        ♩ {bpm} BPM · POTION-ORGAN
      </div>
      </div>
    </RealmAspectStageShell>
  );
}
