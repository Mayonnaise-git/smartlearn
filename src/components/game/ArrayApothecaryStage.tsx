'use client';

import React, { useEffect, useRef } from 'react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import { APOTHECARY_TIERS, type ApothecaryEncounter } from '@/lib/game-engine/array-apothecary-bank';
import { RealmStageHudOverlay } from '@/components/game/RealmUiStandard';

export type ApothecaryStageOutcome = 'idle' | 'sweeping' | 'correct' | 'wrong' | 'muted_safe';

interface FloatingNote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  symbol: string;
  color: string;
  alpha: number;
  size: number;
}

interface ChimeRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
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
  activeSweepIndex: number | null;
  selectedVialIndex: number | null;
  selectedMatrixCell: { row: number; col: number } | null;
  sequenceProgress: number[];
  outcome: ApothecaryStageOutcome;
  shatterEvent: { index: number; id: number } | null;
  beatCallout: { text: string; color: string; id: number } | null;
  harmonyStreak: number;
  interactive: boolean;
  onTapVial: (index: number) => void;
  onTapMatrixCell: (row: number, col: number) => void;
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

const MATRIX_ROW_COLORS = [
  { fill: '#38bdf8', glow: '#7dd3fc', top: '#e0f2fe' },
  { fill: '#10b981', glow: '#34d399', top: '#d1fae5' },
  { fill: '#c084fc', glow: '#e9d5ff', top: '#f3e8ff' },
];

// Console layout anchored cleanly onto the central stone dais of the 1820x560 stage
const CONSOLE_W = 540;
const CONSOLE_H = 252;
const CONSOLE_X = (STAGE_W - CONSOLE_W) / 2;
const CONSOLE_Y = 274;

// The 5 brass deck sockets on organ-console.png (fractional X centers matching the sprite art)
const SOCKET_X_FRACS = [0.246, 0.373, 0.5, 0.627, 0.754];
const TUBE_W = 62;
const TUBE_H = 208;
const TUBE_BASE_Y = CONSOLE_Y + 62;

// 2D Matrix Rack layout (3 rows x 4 cols) centered over the dais
const MATRIX_COLS = 4;
const MATRIX_ROWS = 3;
const CELL_W = 132;
const CELL_H = 84;
const CELL_GAP_X = 16;
const CELL_GAP_Y = 14;
const MATRIX_TOTAL_W = MATRIX_COLS * CELL_W + (MATRIX_COLS - 1) * CELL_GAP_X;
const MATRIX_TOTAL_H = MATRIX_ROWS * CELL_H + (MATRIX_ROWS - 1) * CELL_GAP_Y;
const MATRIX_START_X = (STAGE_W - MATRIX_TOTAL_W) / 2;
const MATRIX_START_Y = 132;

