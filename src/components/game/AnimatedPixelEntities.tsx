'use client';

import React, { useEffect, useRef } from 'react';
import type { NpcMood } from './PixelBattleSprites';
import type { BanditAgentSnapshot } from '@/lib/game-engine/syntax-valley-physics';

/**
 * Pixel-Articulated Original-Sprite Canvas Animator for Syntax Valley.
 *
 * Strictly preserves 100% of the original high-craft Syntax Valley sprite sheets
 * (`public/images/syntax-valley/*.png`) as the visual source of truth, and animates
 * them genuinely frame-by-frame using nearest-neighbor pixel articulation:
 * - Giant Shadow Abomination: quadruped leg stepping, jaw opening/snapping, tail whip, breathing
 * - Forest Slime: multi-band pixel gel wobble/deformation while base stays grounded
 * - Horned River Troll: independent club-arm hefting, shield bob, heavy breathing, leg stomp
 * - Mist-Wraith Stalker: supernatural hover + 8-strip billowing cloak wave + rising wisps
 * - Villager NPCs: grounded breathing, head nod, and day/night lantern flame switching
 * - Road Bandits: independent non-synced stances, dagger-arm motion, emotion barks & staggered slash
 */

const imageCache = new Map<string, HTMLImageElement>();
const imageRetries = new Map<string, number>();

function loadCachedSprite(src: string, onLoad: () => void): HTMLImageElement | null {
  if (typeof window === 'undefined') return null;
  let img = imageCache.get(src);
  if (!img) {
    img = new window.Image();
    img.onerror = () => {
      const n = imageRetries.get(src) ?? 0;
      if (n < 2) {
        imageRetries.set(src, n + 1);
        imageCache.delete(src);
      }
    };
    img.src = src;
    imageCache.set(src, img);
  }
  if (img.complete && img.naturalWidth > 0) {
    return img;
  }
  img.addEventListener('load', onLoad, { once: true });
  return null;
}

export type AbominationAnimMode =
  | 'idle'
  | 'anticipate'
  | 'gallop'
  | 'grab'
  | 'jaw_open'
  | 'chomp'
  | 'rest';

