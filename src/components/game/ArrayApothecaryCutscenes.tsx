'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, FastForward, LogOut, Music, Play, RotateCcw, Sparkles } from 'lucide-react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import { APOTHECARY_TIERS } from '@/lib/game-engine/array-apothecary-bank';
import { apothecaryAudio } from '@/lib/game-engine/array-apothecary-audio';
import { BattlePixelHero } from '@/components/game/BattlePixelHero';

type CutsceneMode = 'intro' | 'victory' | 'defeat';

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  alpha: number;
  kind: 'eighth' | 'beamed' | 'star' | 'steam' | 'shard';
  color: string;
}

const STAGE_W = 1820;
const STAGE_H = 560;
const CONSOLE_W = 540;
const CONSOLE_H = 252;
const CONSOLE_X = (STAGE_W - CONSOLE_W) / 2;
const CONSOLE_Y = 274;
const SOCKET_X_FRACS = [0.2304, 0.3722, 0.508, 0.6478, 0.7883];
const TUBE_BASE_Y = CONSOLE_Y + CONSOLE_H * 0.299;
const TUBE_W = 60;
const TUBE_H = 202;

const VIAL_PALETTES = [
  { fill: '#10b981', glow: '#34d399', top: '#a7f3d0', dark: '#065f46' },
  { fill: '#38bdf8', glow: '#7dd3fc', top: '#e0f2fe', dark: '#0c4a6e' },
  { fill: '#f59e0b', glow: '#fcd34d', top: '#fef3c7', dark: '#78350f' },
  { fill: '#f43f5e', glow: '#fda4af', top: '#ffe4e6', dark: '#881337' },
  { fill: '#a855f7', glow: '#d8b4fe', top: '#f3e8ff', dark: '#581c87' },
];

const CANDLE_POSITIONS = [
  { x: 168, y: 205, h: 48, phase: 0.4 },
  { x: 350, y: 174, h: 50, phase: 1.5 },
  { x: 600, y: 386, h: 48, phase: 2.6 },
  { x: 658, y: 162, h: 42, phase: 3.7 },
  { x: 1164, y: 158, h: 44, phase: 0.9 },
  { x: 1476, y: 172, h: 50, phase: 2.1 },
  { x: 1648, y: 202, h: 48, phase: 3.3 },
];

interface LiveStageProps {
  mode: CutsceneMode;
  tier: GameDifficultyTier;
  isAlreadyPurified: boolean;
  launching?: boolean;
}

/**
 * Shared 60 FPS Live-Canvas Conservatory Backdrop for Intro (Awakening Overture),
 * Victory (Eden Purification Wave), and Defeat (Broken Cadence).
 */
