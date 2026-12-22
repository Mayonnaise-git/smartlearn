'use client';

import React, { useEffect, useRef } from 'react';
import type { NpcMood } from './PixelBattleSprites';

/**
 * True Multi-Frame 16-Bit Pixel-Art Canvas Entities for Syntax Valley.
 * Every monster, boss, Giant Shadow Abomination, Villager NPC, and Road Bandit
 * renders genuine frame-by-frame pixel animation (moving limbs, billowing cloaks,
 * rippling slime gel, chomping jaws, blinking eyes, day/night lantern flames,
 * and individual non-synced bandit personalities & emotions).
 */

class PxBuf {
  grid: (string | null)[][];
  constructor(public w: number, public h: number) {
    this.grid = Array.from({ length: h }, () => Array<string | null>(w).fill(null));
  }
  set(x: number, y: number, c: string) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < this.w && iy >= 0 && iy < this.h) {
      this.grid[iy][ix] = c;
    }
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.set(x + dx, y + dy, c);
      }
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string, thick = 1) {
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let cx = Math.round(x0);
    let cy = Math.round(y0);
    const ex = Math.round(x1);
    const ey = Math.round(y1);
    while (true) {
      this.rect(cx, cy, thick, thick, c);
      if (cx === ex && cy === ey) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; cx += sx; }
      if (e2 < dx) { err += dx; cy += sy; }
    }
  }
  render(ctx: CanvasRenderingContext2D, outline = '#0d0914') {
    ctx.fillStyle = outline;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.grid[y][x] !== null) continue;
        const touch =
          (y > 0 && this.grid[y - 1][x] !== null) ||
          (y < this.h - 1 && this.grid[y + 1][x] !== null) ||
          (x > 0 && this.grid[y][x - 1] !== null) ||
          (x < this.w - 1 && this.grid[y][x + 1] !== null);
        if (touch) ctx.fillRect(x, y, 1, 1);
      }
    }
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const c = this.grid[y][x];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
}