/* ── 1. GIANT SHADOW ABOMINATION (Original sprite with full 7-mode Animation State Machine!) ── */
export function AnimatedAbominationCanvas({
  className = '',
  mode = 'gallop',
}: {
  className?: string;
  mode?: AbominationAnimMode;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let f = 0;
    const draw = () => {
      const canvas = ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const img = loadCachedSprite('/images/syntax-valley/monster-abomination.png', draw);
      if (!img) return;

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;

      const step = f % 6;

      // Mode-specific coordinated body, leg, jaw, head, and tail kinematics
      let bodyBob = 0;
      let jawDrop = 0;
      let headLift = 0;
      let hindStepX = 0;
      let frontStepX = 0;
      let tailShiftY = 0;

      if (mode === 'anticipate') {
        // Lowers body coiled to pounce, jaws snarling open
        bodyBob = 4 + (step % 2);
        jawDrop = 3 + (step % 2) * 2;
        headLift = 2;
        tailShiftY = -4 + (step % 2) * 2;
      } else if (mode === 'gallop') {
        // Heavy predatory quadruped gallop!
        bodyBob = [0, 3, 1, -2, 1, 0][step];
        jawDrop = [1, 4, 6, 4, 2, 1][step];
        hindStepX = [-6, -2, 4, 6, 2, -4][step];
        frontStepX = [6, 2, -4, -6, -2, 4][step];
        tailShiftY = [0, -3, -5, -2, 3, 2][step];
      } else if (mode === 'grab') {
        // Planted forward lunge extending arm toward hero
        bodyBob = 2 + (step % 2);
        jawDrop = 5 + (step % 2) * 2;
        headLift = -2;
        frontStepX = 4;
        hindStepX = -3;
        tailShiftY = -3 + (step % 2) * 2;
      } else if (mode === 'jaw_open') {
        // MASSIVE WIDE-OPEN JAWS tilted up ready to swallow the lifted hero!
        bodyBob = -1 + (step % 2);
        headLift = -8;
        jawDrop = 14 + (step % 2) * 2;
        tailShiftY = -2 + (step % 2) * 3;
      } else if (mode === 'chomp') {
        // Violent snap-shut chomp!
        bodyBob = step % 2 === 0 ? 4 : -2;
        headLift = step % 2 === 0 ? 2 : -4;
        jawDrop = step % 2 === 0 ? -2 : 9;
        tailShiftY = step % 2 === 0 ? 4 : -4;
      } else if (mode === 'rest') {
        // Closed-jaw heavy satisfied breathing aftermath
        bodyBob = [0, 1, 2, 2, 1, 0][step];
        jawDrop = -2;
        headLift = 2;
        tailShiftY = [0, 1, 1, 0, -1, -1][step];
      } else {
        // idle snarl
        bodyBob = [0, 1, 2, 1, 0, 0][step];
        jawDrop = [0, 2, 3, 2, 1, 0][step];
        tailShiftY = [0, -1, -2, -1, 1, 1][step];
      }

      const ox = 12;
      const oy = 16;

      // Ground contact shadow directly beneath paws
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(W * 0.52, H - 5, W * 0.41, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 1) Tail — whips independently
      ctx.drawImage(img, 0, 18, 44, 62, ox, oy + 18 + tailShiftY, 44, 62);

      // 2) Hind legs — independent quadruped stride
      ctx.drawImage(img, 0, 68, 102, 46, ox + hindStepX, oy + 68, 102, 46);

      // 3) Front legs — counter-phase stride
      ctx.drawImage(img, 102, 68, 143, 46, ox + 102 + frontStepX, oy + 68, 143, 46);

      // 4) Torso + dorsal spines — heavy breathing expansion/contraction
      ctx.drawImage(img, 36, 0, 144, 74, ox + 36, oy + bodyBob, 144, 74);

      // 5) Dark gaping throat cavity visible behind jaws when opening wide!
      if (jawDrop >= 6) {
        ctx.fillStyle = '#240410';
        ctx.fillRect(ox + 184, oy + 46 + bodyBob + headLift, 44, 16 + jawDrop);
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(ox + 190, oy + 52 + bodyBob + headLift, 32, 8 + Math.floor(jawDrop * 0.6));
      }

      // 6) Upper head & glowing eyes
      ctx.drawImage(img, 174, 8, 71, 52, ox + 174, oy + 8 + bodyBob + headLift, 71, 52);

      // 7) Lower fanged jaw & crimson tongue — snaps open/shut!
      ctx.drawImage(img, 176, 56, 69, 34, ox + 176, oy + 56 + bodyBob + jawDrop, 69, 34);

      // Saliva drip when jaws are wide open
      if (mode === 'jaw_open' || mode === 'grab') {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
        const dripY = oy + 58 + bodyBob + headLift + ((step * 4) % 14);
        ctx.fillRect(ox + 218, dripY, 2, 5);
        ctx.fillRect(ox + 230, dripY - 3, 2, 4);
      }
    };

    draw();
    const speed =
      mode === 'gallop'
        ? 85
        : mode === 'chomp'
          ? 75
          : mode === 'jaw_open' || mode === 'grab'
            ? 110
            : 185;
    const id = window.setInterval(() => {
      f = (f + 1) % 6;
      draw();
    }, speed);
    return () => window.clearInterval(id);
  }, [mode]);

  return (
    <canvas
      ref={ref}
      width={270}
      height={142}
      className={className}
      style={{ width: 228, height: 120, imageRendering: 'pixelated' }}
      aria-label="Giant Shadow Abomination"
    />
  );
}