export function ArrayApothecaryStage({
  tier,
  isPurified,
  encounter,
  bpm,
  beatPhaseRef,
  activeSweepIndex,
  selectedVialIndex,
  selectedMatrixCell,
  sequenceProgress,
  outcome,
  shatterEvent,
  beatCallout,
  harmonyStreak,
  interactive,
  onTapVial,
  onTapMatrixCell,
  onGlideVial,
  onGlassRestore,
}: ArrayApothecaryStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tierCfg = APOTHECARY_TIERS[tier];
  const isMatrixMode = Boolean(encounter.matrix && encounter.matrix.length > 0);

  // Loaded sprite refs
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const consoleImgRef = useRef<HTMLImageElement | null>(null);
  const cylinderImgRef = useRef<HTMLImageElement | null>(null);

  // Spring-physics jelly & hover animation state per vial [0..4]
  const hoverVialRef = useRef<number | null>(null);
  const hoverMatrixRef = useRef<{ row: number; col: number } | null>(null);
  const hoverGlowRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const jellyScaleYRef = useRef<number[]>([1, 1, 1, 1, 1]);
  const jellyVelYRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const vialSplashRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const displayHeightsRef = useRef<number[]>([0.4, 0.5, 0.6, 0.45, 0.7]);

  // Shatter -> magical re-assembly state
  const shatterRef = useRef<ShatterState | null>(null);
  const notesRef = useRef<FloatingNote[]>([]);
  const ringsRef = useRef<ChimeRing[]>([]);
  const motesRef = useRef<AmbientMote[]>([]);
  const shakeRef = useRef(0);
  const calloutRef = useRef<{ text: string; color: string; alpha: number; y: number } | null>(null);

  // Keep latest props in refs for smooth 60 FPS animation loop
  const propsRef = useRef({
    tier,
    isPurified,
    encounter,
    bpm,
    activeSweepIndex,
    selectedVialIndex,
    selectedMatrixCell,
    sequenceProgress,
    outcome,
    harmonyStreak,
    interactive,
    isMatrixMode,
    onGlassRestore,
  });
  propsRef.current = {
    tier,
    isPurified,
    encounter,
    bpm,
    activeSweepIndex,
    selectedVialIndex,
    selectedMatrixCell,
    sequenceProgress,
    outcome,
    harmonyStreak,
    interactive,
    isMatrixMode,
    onGlassRestore,
  };

  // Load background & prop sprites
  useEffect(() => {
    const bgSrc = isPurified ? tierCfg.stageBgPurified : tierCfg.stageBgCursed;
    const bg = new Image();
    bg.src = bgSrc;
    bg.onload = () => {
      bgImgRef.current = bg;
    };
  }, [isPurified, tierCfg.stageBgCursed, tierCfg.stageBgPurified]);

  useEffect(() => {
    const cImg = new Image();
    cImg.src = '/images/array-apothecary/organ-console.png';
    cImg.onload = () => {
      consoleImgRef.current = cImg;
    };
    const tImg = new Image();
    tImg.src = '/images/array-apothecary/crystal-cylinder.png';
    tImg.onload = () => {
      cylinderImgRef.current = tImg;
    };
  }, []);

  // Spawn glass shatter -> magical rewind animation when a wrong answer hits!
  useEffect(() => {
    if (!shatterEvent) return;
    const idx = Math.max(0, Math.min(4, shatterEvent.index));
    const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[idx];
    const pal = VIAL_PALETTES[idx % VIAL_PALETTES.length];
    const shards: GlassShard[] = [];

    // 18 faceted glass shards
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

    // 14 glowing elixir droplets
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

  // Trigger splash, jelly bounce & chime particles when sweep index changes
  useEffect(() => {
    if (activeSweepIndex === null) return;
    if (!isMatrixMode && activeSweepIndex >= 0 && activeSweepIndex < 5) {
      vialSplashRef.current[activeSweepIndex] = 1;
      jellyVelYRef.current[activeSweepIndex] = -2.2;
      const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[activeSweepIndex];
      const cy = TUBE_BASE_Y - TUBE_H * 0.65;
      const pal = VIAL_PALETTES[activeSweepIndex % VIAL_PALETTES.length];
      ringsRef.current.push({
        x: cx,
        y: cy,
        radius: 16,
        maxRadius: 92,
        color: pal.glow,
        alpha: 0.95,
      });
      const syms = ['♪', '♫', '✧'];
      for (let k = 0; k < 3; k++) {
        notesRef.current.push({
          x: cx + (Math.random() - 0.5) * 34,
          y: cy - 20,
          vx: (Math.random() - 0.5) * 28,
          vy: -48 - Math.random() * 40,
          symbol: syms[k % syms.length],
          color: pal.top,
          alpha: 1,
          size: 20 + Math.random() * 8,
        });
      }
    } else if (isMatrixMode) {
      const r = Math.floor(activeSweepIndex / MATRIX_COLS);
      const c = activeSweepIndex % MATRIX_COLS;
      if (r >= 0 && r < MATRIX_ROWS && c >= 0 && c < MATRIX_COLS) {
        const cx = MATRIX_START_X + c * (CELL_W + CELL_GAP_X) + CELL_W / 2;
        const cy = MATRIX_START_Y + r * (CELL_H + CELL_GAP_Y) + CELL_H / 2;
        const pal = MATRIX_ROW_COLORS[r % MATRIX_ROW_COLORS.length];
        ringsRef.current.push({
          x: cx,
          y: cy,
          radius: 14,
          maxRadius: 72,
          color: pal.glow,
          alpha: 0.9,
        });
        notesRef.current.push({
          x: cx,
          y: cy - 18,
          vx: (Math.random() - 0.5) * 24,
          vy: -45 - Math.random() * 25,
          symbol: '♪',
          color: pal.top,
          alpha: 1,
          size: 20,
        });
      }
    }
  }, [activeSweepIndex, isMatrixMode]);

  // Celebratory notes on correct / damper safe
  useEffect(() => {
    if (outcome === 'correct' || outcome === 'muted_safe') {
      for (let i = 0; i < 12; i++) {
        notesRef.current.push({
          x: STAGE_W * 0.35 + Math.random() * (STAGE_W * 0.3),
          y: 250 + Math.random() * 60,
          vx: (Math.random() - 0.5) * 55,
          vy: -65 - Math.random() * 55,
          symbol: i % 2 === 0 ? '♫' : '✧',
          color: '#fde68a',
          alpha: 1,
          size: 22 + Math.random() * 10,
        });
      }
    }
  }, [outcome]);

  // Trigger floating rhythm beat callout
  useEffect(() => {
    if (!beatCallout) return;
    calloutRef.current = {
      text: beatCallout.text,
      color: beatCallout.color,
      alpha: 1,
      y: 96,
    };
  }, [beatCallout]);

  // Initialize ambient motes once
  useEffect(() => {
    const arr: AmbientMote[] = [];
    for (let i = 0; i < 30; i++) {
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
  }, []);

  // Main 60 FPS Canvas loop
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

      const {
        tier: curTier,
        isPurified: curPurified,
        encounter: curEnc,
        activeSweepIndex: curSweep,
        selectedVialIndex: curSelVial,
        selectedMatrixCell: curSelCell,
        sequenceProgress: curSeq,
        outcome: curOutcome,
        harmonyStreak: curStreak,
        interactive: curInteractive,
        isMatrixMode: curMatrix,
        onGlassRestore: restoreCb,
      } = propsRef.current;

      const t = now / 1000;
      // beatPhase 0..1 per beat: snaps right at 0.0 / 1.0!
      const beatPhase = beatPhaseRef.current;
      const distToSnap = Math.min(beatPhase, 1 - beatPhase); // 0 right on the beat
      const beatPulse = Math.pow(Math.max(0, 1 - distToSnap * 3.4), 2.2);
      const feverBoost = curStreak >= 2 ? 1 + Math.min(0.6, curStreak * 0.12) : 1;

      // Decay screen shake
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
          // Explode outward with gravity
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
            // Spawn golden rewind sparkles around the restoring tube
            const rx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[sh.index];
            for (let k = 0; k < 10; k++) {
              notesRef.current.push({
                x: rx + (Math.random() - 0.5) * 60,
                y: TUBE_BASE_Y - 30 - Math.random() * (TUBE_H - 40),
                vx: (Math.random() - 0.5) * 24,
                vy: -35 - Math.random() * 30,
                symbol: k % 2 === 0 ? '✧' : '✦',
                color: '#fde047',
                alpha: 1,
                size: 16 + Math.random() * 10,
              });
            }
          }
          // Smoothly pull shards back to origin!
          const pull = Math.min(1, dt * 11);
          for (const p of sh.shards) {
            p.x += (p.originX - p.x) * pull;
            p.y += (p.originY - p.y) * pull;
            p.rot *= 1 - pull;
          }
        } else {
          // Re-assembly complete -> subtle jelly pop!
          jellyVelYRef.current[sh.index] = 1.9;
          vialSplashRef.current[sh.index] = 0.9;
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

      // Subtle beat-synced warm glow behind the center arch when on a streak
      if (curStreak >= 1 || beatPulse > 0.05) {
        const archGlow = ctx.createRadialGradient(
          STAGE_W / 2,
          STAGE_H * 0.42,
          40,
          STAGE_W / 2,
          STAGE_H * 0.42,
          420
        );
        archGlow.addColorStop(
          0,
          `rgba(251, 191, 36, ${Math.min(0.24, (0.05 + beatPulse * 0.12) * feverBoost)})`
        );
        archGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = archGlow;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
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
      vig.addColorStop(1, 'rgba(4, 7, 16, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // 2. Ambient conservatory stardust / embers pulsing to the beat
      const moteColor = curPurified
        ? '#fde68a'
        : curTier === 'intermediate'
          ? '#fb923c'
          : curTier === 'advanced'
            ? '#d8b4fe'
            : '#7dd3fc';

      for (const m of motesRef.current) {
        m.x += m.vx * dt;
        m.y += m.vy * dt * (1 + beatPulse * 0.7 * feverBoost);
        if (m.y < -10) {
          m.y = STAGE_H + 10;
          m.x = Math.random() * STAGE_W;
        }
        if (m.x < -10) m.x = STAGE_W + 10;
        if (m.x > STAGE_W + 10) m.x = -10;
        const tw = 0.45 + 0.55 * Math.sin(t * 2.4 + m.phase);
        ctx.globalAlpha = Math.min(1, m.alpha * tw * (1 + beatPulse * 0.35));
        ctx.fillStyle = moteColor;
        const sz = m.size * (1 + beatPulse * 0.25);
        ctx.fillRect(Math.round(m.x), Math.round(m.y), sz, sz);
      }
      ctx.globalAlpha = 1;

      // 3. Render either 1D 5-Tube Potion-Organ OR Advanced 3x4 Matrix Organ
      if (!curMatrix) {
        // Soft dais shadow under console
        ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
        ctx.beginPath();
        ctx.ellipse(STAGE_W / 2, CONSOLE_Y + CONSOLE_H - 12, CONSOLE_W * 0.48, 22, 0, 0, Math.PI * 2);
        ctx.fill();

        // Draw Wooden & Brass Organ Console Base
        const cImg = consoleImgRef.current;
        if (cImg && cImg.complete && cImg.naturalWidth > 0) {
          ctx.drawImage(cImg, CONSOLE_X, CONSOLE_Y, CONSOLE_W, CONSOLE_H);
        } else {
          ctx.fillStyle = '#3b2416';
          ctx.fillRect(CONSOLE_X + 30, CONSOLE_Y + 30, CONSOLE_W - 60, CONSOLE_H - 40);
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

        // Draw 5 Crystal Cylinders with Spring-Physics Jelly Bounce, Smooth Rounded Aura,
        // Closing Rim Timing Rings, and Shatter -> Magical Re-Assembly!
        for (let i = 0; i < 5; i++) {
          const val = vials[i] ?? 0;
          const targetFrac = Math.max(0.18, Math.min(0.86, val / maxVal));
          displayHeightsRef.current[i] +=
            (targetFrac - displayHeightsRef.current[i]) * Math.min(1, dt * 8);

          // Decay splash bounce
          vialSplashRef.current[i] *= Math.pow(0.03, dt);
          const splash = vialSplashRef.current[i];

          const isHovered = curInteractive && hoverVialRef.current === i;
          const isSwept = curSweep === i;
          const isSelected = curSelVial === i;
          const seqPos = curSeq.indexOf(i);
          const inSequence = seqPos !== -1;

          // Smooth hover glow interpolation (0..1)
          const targetGlow = isHovered || isSwept || isSelected || inSequence ? 1 : 0;
          hoverGlowRef.current[i] += (targetGlow - hoverGlowRef.current[i]) * Math.min(1, dt * 14);
          const glowAmt = hoverGlowRef.current[i];

          // Spring-physics jelly squash & stretch (anchored at bottom brass base!)
          const restScaleY = isHovered ? 1.045 : 1 + beatPulse * 0.014 * feverBoost;
          const springForce = (restScaleY - jellyScaleYRef.current[i]) * 190;
          const damping = -jellyVelYRef.current[i] * 14;
          jellyVelYRef.current[i] += (springForce + damping) * dt;
          jellyScaleYRef.current[i] += jellyVelYRef.current[i] * dt;
          const sy = Math.max(0.84, Math.min(1.16, jellyScaleYRef.current[i]));
          // Volume-preserving horizontal squash/stretch
          const sxScale = 1 / Math.sqrt(sy);

          const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[i];
          const tubeLeft = cx - TUBE_W / 2;
          const tubeTop = TUBE_BASE_Y - TUBE_H;
          const pal = VIAL_PALETTES[i % VIAL_PALETTES.length];

          // Check if this tube is currently shattered or magically re-assembling
          const isShattering = sh && sh.index === i;
          let tubeAlpha = 1;
          if (isShattering) {
            if (sh.elapsed < 0.55) {
              tubeAlpha = 0; // shattered into shards!
            } else {
              // Magical fade-in during re-assembly (0.55..1.20)
              tubeAlpha = Math.min(1, (sh.elapsed - 0.55) / 0.65);
            }
          }

          // Engraved index plate text [0]..[4] directly on the 5 brass plates of organ-console.png
          const plateY = CONSOLE_Y + CONSOLE_H * 0.415;
          ctx.font = '900 16px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isHovered || isSwept || inSequence ? '#78350f' : '#2b1808';
          ctx.fillText(`[${i}]`, cx, plateY);

          if (tubeAlpha > 0.02) {
            ctx.save();
            ctx.globalAlpha = tubeAlpha;
            // Anchor jelly transform at the bottom center of the cylinder pedestal
            ctx.translate(cx, TUBE_BASE_Y);
            ctx.scale(sxScale, sy);
            ctx.translate(-cx, -TUBE_BASE_Y);

            // Smooth rounded luminous aura hugging the glass silhouette (NO harsh box!)
            if (glowAmt > 0.02) {
              const borderCol =
                isSelected && curOutcome === 'wrong'
                  ? '#f87171'
                  : (isSelected && curOutcome === 'correct') || inSequence
                    ? '#34d399'
                    : pal.glow;

              ctx.save();
              ctx.shadowColor = borderCol;
              ctx.shadowBlur = 18 * glowAmt;
              ctx.strokeStyle = borderCol;
              ctx.globalAlpha = tubeAlpha * (0.35 + 0.65 * glowAmt);
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.roundRect(tubeLeft - 3, tubeTop - 2, TUBE_W + 6, TUBE_H + 4, 24);
              ctx.stroke();

              // Crisp sharpened inner rim highlight
              ctx.shadowBlur = 0;
              ctx.strokeStyle = '#fef9c3';
              ctx.globalAlpha = tubeAlpha * 0.55 * glowAmt;
              ctx.lineWidth = 1.25;
              ctx.beginPath();
              ctx.roundRect(tubeLeft - 1, tubeTop, TUBE_W + 2, TUBE_H, 22);
              ctx.stroke();
              ctx.restore();
            }

            // Animated glowing potion liquid inside glass bounds
            const innerLeft = tubeLeft + 9;
            const innerW = TUBE_W - 18;
            const innerTop = tubeTop + 32;
            const innerBottom = TUBE_BASE_Y - 24;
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
            const waveAmp = 2.2 + splash * 6.5 + beatPulse * 2.4 * feverBoost;
            for (let wx = 0; wx <= innerW; wx += 4) {
              const wy = liqTop + Math.sin(t * 4.8 + i * 1.4 + wx * 0.14) * waveAmp;
              ctx.lineTo(innerLeft + wx, wy);
            }
            ctx.lineTo(innerLeft + innerW, innerBottom);
            ctx.closePath();
            ctx.fill();

            // Bright meniscus surface shimmer
            ctx.fillStyle = pal.top;
            ctx.globalAlpha = tubeAlpha * 0.78;
            ctx.beginPath();
            ctx.ellipse(cx, liqTop + 1.5, innerW * 0.48, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // Rising alchemical bubbles
            for (let b = 0; b < 4; b++) {
              const bProg = (t * (0.48 + b * 0.12) + i * 0.37 + b * 0.25) % 1;
              const bx = innerLeft + 8 + ((b * 11 + i * 7) % (innerW - 16));
              const by = innerBottom - bProg * Math.max(12, liqH - 6);
              ctx.globalAlpha = tubeAlpha * (1 - bProg) * 0.78;
              ctx.beginPath();
              ctx.arc(bx, by, 2 + (b % 2), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();

            // Draw translucent Crystal Cylinder Sprite OVER the liquid
            const tImg = cylinderImgRef.current;
            if (tImg && tImg.complete && tImg.naturalWidth > 0) {
              ctx.drawImage(tImg, tubeLeft, tubeTop, TUBE_W, TUBE_H);
            }

            // Osu!-Style Closing Golden Rim Ring directly on top of the brass cylinder rim!
            if (curInteractive && !isShattering) {
              const rimY = tubeTop + 11;
              // Ring shrinks smoothly toward the rim radius (28px) as beatPhase -> 1.0
              const ringRx = 26 + (1 - beatPhase) * 20;
              const ringRy = 8 + (1 - beatPhase) * 7;
              const isFocused = isHovered || hoverVialRef.current === null;
              const ringAlpha = (isHovered ? 0.92 : isFocused ? 0.42 : 0.16) * (0.25 + 0.75 * beatPhase);
              ctx.save();
              ctx.strokeStyle = distToSnap < 0.14 ? '#fef08a' : '#fbbf24';
              ctx.globalAlpha = tubeAlpha * ringAlpha;
              ctx.lineWidth = isHovered ? 2.8 : 1.8;
              ctx.beginPath();
              ctx.ellipse(cx, rimY, ringRx, ringRy, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            // Crisp numeric value badge floating smoothly above cylinder rim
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

            // Step lock-in pill when playing a multi-tap loop sequence (e.g., ✓ 1)
            if (inSequence) {
              ctx.fillStyle = '#064e3b';
              ctx.strokeStyle = '#34d399';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.roundRect(cx - 18, badgeY - 37, 36, 18, 9);
              ctx.fill();
              ctx.stroke();
              ctx.font = '900 11px ui-monospace, SFMono-Regular, Menlo, monospace';
              ctx.fillStyle = '#a7f3d0';
              ctx.fillText(`♪${seqPos + 1}`, cx, badgeY - 28);
            }

            ctx.restore();
          }
        }

        // Draw flying glass shards & spilling elixir droplets during Shatter -> Re-Assembly!
        if (sh) {
          const isRewinding = sh.elapsed >= 0.48;
          const shardAlpha = isRewinding
            ? Math.max(0, 1 - (sh.elapsed - 0.55) / 0.65)
            : 1;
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
              // Faceted glass shard triangle/diamond with golden magical rewind rim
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
      } else if (curEnc.matrix) {
        // ── ADVANCED 2D MATRIX POTION-ORGAN (3x4 Crystal Rack) ──
        const padX = 48;
        const padY = 34;
        const frameX = MATRIX_START_X - padX;
        const frameY = MATRIX_START_Y - padY;
        const frameW = MATRIX_TOTAL_W + padX * 2;
        const frameH = MATRIX_TOTAL_H + padY * 2;

        ctx.fillStyle = 'rgba(12, 16, 34, 0.88)';
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(frameX, frameY, frameW, frameH, 14);
        ctx.fill();
        ctx.stroke();

        ctx.font = '900 14px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let c = 0; c < MATRIX_COLS; c++) {
          const cx = MATRIX_START_X + c * (CELL_W + CELL_GAP_X) + CELL_W / 2;
          ctx.fillStyle = '#fbbf24';
          ctx.fillText(`col [${c}]`, cx, MATRIX_START_Y - 17);
        }

        for (let r = 0; r < MATRIX_ROWS; r++) {
          const cy = MATRIX_START_Y + r * (CELL_H + CELL_GAP_Y) + CELL_H / 2;
          ctx.fillStyle = '#fbbf24';
          ctx.fillText(`[${r}]`, MATRIX_START_X - 24, cy);
        }

        for (let r = 0; r < MATRIX_ROWS; r++) {
          for (let c = 0; c < MATRIX_COLS; c++) {
            const val = curEnc.matrix[r]?.[c] ?? 0;
            const x = MATRIX_START_X + c * (CELL_W + CELL_GAP_X);
            const y = MATRIX_START_Y + r * (CELL_H + CELL_GAP_Y);
            const flatIdx = r * MATRIX_COLS + c;
            const pal = MATRIX_ROW_COLORS[r % MATRIX_ROW_COLORS.length];
            const isHovered =
              curInteractive && hoverMatrixRef.current?.row === r && hoverMatrixRef.current?.col === c;
            const isSwept = curSweep === flatIdx;
            const isSelected = curSelCell?.row === r && curSelCell?.col === c;

            ctx.save();
            if (isHovered) {
              ctx.shadowColor = pal.glow;
              ctx.shadowBlur = 14;
            }
            ctx.fillStyle = isHovered || isSwept ? 'rgba(30, 41, 82, 0.96)' : 'rgba(9, 14, 28, 0.9)';
            ctx.strokeStyle =
              isSelected && curOutcome === 'wrong'
                ? '#f87171'
                : isSelected && curOutcome === 'correct'
                  ? '#34d399'
                  : isHovered || isSwept
                    ? '#fbbf24'
                    : 'rgba(148, 163, 184, 0.45)';
            ctx.lineWidth = isHovered || isSwept || isSelected ? 2.8 : 1.5;
            ctx.beginPath();
            ctx.roundRect(x, y, CELL_W, CELL_H, 12);
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            // Mini animated elixir bar
            const frac = Math.max(0.16, Math.min(0.95, val / 100));
            const barH = (CELL_H - 12) * frac;
            const barY = y + CELL_H - 6 - barH;
            ctx.fillStyle = pal.fill;
            ctx.globalAlpha = isHovered || isSwept ? 0.54 : 0.34;
            ctx.beginPath();
            ctx.roundRect(x + 6, barY, CELL_W - 12, barH, 8);
            ctx.fill();
            ctx.globalAlpha = 1;

            // Subtle Osu!-style beat ring on hovered matrix cell
            if (isHovered && curInteractive) {
              const pad = (1 - beatPhase) * 10;
              ctx.save();
              ctx.strokeStyle = distToSnap < 0.14 ? '#fef08a' : '#fbbf24';
              ctx.globalAlpha = 0.25 + 0.7 * beatPhase;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.roundRect(x - pad, y - pad, CELL_W + pad * 2, CELL_H + pad * 2, 14);
              ctx.stroke();
              ctx.restore();
            }

            ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.fillStyle = '#94a3b8';
            ctx.fillText(`grid[${r}][${c}]`, x + CELL_W / 2, y + 20);

            ctx.font = '900 22px ui-monospace, SFMono-Regular, Menlo, monospace';
            ctx.fillStyle = isHovered || isSwept ? '#fef3c7' : '#f8fafc';
            ctx.fillText(String(val), x + CELL_W / 2, y + 54);
          }
        }
      }

      // 4. Chime Rings & Floating Musical Rune Particles
      for (let i = ringsRef.current.length - 1; i >= 0; i--) {
        const ring = ringsRef.current[i];
        ring.radius += 145 * dt;
        ring.alpha -= 1.6 * dt;
        if (ring.alpha <= 0) {
          ringsRef.current.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = Math.max(0, ring.alpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      for (let i = notesRef.current.length - 1; i >= 0; i--) {
        const n = notesRef.current[i];
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.alpha -= 0.9 * dt;
        if (n.alpha <= 0) {
          notesRef.current.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, n.alpha);
        ctx.font = `900 ${Math.round(n.size)}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = n.color;
        ctx.fillText(n.symbol, n.x, n.y);
      }
      ctx.globalAlpha = 1;

      // 5. Floating Rhythm Callout (PERFECT BEAT! / GREAT! / SHATTERED!)
      if (calloutRef.current) {
        calloutRef.current.y -= 26 * dt;
        calloutRef.current.alpha -= 0.85 * dt;
        if (calloutRef.current.alpha <= 0) {
          calloutRef.current = null;
        } else {
          ctx.save();
          ctx.globalAlpha = Math.min(1, calloutRef.current.alpha);
          ctx.font = '900 26px ui-monospace, SFMono-Regular, Menlo, monospace';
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
  }, [beatPhaseRef]);

  // Unified coordinate mapping for both Desktop mouse & Mobile touch pointers
  const getLogicalPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * STAGE_W;
    const y = ((e.clientY - rect.top) / rect.height) * STAGE_H;
    return { x, y };
  };

  // Generous touch-friendly hitboxes for desktop & mobile thumbs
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

  const hitTestMatrix = (x: number, y: number): { row: number; col: number } | null => {
    for (let r = 0; r < MATRIX_ROWS; r++) {
      for (let c = 0; c < MATRIX_COLS; c++) {
        const cx = MATRIX_START_X + c * (CELL_W + CELL_GAP_X);
        const cy = MATRIX_START_Y + r * (CELL_H + CELL_GAP_Y);
        if (x >= cx - 4 && x <= cx + CELL_W + 4 && y >= cy - 4 && y <= cy + CELL_H + 4) {
          return { row: r, col: c };
        }
      }
    }
    return null;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getLogicalPos(e);
    if (!isMatrixMode) {
      const hit = hitTestVial(x, y);
      if (hoverVialRef.current !== hit) {
        hoverVialRef.current = hit;
        if (hit !== null) {
          // Trigger gentle jelly pop, ripple & glissando hover chime!
          jellyVelYRef.current[hit] = 1.45;
          vialSplashRef.current[hit] = Math.max(vialSplashRef.current[hit], 0.45);
          onGlideVial?.(hit);
        }
      }
    } else if (interactive) {
      const cell = hitTestMatrix(x, y);
      const prev = hoverMatrixRef.current;
      if (cell?.row !== prev?.row || cell?.col !== prev?.col) {
        hoverMatrixRef.current = cell;
        if (cell) {
          onGlideVial?.(cell.row * MATRIX_COLS + cell.col);
        }
      }
    }
  };

  const handlePointerLeave = () => {
    hoverVialRef.current = null;
    hoverMatrixRef.current = null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    const { x, y } = getLogicalPos(e);
    if (!isMatrixMode) {
      const hit = hitTestVial(x, y);
      if (hit !== null) {
        // Snappy tactile jelly squash + liquid splash + chime ring!
        jellyVelYRef.current[hit] = -2.8;
        vialSplashRef.current[hit] = 1;
        const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[hit];
        const pal = VIAL_PALETTES[hit % VIAL_PALETTES.length];
        ringsRef.current.push({
          x: cx,
          y: TUBE_BASE_Y - TUBE_H + 14,
          radius: 18,
          maxRadius: 84,
          color: pal.glow,
          alpha: 0.95,
        });
        onTapVial(hit);
      }
    } else {
      const cell = hitTestMatrix(x, y);
      if (cell) {
        onTapMatrixCell(cell.row, cell.col);
      }
    }
  };

  return (
    <div className="relative w-full overflow-hidden border-b border-indigo-500/40 bg-[#050814]">
      <canvas
        ref={canvasRef}
        width={STAGE_W}
        height={STAGE_H}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        style={{ touchAction: 'manipulation' }}
        className={`block w-full aspect-[1820/560] select-none ${
          interactive ? 'cursor-pointer' : 'cursor-default'
        }`}
      />

      {/* Unified Realm Stage HUD Overlay (top-left dialogue + top-right CLO badge) */}
      <RealmStageHudOverlay
        speaker={`Array Apothecary · ${encounter.title}`}
        speakerClass="text-amber-300"
        dialogue={encounter.dialogue}
        cloLabel={tierCfg.cloCode}
      />

      {/* Subtle Mode Pill (bottom-left) */}
      {interactive &&
        (encounter.inputMode === 'tap_vial' ||
          encounter.inputMode === 'tap_sequence' ||
          encounter.inputMode === 'tap_matrix') && (
          <div className="pointer-events-none absolute bottom-2 left-2.5 z-20 rounded-sm border border-amber-400/50 bg-[#070d1d]/85 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-200 backdrop-blur-[2px]">
            {encounter.inputMode === 'tap_sequence'
              ? '♪ TAP THE SEQUENCE DIRECTLY ON THE POTIONS IN RHYTHM'
              : encounter.inputMode === 'tap_vial'
                ? '♪ TAP A CRYSTAL POTION ON THE BEAT (OR PRESS 0–4)'
                : '♪ TAP A MATRIX CELL grid[r][c] ON THE BEAT'}
          </div>
        )}

      {/* BPM Tempo Pill (bottom-right) */}
      <div className="pointer-events-none absolute bottom-2 right-2.5 z-20 rounded-sm border border-indigo-400/50 bg-[#070d1d]/85 px-2.5 py-1 font-mono text-[10px] font-bold text-sky-200 backdrop-blur-[2px]">
        ♩ {bpm} BPM · POTION-ORGAN
      </div>
    </div>
  );
}
