'use client';

import React, { useEffect, useRef } from 'react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import { APOTHECARY_TIERS, type ApothecaryEncounter } from '@/lib/game-engine/array-apothecary-bank';

export type ApothecaryStageOutcome = 'idle' | 'sweeping' | 'correct' | 'wrong';

interface FloatingNote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  symbol: string;
  color: string;
  alpha: number;
  size: number;
  scale: number;
  rot: number;
  vRot: number;
}

interface StaffNote {
  x: number;
  pitchFrac: number;
  symbol: string;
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

// Percentage helpers for 100% responsive native DOM <img> overlays matching 1820x560 canvas coordinates
const pctX = (x: number) => `${(x / STAGE_W) * 100}%`;
const pctY = (y: number) => `${(y / STAGE_H) * 100}%`;

const TORCH_SPOTS = [
  { x: 95, y: 245 },
  { x: 256, y: 250 },
  { x: 500, y: 225 },
  { x: 1320, y: 225 },
  { x: 1565, y: 250 },
  { x: 1725, y: 245 },
];

const SHELF_GLINTS = [
  { x: 546, y: 274, phase: 0 },
  { x: 564, y: 294, phase: 1.6 },
  { x: 1255, y: 268, phase: 0.8 },
  { x: 1295, y: 215, phase: 2.3 },
];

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
  // Dual-canvas + native DOM <img> sandwich (ZERO ctx.drawImage calls — 100% immune to Chrome Canvas2D image bugs!)
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const organGroupRef = useRef<HTMLDivElement | null>(null);
  const cylindersGroupRef = useRef<HTMLDivElement | null>(null);
  const cylinderElRefs = useRef<Array<HTMLImageElement | null>>([null, null, null, null, null]);
  const clefElRef = useRef<HTMLImageElement | null>(null);