/* ── 2. MONSTERS (Original Slime, Troll, Wraith sprites with genuine pixel articulation!) ── */
export function AnimatedMonsterCanvas({
  tier,
  hitFlash,
  scared,
}: {
  tier: 'easy' | 'intermediate' | 'advanced';
  hitFlash: boolean;
  scared: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  const spec =
    tier === 'easy'
      ? { src: '/images/syntax-valley/monster-slime.png', cw: 120, ch: 92, dw: 92, dh: 70, speed: 135 }
      : tier === 'intermediate'
        ? { src: '/images/syntax-valley/monster-troll.png', cw: 145, ch: 126, dw: 116, dh: 101, speed: 165 }
        : { src: '/images/syntax-valley/monster-wraith.png', cw: 110, ch: 126, dw: 96, dh: 110, speed: 145 };

  useEffect(() => {
    let f = 0;
    const draw = () => {
      const canvas = ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const img = loadCachedSprite(spec.src, draw);
      if (!img) return;

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;

      const step = f % 6;

      // Ground contact shadow flush at bottom
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H - 4, W * (tier === 'advanced' ? 0.25 : 0.34), 4, 0, 0, Math.PI * 2);
      ctx.fill();

      if (hitFlash) {
        ctx.filter = 'brightness(2.3) saturate(0.4)';
      } else {
        ctx.filter = 'none';
      }

      if (tier === 'easy') {
        // FOREST SLIME: Multi-band pixel gel wobble/squish while base stays planted on bridge!
        const bands = 10;
        const squish = [0, 3, 2, -2, -1, 1][step];
        const bandH = img.naturalHeight / bands;
        const baseBottom = H - 5;
        const targetH = img.naturalHeight - squish;
        const ox = Math.round((W - img.naturalWidth) / 2);

        for (let i = 0; i < bands; i++) {
          const t = i / (bands - 1); // 0 = top, 1 = bottom grounded
          const wave = Math.round(Math.sin((step / 6) * Math.PI * 2 + i * 0.55) * 2.2 * (1 - t));
          const sy = Math.floor(i * bandH);
          const sh = Math.ceil(bandH);
          const dy = Math.round(baseBottom - targetH + t * (targetH - bandH));
          const dh = Math.ceil(targetH / bands) + 1;
          const stretchX = Math.round(squish * 0.8 * Math.sin(t * Math.PI));
          ctx.drawImage(
            img,
            0,
            sy,
            img.naturalWidth,
            sh,
            ox + wave - stretchX,
            dy,
            img.naturalWidth + stretchX * 2,
            dh
          );
        }
      } else if (tier === 'intermediate') {
        // HORNED RIVER TROLL: Flipped horizontally so it faces LEFT directly toward the player!
        // Grounded feet, heavy chest breathing, independent club-arm heft & shield guard.
        const ox = Math.round((W - img.naturalWidth) / 2);
        const oy = H - img.naturalHeight - 4;
        const chestBob = [0, 2, 1, -1, 0, 1][step];
        const clubLift = [0, -3, -5, -2, 1, 0][step];
        const shieldBob = [0, 2, 1, -1, -2, 0][step];

        ctx.save();
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
        // 1) Legs/feet firmly planted on bridge
        ctx.drawImage(img, 24, 78, 74, 31, ox + 24, oy + 78, 74, 31);
        // 2) Torso & horned head breathing
        ctx.drawImage(img, 26, 0, 68, 82, ox + 26, oy + chestBob, 68, 82);
        // 3) Heavy wooden club arm hefting!
        ctx.drawImage(img, 0, 32, 42, 68, ox, oy + 32 + clubLift, 42, 68);
        // 4) Round iron shield arm guarding forward toward player!
        ctx.drawImage(img, 84, 24, 37, 74, ox + 84, oy + 24 + shieldBob, 37, 74);
        ctx.restore();
      } else {
        // MIST-WRAITH STALKER: Supernatural hover + 8-strip billowing cloak hem + rising cyan wisps!
        const ox = Math.round((W - img.naturalWidth) / 2);
        const hoverY = [0, -2, -4, -3, -1, 1][step];
        const oy = H - img.naturalHeight - 8 + hoverY;

        // Upper hooded body & glowing cyan eyes
        const splitY = Math.floor(img.naturalHeight * 0.58);
        ctx.drawImage(img, 0, 0, img.naturalWidth, splitY, ox, oy, img.naturalWidth, splitY);

        // Lower tattered cloak hem billowing in 8 pixel strips!
        const strips = 8;
        const remH = img.naturalHeight - splitY;
        const stripH = remH / strips;
        for (let i = 0; i < strips; i++) {
          const factor = (i + 1) / strips;
          const sway = Math.round(Math.sin((step / 6) * Math.PI * 2 + i * 0.7) * 3.5 * factor);
          ctx.drawImage(
            img,
            0,
            splitY + i * stripH,
            img.naturalWidth,
            Math.ceil(stripH) + 1,
            ox + sway,
            oy + splitY + i * stripH,
            img.naturalWidth,
            Math.ceil(stripH) + 1
          );
        }

        // Rising cyan spectral wisps
        ctx.filter = 'none';
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ox + 10, oy + 34 - ((step * 5) % 24), 3, 3);
        ctx.fillRect(ox + img.naturalWidth - 14, oy + 46 - (((step + 3) * 5) % 24), 3, 3);
      }

      ctx.filter = 'none';
      if (scared) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(W * 0.5 - 3, 4, 4, 10);
        ctx.fillRect(W * 0.5 - 3, 16, 4, 4);
      }
    };

    draw();
    const id = window.setInterval(() => {
      f = (f + 1) % 6;
      draw();
    }, spec.speed);
    return () => window.clearInterval(id);
  }, [spec.src, spec.speed, tier, hitFlash, scared]);

  return (
    <canvas
      ref={ref}
      width={spec.cw}
      height={spec.ch}
      style={{ width: spec.dw, height: spec.dh, imageRendering: 'pixelated' }}
      aria-label="Syntax Valley Monster"
    />
  );
}

