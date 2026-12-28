'use client';

import React, { useEffect, useRef } from 'react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import { APOTHECARY_TIERS, type ApothecaryEncounter } from '@/lib/game-engine/array-apothecary-bank';

export type ApothecaryStageOutcome = 'idle' | 'sweeping' | 'correct' | 'wrong';

type NoteSpriteKind = 'eighth' | 'beamed' | 'clef' | 'star';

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
  pitchFrac: number;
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

interface SteamPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

interface WindowStar {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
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
  elapsed: number;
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

const VIAL_PALETTES = [
  { fill: '#10b981', glow: '#34d399', top: '#a7f3d0', dark: '#065f46', rgb: '52, 211, 153' },
  { fill: '#38bdf8', glow: '#7dd3fc', top: '#e0f2fe', dark: '#0c4a6e', rgb: '125, 211, 252' },
  { fill: '#f59e0b', glow: '#fcd34d', top: '#fef3c7', dark: '#78350f', rgb: '252, 211, 77' },
  { fill: '#f43f5e', glow: '#fda4af', top: '#ffe4e6', dark: '#881337', rgb: '253, 164, 175' },
  { fill: '#a855f7', glow: '#d8b4fe', top: '#f3e8ff', dark: '#581c87', rgb: '216, 180, 254' },
];

const CONSOLE_W = 540;
const CONSOLE_H = 252;
const CONSOLE_X = (STAGE_W - CONSOLE_W) / 2;
const CONSOLE_Y = 274;

// Pixel-exact measured coordinates on organ-console.png (751x351)
const SOCKET_X_FRACS = [0.2304, 0.3722, 0.508, 0.6478, 0.7883];
const PLATE_CENTER_Y = CONSOLE_Y + CONSOLE_H * 0.4046;
const TUBE_BASE_Y = CONSOLE_Y + CONSOLE_H * 0.299;
const TUBE_W = 60;
const TUBE_H = 202;

const GAUGE_CX = CONSOLE_X + CONSOLE_W * 0.9447;
const GAUGE_CY = CONSOLE_Y + CONSOLE_H * 0.1396;
const GAUGE_R = CONSOLE_W * 0.036;

const VALVE_CX = CONSOLE_X + CONSOLE_W * 0.026;
const VALVE_CY = CONSOLE_Y + CONSOLE_H * 0.5128;
const VALVE_R = CONSOLE_W * 0.024;

// Wall torch light bloom anchors across the conservatory arches
const TORCH_SPOTS = [
  { x: 95, y: 245 },
  { x: 256, y: 250 },
  { x: 500, y: 225 },
  { x: 1320, y: 225 },
  { x: 1565, y: 250 },
  { x: 1725, y: 245 },
];

// Side-shelf enchanted glint landmarks (left hanging tuning forks + right brass armillary sphere)
const SHELF_GLINTS = [
  { x: 546, y: 274, phase: 0 },
  { x: 564, y: 294, phase: 1.6 },
  { x: 1255, y: 268, phase: 0.8 },
  { x: 1295, y: 215, phase: 2.3 },
];

const EQ_COUNT = 14;

type CanvasSpriteSource = ImageBitmap | HTMLImageElement;

function isSpriteReady(src: CanvasSpriteSource | null): src is CanvasSpriteSource {
  if (!src) return false;
  if (typeof ImageBitmap !== 'undefined' && src instanceof ImageBitmap) {
    return src.width > 0 && src.height > 0;
  }
  const img = src as HTMLImageElement;
  return img.complete && img.naturalWidth > 0;
}

function getSpriteSize(src: CanvasSpriteSource): { w: number; h: number } {
  if (typeof ImageBitmap !== 'undefined' && src instanceof ImageBitmap) {
    return { w: src.width, h: src.height };
  }
  const img = src as HTMLImageElement;
  return { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
}

async function decodeSprite(url: string): Promise<CanvasSpriteSource> {
  // Primary: fetch -> blob -> createImageBitmap (immune to img.onload cache races & DOM opacity culling)
  if (typeof window !== 'undefined' && typeof createImageBitmap === 'function') {
    try {
      const res = await fetch(url, { cache: 'force-cache' });
      if (res.ok) {
        const blob = await res.blob();
        return await createImageBitmap(blob);
      }
    } catch {
      // Fallback to HTMLImageElement below
    }
  }
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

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

  // Pre-decoded ImageBitmap / HTMLImageElement sprite refs (zero DOM culling, zero cache race)
  const consoleImgRef = useRef<CanvasSpriteSource | null>(null);
  const cylinderImgRef = useRef<CanvasSpriteSource | null>(null);
  const noteEighthRef = useRef<CanvasSpriteSource | null>(null);
  const noteBeamedRef = useRef<CanvasSpriteSource | null>(null);
  const noteClefRef = useRef<CanvasSpriteSource | null>(null);
  const noteStarRef = useRef<CanvasSpriteSource | null>(null);

  const getNoteSprite = (kind: NoteSpriteKind): CanvasSpriteSource | null => {
    if (kind === 'eighth') return noteEighthRef.current;
    if (kind === 'beamed') return noteBeamedRef.current;
    if (kind === 'clef') return noteClefRef.current;
    return noteStarRef.current;
  };

  // Smooth spring-physics jelly state per vial [0..4]
  const hoverVialRef = useRef<number | null>(null);
  const hoverGlowRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const jellyScaleYRef = useRef<number[]>([1, 1, 1, 1, 1]);
  const jellyVelYRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const liquidTiltRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const vialSplashRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const displayHeightsRef = useRef<number[]>([0.4, 0.5, 0.6, 0.45, 0.7]);

  // Whole-organ beat bop, ticking gauge needle, and reactive spinning left valve wheel
  const consoleBopYRef = useRef(1);
  const consoleBopVelRef = useRef(0);
  const gaugeAngleRef = useRef(-0.65);
  const valveAngleRef = useRef(0);
  const valveVelRef = useRef(0);
  const lastProcessedBeatRef = useRef(-1);
  const blightFlashRef = useRef(0);

  // Stained-glass equalizer bars
  const eqHeightsRef = useRef<number[]>(Array(EQ_COUNT).fill(0.18));
  const eqTargetsRef = useRef<number[]>(Array(EQ_COUNT).fill(0.18));

  // Glowing musical staff notes
  const staffNotesRef = useRef<StaffNote[]>([
    { x: 0.24, pitchFrac: 0.35, kind: 'eighth', age: 0, isPlayerNote: false },
    { x: 0.54, pitchFrac: 0.72, kind: 'beamed', age: 0, isPlayerNote: false },
    { x: 0.82, pitchFrac: 0.48, kind: 'eighth', age: 0, isPlayerNote: false },
  ]);

  // Particles, steam puffs, window stars, shatter state
  const shatterRef = useRef<ShatterState | null>(null);
  const notesRef = useRef<FloatingNote[]>([]);
  const ringsRef = useRef<ChimeRing[]>([]);
  const motesRef = useRef<AmbientMote[]>([]);
  const steamRef = useRef<SteamPuff[]>([]);
  const starsRef = useRef<WindowStar[]>([]);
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

  // Stage background URL (rendered as a native DOM <img> directly beneath the transparent canvas!)
  const bgSrc = isPurified ? tierCfg.stageBgPurified : tierCfg.stageBgCursed;

  // Pre-decode all 6 transparent sprites into GPU-ready ImageBitmaps (never skipped or GC'd!)
  useEffect(() => {
    let cancelled = false;
    const entries: Array<[string, React.MutableRefObject<CanvasSpriteSource | null>]> = [
      ['/images/array-apothecary/organ-console.png', consoleImgRef],
      ['/images/array-apothecary/crystal-cylinder.png', cylinderImgRef],
      ['/images/array-apothecary/note-eighth.png', noteEighthRef],
      ['/images/array-apothecary/note-beamed.png', noteBeamedRef],
      ['/images/array-apothecary/note-clef.png', noteClefRef],
      ['/images/array-apothecary/note-star.png', noteStarRef],
    ];
    entries.forEach(([url, ref]) => {
      void decodeSprite(url)
        .then((bmp) => {
          if (!cancelled) ref.current = bmp;
        })
        .catch(() => {});
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Spawn glass shatter -> magical rewind animation on wrong note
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

  // Sequencer sweep VFX
  useEffect(() => {
    if (activeSweepIndex === null || activeSweepIndex < 0 || activeSweepIndex >= 5) return;
    vialSplashRef.current[activeSweepIndex] = 1;
    jellyVelYRef.current[activeSweepIndex] = -2.8;
    liquidTiltRef.current[activeSweepIndex] = (Math.random() > 0.5 ? 1 : -1) * 5.5;
    valveVelRef.current += 5.5;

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

  // Celebratory note shower + steam burst on correct completion
  useEffect(() => {
    if (outcome === 'correct') {
      valveVelRef.current += 14;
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
      // Joyful brass steam burst from gauge & valve
      for (let p = 0; p < 5; p++) {
        steamRef.current.push({
          x: GAUGE_CX + (Math.random() - 0.5) * 10,
          y: GAUGE_CY - 8,
          vx: 10 + Math.random() * 20,
          vy: -36 - Math.random() * 24,
          radius: 5,
          maxRadius: 24 + Math.random() * 10,
          alpha: 0.45,
          color: '254, 243, 199',
        });
      }
    }
  }, [outcome]);

  useEffect(() => {
    if (!beatCallout) return;
    calloutRef.current = {
      text: beatCallout.text,
      color: beatCallout.color,
      alpha: 1,
      y: 98,
    };
  }, [beatCallout]);

  // Initialize ambient motes & window sky stars
  useEffect(() => {
    const arr: AmbientMote[] = [];
    for (let i = 0; i < 34; i++) {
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

    const st: WindowStar[] = [];
    for (let i = 0; i < 22; i++) {
      st.push({
        x: STAGE_W / 2 - 210 + Math.random() * 420,
        y: 65 + Math.random() * 195,
        size: 1.4 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        speed: 1.8 + Math.random() * 2.6,
      });
    }
    starsRef.current = st;
  }, []);

  // Main 60 FPS Silky-Smooth Jelly & Living Conservatory Canvas Loop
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

      // ── BEAT-EDGE TRIGGERS ──
      if (beatCount !== lastProcessedBeatRef.current) {
        lastProcessedBeatRef.current = beatCount;
        const isKick = beatInBar === 0 || beatInBar === 2;
        consoleBopVelRef.current = isKick ? -0.48 : 0.25;

        for (let i = 0; i < 5; i++) {
          jellyVelYRef.current[i] += isKick ? -0.55 : 0.28;
        }

        // Stained-glass equalizer beat pulse
        for (let e = 0; e < EQ_COUNT; e++) {
          const norm = Math.abs(e - (EQ_COUNT - 1) / 2) / ((EQ_COUNT - 1) / 2);
          const base = isKick
            ? 0.28 + (1 - norm) * 0.52 + Math.random() * 0.16
            : 0.22 + norm * 0.44 + Math.random() * 0.18;
          eqTargetsRef.current[e] = Math.min(1, base * (curStreak >= 4 ? 1.15 : 1));
        }

        // #2 Downbeat brass steam puff from gauge & left valve + colored elixir rim mist!
        if (beatInBar === 0) {
          steamRef.current.push(
            {
              x: GAUGE_CX + 2,
              y: GAUGE_CY - 10,
              vx: 6 + Math.random() * 10,
              vy: -28 - Math.random() * 14,
              radius: 4,
              maxRadius: 20,
              alpha: 0.34,
              color: '226, 232, 240',
            },
            {
              x: VALVE_CX - 4,
              y: VALVE_CY - 6,
              vx: -14 - Math.random() * 10,
              vy: -22 - Math.random() * 12,
              radius: 4,
              maxRadius: 18,
              alpha: 0.3,
              color: '226, 232, 240',
            }
          );

          // Blight subtle distant cloud-lightning shimmer on downbeats
          if (!curPurified && curTier === 'advanced') {
            blightFlashRef.current = 0.28;
          }
        }

        // Colored elixir mist rising softly from 1-2 open cylinder rims each beat
        const mistIdx = beatCount % 5;
        const mCx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[mistIdx];
        const mPal = VIAL_PALETTES[mistIdx];
        steamRef.current.push({
          x: mCx + (Math.random() - 0.5) * 18,
          y: TUBE_BASE_Y - TUBE_H + 8,
          vx: (Math.random() - 0.5) * 10,
          vy: -24 - Math.random() * 14,
          radius: 5,
          maxRadius: 22,
          alpha: 0.28,
          color: mPal.rgb,
        });

        // Combo Fever 2x+ downbeat soundwave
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

        // Combo Fever 6x+ pixel-art note shower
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

      // Spring physics: whole-organ console bop
      const cForce = (1 - consoleBopYRef.current) * 175;
      const cDamp = -consoleBopVelRef.current * 13;
      consoleBopVelRef.current += (cForce + cDamp) * dt;
      consoleBopYRef.current += consoleBopVelRef.current * dt;
      const cScaleY = Math.max(0.955, Math.min(1.04, consoleBopYRef.current));
      const cScaleX = 1 / Math.sqrt(cScaleY);

      // Ticking pressure gauge & reactive spinning left brass valve wheel
      const targetNeedle = beatInBar % 2 === 0 ? -0.78 : 0.78;
      gaugeAngleRef.current += (targetNeedle - gaugeAngleRef.current) * Math.min(1, dt * 13);
      valveAngleRef.current += valveVelRef.current * dt;
      valveVelRef.current *= Math.pow(0.05, dt);
      if (blightFlashRef.current > 0.005) {
        blightFlashRef.current *= Math.pow(0.015, dt);
      } else {
        blightFlashRef.current = 0;
      }

      // Equalizer smooth decay
      for (let e = 0; e < EQ_COUNT; e++) {
        eqTargetsRef.current[e] = Math.max(0.12, eqTargetsRef.current[e] - dt * 0.95);
        eqHeightsRef.current[e] += (eqTargetsRef.current[e] - eqHeightsRef.current[e]) * Math.min(1, dt * 16);
      }

      if (shakeRef.current > 0.1) {
        shakeRef.current *= Math.pow(0.03, dt);
      } else {
        shakeRef.current = 0;
      }

      // Advance shatter -> magical re-assembly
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
          jellyVelYRef.current[sh.index] = 2.6;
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

      // 1. Clear transparent canvas so the native DOM stage background <img> shines through!
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);

      // #3 LIVING SKY & WEATHER + STAINED-GLASS EQUALIZER clipped cleanly inside the central gothic window!
      {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(STAGE_W / 2, 295, 228, 220, 0, Math.PI, 0);
        ctx.lineTo(STAGE_W / 2 + 228, 315);
        ctx.lineTo(STAGE_W / 2 - 228, 315);
        ctx.closePath();
        ctx.clip();

        // Living sky layer per tier
        if (curPurified) {
          // Eden: gentle swaying warm golden sunbeams
          for (let b = -1; b <= 1; b++) {
            const bx = STAGE_W / 2 + b * 90 + Math.sin(t * 0.7 + b) * 18;
            const sg = ctx.createLinearGradient(bx, 50, bx + 40, 310);
            sg.addColorStop(0, `rgba(254, 240, 138, ${0.14 + beatPulse * 0.06})`);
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
          // Dusk: twinkling twilight stars
          for (const st of starsRef.current) {
            const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * st.speed + st.phase), 2);
            ctx.fillStyle = '#e0f2fe';
            ctx.globalAlpha = tw * 0.7;
            ctx.beginPath();
            ctx.arc(st.x, st.y, st.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        } else if (curTier === 'intermediate') {
          // Dread: rising volcanic ember sparks inside window
          for (const st of starsRef.current) {
            const ey = 310 - ((t * 36 * (0.5 + st.speed * 0.2) + st.phase * 40) % 245);
            const ex = st.x + Math.sin(t * 2 + st.phase) * 14;
            ctx.fillStyle = '#fb923c';
            ctx.globalAlpha = 0.55 + beatPulse * 0.3;
            ctx.beginPath();
            ctx.arc(ex, ey, st.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        } else {
          // Blight: soft distant violet cloud-lightning shimmer on downbeats + arcane wisps
          if (blightFlashRef.current > 0.01) {
            ctx.fillStyle = `rgba(216, 180, 254, ${blightFlashRef.current})`;
            ctx.fillRect(STAGE_W / 2 - 230, 50, 460, 265);
          }
          for (const st of starsRef.current) {
            const tw = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
            ctx.fillStyle = '#d8b4fe';
            ctx.globalAlpha = tw * 0.55;
            ctx.beginPath();
            ctx.arc(st.x, st.y, st.size * 1.15, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        // Stained-glass equalizer bars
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

          ctx.globalAlpha = 0.42 + eqHeightsRef.current[e] * 0.35;
          ctx.fillStyle = '#fef9c3';
          ctx.fillRect(bx + 2, by, barW - 4, 3);
        }
        ctx.restore();
      }

      // Combo Fever 4x+ spotlights
      if (curStreak >= 4) {
        const spotAlpha = curStreak >= 6 ? 0.16 + beatPulse * 0.08 : 0.09 + beatPulse * 0.05;
        ctx.save();
        for (let s = -1; s <= 1; s += 2) {
          const sway = Math.sin(t * 1.4 + s) * 35;
          const grad = ctx.createLinearGradient(
            STAGE_W / 2 + s * 110,
            0,
            STAGE_W / 2 + s * 40 + sway,
            460
          );
          grad.addColorStop(
            0,
            curStreak >= 6
              ? `rgba(253, 224, 71, ${spotAlpha})`
              : `rgba(125, 211, 252, ${spotAlpha})`
          );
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

      // Combo Fever 6x+ prismatic starlight aura
      if (curStreak >= 6) {
        const aura = ctx.createRadialGradient(STAGE_W / 2, 255, 30, STAGE_W / 2, 255, 330);
        aura.addColorStop(0, `rgba(253, 224, 71, ${0.18 + beatPulse * 0.14})`);
        aura.addColorStop(0.55, `rgba(192, 132, 252, ${0.1 + beatPulse * 0.08})`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aura;
        ctx.fillRect(STAGE_W / 2 - 340, 0, 680, 520);
      }

      // Beat-pulsing wall torch blooms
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

      // #4 ENCHANTED SIDE-SHELF GLINTS (Left hanging tuning forks + Right brass armillary sphere!)
      {
        ctx.save();
        for (const gl of SHELF_GLINTS) {
          const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * 3.2 + gl.phase), 3) * (0.55 + beatPulse * 0.45);
          if (pulse < 0.08) continue;
          const len = 7 + pulse * 9;
          ctx.globalAlpha = pulse * 0.85;
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(gl.x - len, gl.y);
          ctx.lineTo(gl.x + len, gl.y);
          ctx.moveTo(gl.x, gl.y - len);
          ctx.lineTo(gl.x, gl.y + len);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(gl.x, gl.y, 2 + pulse * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // GLOWING 5-LINE MUSICAL STAFF — centered cleanly inside the arch so top-left HUD NEVER overlaps it!
      {
        const staffLeft = STAGE_W / 2 - 196;
        const staffRight = STAGE_W / 2 + 196;
        const staffW = staffRight - staffLeft;
        const staffTop = 36;
        const lineGap = 10.5;

        ctx.save();
        for (let l = 0; l < 5; l++) {
          const ly = staffTop + l * lineGap;
          const lGrad = ctx.createLinearGradient(staffLeft, ly, staffRight, ly);
          lGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
          lGrad.addColorStop(0.16, `rgba(251, 191, 36, ${0.28 + beatPulse * 0.16})`);
          lGrad.addColorStop(0.84, `rgba(251, 191, 36, ${0.28 + beatPulse * 0.16})`);
          lGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.strokeStyle = lGrad;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(staffLeft, ly + 4);
          ctx.quadraticCurveTo(STAGE_W / 2, ly - 7 - beatPulse * 2.4, staffRight, ly + 4);
          ctx.stroke();
        }

        const clefImg = getNoteSprite('clef');
        if (isSpriteReady(clefImg)) {
          const { w: cw, h: ch } = getSpriteSize(clefImg);
          const clefH = 52 * (1 + beatPulse * 0.06);
          const clefW = clefH * (cw / ch);
          ctx.globalAlpha = 0.88;
          ctx.drawImage(
            clefImg,
            staffLeft + 24 - clefW / 2,
            staffTop + 20 - clefH / 2 + Math.sin(t * 2.5) * 2.5,
            clefW,
            clefH
          );
        }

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
          const archLift = Math.sin(sn.x * Math.PI) * 6.5;
          const ny = staffTop + (1 - sn.pitchFrac) * (lineGap * 4) - archLift;
          const edgeFade = Math.min(1, sn.x * 5, (1 - sn.x) * 5);
          const popScale = sn.isPlayerNote ? Math.min(1.15, 0.5 + sn.age * 4.5) : 1;
          const img = getNoteSprite(sn.kind);
          if (isSpriteReady(img)) {
            const { w: iw, h: ih } = getSpriteSize(img);
            const nh = (sn.isPlayerNote ? 34 : 24) * popScale * (1 + beatPulse * 0.06);
            const nw = nh * (iw / ih);
            ctx.globalAlpha = edgeFade * (sn.isPlayerNote ? 0.96 : 0.6);
            ctx.drawImage(img, nx - nw / 2, ny - nh / 2, nw, nh);
          }
        }
        ctx.restore();
      }

      // Soft outer vignette
      const vig = ctx.createRadialGradient(
        STAGE_W / 2,
        STAGE_H * 0.52,
        250,
        STAGE_W / 2,
        STAGE_H * 0.5,
        STAGE_W * 0.64
      );
      vig.addColorStop(0, 'rgba(6, 10, 22, 0)');
      vig.addColorStop(1, 'rgba(4, 7, 16, 0.34)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Ambient conservatory stardust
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

      // #2 BRASS STEAM PUFFS & RISING COLORED ELIXIR MIST
      for (let i = steamRef.current.length - 1; i >= 0; i--) {
        const sp = steamRef.current[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.radius += (sp.maxRadius - sp.radius) * Math.min(1, dt * 3.2);
        sp.alpha -= 0.24 * dt;
        if (sp.alpha <= 0.01) {
          steamRef.current.splice(i, 1);
          continue;
        }
        const sg = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, sp.radius);
        sg.addColorStop(0, `rgba(${sp.color}, ${sp.alpha})`);
        sg.addColorStop(1, `rgba(${sp.color}, 0)`);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft dais shadow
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

      // ── WHOLE-ORGAN BEAT-BOUNCING GROUP ──
      ctx.save();
      ctx.translate(STAGE_W / 2, CONSOLE_Y + CONSOLE_H - 8);
      ctx.scale(cScaleX, cScaleY);
      ctx.translate(-STAGE_W / 2, -(CONSOLE_Y + CONSOLE_H - 8));

      const cImg = consoleImgRef.current;
      if (isSpriteReady(cImg)) {
        ctx.drawImage(cImg, CONSOLE_X, CONSOLE_Y, CONSOLE_W, CONSOLE_H);
      }

      // #5 REACTIVE SPINNING LEFT BRASS VALVE WHEEL!
      {
        ctx.save();
        ctx.translate(VALVE_CX, VALVE_CY);
        ctx.rotate(valveAngleRef.current);
        ctx.strokeStyle = '#fcd34d';
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2;
        for (let sp = 0; sp < 4; sp++) {
          const a = (sp * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 2, Math.sin(a) * 2);
          ctx.lineTo(Math.cos(a) * (VALVE_R * 0.78), Math.sin(a) * (VALVE_R * 0.78));
          ctx.stroke();
        }
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Ticking brass pressure gauge metronome needle
      {
        ctx.save();
        ctx.translate(GAUGE_CX, GAUGE_CY);
        ctx.fillStyle = '#f5ecd4';
        ctx.beginPath();
        ctx.arc(0, 0, GAUGE_R * 0.68, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(gaugeAngleRef.current);
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -GAUGE_R * 0.56);
        ctx.stroke();

        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4-Beat brass LED jewels along front trim of the organ
      {
        const jewelY = CONSOLE_Y + CONSOLE_H * 0.892;
        const jewelSpacing = 32;
        const startX = STAGE_W / 2 - jewelSpacing * 1.5;
        for (let b = 0; b < 4; b++) {
          const jx = startX + b * jewelSpacing;
          const isActive = b === beatInBar;
          const isDownbeat = b === 0;
          const r = isActive ? 5.2 + beatPulse * 1.6 : 4;

          ctx.save();
          ctx.fillStyle = '#29170a';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(jx, jewelY, 6.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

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

      // Golden sequencer light-bar sweep beam behind tubes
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

      // Draw 5 Crystal Cylinders with extra-smooth JELLY spring physics
      for (let i = 0; i < 5; i++) {
        const val = vials[i] ?? 0;
        const targetFrac = Math.max(0.18, Math.min(0.86, val / maxVal));
        displayHeightsRef.current[i] +=
          (targetFrac - displayHeightsRef.current[i]) * Math.min(1, dt * 8.5);

        vialSplashRef.current[i] *= Math.pow(0.025, dt);
        liquidTiltRef.current[i] *= Math.pow(0.038, dt);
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

        // Extra-smooth silky jelly spring (k = 225, damping = 10.8)
        const restScaleY = isHovered ? 1.06 : 1 + beatPulse * 0.02 * feverBoost;
        const springForce = (restScaleY - jellyScaleYRef.current[i]) * 225;
        const damping = -jellyVelYRef.current[i] * 10.8;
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

        // Pixel-centered engraved index label [0]..[4]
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
          const waveAmp = 2.5 + splash * 7.6 + beatPulse * 3.0 * feverBoost;
          for (let wx = 0; wx <= innerW; wx += 3) {
            const fracX = wx / innerW - 0.5;
            const wy =
              liqTop +
              fracX * tilt * 2.4 +
              Math.sin(t * 5.4 + i * 1.4 + wx * 0.14) * waveAmp;
            ctx.lineTo(innerLeft + wx, wy);
          }
          ctx.lineTo(innerLeft + innerW, innerBottom);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = pal.top;
          ctx.globalAlpha = tubeAlpha * 0.82;
          ctx.beginPath();
          ctx.ellipse(cx, liqTop + 1.5, innerW * 0.48, 4.4, 0, 0, Math.PI * 2);
          ctx.fill();

          for (let b = 0; b < 5; b++) {
            const bProg = (t * (0.48 + b * 0.11) + i * 0.37 + b * 0.21) % 1;
            const bx = innerLeft + 7 + ((b * 11 + i * 7) % (innerW - 14));
            const by = innerBottom - bProg * Math.max(12, liqH - 6);
            ctx.globalAlpha = tubeAlpha * (1 - bProg) * 0.82;
            ctx.beginPath();
            ctx.arc(bx, by, 1.8 + (b % 2), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Translucent Crystal Cylinder Sprite OVER liquid
          const tImg = cylinderImgRef.current;
          if (isSpriteReady(tImg)) {
            ctx.drawImage(tImg, tubeLeft, tubeTop, TUBE_W, TUBE_H);
          }

          // Smooth Closing Golden Rim Ring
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

          // Crisp numeric value badge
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

      // #1 HARMONIC ENERGY ARCS connecting played potions in sequence ([0] -> [2] -> [4])!
      if (curSeq.length >= 2) {
        ctx.save();
        const rimY = TUBE_BASE_Y - TUBE_H + 10;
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
          ctx.globalAlpha = 0.68 + beatPulse * 0.26;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(xA, rimY);
          ctx.quadraticCurveTo(midX, ctrlY, xB, rimY);
          ctx.stroke();

          // Traveling starlight pulse orb zipping along the harmonic arc!
          const u = (t * 1.45 + s * 0.33) % 1;
          const inv = 1 - u;
          const px = inv * inv * xA + 2 * inv * u * midX + u * u * xB;
          const py = inv * inv * rimY + 2 * inv * u * ctrlY + u * u * rimY;
          ctx.fillStyle = '#fef9c3';
          ctx.globalAlpha = 0.95;
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fill();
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

      // Expanding Chime & Harmonic Soundwave Rings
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

      // Floating 16-Bit Pixel-Art Musical Note Sprites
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
        const img = getNoteSprite(n.kind);
        if (isSpriteReady(img)) {
          const { w: iw, h: ih } = getSpriteSize(img);
          const nh = n.size * n.scale;
          const nw = nh * (iw / ih);
          ctx.save();
          ctx.globalAlpha = Math.max(0, n.alpha);
          ctx.translate(n.x, n.y);
          ctx.rotate(n.rot);
          ctx.drawImage(img, -nw / 2, -nh / 2, nw, nh);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;

      // Subtle Floating Harmony Callout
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
        jellyVelYRef.current[hit] = 2.05;
        vialSplashRef.current[hit] = Math.max(vialSplashRef.current[hit], 0.58);
        liquidTiltRef.current[hit] = prev !== null && prev < hit ? 5 : -5;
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
      jellyVelYRef.current[hit] = -3.6;
      vialSplashRef.current[hit] = 1;
      liquidTiltRef.current[hit] = (Math.random() > 0.5 ? 1 : -1) * 6.5;
      // Spin the left brass valve wheel on every strike!
      valveVelRef.current += 9.5;

      const eqCenter = Math.round(((hit + 0.5) / 5) * (EQ_COUNT - 1));
      for (let k = -1; k <= 1; k++) {
        const idx = eqCenter + k;
        if (idx >= 0 && idx < EQ_COUNT) {
          eqTargetsRef.current[idx] = Math.max(eqTargetsRef.current[idx], k === 0 ? 0.96 : 0.68);
        }
      }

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
    <div className="relative w-full overflow-hidden border-b border-indigo-500/40 bg-[#050814]">
      {/* Native DOM Stage Background Image — 100% browser-native, zero detached Image() race */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={bgSrc}
        alt="Array Apothecary Conservatory Stage"
        loading="eager"
        decoding="sync"
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
      />

      <canvas
        ref={canvasRef}
        width={STAGE_W}
        height={STAGE_H}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        style={{ touchAction: 'manipulation' }}
        className={`relative z-10 block w-full aspect-[1820/560] select-none ${
          interactive ? 'cursor-pointer' : 'cursor-default'
        }`}
      />

      {/* Translucent Frosted Stage HUD Overlays (low opacity so conservatory & musical staff stay 100% unobstructed!) */}
      <div className="pointer-events-none absolute left-2.5 top-2.5 z-30 max-w-[29%] rounded-sm border border-slate-500/40 bg-[#070d18]/45 px-2.5 py-1.5 shadow-md backdrop-blur-[3px]">
        <div className="text-[10px] font-black uppercase tracking-wider leading-tight text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          Array Apothecary · {encounter.title}
        </div>
        <p className="mt-0.5 whitespace-normal break-words text-[10.5px] italic leading-snug text-amber-50/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          &ldquo;{encounter.dialogue}&rdquo;
        </p>
      </div>
      <div className="pointer-events-none absolute right-2.5 top-2.5 z-30 max-w-[26%] rounded-sm border border-sky-500/40 bg-[#071526]/45 px-2.5 py-1 text-right text-[10px] font-bold text-sky-100 shadow-md backdrop-blur-[3px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        {tierCfg.cloCode}
      </div>

      {/* Subtle Translucent Bottom Pills */}
      {interactive && (
        <div className="pointer-events-none absolute bottom-2 left-2.5 z-20 rounded-sm border border-amber-400/35 bg-[#070d1d]/45 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-100 backdrop-blur-[3px]">
          ♪ TAP {encounter.targetSequence.length} POTIONS IN ORDER ON THE BEAT (OR PRESS 0–4)
        </div>
      )}

      <div className="pointer-events-none absolute bottom-2 right-2.5 z-20 rounded-sm border border-indigo-400/35 bg-[#070d1d]/45 px-2.5 py-1 font-mono text-[10px] font-bold text-sky-100 backdrop-blur-[3px]">
        ♩ {bpm} BPM · POTION-ORGAN
      </div>
    </div>
  );
}
