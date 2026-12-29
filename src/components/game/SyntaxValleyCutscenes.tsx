'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { GameDifficultyTier } from '@/lib/game-engine/types';
import type { CharacterConfig } from '@/components/character/PixelCharacter';
import type { HeroAnimState } from '@/lib/game-engine/syntax-valley-physics';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';
import { BattlePixelHero } from './BattlePixelHero';
import {
  AbominationAnimMode,
  AnimatedAbominationCanvas,
} from './AnimatedPixelEntities';
import {
  AnimePixelSprite,
  PixelArcaneBlade,
  PixelForestStageBackdrop,
} from './PixelBattleSprites';
import { RealmAspectStageShell } from './RealmUiStandard';

interface CutsceneParticle {
  id: number;
  x: number; // % of stage width
  y: number; // px above bridge deck
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 1. INTRO CUTSCENE STAGE (Scenes 0, 1, 2 — Real 60 FPS Chase & Sword Pickup!)
 * ═══════════════════════════════════════════════════════════════════════════ */
export function IntroCutsceneStage({
  step,
  tier,
  purified,
  characterConfig,
  characterReady,
}: {
  step: 0 | 1 | 2;
  tier: GameDifficultyTier;
  purified: boolean;
  characterConfig: CharacterConfig;
  characterReady: boolean;
}) {
  const [t, setT] = useState(0);
  const [particles, setParticles] = useState<CutsceneParticle[]>([]);
  const sfxFiredRef = useRef<{ draw: boolean; cheer: boolean }>({ draw: false, cheer: false });

  useEffect(() => {
    setT(0);
    setParticles([]);
    sfxFiredRef.current = { draw: false, cheer: false };

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let dustTimer = 0;
    let nextId = 1;
    let localParticles: CutsceneParticle[] = [];

    const spawn = (x: number, y: number, color: string, count: number, spread = 16) => {
      for (let i = 0; i < count; i++) {
        if (localParticles.length >= 24) localParticles.shift();
        localParticles.push({
          id: nextId++,
          x: x + (Math.random() - 0.5) * 3,
          y: y + Math.random() * 6,
          vx: (Math.random() - 0.5) * spread - (step === 0 ? 12 : 0),
          vy: 28 + Math.random() * 55,
          size: 3 + Math.floor(Math.random() * 3),
          color,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;
      dustTimer += dt;

      if (step === 0 && dustTimer >= 0.14) {
        dustTimer = 0;
        spawn(66, 2, '#e7e5e4', 2, 10);
        spawn(28, 2, '#d6d3d1', 3, 14);
      }

      if (step === 1) {
        if (elapsed < 1.0 && dustTimer >= 0.15) {
          dustTimer = 0;
          const hx = 12 + (elapsed / 1.0) * 31;
          spawn(hx - 2, 2, '#e7e5e4', 2, 8);
        }
        if (elapsed >= 1.95 && !sfxFiredRef.current.draw) {
          sfxFiredRef.current.draw = true;
          pixelSfx.playSwordSlash();
          spawn(50, 26, '#38bdf8', 9, 28);
          spawn(50, 30, '#fef08a', 6, 22);
        }
        if (elapsed >= 2.7 && !sfxFiredRef.current.cheer) {
          sfxFiredRef.current.cheer = true;
          pixelSfx.playNpcHelp();
          spawn(44, 52, '#fde047', 8, 24);
        }
      }

      // Advance particles
      for (let i = localParticles.length - 1; i >= 0; i--) {
        const p = localParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          localParticles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y = Math.max(0, p.y + p.vy * dt);
        p.vy -= 140 * dt;
      }

      setT(elapsed);
      setParticles(localParticles.slice());
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [step]);

  // ── SCENE 1 (PHYSICAL SWORD PICKUP) KINEMATICS ──
  let s1HeroX = 43;
  let s1HeroState: HeroAnimState = 'IDLE';
  let s1HeroFrame = Math.floor(t * 2.5) % 4;
  let s1HeroHasSword = false;
  let s1SwordVisibleOnPedestal = true;
  let s1SwordLeftPct = 51;
  let s1SwordBottomPx = 20;
  let s1SwordRotateDeg = 135; // Blade pointing down into stone pedestal!

  if (step === 1) {
    if (t < 0.85) {
      // 1) Approach pedestal (RUN)
      const p = t / 0.85;
      s1HeroX = 12 + p * 27;
      s1HeroState = 'RUN';
      s1HeroFrame = Math.floor(t * 11) % 6;
    } else if (t < 1.2) {
      // 2) Decelerate smoothly into WALK and stop at pedestal
      const p = (t - 0.85) / 0.35;
      s1HeroX = 39 + p * 4;
      s1HeroState = 'WALK';
      s1HeroFrame = Math.floor(t * 7) % 6;
    } else if (t < 1.55) {
      // 3) Stand facing pedestal & observe gleaming sword
      s1HeroX = 43;
      s1HeroState = 'IDLE';
      s1HeroFrame = Math.floor(t * 2.5) % 4;
    } else if (t < 1.95) {
      // 4) Extend hand forward to grip sword hilt!
      s1HeroX = 44.5;
      s1HeroState = 'PICKUP';
      s1HeroFrame = 0;
    } else if (t < 2.65) {
      // 5) Physically pull sword UPWARD out of the stone pedestal attached to hero's hand!
      const pull = (t - 1.95) / 0.7;
      s1HeroX = 44.5;
      s1HeroState = 'PICKUP';
      s1HeroFrame = 1;
      s1SwordLeftPct = 51 - pull * 3.5;
      s1SwordBottomPx = 20 + pull * 42;
      s1SwordRotateDeg = 135 - pull * 135;
    } else if (t < 3.35) {
      // 6) Sword attached to hero's hand — raised triumphantly!
      s1HeroX = 44;
      s1HeroState = 'CHEER';
      s1HeroFrame = Math.floor(t * 4) % 2;
      s1HeroHasSword = true;
      s1SwordVisibleOnPedestal = false;
    } else {
      // 7) Settle into armed combat-ready stance!
      s1HeroX = 44;
      s1HeroState = 'IDLE';
      s1HeroFrame = Math.floor(t * 2.5) % 4;
      s1HeroHasSword = true;
      s1SwordVisibleOnPedestal = false;
    }
  }

  // Velocity-driven world scroll during Scene 0 (THE CHASE) — matched 1:1 to hero's sprinting stride!
  const chaseScrollSpeed = step === 0 ? 225 : 0;
  const chaseWorldScrollX = step === 0 ? t * chaseScrollSpeed : 0;

  return (
    <RealmAspectStageShell bgClass="bg-[#0a0d16]" borderClass="">
      <div className="relative aspect-[1820/640] w-full overflow-hidden select-none">
      <PixelForestStageBackdrop
        tier={tier}
        purified={purified}
        scrolling={step === 0}
        worldScrollX={chaseWorldScrollX}
        scrollSpeed={chaseScrollSpeed}
      />

      {/* Grounded Pixel Dust & Arcane Spark Particles */}
      {particles.map((p) => (
        <span
          key={p.id}
          className="pointer-events-none absolute z-30"
          style={{
            left: `${p.x}%`,
            bottom: `calc(15.8% + ${Math.round(p.y)}px)`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            opacity: Math.max(0, 1 - p.life / p.maxLife),
          }}
        />
      ))}

      {/* SCENE 0: LIVE 60 FPS BRIDGE CHASE (Seamless scrolling stone bridge + high-speed sprinting!) */}
      {step === 0 && (
        <div className="relative z-10 h-full w-full">
          <div
            className="absolute bottom-[15.8%] z-20"
            style={{
              left: `${25 + Math.min(8, t * 2.1)}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <AnimatedAbominationCanvas mode="gallop" />
          </div>
          <div
            className="absolute bottom-[15.8%] z-20"
            style={{
              left: `${72 + Math.min(5, t * 1.1)}%`,
              transform: 'translateX(-50%) rotate(4deg)',
              transformOrigin: 'bottom center',
            }}
          >
            {characterReady && (
              <BattlePixelHero
                config={characterConfig}
                animState="RUN"
                animFrame={Math.floor(t * 13) % 6}
                hasSword={false}
                scale={2.05}
              />
            )}
          </div>
        </div>
      )}

      {/* SCENE 1: PHYSICAL SWORD ACQUISITION FROM PEDESTAL */}
      {step === 1 && (
        <div className="relative z-10 h-full w-full">
          {/* Ancient Carved Stone Pedestal on the Bridge */}
          <div
            className="absolute bottom-[15.8%] z-10 flex flex-col items-center"
            style={{ left: '51%', transform: 'translateX(-50%)' }}
          >
            <div className="h-6 w-14 border-2 border-stone-500 bg-stone-700 shadow-[0_3px_0_#000]" />
            <div className="h-2 w-16 bg-stone-800 border-t border-stone-500" />
          </div>

          {/* Arcane Syntax Blade physically pulled out of pedestal */}
          {s1SwordVisibleOnPedestal && (
            <div
              className="pointer-events-none absolute z-30"
              style={{
                left: `${s1SwordLeftPct}%`,
                bottom: `calc(15.8% + ${Math.round(s1SwordBottomPx)}px)`,
                transform: `translateX(-50%) rotate(${Math.round(s1SwordRotateDeg)}deg)`,
              }}
            >
              <PixelArcaneBlade className="h-14 w-14" />
            </div>
          )}

          {/* Hero approaching, reaching, pulling, and raising the Arcane Blade */}
          <div
            className="absolute bottom-[15.8%] z-20"
            style={{
              left: `${s1HeroX}%`,
              transform: 'translateX(-50%)',
            }}
          >
            {characterReady && (
              <BattlePixelHero
                config={characterConfig}
                animState={s1HeroState}
                animFrame={s1HeroFrame}
                hasSword={s1HeroHasSword}
                scale={2.05}
              />
            )}
          </div>
        </div>
      )}

      {/* SCENE 2: STAND YOUR GROUND */}
      {step === 2 && (
        <div className="relative z-10 h-full w-full">
          <div
            className="absolute bottom-[15.8%] z-20"
            style={{ left: '22%', transform: 'translateX(-50%)' }}
          >
            {characterReady && (
              <BattlePixelHero
                config={characterConfig}
                animState="IDLE"
                animFrame={Math.floor(t * 2.4) % 4}
                hasSword={true}
                scale={2.05}
              />
            )}
          </div>
          <div
            className="absolute bottom-[15.8%] z-20"
            style={{ left: '78%', transform: 'translateX(-50%)' }}
          >
            <AnimePixelSprite kind="monster" tier={tier} hitFlash={false} purified={purified} />
          </div>
        </div>
      )}
      </div>
    </RealmAspectStageShell>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 2. 6-PHASE MONSTER GRAB & EAT CINEMATIC (Modeled directly on reference video!)
 *
 * PHASE 1 (0.0–1.1s): DETECTION  — Abomination lowers & snarls; Hero freezes in shock
 * PHASE 2 (1.1–2.8s): PURSUIT    — Hero sprints across bridge; Abomination gallops fast
 * PHASE 3 (2.8–3.9s): GRAB       — Shadow arm extends & talons wrap physically around hero
 * PHASE 4 (3.9–5.3s): LIFT/PULL  — Jaws open wide; claw lifts & pulls hero into mouth
 * PHASE 5 (5.3–6.2s): EAT/CHOMP  — Crimson starburst + chomp impact + blood droplets + SFX
 * PHASE 6 (6.2–7.4s): AFTERMATH  — Jaws close, heavy resting breath (*GULP*), onComplete()
 * ═══════════════════════════════════════════════════════════════════════════ */
export type GrabEatPhase =
  | 'detection'
  | 'pursuit'
  | 'grab'
  | 'lift_pull'
  | 'eat_chomp'
  | 'aftermath';

export function DefeatGrabEatCinematic({
  characterConfig,
  characterReady,
  damageLevel,
  onPhaseChange,
  onComplete,
  onSkip,
}: {
  characterConfig: CharacterConfig;
  characterReady: boolean;
  damageLevel: 0 | 1 | 2 | 3;
  onPhaseChange?: (phase: GrabEatPhase) => void;
  onComplete: () => void;
  onSkip: () => void;
}) {
  const [t, setT] = useState(0);
  const [particles, setParticles] = useState<CutsceneParticle[]>([]);
  const onPhaseChangeRef = useRef(onPhaseChange);
  const onCompleteRef = useRef(onComplete);
  onPhaseChangeRef.current = onPhaseChange;
  onCompleteRef.current = onComplete;

  const firedRef = useRef<{
    phase: GrabEatPhase | null;
    grabSfx: boolean;
    chompSfx: boolean;
    gulpSfx: boolean;
    done: boolean;
  }>({
    phase: null,
    grabSfx: false,
    chompSfx: false,
    gulpSfx: false,
    done: false,
  });

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let dustTimer = 0;
    let nextId = 1;
    let localParticles: CutsceneParticle[] = [];

    const spawn = (x: number, y: number, color: string, count: number, vxBase = 0, vyBase = 55) => {
      for (let i = 0; i < count; i++) {
        if (localParticles.length >= 36) localParticles.shift();
        localParticles.push({
          id: nextId++,
          x: x + (Math.random() - 0.5) * 4,
          y: y + Math.random() * 10,
          vx: vxBase + (Math.random() - 0.5) * 34,
          vy: vyBase + Math.random() * 90,
          size: 3 + Math.floor(Math.random() * 4),
          color,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;
      dustTimer += dt;

      const phase: GrabEatPhase =
        elapsed < 1.1
          ? 'detection'
          : elapsed < 2.8
            ? 'pursuit'
            : elapsed < 3.9
              ? 'grab'
              : elapsed < 5.3
                ? 'lift_pull'
                : elapsed < 6.2
                  ? 'eat_chomp'
                  : 'aftermath';

      if (firedRef.current.phase !== phase) {
        firedRef.current.phase = phase;
        onPhaseChangeRef.current?.(phase);
      }

      // Synchronized dust puffs during Pursuit
      if (phase === 'pursuit' && dustTimer >= 0.12) {
        dustTimer = 0;
        const p = (elapsed - 1.1) / 1.7;
        const abomX = 20 + p * 18;
        const heroX = 64 + p * 14;
        spawn(abomX - 4, 2, '#d6d3d1', 3, -14, 35);
        spawn(heroX - 2, 2, '#f5f5f4', 2, -10, 30);
      }

      // Synchronized Grab impact + skid dust
      if (elapsed >= 3.25 && !firedRef.current.grabSfx) {
        firedRef.current.grabSfx = true;
        pixelSfx.playShieldBreak();
        spawn(76, 4, '#e7e5e4', 6, 12, 42);
      }

      // Synchronized Chomp impact + crimson splatter droplets
      if (elapsed >= 5.3 && !firedRef.current.chompSfx) {
        firedRef.current.chompSfx = true;
        pixelSfx.playAbominationChomp();
        spawn(48, 54, '#dc2626', 14, 0, 95);
        spawn(48, 54, '#f43f5e', 10, 0, 75);
        spawn(48, 54, '#18181b', 8, 0, 65);
      }

      // Synchronized Aftermath Gulp
      if (elapsed >= 6.3 && !firedRef.current.gulpSfx) {
        firedRef.current.gulpSfx = true;
        pixelSfx.playAbominationGulp();
      }

      // Advance particles
      for (let i = localParticles.length - 1; i >= 0; i--) {
        const pt = localParticles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          localParticles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y = Math.max(0, pt.y + pt.vy * dt);
        pt.vy -= 210 * dt;
      }

      setT(elapsed);
      setParticles(localParticles.slice());

      if (elapsed >= 7.4) {
        if (!firedRef.current.done) {
          firedRef.current.done = true;
          onCompleteRef.current();
        }
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // ── COMPUTE EXACT COORDINATES & STATES ACROSS ALL 6 PHASES ──
  const phase: GrabEatPhase =
    t < 1.1
      ? 'detection'
      : t < 2.8
        ? 'pursuit'
        : t < 3.9
          ? 'grab'
          : t < 5.3
            ? 'lift_pull'
            : t < 6.2
              ? 'eat_chomp'
              : 'aftermath';

  let abomX = 22; // %
  let abomMode: AbominationAnimMode = 'anticipate';
  let heroX = 64; // %
  let heroY = 0; // px above bridge deck
  let heroFacing: 1 | -1 = -1;
  let heroState: HeroAnimState = 'SHOCKED';
  let heroFrame = 0;
  let heroScale = 1;
  let heroRotate = 0;
  let heroVisible = true;
  let showClawArm = false;
  let clawTipX = 48; // %
  let clawTipY = 44; // px above bridge
  let clawWrapped = false;
  let showStarburst = false;
  let shakeX = 0;
  let shakeY = 0;

  if (phase === 'detection') {
    abomX = 20;
    abomMode = 'anticipate';
    heroX = 64;
    heroFacing = -1;
    heroState = 'SHOCKED';
  } else if (phase === 'pursuit') {
    const p = (t - 1.1) / 1.7;
    abomX = 20 + p * 18; // accelerates from 20% -> 38%
    abomMode = 'gallop';
    heroX = 64 + p * 14; // sprints from 64% -> 78%
    heroFacing = 1;
    heroState = 'RUN';
    heroFrame = Math.floor(t * 12) % 6;
  } else if (phase === 'grab') {
    const p = (t - 2.8) / 1.1;
    abomX = 38;
    abomMode = 'grab';
    heroX = 78;
    heroFacing = -1;
    heroState = 'SHOCKED';
    showClawArm = true;
    const extendP = Math.min(1, p / 0.42);
    // Claw extends from Abomination's front shoulder (44%) directly to Hero's chest (77%)!
    clawTipX = 44 + extendP * 33;
    clawTipY = 42;
    clawWrapped = extendP >= 0.98;
    if (clawWrapped) {
      heroRotate = Math.sin(t * 28) * 5;
    }
  } else if (phase === 'lift_pull') {
    const p = (t - 3.9) / 1.4;
    const ease = p * p * (3 - 2 * p);
    abomX = 38;
    abomMode = 'jaw_open';
    showClawArm = true;
    clawWrapped = true;
    // Physically lift Hero UP in an arc and pull straight into Abomination's wide-open jaws (49%, +60px)!
    clawTipX = 77 - ease * 29;
    clawTipY = 42 + Math.sin(p * Math.PI) * 34 + ease * 18;
    heroX = clawTipX;
    heroY = Math.max(0, clawTipY - 34);
    heroFacing = -1;
    heroState = 'SHOCKED';
    heroRotate = -10 - ease * 24;
    heroScale = 1 - Math.max(0, (p - 0.65) / 0.35) * 0.48;
  } else if (phase === 'eat_chomp') {
    const p = (t - 5.3) / 0.9;
    abomX = 38;
    abomMode = 'chomp';
    heroVisible = false;
    showStarburst = p < 0.48;
    if (p < 0.45) {
      shakeX = Math.sin(t * 75) * 9;
      shakeY = Math.cos(t * 65) * 6;
    }
  } else {
    abomX = 38;
    abomMode = 'rest';
    heroVisible = false;
  }

  const bannerText =
    phase === 'detection'
      ? 'THE SHADOW ABOMINATION SPOTTED YOU!'
      : phase === 'pursuit'
        ? 'RUN!! IT IS CLOSING IN!'
        : phase === 'grab'
          ? 'IT GRABBED YOU!!'
          : phase === 'lift_pull'
            ? 'PULLED TOWARD ITS JAWS!!'
            : phase === 'eat_chomp'
              ? 'CRUNCH!! DEVOURED!!'
              : '*GULP* SWALLOWED WHOLE...';

  return (
    <div
      className="absolute inset-0 z-30 overflow-hidden"
      style={{
        transform:
          shakeX !== 0 || shakeY !== 0
            ? `translate3d(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px, 0)`
            : undefined,
      }}
    >
      {/* Subtle Crimson Tension Vignette */}
      <div className="pointer-events-none absolute inset-0 bg-rose-950/25" />

      {/* Top Cinematic Banner & Skip Button */}
      <div className="absolute inset-x-0 top-2 z-50 flex items-center justify-between px-4">
        <span
          className="border border-rose-500 bg-rose-950/95 px-2.5 py-1 text-[8px] font-black uppercase tracking-widest text-rose-200 shadow"
          style={{ fontFamily: "'Press Start 2P', monospace" }}
        >
          {bannerText}
        </span>
        <button
          type="button"
          onClick={onSkip}
          className="border border-stone-600 bg-black/80 px-2.5 py-1 text-[9px] font-bold uppercase text-stone-200 hover:border-amber-400"
        >
          Skip
        </button>
      </div>

      {/* Dust & Crimson Splatter Particles */}
      {particles.map((pt) => (
        <span
          key={pt.id}
          className="pointer-events-none absolute z-40"
          style={{
            left: `${pt.x}%`,
            bottom: `calc(15.8% + ${Math.round(pt.y)}px)`,
            width: `${pt.size}px`,
            height: `${pt.size}px`,
            backgroundColor: pt.color,
            opacity: Math.max(0, 1 - pt.life / pt.maxLife),
          }}
        />
      ))}

      {/* Giant Shadow Abomination (Original Sprite + 7-Mode Articulated State Machine!) */}
      <div
        className="absolute bottom-[15.8%] z-20"
        style={{
          left: `${abomX}%`,
          transform: 'translateX(-50%)',
        }}
      >
        <AnimatedAbominationCanvas mode={abomMode} />
      </div>

      {/* Physically Connected Shadow Arm (SVG linking Abomination shoulder -> Claw Hand!) */}
      {showClawArm && (
        <svg
          viewBox="0 0 1000 256"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          aria-hidden="true"
        >
          {(() => {
            const sx = (abomX + 4) * 10;
            const sy = 256 * (1 - 0.158) - 48;
            const ex = clawTipX * 10;
            const ey = 256 * (1 - 0.158) - clawTipY;
            const mx = (sx + ex) / 2;
            const my = Math.max(sy, ey) + 12;
            return (
              <g>
                <path
                  d={`M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`}
                  fill="none"
                  stroke="#09040e"
                  strokeWidth="22"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`}
                  fill="none"
                  stroke="#24112e"
                  strokeWidth="14"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`}
                  fill="none"
                  stroke="#be123c"
                  strokeWidth="3"
                  strokeDasharray="10 12"
                  opacity="0.7"
                />
              </g>
            );
          })()}
        </svg>
      )}

      {/* Hero Locked to Bridge (Phases 1–3) & Locked to Claw Hand (Phase 4) */}
      {heroVisible && (
        <div
          className="absolute z-25 flex flex-col items-center"
          style={{
            left: `${heroX}%`,
            bottom: `calc(15.8% + ${Math.round(heroY)}px)`,
            transform: `translateX(-50%) scale(${heroScale.toFixed(2)}) rotate(${heroRotate.toFixed(1)}deg)`,
            transformOrigin: 'center center',
          }}
        >
          {clawWrapped && phase === 'grab' && (
            <span
              className="pixel-float-text mb-1 whitespace-nowrap text-[9px] font-black uppercase text-amber-300 drop-shadow-[0_2px_2px_#000]"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              GRABBED!!
            </span>
          )}
          <div className="relative">
            {characterReady && (
              <BattlePixelHero
                config={characterConfig}
                animState={heroState}
                animFrame={heroFrame}
                facing={heroFacing}
                hasSword={false}
                damageLevel={damageLevel}
                scale={2.0}
              />
            )}
            {/* Front Crimson-Tipped Shadow Talons Physically Wrapping AROUND Hero's Torso! */}
            {clawWrapped && (
              <svg
                viewBox="0 0 60 60"
                shapeRendering="crispEdges"
                className="pointer-events-none absolute inset-0 z-30 h-full w-full"
                style={{ imageRendering: 'pixelated' }}
                aria-hidden="true"
              >
                {/* Upper talon wrapping across chest */}
                <path d="M 8 24 Q 28 20 46 27" fill="none" stroke="#0d0614" strokeWidth="7" strokeLinecap="round" />
                <path d="M 10 24 Q 28 21 44 27" fill="none" stroke="#2e1438" strokeWidth="4" strokeLinecap="round" />
                <rect x="44" y="25" width="7" height="4" fill="#e11d48" />
                {/* Middle talon gripping torso */}
                <path d="M 6 33 Q 29 30 48 36" fill="none" stroke="#0d0614" strokeWidth="7" strokeLinecap="round" />
                <path d="M 8 33 Q 29 31 46 36" fill="none" stroke="#2e1438" strokeWidth="4" strokeLinecap="round" />
                <rect x="46" y="34" width="7" height="4" fill="#f43f5e" />
                {/* Lower talon gripping waist */}
                <path d="M 10 42 Q 28 40 45 45" fill="none" stroke="#0d0614" strokeWidth="6" strokeLinecap="round" />
                <path d="M 12 42 Q 28 41 43 45" fill="none" stroke="#2e1438" strokeWidth="3.5" strokeLinecap="round" />
                <rect x="43" y="43" width="6" height="3.5" fill="#e11d48" />
              </svg>
            )}
          </div>
        </div>
      )}

      {/* PHASE 5: DRAMATIC CRIMSON CHOMP IMPACT STARBURST (Exact beat from reference video!) */}
      {showStarburst && (
        <div
          className="pointer-events-none absolute z-40 flex items-center justify-center"
          style={{
            left: '48%',
            bottom: 'calc(15.8% + 12px)',
            transform: 'translateX(-50%)',
          }}
        >
          <svg
            viewBox="0 0 180 140"
            className="h-44 w-56 drop-shadow-[0_0_24px_rgba(225,29,72,0.95)]"
            aria-hidden="true"
          >
            <polygon
              points="90,4 106,36 144,12 132,48 176,42 146,72 178,104 134,98 148,134 106,108 90,138 74,108 32,134 46,98 2,104 34,72 4,42 48,48 36,12 74,36"
              fill="#fb7185"
              stroke="#09040e"
              strokeWidth="4"
            />
            <polygon
              points="90,22 102,46 130,28 120,56 154,54 130,74 154,94 120,90 128,116 100,96 90,118 80,96 52,116 60,90 26,94 50,74 26,54 60,56 50,28 78,46"
              fill="#dc2626"
            />
            <ellipse cx="90" cy="70" rx="32" ry="22" fill="#450a0a" />
          </svg>
          <span
            className="absolute text-xs font-black uppercase text-amber-200 drop-shadow-[0_2px_2px_#000]"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            CRUNCH!!
          </span>
        </div>
      )}

      {/* PHASE 6: AFTERMATH *GULP* */}
      {phase === 'aftermath' && (
        <span
          className="pixel-float-text pointer-events-none absolute z-40 text-[10px] font-black uppercase text-rose-300 drop-shadow-[0_2px_2px_#000]"
          style={{
            left: '44%',
            bottom: 'calc(15.8% + 115px)',
            fontFamily: "'Press Start 2P', monospace",
          }}
        >
          *GULP*
        </span>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
 * 3. VICTORY SYNTAX INCANTATION & GEM PURIFICATION CUTSCENE
 *
 * PHASE 1 (0.0–1.3s): APPROACH   — Hero runs to the Syntax Gem altar on the bridge
 * PHASE 2 (1.3–4.3s): INCANTATION — Hero raises Arcane Blade & chants 3 C++ syntax lines
 *                                   charging the dormant Syntax Gem with cyan/gold runes
 * PHASE 3 (4.3–5.5s): ACTIVATE   — Gem ignites in a purification shockwave (realm -> Dawn!)
 * PHASE 4 (5.5–7.2s): DANCE      — Hero performs a joyful victory dance on the sunlit bridge!
 * ═══════════════════════════════════════════════════════════════════════════ */
export function VictoryIncantationCutscene({
  characterConfig,
  characterReady,
  onPurify,
  onComplete,
  onSkip,
}: {
  characterConfig: CharacterConfig;
  characterReady: boolean;
  onPurify: () => void;
  onComplete: () => void;
  onSkip: () => void;
}) {
  const [t, setT] = useState(0);
  const [particles, setParticles] = useState<CutsceneParticle[]>([]);
  const onPurifyRef = useRef(onPurify);
  const onCompleteRef = useRef(onComplete);
  onPurifyRef.current = onPurify;
  onCompleteRef.current = onComplete;

  const firedRef = useRef({
    chant1: false,
    chant2: false,
    chant3: false,
    purified: false,
    done: false,
  });

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let sparkTimer = 0;
    let nextId = 1;
    const localParticles: CutsceneParticle[] = [];

    const spawn = (x: number, y: number, color: string, count: number, spread = 24, vyBase = 48) => {
      for (let i = 0; i < count; i++) {
        if (localParticles.length >= 40) localParticles.shift();
        localParticles.push({
          id: nextId++,
          x: x + (Math.random() - 0.5) * 4,
          y: y + Math.random() * 10,
          vx: (Math.random() - 0.5) * spread,
          vy: vyBase + Math.random() * 55,
          size: 3 + Math.floor(Math.random() * 3),
          color,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.4,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;
      sparkTimer += dt;

      if (elapsed >= 1.35 && !firedRef.current.chant1) {
        firedRef.current.chant1 = true;
        pixelSfx.playHintScroll();
        spawn(38, 52, '#38bdf8', 7, 18, 45);
      }
      if (elapsed >= 2.35 && !firedRef.current.chant2) {
        firedRef.current.chant2 = true;
        pixelSfx.playHintScroll();
        spawn(46, 62, '#fde047', 8, 22, 55);
      }
      if (elapsed >= 3.35 && !firedRef.current.chant3) {
        firedRef.current.chant3 = true;
        pixelSfx.playSwordSlash();
        spawn(52, 74, '#34d399', 10, 26, 65);
      }
      if (elapsed >= 4.35 && !firedRef.current.purified) {
        firedRef.current.purified = true;
        pixelSfx.playPurifyVictory();
        onPurifyRef.current();
        spawn(58, 76, '#fef08a', 14, 52, 80);
        spawn(58, 76, '#34d399', 12, 48, 70);
      }

      // Stream arcane particles from hero toward the Syntax Gem during incantation
      if (elapsed >= 1.3 && elapsed < 4.35 && sparkTimer >= 0.11) {
        sparkTimer = 0;
        const charge = (elapsed - 1.3) / 3.05;
        spawn(36 + charge * 22, 44 + charge * 30, charge > 0.55 ? '#fde047' : '#38bdf8', 2, 12, 36);
      }

      // Celebratory confetti/sparkles during victory dance
      if (elapsed >= 5.5 && sparkTimer >= 0.18) {
        sparkTimer = 0;
        spawn(36, 68, Math.random() > 0.5 ? '#fde047' : '#34d399', 3, 28, 48);
      }

      for (let i = localParticles.length - 1; i >= 0; i--) {
        const p = localParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          localParticles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y = Math.max(0, p.y + p.vy * dt);
        p.vy -= 90 * dt;
      }

      setT(elapsed);
      setParticles(localParticles.slice());

      if (elapsed >= 7.2 && !firedRef.current.done) {
        firedRef.current.done = true;
        onCompleteRef.current();
        return;
      }

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const isApproaching = t < 1.3;
  const isChanting = t >= 1.3 && t < 4.35;
  const isActivating = t >= 4.35 && t < 5.5;
  const isDancing = t >= 5.5;

  const heroX = isApproaching ? 18 + (t / 1.3) * 18 : 36;
  const heroFrame = isApproaching
    ? Math.floor(t * 9) % 4
    : isDancing
      ? Math.floor(t * 3.5) % 2
      : Math.floor(t * 3) % 2;

  const incantationLine =
    t < 1.3
      ? null
      : t < 2.35
        ? '#include <dawn>'
        : t < 3.35
          ? 'bool cursed = false;'
          : t < 4.35
            ? 'purify(syntaxValley);'
            : t < 5.5
              ? 'SYNTAX GEM ACTIVATED!!'
              : 'WE DID IT!! ♪';

  const gemCharge = Math.min(1, Math.max(0, (t - 1.3) / 3.05));
  const gemActivated = t >= 4.35;

  return (
    <div className="absolute inset-0 z-40 overflow-hidden">
      {/* Top Banner + Skip Button */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-50 flex items-center justify-center px-3">
        <span
          className="border-2 border-amber-300 bg-[#061c14]/90 px-3 py-1 text-[8px] sm:text-[9px] font-black uppercase tracking-wider text-amber-200 shadow-[0_3px_0_#000]"
          style={{ fontFamily: "'Press Start 2P', monospace" }}
        >
          {isApproaching
            ? 'APPROACHING THE SYNTAX GEM...'
            : isChanting
              ? 'CHANTING THE SYNTAX INCANTATION...'
              : isActivating
                ? 'PURIFYING SYNTAX VALLEY!'
                : 'REALM PURIFIED — VICTORY!'}
        </span>
      </div>

      <button
        type="button"
        onClick={onSkip}
        className="absolute right-3 top-3 z-50 border border-emerald-400/80 bg-black/75 px-2.5 py-1 text-[9px] font-black uppercase text-emerald-200 hover:border-amber-300 hover:text-amber-200"
      >
        Skip &raquo;
      </button>

      {/* Rune Sparkle Particles */}
      {particles.map((p) => (
        <span
          key={p.id}
          className="pointer-events-none absolute z-30"
          style={{
            left: `${p.x}%`,
            bottom: `calc(15.8% + ${Math.round(p.y)}px)`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            opacity: Math.max(0, 1 - p.life / p.maxLife),
            boxShadow: `0 0 6px ${p.color}`,
          }}
        />
      ))}

      {/* Arcane Energy Beam + Dedicated Flying C++ Syntax Tokens streaming from Hero's Chanting Hands -> Syntax Gem! */}
      {isChanting && (
        <>
          <svg
            viewBox="0 0 1000 256"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
            aria-hidden="true"
          >
            <line
              x1="400"
              y1="142"
              x2="580"
              y2="122"
              stroke="#38bdf8"
              strokeWidth={3 + gemCharge * 5}
              strokeDasharray="10 8"
              opacity={0.5 + gemCharge * 0.45}
            />
            <line
              x1="400"
              y1="142"
              x2="580"
              y2="122"
              stroke="#fef08a"
              strokeWidth={1.5 + gemCharge * 2.5}
              opacity={0.75}
            />
          </svg>
          {['int', 'string', 'cout <<', ';', '{ }', 'return 0;'].map((tok, i) => {
            const prog = ((t - 1.3) * 0.95 + i * 0.17) % 1;
            const leftPct = 40 + prog * 18;
            const arcY = Math.sin(prog * Math.PI) * 24;
            const bottomPx = 46 + prog * 18 + arcY;
            const opacity = prog < 0.12 ? prog / 0.12 : prog > 0.84 ? (1 - prog) / 0.16 : 1;
            return (
              <span
                key={tok}
                className="pointer-events-none absolute z-30 whitespace-nowrap rounded-sm border border-sky-300/80 bg-[#071a2f]/90 px-1.5 py-0.5 font-mono text-[9px] font-black text-amber-200 shadow-[0_0_10px_rgba(56,189,248,0.85)]"
                style={{
                  left: `${leftPct.toFixed(1)}%`,
                  bottom: `calc(15.8% + ${Math.round(bottomPx)}px)`,
                  transform: `translateX(-50%) scale(${(0.85 + Math.sin(prog * Math.PI) * 0.25).toFixed(2)})`,
                  opacity,
                }}
              >
                {tok}
              </span>
            );
          })}
        </>
      )}

      {/* Expanding Purification Shockwave Ring when Gem Activates */}
      {isActivating && (
        <div
          className="pointer-events-none absolute z-30 flex items-center justify-center"
          style={{ left: '58%', bottom: 'calc(15.8% + 48px)', transform: 'translate(-50%, 50%)' }}
        >
          <div className="purify-wave-anim h-36 w-36 rounded-full border-4 border-amber-300 bg-emerald-400/35 shadow-[0_0_60px_rgba(52,211,153,0.95)]" />
        </div>
      )}

      {/* Ancient Stone Altar & Syntax Gem (Dormant -> Charging -> Radiant Active!) */}
      <div
        className="pointer-events-none absolute bottom-[15.8%] z-20 flex flex-col items-center"
        style={{ left: '58%', transform: 'translateX(-50%)' }}
      >
        <div
          className="mb-1 transition-all duration-300"
          style={{
            transform: `translateY(${Math.round(-4 - gemCharge * 10 - Math.sin(t * 6) * 3)}px) scale(${(0.9 + gemCharge * 0.28).toFixed(2)})`,
            filter: gemActivated
              ? 'drop-shadow(0 0 22px rgba(250,204,21,0.98)) brightness(1.35)'
              : isChanting
                ? `drop-shadow(0 0 ${Math.round(6 + gemCharge * 16)}px rgba(56,189,248,0.9)) brightness(${(0.75 + gemCharge * 0.55).toFixed(2)})`
                : 'brightness(0.55) saturate(0.45)',
          }}
        >
          <img
            src="/images/syntax-valley/prop-syntax-relic.png?v=2"
            alt="Syntax Gem"
            draggable={false}
            className="h-14 w-auto object-contain"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
        <div className="h-7 w-14 border-2 border-stone-500 bg-stone-700 shadow-[0_3px_0_#000] flex items-center justify-center">
          <span
            className={`h-2 w-6 ${
              gemActivated
                ? 'bg-amber-300 shadow-[0_0_8px_#fde047]'
                : isChanting
                  ? 'bg-sky-400 animate-pulse'
                  : 'bg-stone-500'
            }`}
          />
        </div>
        <div className="h-2 w-16 border-t border-stone-500 bg-stone-800" />
      </div>

      {/* Hero Grounded on Bridge: Approaches -> Chants Syntax Incantation -> Victory Dance! */}
      <div
        className="absolute bottom-[15.8%] z-25 flex flex-col items-center"
        style={{
          left: `${heroX}%`,
          transform: 'translateX(-50%)',
        }}
      >
        {incantationLine && (
          <div
            className={`mb-1.5 whitespace-nowrap border-2 px-2.5 py-1 font-mono text-[10px] font-black shadow-[0_3px_0_#000] ${
              gemActivated
                ? 'border-amber-300 bg-emerald-950/95 text-amber-200'
                : 'border-sky-400 bg-[#0b132b]/95 text-sky-200'
            }`}
          >
            &ldquo;{incantationLine}&rdquo;
          </div>
        )}
        {characterReady && (
          <BattlePixelHero
            config={characterConfig}
            pose={isApproaching ? 'run' : isDancing ? 'dance' : 'chant'}
            animFrame={heroFrame}
            hasSword={false}
            scale={2.05}
          />
        )}
      </div>
    </div>
  );
}