/* ── 3. INDIVIDUALIZED VILLAGER NPCs (Exact original sprites + Day/Night Lantern Logic!) ── */
function resolveNpcAsset(npcName?: string, purified = false): {
  src: string;
  hasLantern: boolean;
  dw: number;
  dh: number;
} {
  const lower = (npcName || '').toLowerCase();
  if (lower.includes('marco') || lower.includes('elder')) {
    return {
      src: purified
        ? '/images/syntax-valley/npc-elder-marco-day.png'
        : '/images/syntax-valley/npc-elder-marco.png',
      hasLantern: true,
      dw: 90,
      dh: 102,
    };
  }
  if (lower.includes('mira')) {
    return { src: '/images/syntax-valley/npc-mira.png', hasLantern: false, dw: 72, dh: 104 };
  }
  if (lower.includes('toby') || lower.includes('sera')) {
    return { src: '/images/syntax-valley/npc-child.png', hasLantern: false, dw: 66, dh: 90 };
  }
  return {
    src: purified
      ? '/images/syntax-valley/npc-dante-day.png'
      : '/images/syntax-valley/npc-dante.png',
    hasLantern: true,
    dw: 82,
    dh: 106,
  };
}

export function AnimatedNpcCanvas({
  npcName,
  mood,
  purified = false,
}: {
  npcName?: string;
  mood: NpcMood;
  purified?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const asset = resolveNpcAsset(npcName, purified);

  useEffect(() => {
    let f = 0;
    const draw = () => {
      const canvas = ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const img = loadCachedSprite(asset.src, draw);
      if (!img) return;

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;

      const step = f % 6;
      const ox = Math.round((W - img.naturalWidth) / 2);
      const oy = H - img.naturalHeight - 4;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H - 4, W * 0.3, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Flip horizontally so villager faces LEFT toward the approaching hero
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);

      const feetY = Math.floor(img.naturalHeight * 0.78);
      const torsoBob =
        mood === 'happy'
          ? step % 2 === 0
            ? -2
            : 0
          : mood === 'scared'
            ? step % 2 === 0
              ? 1
              : -1
            : step === 2 || step === 3
              ? 1
              : 0;
      const trembleX = mood === 'scared' ? (step % 2 === 0 ? -2 : 2) : 0;

      // 1) Feet planted squarely on bridge
      ctx.drawImage(
        img,
        0,
        feetY,
        img.naturalWidth,
        img.naturalHeight - feetY,
        ox + trembleX,
        oy + feetY,
        img.naturalWidth,
        img.naturalHeight - feetY
      );

      // 2) Upper body & head breathing naturally
      ctx.drawImage(
        img,
        0,
        0,
        img.naturalWidth,
        feetY + 2,
        ox + trembleX,
        oy + torsoBob,
        img.naturalWidth,
        feetY + 2
      );

      // 3) Subtle animated lantern glow ONLY at night / cursed (!purified)!
      if (asset.hasLantern && !purified) {
        const flicker = step % 2 === 0 ? 0.24 : 0.14;
        const lx = ox + img.naturalWidth * 0.78;
        const ly = oy + img.naturalHeight * 0.72 + torsoBob;
        const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 16);
        grad.addColorStop(0, `rgba(254, 240, 138, ${flicker})`);
        grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    draw();
    const speed = mood === 'happy' || mood === 'scared' ? 140 : 230;
    const id = window.setInterval(() => {
      f = (f + 1) % 6;
      draw();
    }, speed);
    return () => window.clearInterval(id);
  }, [asset.src, asset.hasLantern, mood, purified]);

  return (
    <canvas
      ref={ref}
      width={104}
      height={118}
      style={{ width: asset.dw, height: asset.dh, imageRendering: 'pixelated' }}
      aria-label={npcName || 'Syntax Valley Villager'}
    />
  );
}

/* ── 4. INDIVIDUALIZED ROAD BANDITS (Exact original sprites + Independent AI & Emotions!) ── */
export function AnimatedBanditCanvas({
  banditIndex = 0,
  facing = 'left',
  slashed = false,
  scared = false,
  agent,
}: {
  banditIndex?: 0 | 1 | 2;
  facing?: 'left' | 'right';
  slashed?: boolean;
  scared?: boolean;
  agent?: BanditAgentSnapshot;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const isSlashed = agent ? agent.slashed : slashed;
  const isScared = agent ? agent.scared : scared;
  const effectiveFacing: 'left' | 'right' = agent
    ? agent.facing === 1
      ? 'right'
      : 'left'
    : facing;
  const src = isSlashed
    ? '/images/syntax-valley/bandit-slashed.png'
    : '/images/syntax-valley/bandit-idle.png';

  useEffect(() => {
    // Non-synced phase & speed per bandit!
    let f = banditIndex * 2;
    const draw = () => {
      const canvas = ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const img = loadCachedSprite(src, draw);
      if (!img) return;

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;

      const step = f % 6;
      const ox = Math.round((W - img.naturalWidth) / 2);
      const oy = H - img.naturalHeight - 4;

      if (!isSlashed) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(W * 0.5, H - 4, W * 0.28, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      if (effectiveFacing === 'left') {
        ctx.translate(W, 0);
        ctx.scale(-1, 1);
      }

      if (isSlashed) {
        ctx.drawImage(img, ox, oy);
      } else {
        const feetY = Math.floor(img.naturalHeight * 0.74);
        const stanceBob = isScared
          ? step % 2 === 0
            ? -2
            : 1
          : banditIndex === 0
            ? [0, 1, 2, 1, 0, -1][step]
            : banditIndex === 1
              ? [1, 2, 2, 1, 0, 0][step]
              : [0, 0, 1, 1, 0, -1][step];
        const daggerJabX =
          !isScared && banditIndex === 0 && (step === 1 || step === 2) ? 3 : 0;

        // Grounded legs
        ctx.drawImage(
          img,
          0,
          feetY,
          img.naturalWidth,
          img.naturalHeight - feetY,
          ox,
          oy + feetY,
          img.naturalWidth,
          img.naturalHeight - feetY
        );
        // Upper torso & dagger arm
        ctx.drawImage(
          img,
          0,
          0,
          img.naturalWidth,
          feetY + 2,
          ox + daggerJabX,
          oy + stanceBob,
          img.naturalWidth,
          feetY + 2
        );
      }

      ctx.restore();
    };

    draw();
    const speed = isScared ? 100 + banditIndex * 25 : 145 + banditIndex * 42;
    const id = window.setInterval(() => {
      f = (f + 1) % 6;
      draw();
    }, speed);
    return () => window.clearInterval(id);
  }, [src, banditIndex, effectiveFacing, isSlashed, isScared]);

  return (
    <canvas
      ref={ref}
      width={110}
      height={110}
      style={{ width: 88, height: 88, imageRendering: 'pixelated' }}
      aria-label={`Road Bandit ${banditIndex + 1}`}
    />
  );
}