/* ── 1. GIANT SHADOW ABOMINATION (6-Frame Galloping/Stalking Quadruped!) ── */
function drawAbomination(ctx: CanvasRenderingContext2D, frame: number) {
  const W = 94, H = 52;
  ctx.clearRect(0, 0, W, H);
  const f = frame % 6;

  // Ground shadow anchored flush at bottom (y=49..51)
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(10, 48, 72, 3);
  ctx.fillRect(16, 47, 60, 1);

  const b = new PxBuf(W, H);
  const dark = '#1b1024';
  const mid = '#2e1a3a';
  const hi = '#482854';
  const rib = '#be123c';
  const spine = '#e11d48';
  const spineHi = '#fda4af';

  const bodyBob = f === 1 || f === 4 ? 1 : f === 2 || f === 5 ? -1 : 0;
  const jawOpen = f === 0 || f === 3 ? 3 : f === 1 || f === 4 ? 5 : 2;

  // Whipping shadow tail (sinusoidal wave across 6 frames)
  const tailY = 25 + [0, -2, -3, -1, 2, 1][f];
  b.line(18, 25 + bodyBob, 8, tailY, dark, 3);
  b.line(8, tailY, 2, tailY - 3 + (f % 2), mid, 2);

  // Back legs (alternating quadruped gait!)
  const blX = 20 + [-4, -1, 3, 5, 2, -2][f];
  const brX = 28 + [4, 2, -2, -4, -1, 3][f];
  b.line(22, 28 + bodyBob, blX - 2, 38, dark, 5);
  b.line(blX - 2, 38, blX, 46, mid, 4);
  b.rect(blX - 1, 46, 7, 3, dark);
  b.rect(blX + 5, 47, 2, 2, spine);

  b.line(28, 28 + bodyBob, brX + 1, 37, dark, 5);
  b.line(brX + 1, 37, brX, 46, hi, 4);
  b.rect(brX - 1, 46, 7, 3, dark);
  b.rect(brX + 5, 47, 2, 2, spine);

  // Muscular hunched torso + glowing crimson ribs
  b.rect(18, 17 + bodyBob, 38, 15, dark);
  b.rect(20, 18 + bodyBob, 34, 11, mid);
  b.rect(24, 18 + bodyBob, 26, 4, hi);
  for (let i = 0; i < 4; i++) {
    const rx = 25 + i * 6;
    b.rect(rx, 24 + bodyBob, 2, 6, rib);
    if ((f + i) % 3 === 0) b.set(rx, 25 + bodyBob, spineHi);
  }

  // Pulsing crimson dorsal spines along back
  const spineXs = [22, 29, 36, 43, 50];
  spineXs.forEach((sx, idx) => {
    const pulse = (f + idx) % 6 === 0 ? 1 : 0;
    b.line(sx, 17 + bodyBob, sx - 2, 9 + bodyBob - pulse, spine, 3);
    b.set(sx - 2, 9 + bodyBob - pulse, spineHi);
  });

  // Front lunging arms/claws (alternating with back legs!)
  const flX = 52 + [5, 2, -3, -5, -1, 3][f];
  const frX = 60 + [-4, -1, 3, 6, 2, -2][f];
  b.line(50, 26 + bodyBob, flX, 38, dark, 5);
  b.line(flX, 38, flX + 4, 46, mid, 4);
  b.rect(flX + 2, 46, 8, 3, dark);
  b.rect(flX + 9, 47, 3, 2, spine);

  b.line(55, 25 + bodyBob, frX, 37, mid, 5);
  b.line(frX, 37, frX + 5, 46, hi, 4);
  b.rect(frX + 3, 46, 8, 3, dark);
  b.rect(frX + 10, 47, 3, 2, spineHi);

  // Horrific multi-eyed head + animated chomping jaws & waving tongue!
  const hx = 56, hy = 13 + bodyBob;
  b.rect(hx, hy, 20, 11, dark);
  b.rect(hx + 2, hy + 1, 16, 7, mid);
  b.rect(hx + 4, hy + 1, 11, 3, hi);
  // 4 glowing crimson/orange eyes (flicker across frames)
  b.rect(hx + 6, hy + 4, 3, 2, f === 2 ? '#fef08a' : '#f43f5e');
  b.rect(hx + 11, hy + 3, 3, 3, '#fb7185');
  b.set(hx + 12, hy + 4, '#ffffff');
  b.rect(hx + 15, hy + 5, 2, 2, '#f97316');

  // Upper fangs
  b.rect(hx + 12, hy + 10, 12, 3, '#881337');
  for (let t = 0; t < 4; t++) b.rect(hx + 13 + t * 3, hy + 12, 2, 3, '#f8fafc');

  // Animated lower jaw
  const ly = hy + 14 + jawOpen;
  b.rect(hx + 10, ly, 13, 4, '#4c0519');
  for (let t = 0; t < 4; t++) b.rect(hx + 12 + t * 3, ly - 2, 2, 3, '#f8fafc');

  // Undulating crimson tongue extending from jaws
  const tongueWave = f % 2 === 0 ? -1 : 1;
  b.line(hx + 15, hy + 14 + Math.floor(jawOpen / 2), hx + 27, hy + 13 + jawOpen + tongueWave, '#e11d48', 2);
  b.set(hx + 28, hy + 13 + jawOpen + tongueWave, '#fda4af');

  b.render(ctx, '#09040e');
}

export function AnimatedAbominationCanvas({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let f = 0;
    const draw = () => {
      const ctx = ref.current?.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      drawAbomination(ctx, f);
    };
    draw();
    const id = window.setInterval(() => { f = (f + 1) % 6; draw(); }, 115);
    return () => window.clearInterval(id);
  }, []);
  return (
    <canvas
      ref={ref}
      width={94}
      height={52}
      className={className}
      style={{ width: 210, height: 116, imageRendering: 'pixelated' }}
      aria-label="Giant Shadow Abomination"
    />
  );
}