  const tierCfg = APOTHECARY_TIERS[tier];
  const bgSrc = isPurified ? tierCfg.stageBgPurified : tierCfg.stageBgCursed;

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
    { x: 0.26, pitchFrac: 0.35, symbol: '♪', age: 0, isPlayerNote: false },
    { x: 0.56, pitchFrac: 0.72, symbol: '♫', age: 0, isPlayerNote: false },
    { x: 0.84, pitchFrac: 0.48, symbol: '♪', age: 0, isPlayerNote: false },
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
    const syms = ['♪', '♫', '✦'];
    for (let k = 0; k < 2; k++) {
      notesRef.current.push({
        x: cx + (Math.random() - 0.5) * 32,
        y: cy - 22,
        vx: (Math.random() - 0.5) * 28,
        vy: -52 - Math.random() * 38,
        symbol: syms[(activeSweepIndex + k) % syms.length],
        color: pal.top,
        alpha: 1,
        size: 24 + Math.random() * 8,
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
      const syms = ['♪', '♫', '✦', '✧'];
      for (let i = 0; i < 10; i++) {
        notesRef.current.push({
          x: STAGE_W * 0.36 + Math.random() * (STAGE_W * 0.28),
          y: 235 + Math.random() * 55,
          vx: (Math.random() - 0.5) * 58,
          vy: -68 - Math.random() * 54,
          symbol: syms[i % syms.length],
          color: '#fde68a',
          alpha: 1,
          size: 24 + Math.random() * 10,
          scale: 0.35,
          rot: (Math.random() - 0.5) * 0.4,
          vRot: (Math.random() - 0.5) * 0.9,
        });
      }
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

  // Main 60 FPS Dual-Canvas + Native DOM Jelly Loop (ZERO ctx.drawImage!)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const bgCanvas = bgCanvasRef.current;
      const fxCanvas = fxCanvasRef.current;
      if (!bgCanvas || !fxCanvas) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const bgCtx = bgCanvas.getContext('2d');
      const fxCtx = fxCanvas.getContext('2d');
      if (!bgCtx || !fxCtx) {
        rafId = requestAnimationFrame(render);
        return;
      }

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

        for (let e = 0; e < EQ_COUNT; e++) {
          const norm = Math.abs(e - (EQ_COUNT - 1) / 2) / ((EQ_COUNT - 1) / 2);
          const base = isKick
            ? 0.28 + (1 - norm) * 0.52 + Math.random() * 0.16
            : 0.22 + norm * 0.44 + Math.random() * 0.18;
          eqTargetsRef.current[e] = Math.min(1, base * (curStreak >= 4 ? 1.15 : 1));
        }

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

          if (!curPurified && curTier === 'advanced') {
            blightFlashRef.current = 0.28;
          }
        }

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

        if (curStreak >= 6) {
          notesRef.current.push({
            x: STAGE_W * 0.34 + Math.random() * (STAGE_W * 0.32),
            y: 120 + Math.random() * 90,
            vx: (Math.random() - 0.5) * 30,
            vy: -38 - Math.random() * 32,
            symbol: beatInBar % 2 === 0 ? '✦' : '♫',
            color: '#fde047',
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

      const targetNeedle = beatInBar % 2 === 0 ? -0.78 : 0.78;
      gaugeAngleRef.current += (targetNeedle - gaugeAngleRef.current) * Math.min(1, dt * 13);
      valveAngleRef.current += valveVelRef.current * dt;
      valveVelRef.current *= Math.pow(0.05, dt);
      if (blightFlashRef.current > 0.005) {
        blightFlashRef.current *= Math.pow(0.015, dt);
      } else {
        blightFlashRef.current = 0;
      }

      for (let e = 0; e < EQ_COUNT; e++) {
        eqTargetsRef.current[e] = Math.max(0.12, eqTargetsRef.current[e] - dt * 0.95);
        eqHeightsRef.current[e] += (eqTargetsRef.current[e] - eqHeightsRef.current[e]) * Math.min(1, dt * 16);
      }

      if (shakeRef.current > 0.1) {
        shakeRef.current *= Math.pow(0.03, dt);
      } else {
        shakeRef.current = 0;
      }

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
                symbol: '✦',
                color: '#fde047',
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

      const shakeX = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current * 1.4 : 0;
      const shakeY = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current : 0;

      // Sync DOM Treble Clef bobbing smoothly
      if (clefElRef.current) {
        const clefScale = 1 + beatPulse * 0.06;
        const clefBob = Math.sin(t * 2.5) * 2.5;
        clefElRef.current.style.transform = `translate(-50%, -50%) translateY(${clefBob}px) scale(${clefScale})`;
      }

      // Sync whole-organ DOM group transform (organ-console.png + 5 crystal-cylinder.pngs stay 100% locked!)
      const organTransform = `translate(${shakeX * 0.45}px, ${shakeY * 0.45}px) scale(${cScaleX}, ${cScaleY})`;
      if (organGroupRef.current) {
        organGroupRef.current.style.transform = organTransform;
      }
      if (cylindersGroupRef.current) {
        cylindersGroupRef.current.style.transform = organTransform;
      }

      // ======================================================================
      // LAYER 1 (bgCanvas): Sky, Equalizer, Spotlights, Torches, Glints, Staff, Liquids!
      // ======================================================================
      bgCtx.clearRect(0, 0, STAGE_W, STAGE_H);
      bgCtx.save();
      if (shakeRef.current > 0) bgCtx.translate(shakeX, shakeY);

      // Living Sky & Weather + Stained-Glass Equalizer clipped inside gothic arch
      {
        bgCtx.save();
        bgCtx.beginPath();
        bgCtx.ellipse(STAGE_W / 2, 295, 228, 220, 0, Math.PI, 0);
        bgCtx.lineTo(STAGE_W / 2 + 228, 315);
        bgCtx.lineTo(STAGE_W / 2 - 228, 315);
        bgCtx.closePath();
        bgCtx.clip();

        if (curPurified) {
          for (let b = -1; b <= 1; b++) {
            const bx = STAGE_W / 2 + b * 90 + Math.sin(t * 0.7 + b) * 18;
            const sg = bgCtx.createLinearGradient(bx, 50, bx + 40, 310);
            sg.addColorStop(0, `rgba(254, 240, 138, ${0.14 + beatPulse * 0.06})`);
            sg.addColorStop(1, 'rgba(254, 240, 138, 0)');
            bgCtx.fillStyle = sg;
            bgCtx.beginPath();
            bgCtx.moveTo(bx - 22, 40);
            bgCtx.lineTo(bx + 22, 40);
            bgCtx.lineTo(bx + 65, 315);
            bgCtx.lineTo(bx - 15, 315);
            bgCtx.closePath();
            bgCtx.fill();
          }
        } else if (curTier === 'easy') {
          for (const st of starsRef.current) {
            const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * st.speed + st.phase), 2);
            bgCtx.fillStyle = '#e0f2fe';
            bgCtx.globalAlpha = tw * 0.7;
            bgCtx.beginPath();
            bgCtx.arc(st.x, st.y, st.size, 0, Math.PI * 2);
            bgCtx.fill();
          }
          bgCtx.globalAlpha = 1;
        } else if (curTier === 'intermediate') {
          for (const st of starsRef.current) {
            const ey = 310 - ((t * 36 * (0.5 + st.speed * 0.2) + st.phase * 40) % 245);
            const ex = st.x + Math.sin(t * 2 + st.phase) * 14;
            bgCtx.fillStyle = '#fb923c';
            bgCtx.globalAlpha = 0.55 + beatPulse * 0.3;
            bgCtx.beginPath();
            bgCtx.arc(ex, ey, st.size, 0, Math.PI * 2);
            bgCtx.fill();
          }
          bgCtx.globalAlpha = 1;
        } else {
          if (blightFlashRef.current > 0.01) {
            bgCtx.fillStyle = `rgba(216, 180, 254, ${blightFlashRef.current})`;
            bgCtx.fillRect(STAGE_W / 2 - 230, 50, 460, 265);
          }
          for (const st of starsRef.current) {
            const tw = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
            bgCtx.fillStyle = '#d8b4fe';
            bgCtx.globalAlpha = tw * 0.55;
            bgCtx.beginPath();
            bgCtx.arc(st.x, st.y, st.size * 1.15, 0, Math.PI * 2);
            bgCtx.fill();
          }
          bgCtx.globalAlpha = 1;
        }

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
          const g = bgCtx.createLinearGradient(bx, by, bx, eqBaseY);
          g.addColorStop(0, eqColorTop);
          g.addColorStop(1, eqColorBot);
          bgCtx.globalAlpha = 0.24 + eqHeightsRef.current[e] * 0.26;
          bgCtx.fillStyle = g;
          bgCtx.beginPath();
          bgCtx.roundRect(bx, by, barW, h, [8, 8, 2, 2]);
          bgCtx.fill();

          bgCtx.globalAlpha = 0.42 + eqHeightsRef.current[e] * 0.35;
          bgCtx.fillStyle = '#fef9c3';
          bgCtx.fillRect(bx + 2, by, barW - 4, 3);
        }
        bgCtx.restore();
      }

      // Combo Fever 4x+ spotlights & 6x+ prismatic aura
      if (curStreak >= 4) {
        const spotAlpha = curStreak >= 6 ? 0.16 + beatPulse * 0.08 : 0.09 + beatPulse * 0.05;
        bgCtx.save();
        for (let s = -1; s <= 1; s += 2) {
          const sway = Math.sin(t * 1.4 + s) * 35;
          const grad = bgCtx.createLinearGradient(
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
          bgCtx.fillStyle = grad;
          bgCtx.beginPath();
          bgCtx.moveTo(STAGE_W / 2 + s * 150, 0);
          bgCtx.lineTo(STAGE_W / 2 + s * 60, 0);
          bgCtx.lineTo(STAGE_W / 2 - s * 40 + sway, 470);
          bgCtx.lineTo(STAGE_W / 2 + s * 220 + sway, 470);
          bgCtx.closePath();
          bgCtx.fill();
        }
        bgCtx.restore();
      }

      if (curStreak >= 6) {
        const aura = bgCtx.createRadialGradient(STAGE_W / 2, 255, 30, STAGE_W / 2, 255, 330);
        aura.addColorStop(0, `rgba(253, 224, 71, ${0.18 + beatPulse * 0.14})`);
        aura.addColorStop(0.55, `rgba(192, 132, 252, ${0.1 + beatPulse * 0.08})`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
        bgCtx.fillStyle = aura;
        bgCtx.fillRect(STAGE_W / 2 - 340, 0, 680, 520);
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
          const tg = bgCtx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, r);
          tg.addColorStop(0, `rgba(${torchRGB}, ${torchIntensity})`);
          tg.addColorStop(1, `rgba(${torchRGB}, 0)`);
          bgCtx.fillStyle = tg;
          bgCtx.beginPath();
          bgCtx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
          bgCtx.fill();
        }
      }

      // Enchanted side-shelf glints
      {
        bgCtx.save();
        for (const gl of SHELF_GLINTS) {
          const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * 3.2 + gl.phase), 3) * (0.55 + beatPulse * 0.45);
          if (pulse < 0.08) continue;
          const len = 7 + pulse * 9;
          bgCtx.globalAlpha = pulse * 0.85;
          bgCtx.strokeStyle = '#fef08a';
          bgCtx.lineWidth = 1.6;
          bgCtx.beginPath();
          bgCtx.moveTo(gl.x - len, gl.y);
          bgCtx.lineTo(gl.x + len, gl.y);
          bgCtx.moveTo(gl.x, gl.y - len);
          bgCtx.lineTo(gl.x, gl.y + len);
          bgCtx.stroke();

          bgCtx.fillStyle = '#ffffff';
          bgCtx.beginPath();
          bgCtx.arc(gl.x, gl.y, 2 + pulse * 1.5, 0, Math.PI * 2);
          bgCtx.fill();
        }
        bgCtx.restore();
      }