function ApothecaryCutsceneStage({
  mode,
  tier,
  isAlreadyPurified,
  launching = false,
}: LiveStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef(mode);
  const launchingRef = useRef(launching);
  modeRef.current = mode;
  launchingRef.current = launching;

  useEffect(() => {
    const tierCfg = APOTHECARY_TIERS[tier];
    const imgs: Record<string, HTMLImageElement | null> = {
      bgCursed: null,
      bgEden: null,
      console: null,
      cylinder: null,
      grimoire: null,
      candleTall: null,
      candlePair: null,
      candleHalo: null,
      eighth: null,
      beamed: null,
      star: null,
      steam: null,
    };

    const load = (key: string, src: string) => {
      const img = new Image();
      img.onload = () => {
        imgs[key] = img;
      };
      img.src = src;
      if (img.complete && img.naturalWidth > 0) imgs[key] = img;
    };

    load('bgCursed', isAlreadyPurified ? tierCfg.stageBgPurified : tierCfg.stageBgCursed);
    load('bgEden', '/images/array-apothecary/stage-eden.webp');
    load('console', '/images/array-apothecary/organ-console.webp');
    load('cylinder', '/images/array-apothecary/crystal-cylinder.webp');
    load('grimoire', '/images/array-apothecary/grimoire.png');
    load('candleTall', '/images/array-apothecary/candle-tall.webp');
    load('candlePair', '/images/array-apothecary/candle-pair.webp');
    load('candleHalo', '/images/array-apothecary/candle-halo.webp');
    load('eighth', '/images/array-apothecary/note-eighth.png');
    load('beamed', '/images/array-apothecary/note-beamed.png');
    load('star', '/images/array-apothecary/note-star.png');
    load('steam', '/images/array-apothecary/steam-cloud.png');

    const particles: FloatingParticle[] = [];
    const fillFrac = [0.05, 0.05, 0.05, 0.05, 0.05];
    const jellyY = [1, 1, 1, 1, 1];
    const jellyVel = [0, 0, 0, 0, 0];
    const lastPopIdx = { val: -1 };
    const startTs = performance.now();
    let lastTs = startTs;
    let spawnTimer = 0;
    let raf = 0;

    // Seed initial defeat glass shards & drifting embers
    if (mode === 'defeat') {
      for (let i = 0; i < 5; i++) fillFrac[i] = 0.48 + (i % 2) * 0.14;
      for (let s = 0; s < 26; s++) {
        particles.push({
          x: CONSOLE_X + 90 + Math.random() * (CONSOLE_W - 180),
          y: TUBE_BASE_Y - Math.random() * TUBE_H,
          vx: (Math.random() - 0.5) * 44,
          vy: 18 + Math.random() * 48,
          size: 5 + Math.random() * 9,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 2.4,
          alpha: 0.72,
          kind: 'shard',
          color: s % 3 === 0 ? '#bae6fd' : '#e0f2fe',
        });
      }
    }

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const elapsed = (now - startTs) / 1000;
      const canvas = canvasRef.current;
      if (!canvas) {
        raf = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        raf = requestAnimationFrame(render);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      const curMode = modeRef.current;
      const isLaunch = launchingRef.current;

      // 1. Background (with radial Eden Purification Wave on Victory!)
      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      if (imgs.bgCursed) {
        ctx.drawImage(imgs.bgCursed, 0, 0, STAGE_W, STAGE_H);
      }

      let waveRadius = 0;
      if (curMode === 'victory' && imgs.bgEden) {
        // Slower, savored 4.4s radial Eden Purification Wave
        const waveProg = Math.min(1, elapsed / 4.4);
        const eased = 1 - Math.pow(1 - waveProg, 2.4);
        waveRadius = eased * (STAGE_W * 0.68);

        ctx.save();
        ctx.beginPath();
        ctx.arc(STAGE_W / 2, CONSOLE_Y + 40, waveRadius, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(imgs.bgEden, 0, 0, STAGE_W, STAGE_H);
        ctx.restore();

        // Glowing golden-emerald double wave crest ring
        if (waveProg < 0.99) {
          ctx.save();
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.9 * (1 - waveProg * 0.55)})`;
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 28;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(STAGE_W / 2, CONSOLE_Y + 40, waveRadius, 0, Math.PI * 2);
          ctx.stroke();

          if (waveRadius > 24) {
            ctx.strokeStyle = `rgba(52, 211, 153, ${0.6 * (1 - waveProg * 0.65)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(STAGE_W / 2, CONSOLE_Y + 40, waveRadius - 18, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Mood overlay tint (dim hush on Intro/Defeat, warm golden glow on Victory)
      if (curMode === 'intro') {
        const brighten = Math.min(1, elapsed / 1.4) * (isLaunch ? 1.2 : 1);
        const dimAlpha = Math.max(0.12, 0.56 - brighten * 0.36);
        ctx.fillStyle = `rgba(5, 9, 22, ${dimAlpha})`;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      } else if (curMode === 'defeat') {
        ctx.fillStyle = 'rgba(12, 8, 22, 0.58)';
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      // 2. Smoothly floating candles (ignite one by one on Intro, flare on Victory, snuff to smoke on Defeat)
      CANDLE_POSITIONS.forEach((cp, idx) => {
        const img =
          idx % 3 === 0 ? imgs.candleTall : idx % 3 === 1 ? imgs.candlePair : imgs.candleHalo;
        const bob =
          curMode === 'defeat'
            ? Math.sin(elapsed * 0.6 + cp.phase) * 2
            : Math.sin(elapsed * 1.9 + cp.phase) * 5.2;
        const lit =
          curMode === 'victory'
            ? 1
            : curMode === 'intro'
              ? Math.max(0, Math.min(1, (elapsed - idx * 0.14) / 0.4))
              : Math.max(0.12, 0.85 - elapsed * 0.18 - idx * 0.05);

        if (lit > 0.05) {
          const glowR = (curMode === 'victory' ? 88 : 58) * lit * (0.92 + 0.08 * Math.sin(elapsed * 9 + idx));
          const g = ctx.createRadialGradient(cp.x, cp.y + bob - 14, 2, cp.x, cp.y + bob - 14, glowR);
          g.addColorStop(
            0,
            curMode === 'defeat'
              ? `rgba(129, 140, 248, ${0.28 * lit})`
              : `rgba(254, 240, 138, ${0.46 * lit})`
          );
          g.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cp.x, cp.y + bob - 14, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        if (img) {
          const w = cp.h * (img.naturalWidth / img.naturalHeight);
          ctx.save();
          ctx.globalAlpha = curMode === 'defeat' ? 0.48 : 0.4 + lit * 0.6;
          ctx.translate(cp.x, cp.y + bob);
          ctx.rotate(Math.sin(elapsed * 1.1 + cp.phase) * (curMode === 'defeat' ? 0.02 : 0.04));
          ctx.drawImage(img, -w / 2, -cp.h / 2, w, cp.h);
          ctx.restore();
        }
      });

      // 3. Organ Console Base
      ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
      ctx.beginPath();
      ctx.ellipse(STAGE_W / 2, CONSOLE_Y + CONSOLE_H - 12, CONSOLE_W * 0.48, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      if (imgs.console) {
        ctx.drawImage(imgs.console, CONSOLE_X, CONSOLE_Y, CONSOLE_W, CONSOLE_H);
      }

      // 4. Five Crystal Cylinders with smooth underdamped jelly bounce!
      const targetFill = curMode === 'victory' ? 0.82 : curMode === 'defeat' ? 0.16 : 0.68;
      for (let i = 0; i < 5; i++) {
        // Sequential arpeggio wake-up on Intro
        const introReady = elapsed - (0.35 + i * 0.16);
        const goal = curMode === 'intro' ? (introReady > 0 ? 0.36 + i * 0.1 : 0.06) : targetFill;
        if (curMode === 'intro' && introReady > 0 && lastPopIdx.val < i) {
          lastPopIdx.val = i;
          jellyVel[i] = 2.8;
          const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[i];
          particles.push({
            x: cx,
            y: TUBE_BASE_Y - TUBE_H - 12,
            vx: (Math.random() - 0.5) * 28,
            vy: -56 - Math.random() * 26,
            size: 26,
            rot: (Math.random() - 0.5) * 0.3,
            vRot: (Math.random() - 0.5) * 0.6,
            alpha: 1,
            kind: i % 2 === 0 ? 'eighth' : 'star',
            color: '#fde047',
          });
        }

        fillFrac[i] += (goal - fillFrac[i]) * Math.min(1, dt * (curMode === 'defeat' ? 1.1 : 4.2));
        const force = (1 - jellyY[i]) * 210;
        const damp = -jellyVel[i] * 9.8;
        jellyVel[i] += (force + damp) * dt;
        jellyY[i] += jellyVel[i] * dt;
        const sy = Math.max(0.84, Math.min(1.18, jellyY[i]));
        const sx = 1 / Math.sqrt(sy);

        const cx = CONSOLE_X + CONSOLE_W * SOCKET_X_FRACS[i];
        const tubeLeft = cx - TUBE_W / 2;
        const tubeTop = TUBE_BASE_Y - TUBE_H;
        const pal = VIAL_PALETTES[i];

        ctx.save();
        ctx.translate(cx, TUBE_BASE_Y);
        ctx.scale(sx, sy);
        ctx.translate(-cx, -TUBE_BASE_Y);

        const innerLeft = tubeLeft + 9;
        const innerW = TUBE_W - 18;
        const innerTop = tubeTop + 31;
        const innerBottom = TUBE_BASE_Y - 23;
        const innerH = innerBottom - innerTop;
        const liqH = innerH * fillFrac[i];
        const liqTop = innerBottom - liqH;

        ctx.save();
        ctx.beginPath();
        ctx.rect(innerLeft, innerTop, innerW, innerH);
        ctx.clip();
        const lg = ctx.createLinearGradient(innerLeft, liqTop, innerLeft, innerBottom);
        lg.addColorStop(0, curMode === 'defeat' ? '#64748b' : pal.glow);
        lg.addColorStop(0.4, curMode === 'defeat' ? '#334155' : pal.fill);
        lg.addColorStop(1, curMode === 'defeat' ? '#0f172a' : pal.dark);
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(innerLeft, innerBottom);
        const waveAmp = curMode === 'victory' ? 5.2 : curMode === 'defeat' ? 1.0 : 2.6;
        for (let wx = 0; wx <= innerW; wx += 4) {
          ctx.lineTo(
            innerLeft + wx,
            liqTop + Math.sin(elapsed * (curMode === 'defeat' ? 1.2 : 5.4) + i * 1.4 + wx * 0.16) * waveAmp
          );
        }
        ctx.lineTo(innerLeft + innerW, innerBottom);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (imgs.cylinder) {
          ctx.drawImage(imgs.cylinder, tubeLeft, tubeTop, TUBE_W, TUBE_H);
        }

        if (curMode === 'victory') {
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(tubeLeft - 2, tubeTop - 1, TUBE_W + 4, TUBE_H + 2, 22);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Floating Musical Grimoire (rises open on Intro/Victory, gently sinks on Defeat)
      if (imgs.grimoire) {
        const gBob = curMode === 'defeat' ? Math.min(34, elapsed * 10) : Math.sin(elapsed * 2.1) * 7;
        const gx = 1214;
        const gy = 392 + gBob;
        const gw = curMode === 'victory' ? 92 : 84;
        const gh = gw * (imgs.grimoire.naturalHeight / imgs.grimoire.naturalWidth);
        ctx.save();
        ctx.globalAlpha = curMode === 'defeat' ? 0.55 : 0.96;
        ctx.translate(gx, gy);
        ctx.rotate(Math.sin(elapsed * 1.3) * 0.04);
        ctx.drawImage(imgs.grimoire, -gw / 2, -gh / 2, gw, gh);
        ctx.restore();
      }

      // 6. Ambient Finale Particles (musical notes on Victory/Intro, drifting smoke & shards on Defeat)
      spawnTimer += dt;
      if (curMode === 'victory' && spawnTimer > 0.12) {
        spawnTimer = 0;
        const kinds: Array<'eighth' | 'beamed' | 'star'> = ['eighth', 'beamed', 'star'];
        particles.push({
          x: STAGE_W * 0.28 + Math.random() * (STAGE_W * 0.44),
          y: 250 + Math.random() * 60,
          vx: (Math.random() - 0.5) * 60,
          vy: -65 - Math.random() * 55,
          size: 24 + Math.random() * 14,
          rot: (Math.random() - 0.5) * 0.4,
          vRot: (Math.random() - 0.5) * 0.9,
          alpha: 1,
          kind: kinds[Math.floor(Math.random() * kinds.length)],
          color: '#fde047',
        });
      } else if (curMode === 'defeat' && spawnTimer > 0.35) {
        spawnTimer = 0;
        const cp = CANDLE_POSITIONS[Math.floor(Math.random() * CANDLE_POSITIONS.length)];
        particles.push({
          x: cp.x + (Math.random() - 0.5) * 10,
          y: cp.y - 20,
          vx: (Math.random() - 0.5) * 14,
          vy: -26 - Math.random() * 18,
          size: 28,
          rot: 0,
          vRot: 0.3,
          alpha: 0.42,
          kind: 'steam',
          color: '#94a3b8',
        });
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        p.alpha -= (p.kind === 'shard' ? 0.28 : 0.62) * dt;
        if (p.alpha <= 0.01) {
          particles.splice(i, 1);
          continue;
        }
        if (p.kind === 'shard') {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -p.size / 2);
          ctx.lineTo(p.size / 2, 0);
          ctx.lineTo(0, p.size / 2);
          ctx.lineTo(-p.size / 2, -p.size * 0.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          const img = imgs[p.kind];
          if (img) {
            const w = p.size * (img.naturalWidth / img.naturalHeight);
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.drawImage(img, -w / 2, -p.size / 2, w, p.size);
            ctx.restore();
          }
        }
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [mode, tier, isAlreadyPurified]);

  return (
    <canvas
      ref={canvasRef}
      width={STAGE_W}
      height={STAGE_H}
      className="block w-full aspect-[1820/560] select-none"
    />
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 1. INTRO — "THE GRAND LIBRARY BRIEFING"                                     */
/* ─────────────────────────────────────────────────────────────────────────── */
const INTRO_BEATS = [
  {
    speaker: 'Grand Archivist',
    text: 'Ah, you have arrived! Beyond that violet chamber door rests the Grand Pipe Organ — its C++ array buffers have fallen terribly out of tune.',
  },
  {
    speaker: 'Grand Archivist',
    text: 'Read each array score carefully and strike the crystal vials in exact index order. Whatever you do… please do not break it. That organ is three centuries old.',
  },
] as const;

export function ArrayApothecaryIntroCutscene({
  characterConfig,
  tier,
  isAlreadyPurified = false,
  onStart,
  onExit,
}: {
  characterConfig: CharacterConfig;
  tier: GameDifficultyTier;
  isAlreadyPurified?: boolean;
  onStart: () => void;
  onExit: () => void;
}) {
  const tierCfg = APOTHECARY_TIERS[tier];
  // phase: 'walk_in' -> 'brief_0' -> 'brief_1' -> 'depart'
  const [phase, setPhase] = useState<'walk_in' | 'brief_0' | 'brief_1' | 'depart'>('walk_in');
  const [countIn, setCountIn] = useState<number | null>(null);
  const startedRef = useRef(false);

  // Subtle ascending arpeggio once audio is unlocked + hero walks from archway to desk
  useEffect(() => {
    const audioTimer = window.setTimeout(() => {
      if (apothecaryAudio.isAudioRunning()) {
        apothecaryAudio.playOvertureArpeggio();
      }
    }, 320);
    const arriveTimer = window.setTimeout(() => {
      setPhase((prev) => (prev === 'walk_in' ? 'brief_0' : prev));
    }, 1550);
    return () => {
      window.clearTimeout(audioTimer);
      window.clearTimeout(arriveTimer);
    };
  }, []);

  const handleRaiseBaton = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    setPhase('depart');
    apothecaryAudio.unlock();
    apothecaryAudio.playOvertureArpeggio();
    const beatMs = Math.max(240, Math.round((60000 / tierCfg.bpm) * 0.62));
    setCountIn(1);
    apothecaryAudio.playCountInTick(true);
    window.setTimeout(() => {
      setCountIn(2);
      apothecaryAudio.playCountInTick(false);
    }, beatMs);
    window.setTimeout(() => {
      setCountIn(3);
      apothecaryAudio.playCountInTick(false);
    }, beatMs * 2);
    window.setTimeout(() => {
      setCountIn(4);
      apothecaryAudio.playCountInTick(false);
    }, beatMs * 3);
    window.setTimeout(() => onStart(), beatMs * 4);
  };

  const handleSkipImmediate = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    apothecaryAudio.unlock();
    onStart();
  };

  const handleAdvance = () => {
    if (phase === 'walk_in') {
      setPhase('brief_0');
    } else if (phase === 'brief_0') {
      setPhase('brief_1');
    } else if (phase === 'brief_1') {
      handleRaiseBaton();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const concertoTitle = isAlreadyPurified
    ? 'Eden Sanctuary Concerto'
    : tier === 'easy'
      ? 'Dusk Conservatory Overture'
      : tier === 'intermediate'
        ? 'Dread Conservatory Symphony'
        : 'Blight Conservatory Finale';

  const heroLeft =
    phase === 'walk_in' ? '9%' : phase === 'depart' ? '85%' : '45%';
  const heroPose =
    phase === 'walk_in' || phase === 'depart' ? 'walk' : 'casual';
  const currentDialogue =
    phase === 'brief_1'
      ? INTRO_BEATS[1]
      : phase === 'depart'
        ? {
            speaker: 'Grand Archivist',
            text: `Step into the Conservatory and strike ${tierCfg.notesPerEncounter} crystal vials in exact array order on the beat. Good luck!`,
          }
        : INTRO_BEATS[0];

  return (
    <div className="flex flex-col overflow-hidden rounded-sm border-2 border-indigo-500/80 bg-[#050814] shadow-[0_10px_0_#03050d]">
      {/* Grand Library Wide Pixel-Art Stage (1280×427 = exact 3:1 aspect) */}
      <div className="relative w-full aspect-[3/1] overflow-hidden bg-[#0a0f1f] select-none">
        <img
          src="/images/array-apothecary/bg-grand-library.webp"
          alt="The Grand Library"
          className="h-full w-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Subtle warm torchlight & purple chamber door glow */}
        <div
          className="pointer-events-none absolute right-[4%] bottom-[12%] h-[46%] w-[14%] rounded-full opacity-55 blur-xl animate-pulse"
          style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.75) 0%, transparent 72%)' }}
        />

        {/* Top-Left Realm Badge */}
        <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1.5">
          <span className="rounded-sm border border-amber-400/80 bg-[#070d20]/90 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-widest text-amber-200 shadow-md">
            <Music size={10} className="mr-1 inline" /> Realm 05 · {concertoTitle}
          </span>
          <span className="rounded-sm border border-sky-400/65 bg-[#070d20]/85 px-2 py-1 font-mono text-[10px] font-bold uppercase text-sky-200">
            {tierCfg.encounterCount} Measures · {tierCfg.bpm} BPM
          </span>
        </div>

        {/* Top-Right Skip / Hub Controls */}
        <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSkipImmediate}
            className="inline-flex items-center gap-1 rounded-sm border border-amber-400/70 bg-[#070d20]/90 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-amber-200 transition hover:bg-amber-400 hover:text-amber-950"
          >
            <FastForward size={11} /> Skip
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 rounded-sm border border-slate-500/80 bg-[#070d20]/90 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-200 transition hover:border-amber-400"
          >
            <LogOut size={11} /> Hub
          </button>
        </div>

        {/* Grand Archivist behind/beside her wooden library desk (facing left toward hero) */}
        <div
          className="pointer-events-none absolute z-10 flex items-end justify-center"
          style={{ left: '61%', bottom: '15%', height: '50%' }}
        >
          <img
            src="/images/array-apothecary/archivist-briefing.webp"
            alt="Grand Archivist"
            className="h-full w-auto object-contain object-bottom -scale-x-100 drop-shadow-[0_6px_12px_rgba(0,0,0,0.7)]"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        {/* Player's Live Customized 16-bit Adventurer walking from archway -> desk -> purple organ door */}
        <div
          className="pointer-events-none absolute z-20 flex items-end justify-center"
          style={{
            left: heroLeft,
            bottom: '11%',
            transform: 'translateX(-50%)',
            transition: phase === 'walk_in' ? 'left 1.5s linear' : phase === 'depart' ? 'left 1.2s ease-in' : 'left 0.4s ease-out',
          }}
        >
          <BattlePixelHero
            config={characterConfig}
            pose={heroPose}
            scale={1.65}
          />
        </div>

        {/* Conductor's Baton Count-In Overlay during departure */}
        {countIn !== null && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050814]/45 backdrop-blur-[1px]">
            <div className="flex flex-col items-center gap-1.5 rounded-sm border-2 border-amber-300/90 bg-[#070d20]/90 px-7 py-4 shadow-2xl">
              <img
                src="/images/array-apothecary/emblem-baton.webp"
                alt="Grand Conductor's Baton"
                className="h-12 w-12 object-contain animate-bounce"
              />
              <div className="font-mono text-4xl font-black tracking-widest text-amber-200">
                {countIn}
              </div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-sky-200">
                Entering Conservatory…
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Grand Library Dialogue & Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t-2 border-amber-400/50 bg-[#070d20] px-4 py-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="rounded-sm border border-amber-400/60 bg-amber-950/75 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-amber-200">
              {currentDialogue.speaker}
            </span>
            <span className="font-mono text-[10px] text-indigo-300/80">
              {phase === 'brief_1' ? '2 / 2' : '1 / 2'}
            </span>
          </div>
          <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-indigo-100">
            &ldquo;{currentDialogue.text}&rdquo;
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          {phase !== 'brief_1' && phase !== 'depart' ? (
            <button
              type="button"
              onClick={handleAdvance}
              className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-300 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 shadow-[0_3px_0_#78350f] transition hover:bg-amber-300 active:translate-y-0.5"
            >
              Next <ChevronRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRaiseBaton}
              disabled={countIn !== null}
              className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-300 bg-amber-400 px-5 py-2 text-xs font-black uppercase tracking-wider text-amber-950 shadow-[0_3px_0_#78350f] transition hover:bg-amber-300 active:translate-y-0.5 disabled:opacity-60"
            >
              <Play size={14} className="fill-amber-950" /> Raise the Baton
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 2. VICTORY — "THE GRAND FINALE SYMPHONY" (Slower Eden Purification Wave!)   */
/* ─────────────────────────────────────────────────────────────────────────── */
const ARRAY_CHANT_LINES = [
  'int melody[5] = { C4, E4, G4, B4, C5 };',
  'for (int i = 0; i < 5; i++) organ.tune(melody[i]);',
  'return EDEN_SYMPHONY; // Array Apothecary purified!',
] as const;

export function ArrayApothecaryVictoryCutscene({
  characterConfig,
  tier,
  isAlreadyPurified = false,
  correctCount,
  totalEncounters,
  bestStreak,
  perfectBeats,
  onRestart,
  onExit,
}: {
  characterConfig: CharacterConfig;
  tier: GameDifficultyTier;
  isAlreadyPurified?: boolean;
  correctCount: number;
  totalEncounters: number;
  bestStreak: number;
  perfectBeats: number;
  onRestart: () => void;
  onExit: () => void;
}) {
  const tierCfg = APOTHECARY_TIERS[tier];
  const [chantIdx, setChantIdx] = useState(0);
  const [purified, setPurified] = useState(false);
  const [showCard, setShowCard] = useState(false);

  useEffect(() => {
    apothecaryAudio.playVictorySymphony();
    const t1 = window.setTimeout(() => setChantIdx(1), 1350);
    const t2 = window.setTimeout(() => setChantIdx(2), 2700);
    const t3 = window.setTimeout(() => setPurified(true), 4100);
    const t4 = window.setTimeout(() => setShowCard(true), 4900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, []);

  const accuracyPct = totalEncounters > 0 ? Math.round((correctCount / totalEncounters) * 100) : 0;
  const rankTitle =
    accuracyPct >= 90 ? 'MAESTRO' : accuracyPct >= 75 ? 'VIRTUOSO' : 'HARMONIST';

  return (
    <div className="flex flex-col overflow-hidden rounded-sm border-2 border-amber-400/90 bg-[#050814] shadow-[0_10px_0_#040712]">
      <div className="relative overflow-hidden">
        <ApothecaryCutsceneStage
          mode="victory"
          tier={tier}
          isAlreadyPurified={isAlreadyPurified}
        />

        {/* Top-Right Skip to Results while savoring the Eden wave */}
        {!showCard && (
          <button
            type="button"
            onClick={() => {
              setPurified(true);
              setShowCard(true);
            }}
            className="absolute right-3 top-3 z-30 inline-flex items-center gap-1 rounded-sm border border-amber-300/75 bg-[#071022]/85 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-amber-200 transition hover:bg-amber-400 hover:text-amber-950"
          >
            <FastForward size={11} /> Skip
          </button>
        )}

        {/* Flying C++ Array Chant Glyphs streaming from hero toward the Grand Pipe Organ */}
        {!purified && (
          <div className="pointer-events-none absolute inset-x-[22%] top-[16%] z-20 flex flex-col items-center gap-1.5">
            <span className="rounded-sm border border-amber-300/75 bg-[#071022]/85 px-3 py-1 font-mono text-[11px] font-black tracking-wide text-amber-200 shadow-[0_0_18px_rgba(253,224,71,0.5)] animate-pulse">
              {ARRAY_CHANT_LINES[chantIdx]}
            </span>
          </div>
        )}

        {/* Live Customized Adventurer chanting -> dancing on the left */}
        <div
          className="pointer-events-none absolute z-20 flex items-end justify-center"
          style={{ left: '16%', bottom: '8%', transform: 'translateX(-50%)' }}
        >
          <BattlePixelHero
            config={characterConfig}
            pose={purified ? 'dance' : 'chant'}
            scale={1.65}
          />
        </div>

        {/* Grand Archivist beaming proudly on the right */}
        <div
          className="pointer-events-none absolute z-20 flex items-end justify-center"
          style={{ right: '10%', bottom: '6%', height: '54%' }}
        >
          <img
            src="/images/array-apothecary/archivist-briefing.webp"
            alt="Grand Archivist celebrating"
            className="h-full w-auto object-contain object-bottom -scale-x-100 drop-shadow-[0_6px_14px_rgba(0,0,0,0.7)]"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        {/* Maestro Seal & Stats Card (appears after the 4.4s Eden Purification Wave completes!) */}
        <div
          className={`absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-6 transition-all duration-700 ${
            showCard ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
          }`}
        >
          <div className="flex w-full max-w-lg flex-col items-center gap-3 rounded-sm border-2 border-amber-300/90 bg-[#071022]/88 px-5 py-4 text-center backdrop-blur-sm shadow-[0_14px_38px_rgba(0,0,0,0.76)]">
            <div className="flex items-center gap-3">
              <img
                src="/images/array-apothecary/emblem-maestro.webp"
                alt="Maestro Golden Lyre Seal"
                className="h-16 w-16 shrink-0 object-contain drop-shadow-[0_0_16px_rgba(253,224,71,0.65)]"
              />
              <div className="text-left">
                <div className="inline-flex items-center gap-1 rounded-sm border border-emerald-400/70 bg-emerald-950/85 px-2 py-0.5 font-mono text-[9px] font-black uppercase tracking-widest text-emerald-200">
                  <Sparkles size={10} /> Rank: {rankTitle}
                </div>
                <h2 className="mt-1 text-lg sm:text-xl font-black uppercase tracking-wide text-amber-200">
                  {tier === 'advanced'
                    ? 'Final Realm Harmonized!'
                    : 'Conservatory Purified!'}
                </h2>
                <p className="font-mono text-[10px] uppercase text-sky-200/85">
                  {tierCfg.label} · {tierCfg.subtitle}
                </p>
              </div>
            </div>

            <div className="grid w-full grid-cols-3 gap-2">
              <div className="rounded-sm border border-emerald-500/50 bg-[#040915]/90 p-2">
                <div className="text-lg font-black text-emerald-300">
                  {correctCount}/{totalEncounters}
                </div>
                <div className="text-[9px] font-bold uppercase text-slate-400">
                  Solved ({accuracyPct}%)
                </div>
              </div>
              <div className="rounded-sm border border-amber-500/50 bg-[#040915]/90 p-2">
                <div className="text-lg font-black text-amber-300">{bestStreak}</div>
                <div className="text-[9px] font-bold uppercase text-slate-400">Best Streak</div>
              </div>
              <div className="rounded-sm border border-sky-500/50 bg-[#040915]/90 p-2">
                <div className="text-lg font-black text-sky-300">{perfectBeats}</div>
                <div className="text-[9px] font-bold uppercase text-slate-400">Perfect Beats</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-300 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 shadow-[0_3px_0_#78350f] transition hover:bg-amber-300"
              >
                <RotateCcw size={13} /> Encore (Play Again)
              </button>
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-1.5 rounded-sm border border-slate-500 bg-slate-900/90 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-200 transition hover:border-amber-400"
              >
                <LogOut size={13} /> Return to Hub
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Chant / Celebration Caption Bar while the Eden Wave unfolds */}
      {!showCard && (
        <div className="border-t-2 border-amber-400/55 bg-[#071022] px-4 py-3 text-center">
          <div className="font-mono text-[10px] font-black uppercase tracking-widest text-emerald-300">
            {purified
              ? 'EDEN PURIFICATION COMPLETE'
              : `CHANTING THE ARRAY SYMPHONY (${chantIdx + 1}/3)`}
          </div>
          <p className="mt-1 font-mono text-xs text-amber-100">
            {purified
              ? 'Grand Archivist: "Magnificent! Not a single index out of place — the Conservatory sings in Eden again!"'
              : ARRAY_CHANT_LINES[chantIdx]}
          </p>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* 3. DEFEAT — "GRAND ARCHIVIST'S LIBRARY RANT"                                */
/* ─────────────────────────────────────────────────────────────────────────── */
export function ArrayApothecaryDefeatCutscene({
  characterConfig,
  failReason,
  measureReached,
  totalEncounters,
  correctCount,
  bestStreak,
  onRestart,
  onExit,
}: {
  characterConfig: CharacterConfig;
  tier: GameDifficultyTier;
  isAlreadyPurified?: boolean;
  failReason: 'hearts' | 'timeout';
  measureReached: number;
  totalEncounters: number;
  correctCount: number;
  bestStreak: number;
  onRestart: () => void;
  onExit: () => void;
}) {
  // beat 0: sheepish confession + archivist stunned
  // beat 1: "YOU BROKE WHAT?!" + screen shake + archivist furious + hero shocked
  // beat 2: archivist exhausted pinching nose bridge + stats & retry
  const [beat, setBeat] = useState<0 | 1 | 2>(0);
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    apothecaryAudio.playBrokenCadence();
    const t1 = window.setTimeout(() => {
      setBeat(1);
      setShaking(true);
    }, 3000);
    const tShakeEnd = window.setTimeout(() => setShaking(false), 3650);
    const t2 = window.setTimeout(() => setBeat(2), 5800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(tShakeEnd);
      window.clearTimeout(t2);
    };
  }, []);

  const handleNextBeat = () => {
    if (beat === 0) {
      setBeat(1);
      setShaking(true);
      window.setTimeout(() => setShaking(false), 600);
    } else if (beat === 1) {
      setBeat(2);
    }
  };

  const archivistSprite =
    beat === 0
      ? '/images/array-apothecary/archivist-stunned.webp'
      : beat === 1
        ? '/images/array-apothecary/archivist-furious.webp'
        : '/images/array-apothecary/archivist-exhausted.webp';

  const heroPose = beat === 1 ? 'shocked' : 'sheepish';
  const heroLeft = beat === 1 ? '36%' : '45%';

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-sm border-2 ${
        beat === 1 ? 'border-rose-500/95' : 'border-indigo-400/75'
      } bg-[#050814] shadow-[0_10px_0_#040712] transition-colors duration-300`}
    >
      {/* Grand Library Defeat Stage */}
      <div
        className="relative w-full aspect-[3/1] overflow-hidden bg-[#0a0f1f] select-none"
        style={{
          animation: shaking ? 'realm5Shake 0.45s cubic-bezier(.36,.07,.19,.97) both' : undefined,
        }}
      >
        <style>{`
          @keyframes realm5Shake {
            0%, 100% { transform: translate3d(0, 0, 0); }
            15% { transform: translate3d(-8px, -3px, 0); }
            30% { transform: translate3d(8px, 3px, 0); }
            45% { transform: translate3d(-6px, 2px, 0); }
            60% { transform: translate3d(6px, -2px, 0); }
            75% { transform: translate3d(-3px, 1px, 0); }
          }
        `}</style>

        <img
          src="/images/array-apothecary/bg-grand-library.webp"
          alt="The Grand Library"
          className="h-full w-full object-cover brightness-90"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Crimson eruption flash on Beat 1 */}
        {beat === 1 && (
          <div
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                'radial-gradient(circle at 65% 48%, rgba(244,63,94,0.34) 0%, rgba(127,29,29,0.28) 55%, rgba(0,0,0,0.45) 100%)',
            }}
          />
        )}

        {/* Top-Left Status Pill */}
        <div className="absolute left-3 top-3 z-20 flex items-center gap-2">
          <span className="rounded-sm border border-rose-500/80 bg-rose-950/90 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-widest text-rose-200">
            {failReason === 'timeout' ? 'Tempo Expired' : 'Broken Cadence'} · Measure {measureReached}/{totalEncounters}
          </span>
        </div>

        {/* Top-Right Skip to Retry */}
        {beat < 2 && (
          <button
            type="button"
            onClick={() => setBeat(2)}
            className="absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-sm border border-slate-500/80 bg-[#070d20]/90 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-slate-200 transition hover:border-amber-400"
          >
            <FastForward size={11} /> Skip
          </button>
        )}

        {/* Grand Archivist behind her wooden desk — swaps cleanly between stunned -> furious -> exhausted */}
        <div
          className="pointer-events-none absolute z-20 flex items-end justify-center transition-transform duration-200"
          style={{
            left: '61%',
            bottom: '15%',
            height: beat === 1 ? '55%' : '50%',
            transform: beat === 1 ? 'scale(1.06)' : 'scale(1)',
          }}
        >
          <img
            src={archivistSprite}
            alt="Grand Archivist"
            className="h-full w-auto object-contain object-bottom drop-shadow-[0_6px_14px_rgba(0,0,0,0.78)]"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        {/* Live Customized Adventurer: sheepish confession -> shocked flinch back -> sheepish */}
        <div
          className="pointer-events-none absolute z-20 flex items-end justify-center transition-all duration-300"
          style={{
            left: heroLeft,
            bottom: '11%',
            transform: 'translateX(-50%)',
          }}
        >
          <BattlePixelHero
            config={characterConfig}
            pose={heroPose}
            scale={1.65}
          />
        </div>

        {/* Dramatic Comic Shout Callout on Beat 1 */}
        {beat === 1 && (
          <div className="pointer-events-none absolute left-[52%] top-[10%] z-30 -translate-x-1/2 rounded-sm border-2 border-amber-300 bg-rose-950/95 px-4 py-1.5 shadow-[0_6px_20px_rgba(244,63,94,0.65)]">
            <span className="font-mono text-base sm:text-xl font-black uppercase tracking-wider text-amber-200">
              &ldquo;YOU BROKE WHAT?!&rdquo;
            </span>
          </div>
        )}
      </div>

      {/* Bottom Dialogue + Beat 2 Stats & Action Bar */}
      <div className="flex flex-col gap-3 border-t-2 border-indigo-500/50 bg-[#080d20] px-4 py-3.5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            {beat === 0 && (
              <>
                <span className="rounded-sm border border-sky-400/60 bg-sky-950/80 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-sky-200">
                  You
                </span>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-indigo-100">
                  &ldquo;Um… Grand Archivist? About that three-century-old Grand Pipe Organ… I broke it.&rdquo;
                </p>
              </>
            )}
            {beat === 1 && (
              <>
                <span className="rounded-sm border border-rose-400/80 bg-rose-950/90 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-rose-200">
                  Grand Archivist
                </span>
                <p className="mt-1.5 text-sm sm:text-base font-black uppercase tracking-wide text-amber-200">
                  &ldquo;YOU BROKE WHAT?! I LITERALLY TOLD YOU TWO MINUTES AGO NOT TO BREAK IT!!&rdquo;
                </p>
              </>
            )}
            {beat === 2 && (
              <>
                <span className="rounded-sm border border-amber-400/60 bg-amber-950/80 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-amber-200">
                  Grand Archivist (Exhausted)
                </span>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-indigo-100">
                  &ldquo;Three centuries of C++ arrays… reduced to discordant brass. Go back in there and retune it before the Dean hears!&rdquo;
                </p>
              </>
            )}
          </div>

          {beat < 2 && (
            <button
              type="button"
              onClick={handleNextBeat}
              className="inline-flex shrink-0 items-center gap-1 rounded-sm border-2 border-amber-300 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 shadow-[0_3px_0_#78350f] transition hover:bg-amber-300"
            >
              Next <ChevronRight size={14} />
            </button>
          )}
        </div>

        {beat === 2 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-indigo-500/35 pt-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/array-apothecary/emblem-fork.webp"
                alt="Cracked Brass Tuning Fork"
                className="h-11 w-10 shrink-0 object-contain drop-shadow-[0_0_10px_rgba(129,140,248,0.6)]"
              />
              <div className="flex items-center gap-2">
                <div className="rounded-sm border border-indigo-500/45 bg-[#040714]/90 px-3 py-1.5 text-center">
                  <div className="text-sm font-black text-sky-300">
                    {correctCount}/{totalEncounters}
                  </div>
                  <div className="text-[9px] font-bold uppercase text-slate-400">Solved</div>
                </div>
                <div className="rounded-sm border border-indigo-500/45 bg-[#040714]/90 px-3 py-1.5 text-center">
                  <div className="text-sm font-black text-amber-300">{bestStreak}</div>
                  <div className="text-[9px] font-bold uppercase text-slate-400">Best Streak</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-1.5 rounded-sm border-2 border-amber-300 bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 shadow-[0_3px_0_#78350f] transition hover:bg-amber-300"
              >
                <RotateCcw size={13} /> Retune Organ
              </button>
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-1.5 rounded-sm border border-slate-500 bg-slate-900/90 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-200 transition hover:border-amber-400"
              >
                <LogOut size={13} /> Return to Hub
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