/* ── 2. FOREST SLIME (6-Frame Rippling Gel + Expressive Eyes!) ── */
function drawSlime(ctx: CanvasRenderingContext2D, frame: number, hitFlash: boolean, scared: boolean) {
  const W = 40, H = 32;
  ctx.clearRect(0, 0, W, H);
  const f = frame % 6;

  // Ground shadow flush at bottom (y=29..31)
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  const sw = [26, 28, 25, 22, 24, 27][f];
  ctx.fillRect(Math.round(20 - sw / 2), 29, sw, 3);

  const b = new PxBuf(W, H);
  const dark = hitFlash ? '#ffffff' : '#15803d';
  const mid = hitFlash ? '#ffffff' : '#22c55e';
  const hi = hitFlash ? '#ffffff' : '#86efac';
  const spec = '#ffffff';

  // Organic squish-stretch pixel contour per frame
  const squash = [0, 2, 1, -2, -1, 1][f];
  const topY = 9 + squash;
  const halfW = 13 + (squash > 0 ? 2 : squash < 0 ? -1 : 0);

  // Main dome body
  b.rect(20 - halfW, 21, halfW * 2, 8, dark);
  b.rect(20 - halfW + 1, 16 + squash, halfW * 2 - 2, 12 - squash, mid);
  b.rect(20 - halfW + 3, topY + 2, halfW * 2 - 6, 9, mid);
  b.rect(20 - halfW + 6, topY, halfW * 2 - 12, 4, hi);

  // Shifting glossy highlight & rippling internal bubble
  b.rect(13 + (f % 2), topY + 2, 4, 2, hi);
  b.rect(14 + (f % 2), topY + 2, 2, 1, spec);
  b.rect(26 - (f % 3), 22 - (f % 2), 2, 2, hi);
  b.rect(11 + (f % 2), 24, 2, 2, hi);

  // Expressive eyes
  const ey = 17 + Math.round(squash * 0.7);
  if (hitFlash) {
    b.line(13, ey, 16, ey + 2, '#0d0914', 1);
    b.line(16, ey, 13, ey + 2, '#0d0914', 1);
    b.line(23, ey, 26, ey + 2, '#0d0914', 1);
    b.line(26, ey, 23, ey + 2, '#0d0914', 1);
  } else if (scared) {
    b.rect(13, ey - 1, 4, 4, '#ffffff');
    b.rect(14, ey, 2, 2, '#0d0914');
    b.rect(23, ey - 1, 4, 4, '#ffffff');
    b.rect(24, ey, 2, 2, '#0d0914');
    b.rect(18, ey + 4, 4, 3, '#052e16');
  } else if (f === 4) {
    // Blink frame!
    b.rect(14, ey + 1, 3, 1, '#052e16');
    b.rect(23, ey + 1, 3, 1, '#052e16');
  } else {
    b.rect(14, ey, 3, 4, '#052e16');
    b.set(14, ey, '#ffffff');
    b.rect(23, ey, 3, 4, '#052e16');
    b.set(23, ey, '#ffffff');
    // Cute determined mouth
    b.rect(18, ey + 4, 4, 1, '#052e16');
  }

  b.render(ctx, '#0a1f12');
}

/* ── 3. HORNED RIVER TROLL (6-Frame Club-Hefting Armored Brute!) ── */
function drawTroll(ctx: CanvasRenderingContext2D, frame: number, hitFlash: boolean, scared: boolean) {
  const W = 52, H = 50;
  ctx.clearRect(0, 0, W, H);
  const f = frame % 6;

  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(11, 47, 30, 3);

  const b = new PxBuf(W, H);
  const skinDark = hitFlash ? '#ffffff' : '#365314';
  const skin = hitFlash ? '#ffffff' : '#4d7c0f';
  const skinHi = hitFlash ? '#ffffff' : '#84cc16';
  const leather = '#78350f';
  const leatherHi = '#b45309';
  const horn = '#fef3c7';
  const wood = '#92400e';
  const steel = '#94a3b8';

  const bob = f === 1 || f === 4 ? 1 : f === 2 || f === 5 ? -1 : 0;
  const clubLift = [0, -2, -3, -1, 1, 0][f];
  const shieldBob = [0, 1, 0, -1, 0, 1][f];

  // Heavy stomping legs anchored squarely at y=46..47
  b.rect(15, 36, 7, 11, skinDark);
  b.rect(16, 36, 5, 9, skin);
  b.rect(14, 44, 8, 3, skinDark);
  b.rect(29, 36, 7, 11, skinDark);
  b.rect(30, 36, 5, 9, skin);
  b.rect(29, 44, 8, 3, skinDark);

  // Broad muscular torso + diagonal leather tunic & belt
  b.rect(13, 19 + bob, 25, 18, skinDark);
  b.rect(14, 20 + bob, 23, 15, skin);
  b.rect(16, 20 + bob, 14, 5, skinHi);
  // Leather tunic & iron buckle
  b.rect(14, 27 + bob, 23, 10, leather);
  b.line(15, 21 + bob, 34, 33 + bob, leatherHi, 3);
  b.rect(14, 32 + bob, 23, 2, '#451a03');
  b.rect(23, 31 + bob, 5, 4, steel);

  // Horned Troll Head
  b.rect(17, 9 + bob, 17, 11, skinDark);
  b.rect(18, 10 + bob, 15, 9, skin);
  b.rect(20, 10 + bob, 10, 3, skinHi);
  // Curved ivory horns
  b.line(18, 10 + bob, 13, 5 + bob, horn, 2);
  b.line(33, 10 + bob, 38, 5 + bob, horn, 2);
  // Ears
  b.rect(14, 13 + bob, 3, 2, skin);
  b.rect(34, 13 + bob, 3, 2, skin);

  // Expressive Troll Face
  if (scared) {
    b.rect(19, 13 + bob, 4, 3, '#ffffff');
    b.set(20, 14 + bob, '#000000');
    b.rect(26, 13 + bob, 4, 3, '#ffffff');
    b.set(27, 14 + bob, '#000000');
    b.rect(22, 17 + bob, 6, 3, '#450a0a');
  } else if (f === 5) {
    b.rect(20, 14 + bob, 3, 1, '#1a2e05');
    b.rect(26, 14 + bob, 3, 1, '#1a2e05');
  } else {
    b.rect(20, 13 + bob, 3, 2, '#facc15');
    b.set(20, 14 + bob, '#dc2626');
    b.rect(26, 13 + bob, 3, 2, '#facc15');
    b.set(26, 14 + bob, '#dc2626');
    // Tusks & growling jaw
    b.rect(20, 17 + bob, 9, 2, '#1a2e05');
    b.rect(20, 16 + bob, 2, 2, horn);
    b.rect(27, 16 + bob, 2, 2, horn);
  }

  // Left arm (front-left facing hero) hefting heavy spiked wooden club!
  b.rect(8, 21 + bob + clubLift, 6, 11, skin);
  b.rect(8, 28 + bob + clubLift, 6, 3, leather);
  b.line(10, 31 + bob + clubLift, 2, 23 + bob + clubLift, wood, 4);
  b.line(9, 30 + bob + clubLift, 3, 24 + bob + clubLift, leatherHi, 2);
  b.set(2, 22 + bob + clubLift, steel);
  b.set(5, 22 + bob + clubLift, steel);

  // Right arm holding iron-rimmed round shield
  b.rect(37, 21 + bob + shieldBob, 6, 10, skinDark);
  b.rect(39, 20 + bob + shieldBob, 9, 15, '#64748b');
  b.rect(41, 22 + bob + shieldBob, 5, 11, wood);
  b.rect(42, 26 + bob + shieldBob, 3, 3, steel);

  b.render(ctx, '#0d0914');
}