      // Glowing 5-Line Musical Staff + drifting golden notes
      {
        const staffLeft = STAGE_W / 2 - 196;
        const staffRight = STAGE_W / 2 + 196;
        const staffW = staffRight - staffLeft;
        const staffTop = 36;
        const lineGap = 10.5;

        bgCtx.save();
        for (let l = 0; l < 5; l++) {
          const ly = staffTop + l * lineGap;
          const lGrad = bgCtx.createLinearGradient(staffLeft, ly, staffRight, ly);
          lGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
          lGrad.addColorStop(0.16, `rgba(251, 191, 36, ${0.32 + beatPulse * 0.18})`);
          lGrad.addColorStop(0.84, `rgba(251, 191, 36, ${0.32 + beatPulse * 0.18})`);
          lGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
          bgCtx.strokeStyle = lGrad;
          bgCtx.lineWidth = 1.3;
          bgCtx.beginPath();
          bgCtx.moveTo(staffLeft, ly + 4);
          bgCtx.quadraticCurveTo(STAGE_W / 2, ly - 7 - beatPulse * 2.4, staffRight, ly + 4);
          bgCtx.stroke();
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
              sn.x = 0.15;
              sn.pitchFrac = 0.15 + Math.random() * 0.7;
            }
          }
          const nx = staffLeft + sn.x * staffW;
          const archLift = Math.sin(sn.x * Math.PI) * 6.5;
          const ny = staffTop + (1 - sn.pitchFrac) * (lineGap * 4) - archLift;
          const edgeFade = Math.min(1, sn.x * 5, (1 - sn.x) * 5);
          const popScale = sn.isPlayerNote ? Math.min(1.18, 0.5 + sn.age * 4.5) : 1;
          bgCtx.save();
          bgCtx.globalAlpha = edgeFade * (sn.isPlayerNote ? 0.98 : 0.72);
          bgCtx.shadowColor = sn.isPlayerNote ? '#fde047' : '#f59e0b';
          bgCtx.shadowBlur = sn.isPlayerNote ? 12 : 6;
          bgCtx.font = `900 ${Math.round((sn.isPlayerNote ? 26 : 20) * popScale)}px ui-sans-serif, system-ui, sans-serif`;
          bgCtx.textAlign = 'center';
          bgCtx.textBaseline = 'middle';
          bgCtx.fillStyle = sn.isPlayerNote ? '#fef08a' : '#fcd34d';
          bgCtx.fillText(sn.symbol, nx, ny);
          bgCtx.restore();
        }
        bgCtx.restore();
      }

      // Ambient conservatory stardust & steam puffs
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
        bgCtx.globalAlpha = Math.min(1, m.alpha * tw * (1 + beatPulse * 0.35));
        bgCtx.fillStyle = moteColor;
        const sz = m.size * (1 + beatPulse * 0.28);
        bgCtx.fillRect(Math.round(m.x), Math.round(m.y), sz, sz);
      }
      bgCtx.globalAlpha = 1;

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
        const sg = bgCtx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, sp.radius);
        sg.addColorStop(0, `rgba(${sp.color}, ${sp.alpha})`);
        sg.addColorStop(1, `rgba(${sp.color}, 0)`);
        bgCtx.fillStyle = sg;
        bgCtx.beginPath();
        bgCtx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
        bgCtx.fill();
      }

      // Soft dais shadow
      bgCtx.fillStyle = 'rgba(0, 0, 0, 0.46)';
      bgCtx.beginPath();
      bgCtx.ellipse(
        STAGE_W / 2,
        CONSOLE_Y + CONSOLE_H - 12,
        CONSOLE_W * 0.48 * cScaleX,
        22,
        0,
        0,
        Math.PI * 2
      );
      bgCtx.fill();

      // Golden sequencer sweep beam + 5 Glowing Animated Liquids (rendered right BEHIND the 5 translucent DOM crystal cylinders!)
      bgCtx.save();
      bgCtx.translate(STAGE_W / 2, CONSOLE_Y + CONSOLE_H - 8);
      bgCtx.scale(cScaleX, cScaleY);
      bgCtx.translate(-STAGE_W / 2, -(CONSOLE_Y + CONSOLE_H - 8));

      if (curSweep !== null && curSweep >= 0 && curSweep < 5) {
        const sx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[curSweep];
        const beam = bgCtx.createLinearGradient(sx, TUBE_BASE_Y - TUBE_H - 35, sx, TUBE_BASE_Y + 15);
        beam.addColorStop(0, 'rgba(251, 191, 36, 0)');
        beam.addColorStop(0.5, 'rgba(251, 191, 36, 0.44)');
        beam.addColorStop(1, 'rgba(251, 191, 36, 0.08)');
        bgCtx.fillStyle = beam;
        bgCtx.fillRect(sx - 44, TUBE_BASE_Y - TUBE_H - 35, 88, TUBE_H + 50);
      }

      const vials = curEnc.vials;
      const maxVal = Math.max(100, ...vials);
      const syArr: number[] = [];
      const sxArr: number[] = [];
      const alphaArr: number[] = [];
      const glowArr: number[] = [];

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
        const inSequence = curSeq.includes(i);

        const targetGlow = isHovered || isSwept || isSelected || inSequence ? 1 : 0;
        hoverGlowRef.current[i] += (targetGlow - hoverGlowRef.current[i]) * Math.min(1, dt * 15);
        const glowAmt = hoverGlowRef.current[i];

        const restScaleY = isHovered ? 1.06 : 1 + beatPulse * 0.02 * feverBoost;
        const springForce = (restScaleY - jellyScaleYRef.current[i]) * 225;
        const damping = -jellyVelYRef.current[i] * 10.8;
        jellyVelYRef.current[i] += (springForce + damping) * dt;
        jellyScaleYRef.current[i] += jellyVelYRef.current[i] * dt;
        const sy = Math.max(0.81, Math.min(1.19, jellyScaleYRef.current[i]));
        const sxScale = 1 / Math.sqrt(sy);

        const isShattering = sh && sh.index === i;
        let tubeAlpha = 1;
        if (isShattering) {
          tubeAlpha = sh.elapsed < 0.55 ? 0 : Math.min(1, (sh.elapsed - 0.55) / 0.65);
        }

        syArr.push(sy);
        sxArr.push(sxScale);
        alphaArr.push(tubeAlpha);
        glowArr.push(glowAmt);

        // Drive native DOM <img src="crystal-cylinder.png" /> smoothly at 60 FPS!
        const cylEl = cylinderElRefs.current[i];
        if (cylEl) {
          cylEl.style.transform = `scale(${sxScale}, ${sy})`;
          cylEl.style.opacity = String(tubeAlpha);
        }

        if (tubeAlpha > 0.02) {
          const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[i];
          const tubeLeft = cx - TUBE_W / 2;
          const tubeTop = TUBE_BASE_Y - TUBE_H;
          const pal = VIAL_PALETTES[i % VIAL_PALETTES.length];

          bgCtx.save();
          bgCtx.globalAlpha = tubeAlpha;
          bgCtx.translate(cx, TUBE_BASE_Y);
          bgCtx.scale(sxScale, sy);
          bgCtx.translate(-cx, -TUBE_BASE_Y);

          const innerLeft = tubeLeft + 9;
          const innerW = TUBE_W - 18;
          const innerTop = tubeTop + 31;
          const innerBottom = TUBE_BASE_Y - 23;
          const innerH = innerBottom - innerTop;
          const liqH = innerH * displayHeightsRef.current[i];
          const liqTop = innerBottom - liqH;

          bgCtx.save();
          bgCtx.beginPath();
          bgCtx.rect(innerLeft, innerTop, innerW, innerH);
          bgCtx.clip();

          const lGrad = bgCtx.createLinearGradient(innerLeft, liqTop, innerLeft, innerBottom);
          lGrad.addColorStop(0, pal.glow);
          lGrad.addColorStop(0.35, pal.fill);
          lGrad.addColorStop(1, pal.dark);

          bgCtx.fillStyle = lGrad;
          bgCtx.beginPath();
          bgCtx.moveTo(innerLeft, innerBottom);
          const waveAmp = 2.5 + splash * 7.6 + beatPulse * 3.0 * feverBoost;
          for (let wx = 0; wx <= innerW; wx += 3) {
            const fracX = wx / innerW - 0.5;
            const wy =
              liqTop +
              fracX * tilt * 2.4 +
              Math.sin(t * 5.4 + i * 1.4 + wx * 0.14) * waveAmp;
            bgCtx.lineTo(innerLeft + wx, wy);
          }
          bgCtx.lineTo(innerLeft + innerW, innerBottom);
          bgCtx.closePath();
          bgCtx.fill();

          bgCtx.fillStyle = pal.top;
          bgCtx.globalAlpha = tubeAlpha * 0.82;
          bgCtx.beginPath();
          bgCtx.ellipse(cx, liqTop + 1.5, innerW * 0.48, 4.4, 0, 0, Math.PI * 2);
          bgCtx.fill();

          for (let b = 0; b < 5; b++) {
            const bProg = (t * (0.48 + b * 0.11) + i * 0.37 + b * 0.21) % 1;
            const bx = innerLeft + 7 + ((b * 11 + i * 7) % (innerW - 14));
            const by = innerBottom - bProg * Math.max(12, liqH - 6);
            bgCtx.globalAlpha = tubeAlpha * (1 - bProg) * 0.82;
            bgCtx.beginPath();
            bgCtx.arc(bx, by, 1.8 + (b % 2), 0, Math.PI * 2);
            bgCtx.fill();
          }
          bgCtx.restore();
          bgCtx.restore();
        }
      }

      bgCtx.restore(); // End whole-organ transform on bgCanvas
      bgCtx.restore(); // End shake on bgCanvas

      // ======================================================================
      // LAYER 2 (fxCanvas — z-40 ABOVE DOM organ-console.png & crystal-cylinder.png!):
      // Front-facing details: [0..4] plates, gauge needle, spinning valve, 4-beat jewels,
      // smooth rounded hover borders, closing rim rings, badges, harmonic arcs, shards & notes!
      // ======================================================================
      fxCtx.clearRect(0, 0, STAGE_W, STAGE_H);
      fxCtx.save();
      if (shakeRef.current > 0) fxCtx.translate(shakeX, shakeY);

      fxCtx.save();
      fxCtx.translate(STAGE_W / 2, CONSOLE_Y + CONSOLE_H - 8);
      fxCtx.scale(cScaleX, cScaleY);
      fxCtx.translate(-STAGE_W / 2, -(CONSOLE_Y + CONSOLE_H - 8));

      // Reactive spinning left brass valve wheel
      {
        fxCtx.save();
        fxCtx.translate(VALVE_CX, VALVE_CY);
        fxCtx.rotate(valveAngleRef.current);
        fxCtx.strokeStyle = '#fcd34d';
        fxCtx.globalAlpha = 0.72;
        fxCtx.lineWidth = 2;
        for (let sp = 0; sp < 4; sp++) {
          const a = (sp * Math.PI) / 2;
          fxCtx.beginPath();
          fxCtx.moveTo(Math.cos(a) * 2, Math.sin(a) * 2);
          fxCtx.lineTo(Math.cos(a) * (VALVE_R * 0.78), Math.sin(a) * (VALVE_R * 0.78));
          fxCtx.stroke();
        }
        fxCtx.fillStyle = '#f59e0b';
        fxCtx.beginPath();
        fxCtx.arc(0, 0, 2.8, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }

      // Ticking brass pressure gauge metronome needle
      {
        fxCtx.save();
        fxCtx.translate(GAUGE_CX, GAUGE_CY);
        fxCtx.fillStyle = '#f5ecd4';
        fxCtx.beginPath();
        fxCtx.arc(0, 0, GAUGE_R * 0.68, 0, Math.PI * 2);
        fxCtx.fill();

        fxCtx.rotate(gaugeAngleRef.current);
        fxCtx.strokeStyle = '#991b1b';
        fxCtx.lineWidth = 2.2;
        fxCtx.lineCap = 'round';
        fxCtx.beginPath();
        fxCtx.moveTo(0, 2);
        fxCtx.lineTo(0, -GAUGE_R * 0.56);
        fxCtx.stroke();

        fxCtx.fillStyle = '#78350f';
        fxCtx.beginPath();
        fxCtx.arc(0, 0, 2.4, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }

      // 4-Beat recessed brass LED jewels
      {
        const jewelY = CONSOLE_Y + CONSOLE_H * 0.892;
        const jewelSpacing = 32;
        const startX = STAGE_W / 2 - jewelSpacing * 1.5;
        for (let b = 0; b < 4; b++) {
          const jx = startX + b * jewelSpacing;
          const isActive = b === beatInBar;
          const isDownbeat = b === 0;
          const r = isActive ? 5.2 + beatPulse * 1.6 : 4;

          fxCtx.save();
          fxCtx.fillStyle = '#29170a';
          fxCtx.strokeStyle = '#b45309';
          fxCtx.lineWidth = 1.4;
          fxCtx.beginPath();
          fxCtx.arc(jx, jewelY, 6.8, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.stroke();

          if (isActive) {
            fxCtx.shadowColor = isDownbeat ? '#fde047' : '#38bdf8';
            fxCtx.shadowBlur = 12;
            fxCtx.fillStyle = isDownbeat ? '#fef08a' : '#7dd3fc';
          } else {
            fxCtx.fillStyle = 'rgba(71, 85, 105, 0.55)';
          }
          fxCtx.beginPath();
          fxCtx.arc(jx, jewelY, r, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();
        }
      }

      // Per-cylinder overlays: [0..4] plates, smooth jelly glow border, closing rim rings, value badges & ♪step pills
      for (let i = 0; i < 5; i++) {
        const val = vials[i] ?? 0;
        const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[i];
        const tubeLeft = cx - TUBE_W / 2;
        const tubeTop = TUBE_BASE_Y - TUBE_H;
        const pal = VIAL_PALETTES[i % VIAL_PALETTES.length];
        const isHovered = curInteractive && hoverVialRef.current === i;
        const isSwept = curSweep === i;
        const isSelected = curSelVial === i;
        const seqStepNums: number[] = [];
        curSeq.forEach((vIdx, stepIdx) => {
          if (vIdx === i) seqStepNums.push(stepIdx + 1);
        });
        const inSequence = seqStepNums.length > 0;
        const sy = syArr[i];
        const sxScale = sxArr[i];
        const tubeAlpha = alphaArr[i];
        const glowAmt = glowArr[i];
        const isShattering = sh && sh.index === i;

        // Engraved index plate label [0]..[4]
        fxCtx.font = '900 15px ui-monospace, SFMono-Regular, Menlo, monospace';
        fxCtx.textAlign = 'center';
        fxCtx.textBaseline = 'middle';
        fxCtx.fillStyle = isHovered || isSwept || inSequence ? '#78350f' : '#2b1808';
        fxCtx.fillText(`[${i}]`, cx, PLATE_CENTER_Y);

        if (tubeAlpha > 0.02) {
          fxCtx.save();
          fxCtx.globalAlpha = tubeAlpha;
          fxCtx.translate(cx, TUBE_BASE_Y);
          fxCtx.scale(sxScale, sy);
          fxCtx.translate(-cx, -TUBE_BASE_Y);

          if (glowAmt > 0.02) {
            const borderCol =
              isSelected && curOutcome === 'wrong'
                ? '#f87171'
                : (isSelected && curOutcome === 'correct') || inSequence
                  ? '#34d399'
                  : pal.glow;

            fxCtx.save();
            fxCtx.shadowColor = borderCol;
            fxCtx.shadowBlur = 20 * glowAmt;
            fxCtx.strokeStyle = borderCol;
            fxCtx.globalAlpha = tubeAlpha * (0.35 + 0.65 * glowAmt);
            fxCtx.lineWidth = 2.8;
            fxCtx.beginPath();
            fxCtx.roundRect(tubeLeft - 3, tubeTop - 2, TUBE_W + 6, TUBE_H + 4, 24);
            fxCtx.stroke();

            fxCtx.shadowBlur = 0;
            fxCtx.strokeStyle = '#fef9c3';
            fxCtx.globalAlpha = tubeAlpha * 0.6 * glowAmt;
            fxCtx.lineWidth = 1.3;
            fxCtx.beginPath();
            fxCtx.roundRect(tubeLeft - 1, tubeTop, TUBE_W + 2, TUBE_H, 22);
            fxCtx.stroke();
            fxCtx.restore();
          }

          if (curInteractive && !isShattering) {
            const rimY = tubeTop + 10;
            const ringRx = 25 + (1 - beatPhase) * 20;
            const ringRy = 8 + (1 - beatPhase) * 7;
            const isFocused = isHovered || hoverVialRef.current === null;
            const ringAlpha =
              (isHovered ? 0.94 : isFocused ? 0.46 : 0.16) * (0.25 + 0.75 * beatPhase);
            fxCtx.save();
            fxCtx.strokeStyle = distToSnap < 0.14 ? '#fef08a' : '#fbbf24';
            fxCtx.globalAlpha = tubeAlpha * ringAlpha;
            fxCtx.lineWidth = isHovered ? 2.8 : 1.8;
            fxCtx.beginPath();
            fxCtx.ellipse(cx, rimY, ringRx, ringRy, 0, 0, Math.PI * 2);
            fxCtx.stroke();
            fxCtx.restore();
          }

          const badgeY = tubeTop - 22;
          fxCtx.fillStyle =
            isHovered || isSwept
              ? 'rgba(251, 191, 36, 0.96)'
              : inSequence
                ? 'rgba(16, 185, 129, 0.94)'
                : 'rgba(10, 16, 32, 0.88)';
          fxCtx.strokeStyle = isHovered || isSwept ? '#fef3c7' : inSequence ? '#a7f3d0' : pal.glow;
          fxCtx.lineWidth = 2;
          fxCtx.beginPath();
          fxCtx.roundRect(cx - 24, badgeY - 13, 48, 24, 12);
          fxCtx.fill();
          fxCtx.stroke();

          fxCtx.font = '900 15px ui-monospace, SFMono-Regular, Menlo, monospace';
          fxCtx.textAlign = 'center';
          fxCtx.textBaseline = 'middle';
          fxCtx.fillStyle = isHovered || isSwept || inSequence ? '#0f172a' : '#f8fafc';
          fxCtx.fillText(String(val), cx, badgeY - 1);

          if (inSequence) {
            const label = `♪${seqStepNums.join(',')}`;
            const pillW = Math.max(36, label.length * 9 + 14);
            fxCtx.fillStyle = '#064e3b';
            fxCtx.strokeStyle = '#34d399';
            fxCtx.lineWidth = 1.5;
            fxCtx.beginPath();
            fxCtx.roundRect(cx - pillW / 2, badgeY - 37, pillW, 18, 9);
            fxCtx.fill();
            fxCtx.stroke();
            fxCtx.font = '900 11px ui-monospace, SFMono-Regular, Menlo, monospace';
            fxCtx.fillStyle = '#a7f3d0';
            fxCtx.fillText(label, cx, badgeY - 28);
          }

          fxCtx.restore();
        }
      }

      // Harmonic Energy Arcs connecting played potions ([0] -> [2] -> [4])
      if (curSeq.length >= 2) {
        fxCtx.save();
        const rimY = TUBE_BASE_Y - TUBE_H + 10;
        for (let s = 0; s < curSeq.length - 1; s++) {
          const iA = curSeq[s];
          const iB = curSeq[s + 1];
          const xA = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[iA];
          const xB = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[iB];
          const midX = (xA + xB) / 2;
          const arcLift = Math.max(26, Math.abs(xB - xA) * 0.28) + beatPulse * 6;
          const ctrlY = rimY - arcLift;

          const grad = fxCtx.createLinearGradient(xA, rimY, xB, rimY);
          grad.addColorStop(0, '#fde047');
          grad.addColorStop(0.5, '#7dd3fc');
          grad.addColorStop(1, '#34d399');

          fxCtx.shadowColor = '#fde047';
          fxCtx.shadowBlur = 10;
          fxCtx.strokeStyle = grad;
          fxCtx.globalAlpha = 0.68 + beatPulse * 0.26;
          fxCtx.lineWidth = 2.4;
          fxCtx.beginPath();
          fxCtx.moveTo(xA, rimY);
          fxCtx.quadraticCurveTo(midX, ctrlY, xB, rimY);
          fxCtx.stroke();

          const u = (t * 1.45 + s * 0.33) % 1;
          const inv = 1 - u;
          const px = inv * inv * xA + 2 * inv * u * midX + u * u * xB;
          const py = inv * inv * rimY + 2 * inv * u * ctrlY + u * u * rimY;
          fxCtx.fillStyle = '#fef9c3';
          fxCtx.globalAlpha = 0.95;
          fxCtx.beginPath();
          fxCtx.arc(px, py, 3.6, 0, Math.PI * 2);
          fxCtx.fill();
        }
        fxCtx.restore();
      }

      fxCtx.restore(); // End whole-organ transform on fxCanvas

      // Shatter glass shards & spilling elixir droplets
      if (sh) {
        const isRewinding = sh.elapsed >= 0.48;
        const shardAlpha = isRewinding ? Math.max(0, 1 - (sh.elapsed - 0.55) / 0.65) : 1;
        fxCtx.save();
        fxCtx.globalAlpha = shardAlpha;
        for (const p of sh.shards) {
          fxCtx.save();
          fxCtx.translate(p.x, p.y);
          fxCtx.rotate(p.rot);
          if (p.isLiquid) {
            fxCtx.fillStyle = p.color;
            fxCtx.beginPath();
            fxCtx.arc(0, 0, p.w * 0.55, 0, Math.PI * 2);
            fxCtx.fill();
          } else {
            fxCtx.fillStyle = p.color;
            fxCtx.strokeStyle = isRewinding ? '#fde047' : '#ffffff';
            fxCtx.lineWidth = 1.4;
            fxCtx.beginPath();
            fxCtx.moveTo(0, -p.h / 2);
            fxCtx.lineTo(p.w / 2, 0);
            fxCtx.lineTo(0, p.h / 2);
            fxCtx.lineTo(-p.w / 2, -p.h * 0.15);
            fxCtx.closePath();
            fxCtx.fill();
            fxCtx.stroke();
          }
          fxCtx.restore();
        }
        fxCtx.restore();
      }

      // Chime & Soundwave Rings
      for (let i = ringsRef.current.length - 1; i >= 0; i--) {
        const ring = ringsRef.current[i];
        ring.radius += (ring.maxRadius > 150 ? 220 : 150) * dt;
        ring.alpha -= (ring.maxRadius > 150 ? 0.65 : 1.55) * dt;
        if (ring.alpha <= 0) {
          ringsRef.current.splice(i, 1);
          continue;
        }
        fxCtx.strokeStyle = ring.color;
        fxCtx.globalAlpha = Math.max(0, ring.alpha);
        fxCtx.lineWidth = ring.lineWidth;
        fxCtx.beginPath();
        fxCtx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        fxCtx.stroke();
      }
      fxCtx.globalAlpha = 1;

      // Floating Golden Musical Notes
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
        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, n.alpha);
        fxCtx.translate(n.x, n.y);
        fxCtx.rotate(n.rot);
        fxCtx.shadowColor = '#fde047';
        fxCtx.shadowBlur = 10;
        fxCtx.font = `900 ${Math.round(n.size * n.scale)}px ui-sans-serif, system-ui, sans-serif`;
        fxCtx.textAlign = 'center';
        fxCtx.textBaseline = 'middle';
        fxCtx.fillStyle = n.color;
        fxCtx.fillText(n.symbol, 0, 0);
        fxCtx.restore();
      }

      // Floating Harmony Callout
      if (calloutRef.current) {
        calloutRef.current.y -= 24 * dt;
        calloutRef.current.alpha -= 0.88 * dt;
        if (calloutRef.current.alpha <= 0) {
          calloutRef.current = null;
        } else {
          fxCtx.save();
          fxCtx.globalAlpha = Math.min(1, calloutRef.current.alpha);
          fxCtx.font = '900 24px ui-monospace, SFMono-Regular, Menlo, monospace';
          fxCtx.textAlign = 'center';
          fxCtx.fillStyle = '#050814';
          fxCtx.fillText(calloutRef.current.text, STAGE_W / 2 + 2, calloutRef.current.y + 2);
          fxCtx.fillStyle = calloutRef.current.color;
          fxCtx.fillText(calloutRef.current.text, STAGE_W / 2, calloutRef.current.y);
          fxCtx.restore();
        }
      }

      fxCtx.restore();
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
        x: 0.18 + hit * 0.16,
        pitchFrac: Math.max(0.08, Math.min(0.92, val / 100)),
        symbol: '✦',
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
        symbol: hit % 2 === 0 ? '♪' : '♫',
        color: pal.top,
        alpha: 1,
        size: 28,
        scale: 0.35,
        rot: (Math.random() - 0.5) * 0.28,
        vRot: (Math.random() - 0.5) * 0.7,
      });
      onTapVial(hit);
    }
  };

  return (
    <div className="relative w-full aspect-[1820/560] overflow-hidden border-b border-indigo-500/40 bg-[#050814]">
      {/* LAYER 0: Native DOM Stage Background <img> */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={bgSrc}
        alt="Array Apothecary Conservatory Stage"
        loading="eager"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-cover"
      />

      {/* LAYER 1: Native DOM Organ Console Base <img> (sits right on the dais, BEHIND the 5 liquids & cylinders!) */}
      <div
        ref={organGroupRef}
        style={{
          transformOrigin: `${pctX(STAGE_W / 2)} ${pctY(CONSOLE_Y + CONSOLE_H - 8)}`,
          willChange: 'transform',
        }}
        className="pointer-events-none absolute inset-0 z-[15]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/array-apothecary/organ-console.png"
          alt="Alchemical Potion-Organ Console"
          loading="eager"
          style={{
            left: pctX(CONSOLE_X),
            top: pctY(CONSOLE_Y),
            width: pctX(CONSOLE_W),
            height: pctY(CONSOLE_H),
          }}
          className="absolute select-none object-fill"
        />
      </div>

      {/* LAYER 2: Background & Liquid Canvas (Sky weather, Equalizer, Spotlights, Torches, Staff, & 5 Glowing Liquids!) */}
      <canvas
        ref={bgCanvasRef}
        width={STAGE_W}
        height={STAGE_H}
        className="pointer-events-none absolute inset-0 z-20 h-full w-full select-none"
      />

      {/* LAYER 3: 5 Native DOM Translucent Crystal Cylinder <img>s (wrap OVER the glowing liquids with 60 FPS jelly physics!) + DOM Treble Clef */}
      <div className="pointer-events-none absolute inset-0 z-30">
        {/* Native DOM 16-Bit Pixel-Art Treble Clef on the left of the musical staff */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={clefElRef}
          src="/images/array-apothecary/note-clef.png"
          alt=""
          loading="eager"
          style={{
            left: pctX(STAGE_W / 2 - 172),
            top: pctY(56),
            height: pctY(52),
            width: 'auto',
            transform: 'translate(-50%, -50%)',
          }}
          className="absolute select-none opacity-90"
        />

        {/* 5 Native DOM Crystal Cylinders seated flush inside the 5 brass sockets (locked to whole-organ beat bop!) */}
        <div
          ref={cylindersGroupRef}
          style={{
            transformOrigin: `${pctX(STAGE_W / 2)} ${pctY(CONSOLE_Y + CONSOLE_H - 8)}`,
            willChange: 'transform',
          }}
          className="pointer-events-none absolute inset-0"
        >
        {SOCKET_X_FRACS.map((frac, i) => {
          const cx = CONSOLE_X + CONSOLE_W * frac;
          const tubeLeft = cx - TUBE_W / 2;
          const tubeTop = TUBE_BASE_Y - TUBE_H;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={i}
              ref={(el) => {
                cylinderElRefs.current[i] = el;
              }}
              src="/images/array-apothecary/crystal-cylinder.png"
              alt={`Crystal Cylinder ${i}`}
              loading="eager"
              style={{
                left: pctX(tubeLeft),
                top: pctY(tubeTop),
                width: pctX(TUBE_W),
                height: pctY(TUBE_H),
                transformOrigin: '50% 100%',
                willChange: 'transform, opacity',
              }}
              className="absolute select-none object-fill"
            />
          );
        })}
        </div>
      </div>

      {/* LAYER 4: Foreground Interactive FX Canvas (Plates [0..4], Gauge Needle, Valve, 4-Beat Jewels, Rim Rings, Badges, Arcs, Shards & Pointer Events!) */}
      <canvas
        ref={fxCanvasRef}
        width={STAGE_W}
        height={STAGE_H}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        style={{ touchAction: 'manipulation' }}
        className={`absolute inset-0 z-40 h-full w-full select-none ${
          interactive ? 'cursor-pointer' : 'cursor-default'
        }`}
      />

      {/* LAYER 5: Translucent Frosted Stage HUD Overlays */}
      <div className="pointer-events-none absolute left-2.5 top-2.5 z-50 max-w-[29%] rounded-sm border border-slate-500/40 bg-[#070d18]/45 px-2.5 py-1.5 shadow-md backdrop-blur-[3px]">
        <div className="text-[10px] font-black uppercase tracking-wider leading-tight text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          Array Apothecary · {encounter.title}
        </div>
        <p className="mt-0.5 whitespace-normal break-words text-[10.5px] italic leading-snug text-amber-50/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          &ldquo;{encounter.dialogue}&rdquo;
        </p>
      </div>
      <div className="pointer-events-none absolute right-2.5 top-2.5 z-50 max-w-[26%] rounded-sm border border-sky-500/40 bg-[#071526]/45 px-2.5 py-1 text-right text-[10px] font-bold text-sky-100 shadow-md backdrop-blur-[3px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
        {tierCfg.cloCode}
      </div>

      {interactive && (
        <div className="pointer-events-none absolute bottom-2 left-2.5 z-50 rounded-sm border border-amber-400/35 bg-[#070d1d]/45 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-100 backdrop-blur-[3px]">
          ♪ TAP {encounter.targetSequence.length} POTIONS IN ORDER ON THE BEAT (OR PRESS 0–4)
        </div>
      )}

      <div className="pointer-events-none absolute bottom-2 right-2.5 z-50 rounded-sm border border-indigo-400/35 bg-[#070d1d]/45 px-2.5 py-1 font-mono text-[10px] font-bold text-sky-100 backdrop-blur-[3px]">
        ♩ {bpm} BPM · POTION-ORGAN
      </div>
    </div>
  );
}