/* ── 4. MIST-WRAITH STALKER (6-Frame Billowing Spectral Cloak + Wisps!) ── */
function drawWraith(ctx: CanvasRenderingContext2D, frame: number, hitFlash: boolean, scared: boolean) {
  const W = 46, H = 52;
  ctx.clearRect(0, 0, W, H);
  const f = frame % 6;

  // Faint spectral shadow on bridge
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(14, 48, 18, 3);

  const b = new PxBuf(W, H);
  const cloakDark = hitFlash ? '#ffffff' : '#111827';
  const cloakMid = hitFlash ? '#ffffff' : '#1f2937';
  const cloakHi = hitFlash ? '#ffffff' : '#374151';
  const glow = '#38bdf8';
  const glowBright = '#e0f2fe';

  const hover = [0, -1, -2, -1, 0, 1][f];

  // Hooded skull head
  b.rect(15, 7 + hover, 16, 13, cloakDark);
  b.rect(17, 6 + hover, 12, 3, cloakMid);
  b.rect(18, 8 + hover, 10, 2, cloakHi);
  // Void inside hood
  b.rect(18, 11 + hover, 10, 8, '#030712');
  // Flickering cyan eyes
  if (scared) {
    b.rect(19, 13 + hover, 3, 3, '#fde047');
    b.rect(24, 13 + hover, 3, 3, '#fde047');
  } else {
    const eyeC = f % 3 === 0 ? glowBright : glow;
    b.rect(19, 14 + hover, 3, 2, eyeC);
    b.rect(24, 14 + hover, 3, 2, eyeC);
  }

  // Flowing tattered shadow cloak with 6-frame pixel wave hems!
  b.rect(12, 20 + hover, 22, 18, cloakDark);
  b.rect(14, 21 + hover, 18, 15, cloakMid);
  b.rect(16, 22 + hover, 7, 11, cloakHi);

  // Animated tattered hem tendrils
  for (let i = 0; i < 5; i++) {
    const tx = 13 + i * 4;
    const len = 5 + ((f + i * 2) % 4);
    b.rect(tx, 37 + hover, 3, len, i % 2 === 0 ? cloakDark : cloakMid);
  }

  // Beckoning spectral clawed hands
  const lhY = 26 + hover + (f % 2 === 0 ? -1 : 1);
  const rhY = 26 + hover + (f % 2 === 0 ? 1 : -1);
  b.line(12, 25 + hover, 6, lhY, cloakMid, 3);
  b.rect(4, lhY, 4, 3, glow);
  b.set(3, lhY, glowBright);

  b.line(33, 25 + hover, 38, rhY, cloakMid, 3);
  b.rect(38, rhY, 4, 3, glow);
  b.set(41, rhY, glowBright);

  b.render(ctx, '#050811');

  // Rising ghostly cyan wisps
  ctx.fillStyle = glow;
  ctx.fillRect(8, 16 - ((f * 2) % 8), 2, 2);
  ctx.fillRect(36, 22 - (((f + 3) * 2) % 8), 2, 2);
}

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
  const dims =
    tier === 'easy'
      ? { w: 40, h: 32, dw: 88, dh: 70 }
      : tier === 'intermediate'
        ? { w: 52, h: 50, dw: 112, dh: 108 }
        : { w: 46, h: 52, dw: 102, dh: 115 };

  useEffect(() => {
    let f = 0;
    const draw = () => {
      const ctx = ref.current?.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      if (tier === 'easy') drawSlime(ctx, f, hitFlash, scared);
      else if (tier === 'intermediate') drawTroll(ctx, f, hitFlash, scared);
      else drawWraith(ctx, f, hitFlash, scared);
    };
    draw();
    const speed = tier === 'easy' ? 145 : tier === 'intermediate' ? 175 : 155;
    const id = window.setInterval(() => { f = (f + 1) % 6; draw(); }, speed);
    return () => window.clearInterval(id);
  }, [tier, hitFlash, scared]);

  return (
    <canvas
      ref={ref}
      width={dims.w}
      height={dims.h}
      style={{ width: dims.dw, height: dims.dh, imageRendering: 'pixelated' }}
      aria-label="Syntax Valley Monster"
    />
  );
}

/* ── 5. INDIVIDUALIZED VILLAGER NPCs (With Day/Night Lantern Logic!) ── */
type NpcVariant = 'marco' | 'mira' | 'child' | 'dante';

function resolveNpcVariant(npcName?: string): NpcVariant {
  const lower = (npcName || '').toLowerCase();
  if (lower.includes('marco') || lower.includes('elder')) return 'marco';
  if (lower.includes('mira')) return 'mira';
  if (lower.includes('toby') || lower.includes('sera')) return 'child';
  return 'dante';
}

function drawNpc(
  ctx: CanvasRenderingContext2D,
  variant: NpcVariant,
  frame: number,
  mood: NpcMood,
  isDaytime: boolean
) {
  const W = 42, H = 48;
  ctx.clearRect(0, 0, W, H);
  const f = frame % 6;

  // Ground shadow flush at bottom (y=45..47)
  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  ctx.fillRect(12, 45, 18, 3);

  const b = new PxBuf(W, H);
  const bob = mood === 'happy' ? (f % 2 === 0 ? -1 : 0) : mood === 'scared' ? (f % 2 === 0 ? 1 : 0) : f === 3 ? 1 : 0;
  const isChild = variant === 'child';
  const yOff = isChild ? 6 : 0;
  const cx = 21;

  // Palette per villager
  const pal =
    variant === 'marco'
      ? { skin: '#f1c27d', hair: '#e5e7eb', hat: '#78350f', top: '#1e3a5f', topHi: '#2d5585', trim: '#d97706', pants: '#451a03' }
      : variant === 'mira'
        ? { skin: '#c68642', hair: '#292524', hat: '#fef3c7', top: '#15803d', topHi: '#22c55e', trim: '#f8fafc', pants: '#1e293b' }
        : variant === 'child'
          ? { skin: '#f1c27d', hair: '#78350f', hat: '#3b82f6', top: '#d6c5a3', topHi: '#efe4c8', trim: '#92400e', pants: '#57534e' }
          : { skin: '#fdcfa0', hair: '#b45309', hat: '#1d4ed8', top: '#334155', topHi: '#475569', trim: '#facc15', pants: '#451a03' };

  // Legs & grounded boots (anchored at y=44..45!)
  const legH = isChild ? 7 : 10;
  b.rect(cx - 5, 45 - legH, 4, legH, pal.pants);
  b.rect(cx + 1, 45 - legH, 4, legH, pal.pants);
  b.rect(cx - 6, 43, 5, 3, '#1c1917');
  b.rect(cx + 1, 43, 5, 3, '#1c1917');

  // Torso / Robe / Apron
  const torsoY = 23 + yOff + bob;
  const torsoH = isChild ? 13 : 14;
  b.rect(cx - 6, torsoY, 12, torsoH, pal.top);
  b.rect(cx - 4, torsoY + 1, 7, torsoH - 2, pal.topHi);
  if (variant === 'mira') {
    // White apron
    b.rect(cx - 4, torsoY + 5, 8, 9, pal.trim);
  } else if (variant === 'marco') {
    // Gold robe trim & pack
    b.rect(cx - 1, torsoY + 1, 2, torsoH - 1, pal.trim);
    b.rect(cx + 5, torsoY + 2, 4, 9, '#78350f');
  } else if (variant === 'dante') {
    // Yellow scarf & satchel strap
    b.rect(cx - 5, torsoY, 10, 3, pal.trim);
    b.line(cx + 4, torsoY + 2, cx - 4, torsoY + 10, '#78350f', 2);
  } else {
    b.rect(cx - 6, torsoY + 9, 12, 2, pal.trim);
  }

  // Head & Hat
  const headY = torsoY - 11;
  b.rect(cx - 5, headY, 10, 10, pal.skin);
  b.rect(cx - 6, headY - 3, 12, 4, pal.hat);
  b.rect(cx - 4, headY - 4, 8, 2, pal.hat);
  // Hair / Beard
  if (variant === 'marco') {
    b.rect(cx - 5, headY + 6, 10, 6, pal.hair);
    b.rect(cx - 3, headY + 11, 6, 2, '#cbd5e1');
  } else if (variant === 'mira') {
    b.rect(cx + 3, headY + 1, 4, 8, pal.hair);
  } else {
    b.rect(cx - 5, headY + 1, 10, 2, pal.hair);
  }

  // Animated Facial Expressions (facing LEFT toward hero!)
  const blink = mood === 'neutral' && f === 5;
  if (mood === 'scared') {
    b.rect(cx - 4, headY + 3, 3, 3, '#ffffff');
    b.set(cx - 3, headY + 4, '#000000');
    b.rect(cx, headY + 3, 3, 3, '#ffffff');
    b.set(cx + 1, headY + 4, '#000000');
    b.rect(cx - 3, headY + 7, 3, 2, '#7f1d1d');
  } else if (mood === 'mad') {
    b.line(cx - 4, headY + 3, cx - 2, headY + 4, '#000000', 1);
    b.line(cx + 2, headY + 3, cx, headY + 4, '#000000', 1);
    b.rect(cx - 4, headY + 4, 2, 2, '#000000');
    b.rect(cx, headY + 4, 2, 2, '#000000');
    b.rect(cx - 3, headY + 7, 4, 1, '#7f1d1d');
  } else if (mood === 'happy') {
    b.rect(cx - 4, headY + 4, 2, 1, '#000000');
    b.rect(cx, headY + 4, 2, 1, '#000000');
    b.rect(cx - 3, headY + 7, 4, 2, '#ffffff');
  } else if (mood === 'sad' || mood === 'disappointed') {
    b.rect(cx - 4, headY + 5, 2, 1, '#000000');
    b.rect(cx, headY + 5, 2, 1, '#000000');
    b.set(cx - 4, headY + 6, '#38bdf8');
  } else if (blink) {
    b.rect(cx - 4, headY + 4, 2, 1, '#000000');
    b.rect(cx, headY + 4, 2, 1, '#000000');
  } else {
    b.rect(cx - 4, headY + 3, 2, 3, '#1e1b24');
    b.set(cx - 4, headY + 3, '#ffffff');
    b.rect(cx, headY + 3, 2, 3, '#1e1b24');
    b.set(cx, headY + 3, '#ffffff');
  }

  // Arms & Signature Props (with Day/Night Lantern Logic!)
  const armWave = mood === 'happy' || mood === 'scared' ? -4 + (f % 2) * 2 : (f % 4 === 2 ? 1 : 0);
  if (variant === 'marco' || variant === 'dante') {
    // Walking staff for Marco
    if (variant === 'marco') {
      b.rect(cx + 3, torsoY + 3, 2, 19, '#78350f');
    }
    // Front hand holding brass lantern (sways gently)
    const lx = cx - 10;
    const ly = torsoY + 7 + (f % 3 === 1 ? 1 : 0);
    b.line(cx - 5, torsoY + 3, lx + 2, ly - 1, pal.topHi, 2);
    b.rect(lx + 1, ly - 2, 2, 2, pal.skin);
    // Brass lantern frame
    b.rect(lx - 1, ly, 6, 2, '#92400e');
    b.rect(lx - 1, ly + 7, 6, 2, '#92400e');
    b.rect(lx - 1, ly + 2, 1, 5, '#78350f');
    b.rect(lx + 4, ly + 2, 1, 5, '#78350f');
    if (!isDaytime) {
      // NIGHT / CURSED REALM: Lit flickering warm flame!
      const flameHi = f % 2 === 0 ? '#fef08a' : '#fde047';
      b.rect(lx, ly + 2, 4, 5, '#f59e0b');
      b.rect(lx + 1, ly + 3, 2, 3, flameHi);
    } else {
      // DAYTIME / PURIFIED SUNLIT DAWN: Extinguished clear glass lantern (NO fire!)
      b.rect(lx, ly + 2, 4, 5, '#cbd5e1');
      b.rect(lx + 1, ly + 3, 1, 3, '#f8fafc');
    }
  } else if (variant === 'mira') {
    // Woven basket in front hand
    b.line(cx - 5, torsoY + 3, cx - 9, torsoY + 7 + armWave, pal.topHi, 2);
    b.rect(cx - 12, torsoY + 7 + Math.max(0, armWave), 6, 5, '#b45309');
    b.rect(cx - 11, torsoY + 8 + Math.max(0, armWave), 4, 3, '#d97706');
  } else {
    // Child waving cheerfully!
    b.line(cx - 5, torsoY + 3, cx - 10, torsoY + (mood === 'happy' ? -2 : 2) + armWave, pal.topHi, 2);
    b.rect(cx - 11, torsoY + (mood === 'happy' ? -3 : 1) + armWave, 2, 2, pal.skin);
  }

  // Soft warm lantern aura ONLY at night (!isDaytime)
  if ((variant === 'marco' || variant === 'dante') && !isDaytime) {
    ctx.fillStyle = f % 2 === 0 ? 'rgba(251, 191, 36, 0.22)' : 'rgba(245, 158, 11, 0.14)';
    ctx.beginPath();
    ctx.arc(cx - 8, torsoY + 11, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  b.render(ctx, '#0d0914');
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
  const variant = resolveNpcVariant(npcName);

  useEffect(() => {
    let f = 0;
    const draw = () => {
      const ctx = ref.current?.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      drawNpc(ctx, variant, f, mood, purified);
    };
    draw();
    const speed = mood === 'happy' || mood === 'scared' ? 140 : 210;
    const id = window.setInterval(() => { f = (f + 1) % 6; draw(); }, speed);
    return () => window.clearInterval(id);
  }, [variant, mood, purified]);

  return (
    <canvas
      ref={ref}
      width={42}
      height={48}
      style={{ width: 92, height: 105, imageRendering: 'pixelated' }}
      aria-label={npcName || 'Syntax Valley Villager'}
    />
  );
}

/* ── 6. INDIVIDUALIZED ROAD BANDITS (3 Non-Synced Personalities, Emotions & Staggered Slash!) ── */
function drawBandit(
  ctx: CanvasRenderingContext2D,
  banditIndex: 0 | 1 | 2,
  frame: number,
  slashed: boolean,
  scared: boolean
) {
  const W = 40, H = 46;
  ctx.clearRect(0, 0, W, H);
  const f = frame % 6;

  if (!slashed) {
    ctx.fillStyle = 'rgba(0,0,0,0.44)';
    ctx.fillRect(11, 43, 18, 3);
  }

  const b = new PxBuf(W, H);
  // Distinct outfit accent per bandit so they don't look like clones!
  const accent = banditIndex === 0 ? '#dc2626' : banditIndex === 1 ? '#991b1b' : '#b45309';
  const tunic = banditIndex === 0 ? '#1f2937' : banditIndex === 1 ? '#27272a' : '#292524';
  const tunicHi = banditIndex === 0 ? '#374151' : banditIndex === 1 ? '#3f3f46' : '#44403c';
  const skin = banditIndex === 1 ? '#d9a066' : '#f1c27d';

  const cx = 20;
  const bob = slashed ? -3 : scared ? (f % 2 === 0 ? -1 : 1) : f === 2 || f === 5 ? 1 : 0;
  const crouch = banditIndex === 1 && !slashed ? 2 : 0;

  // Legs (individual stance per bandit!)
  if (slashed) {
    // Mid-air knockback flail!
    b.line(cx - 2, 30, cx - 9, 40, '#111827', 3);
    b.line(cx + 2, 30, cx + 10, 38, '#111827', 3);
  } else {
    const stride = scared ? (f % 2 === 0 ? 4 : -4) : banditIndex === 2 && f === 3 ? 2 : 0;
    b.line(cx - 3, 31 + crouch, cx - 6 - stride, 42, '#111827', 3);
    b.line(cx + 3, 31 + crouch, cx + 6 + stride, 42, '#111827', 3);
    b.rect(cx - 8 - stride, 41, 5, 3, '#09090b');
    b.rect(cx + 4 + stride, 41, 5, 3, '#09090b');
  }

  // Torso & Sash
  const ty = 19 + bob + crouch;
  b.rect(cx - 6, ty, 12, 13, tunic);
  b.rect(cx - 4, ty + 1, 6, 10, tunicHi);
  b.rect(cx - 6, ty + 9, 12, 2, accent);

  // Hooded Head & Bandana Mask
  const hy = ty - 10;
  b.rect(cx - 5, hy, 10, 10, '#111827');
  b.rect(cx - 4, hy + 3, 8, 4, skin);
  b.rect(cx - 5, hy + 6, 10, 4, accent);
  // Flowing bandana tails
  const tailY = hy + 6 + (f % 2);
  b.rect(cx + 5, tailY, 3, 2, accent);
  b.rect(cx + 7, tailY + 1, 2, 2, accent);

  // Eyes / Emotion!
  if (slashed) {
    // X-X stunned eyes
    b.rect(cx - 3, hy + 4, 2, 2, '#ffffff');
    b.rect(cx + 1, hy + 4, 2, 2, '#ffffff');
  } else if (scared) {
    // Huge panicked eyes + sweat drop!
    b.rect(cx - 4, hy + 3, 3, 3, '#ffffff');
    b.set(cx - 3, hy + 4, '#000000');
    b.rect(cx, hy + 3, 3, 3, '#ffffff');
    b.set(cx + 1, hy + 4, '#000000');
    b.rect(cx + 6, hy + 1 + (f % 2), 2, 3, '#38bdf8');
  } else {
    // Glaring red/amber eyes (Bandit 2 glances side-to-side!)
    const lookShift = banditIndex === 2 && f >= 3 ? 1 : 0;
    b.rect(cx - 3 + lookShift, hy + 4, 2, 1, '#ef4444');
    b.rect(cx + 1 + lookShift, hy + 4, 2, 1, '#ef4444');
  }

  // Weapon Arm (distinct motion per bandit!)
  if (slashed) {
    b.line(cx - 5, ty + 2, cx - 12, ty - 4, tunicHi, 2);
    b.line(cx + 5, ty + 2, cx + 12, ty - 3, tunicHi, 2);
  } else if (scared) {
    // Arms thrown up in terror!
    b.line(cx - 5, ty + 2, cx - 10, ty - 5 + (f % 2) * 2, tunicHi, 2);
    b.line(cx + 5, ty + 2, cx + 10, ty - 5 - (f % 2) * 2, tunicHi, 2);
  } else {
    const jab = banditIndex === 0 ? (f === 1 || f === 2 ? -3 : 0) : banditIndex === 1 ? (f % 3 === 0 ? -2 : 0) : 0;
    b.line(cx - 5, ty + 3, cx - 10 + jab, ty + 5, tunicHi, 2);
    b.rect(cx - 11 + jab, ty + 4, 2, 2, skin);
    // Steel dagger
    b.line(cx - 11 + jab, ty + 4, cx - 17 + jab, ty + 1, '#e2e8f0', 2);
    b.set(cx - 17 + jab, ty + 1, '#ffffff');
  }

  b.render(ctx, '#09070d');

  // Dramatic cyan/white slash streak across slashed bandit!
  if (slashed) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(6, 8, 28, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(10, 9, 20, 1);
  }
}

export function AnimatedBanditCanvas({
  banditIndex = 0,
  facing = 'left',
  slashed = false,
  scared = false,
}: {
  banditIndex?: 0 | 1 | 2;
  facing?: 'left' | 'right';
  slashed?: boolean;
  scared?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // Non-synced starting frames & speeds per bandit!
    let f = banditIndex * 2;
    const draw = () => {
      const ctx = ref.current?.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      drawBandit(ctx, banditIndex, f, slashed, scared);
    };
    draw();
    const speed = scared ? 95 + banditIndex * 20 : 140 + banditIndex * 38;
    const id = window.setInterval(() => { f = (f + 1) % 6; draw(); }, speed);
    return () => window.clearInterval(id);
  }, [banditIndex, slashed, scared]);

  return (
    <canvas
      ref={ref}
      width={40}
      height={46}
      style={{
        width: 74,
        height: 85,
        imageRendering: 'pixelated',
        transform: facing === 'right' ? 'scaleX(-1)' : undefined,
      }}
      aria-label={`Road Bandit ${banditIndex + 1}`}
    />
  );
}
