'use client';

import React, { useEffect, useRef, useState } from 'react';

type ProfId = 'wizard' | 'judge' | 'mage' | 'smith' | 'scholar';
type ProfState = 'idle' | 'walk' | 'action' | 'carry_anvil' | 'chat';
type StationId = 'lectern' | 'steps' | 'lantern' | 'kiosk' | 'forge';

interface ProfRuntime {
  id: ProfId;
  shortName: string;
  fullName: string;
  x: number; // percentage 3..95 across full-width stage
  y: number; // bottom offset in % (1.4..3.0) for depth layering
  targetX: number;
  facing: 1 | -1; // 1 = right, -1 = left
  state: ProfState;
  timer: number; // seconds remaining in current state
  speed: number; // % per second
  walkPhase: number; // accumulated stride distance for crisp pixel-step frame switching
  bubble: string | null;
  bubbleTimer: number;
  targetStation?: StationId | null;
  chatCooldown: number;
  // Smith-only anvil state
  wantsAnvilWork?: boolean;
  wantsAnvilMove?: boolean;
  anvilDestinationX?: number;
}

const STATIONS: Record<StationId, { x: number; label: string }> = {
  lectern: { x: 6.5, label: 'Arcane Lectern' },
  steps: { x: 35.5, label: 'Study Hall Steps' },
  lantern: { x: 56.5, label: 'Courtyard Lantern' },
  kiosk: { x: 75.5, label: 'Filter Scrolls Counter' },
  forge: { x: 91.5, label: 'Forge Brazier' },
};

const STATION_QUIPS: Record<StationId, string[]> = {
  lectern: ['Updating Week 1 runes!', 'Fresh notes pinned!', '✨ Arcane syllabus!'],
  steps: ['Need help inside?', 'Great focus, class!', 'Check the scrolls!'],
  lantern: ['Lighting the courtyard!', 'Quiet study night.', 'All clear here!'],
  kiosk: ['Sorting Lab Handouts!', 'Videos are ready!', 'Organizing scrolls!'],
  forge: ['Stoking the forge!', 'CLANG! Sharp code!', 'Tempering logic!'],
};

const PROF_QUIPS: Record<ProfId, string[]> = {
  wizard: ['Check your syntax!', 'Variables first!', 'Read Week 1!', '✨ Casting hint!'],
  judge: ['Order in the Hall!', 'True or False?', 'Solid logic!', '⚖️ Fair verdict!'],
  mage: ['Watch your loops!', 'Time to review!', 'Tick-tock!', '⏳ Don’t rush!'],
  smith: ['CLANG! Clean code!', 'Forge functions!', 'Build it strong!', '🔨 Solid work!'],
  scholar: ['Great notes here!', 'Mark it Read!', 'Keep studying!', '📖 Brilliant!'],
};

const CHAT_PAIRS: [string, string][] = [
  ['How’s Week 1 going?', 'Students are sharp!'],
  ['Coffee break soon?', 'Right after class!'],
  ['Nice study scrolls!', 'Freshly penned!'],
  ['Any tricky labs?', 'Nothing they can’t beat!'],
  ['See the new cohort?', 'Future legends!'],
];

const SMITH_CARRY_QUIPS = ['Moving my anvil!', 'Heavy... oof! 💦', 'New forge spot!'];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

const INITIAL_PROFS: ProfRuntime[] = [
  {
    id: 'wizard',
    shortName: 'Wizard',
    fullName: 'Archmage Wizard',
    x: 9,
    y: 1.0,
    targetX: 9,
    facing: -1,
    state: 'action',
    timer: 2.6,
    speed: 4.4,
    walkPhase: 0,
    bubble: '✨ Updating runes!',
    bubbleTimer: 2.4,
    targetStation: 'lectern',
    chatCooldown: 5,
  },
  {
    id: 'scholar',
    shortName: 'Scholar',
    fullName: 'Grand Archivist',
    x: 24,
    y: 0.5,
    targetX: 24,
    facing: 1,
    state: 'idle',
    timer: 2.2,
    speed: 3.9,
    walkPhase: 0,
    bubble: null,
    bubbleTimer: 0,
    targetStation: null,
    chatCooldown: 6,
  },
  {
    id: 'judge',
    shortName: 'Judge',
    fullName: 'Citadel Judge',
    x: 56,
    y: 1.1,
    targetX: 56,
    facing: -1,
    state: 'idle',
    timer: 2.8,
    speed: 4.1,
    walkPhase: 0,
    bubble: null,
    bubbleTimer: 0,
    targetStation: null,
    chatCooldown: 4,
  },
  {
    id: 'mage',
    shortName: 'Chrono',
    fullName: 'Chronomancer',
    x: 76,
    y: 1.2,
    targetX: 76,
    facing: -1,
    state: 'action',
    timer: 3.1,
    speed: 4.5,
    walkPhase: 0,
    bubble: '⏳ Sorting scrolls!',
    bubbleTimer: 2.5,
    targetStation: 'kiosk',
    chatCooldown: 5,
  },
  {
    id: 'smith',
    shortName: 'Runesmith',
    fullName: 'Master Runesmith',
    x: 89.5,
    y: 0.8,
    targetX: 89.5,
    facing: 1,
    state: 'action',
    timer: 3.8,
    speed: 4.2,
    walkPhase: 0,
    bubble: '🔨 CLANG!',
    bubbleTimer: 2.5,
    targetStation: 'forge',
    chatCooldown: 7,
  },
];

// Each professor has favorite campus stations to visit so they always look busy helping students
const FAVORITE_STATIONS: Record<ProfId, StationId[]> = {
  wizard: ['lectern', 'steps', 'lantern'],
  scholar: ['lectern', 'steps', 'kiosk'],
  judge: ['steps', 'lantern', 'kiosk'],
  mage: ['lantern', 'kiosk', 'lectern'],
  smith: ['forge', 'steps', 'kiosk'],
};

const PATROL_ZONES: Record<ProfId, [number, number]> = {
  wizard: [5, 42],
  scholar: [8, 78],
  judge: [30, 74],
  mage: [45, 86],
  smith: [10, 91],
};

// Preferred spots where the Runesmith can park his anvil (side clearings!)
const ANVIL_SPOTS = [10, 15, 86, 90.5];

export function StudyHallProfessors() {
  const [profs, setProfs] = useState<ProfRuntime[]>(INITIAL_PROFS);
  const [anvilPos, setAnvilPos] = useState<{ x: number; y: number; carried: boolean }>({
    x: 90.5,
    y: 0.8,
    carried: false,
  });

  const profsRef = useRef<ProfRuntime[]>(INITIAL_PROFS);
  const anvilRef = useRef(anvilPos);

  // Preload all walk/idle/action frames so sprite swaps are instant with zero flicker
  useEffect(() => {
    const ids: ProfId[] = ['wizard', 'judge', 'mage', 'smith', 'scholar'];
    const poses = ['idle', 'action', 'walk1', 'walk2'];
    ids.forEach((id) => {
      poses.forEach((pose) => {
        const img = new window.Image();
        img.src = `/images/study-hall-chibi/${id}-${pose}.png`;
      });
    });
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let renderAccum = 0;

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const nextProfs = profsRef.current.map((p) => ({ ...p }));
      let nextAnvil = { ...anvilRef.current };

      // Check for occasional professor-to-professor mini-chats when passing close by!
      for (let i = 0; i < nextProfs.length; i++) {
        for (let j = i + 1; j < nextProfs.length; j++) {
          const a = nextProfs[i];
          const b = nextProfs[j];
          if (
            a.chatCooldown <= 0 &&
            b.chatCooldown <= 0 &&
            a.state === 'walk' &&
            b.state === 'walk' &&
            Math.abs(a.x - b.x) < 4.5 &&
            Math.random() < 0.04
          ) {
            const [lineA, lineB] = pickRandom(CHAT_PAIRS);
            a.state = 'chat';
            b.state = 'chat';
            a.timer = 2.6;
            b.timer = 2.6;
            a.facing = b.x >= a.x ? 1 : -1;
            b.facing = a.x >= b.x ? 1 : -1;
            a.bubble = lineA;
            b.bubble = lineB;
            a.bubbleTimer = 2.5;
            b.bubbleTimer = 2.5;
            a.chatCooldown = 18;
            b.chatCooldown = 18;
          }
        }
      }

      for (const p of nextProfs) {
        if (p.chatCooldown > 0) p.chatCooldown = Math.max(0, p.chatCooldown - dt);
        if (p.bubbleTimer > 0) {
          p.bubbleTimer = Math.max(0, p.bubbleTimer - dt);
          if (p.bubbleTimer === 0) p.bubble = null;
        }

        if (p.state === 'walk' || p.state === 'carry_anvil') {
          const dx = p.targetX - p.x;
          const moveSpeed = p.state === 'carry_anvil' ? p.speed * 0.68 : p.speed;
          const stepDist = moveSpeed * dt;

          if (Math.abs(dx) <= stepDist + 0.15) {
            p.x = p.targetX;

            if (p.id === 'smith') {
              if (p.state === 'carry_anvil') {
                // Drop the anvil at the new forge spot and start hammering!
                nextAnvil = { x: p.x + (p.facing === 1 ? 1.2 : -1.2), y: p.y, carried: false };
                p.state = 'action';
                p.timer = randRange(3.4, 5.2);
                p.bubble = 'CLANG! Perfect spot!';
                p.bubbleTimer = 2.5;
              } else if (p.wantsAnvilMove) {
                p.wantsAnvilMove = false;
                const dest = p.anvilDestinationX ?? pickRandom(ANVIL_SPOTS);
                p.targetX = dest;
                p.facing = dest >= p.x ? 1 : -1;
                p.state = 'carry_anvil';
                nextAnvil = { ...nextAnvil, carried: true };
                p.bubble = pickRandom(SMITH_CARRY_QUIPS);
                p.bubbleTimer = 2.8;
              } else if (p.wantsAnvilWork) {
                p.wantsAnvilWork = false;
                p.facing = nextAnvil.x >= p.x ? 1 : -1;
                p.state = 'action';
                p.timer = randRange(3.4, 5.2);
                p.bubble = pickRandom(PROF_QUIPS.smith);
                p.bubbleTimer = 2.4;
              } else {
                // Arrived at a Study Hall station without anvil — check on students!
                p.state = 'idle';
                p.timer = randRange(2.2, 3.8);
                if (p.targetStation) {
                  p.bubble = pickRandom(STATION_QUIPS[p.targetStation]);
                  p.bubbleTimer = 2.4;
                } else if (Math.random() < 0.5) {
                  p.bubble = pickRandom(['Looking good!', 'Need a forge tip?', 'Keep at it!']);
                  p.bubbleTimer = 2.2;
                }
              }
            } else {
              // Other 4 professors: arrived at a station or patrol point — interact lively!
              if (p.targetStation || Math.random() < 0.65) {
                p.state = 'action';
                p.timer = randRange(3.0, 4.8);
                if (p.targetStation) {
                  p.bubble = pickRandom(STATION_QUIPS[p.targetStation]);
                  p.bubbleTimer = 2.6;
                } else if (Math.random() < 0.7) {
                  p.bubble = pickRandom(PROF_QUIPS[p.id]);
                  p.bubbleTimer = 2.5;
                }
              } else {
                p.state = 'idle';
                p.timer = randRange(1.8, 3.2);
              }
            }
          } else {
            p.x += Math.sign(dx) * stepDist;
            p.facing = dx >= 0 ? 1 : -1;
            p.walkPhase += stepDist * 1.15;
          }
        } else {
          // Currently in 'idle', 'action', or 'chat'
          p.timer -= dt;
          if (p.timer <= 0) {
            p.targetStation = null;

            if (p.id === 'smith') {
              const roll = Math.random();
              const distToAnvil = Math.abs(p.x - nextAnvil.x);

              if (roll < 0.18) {
                // ~18% chance: Hilariously decide to relocate his anvil!
                const farSpots = ANVIL_SPOTS.filter((s) => Math.abs(s - nextAnvil.x) > 20);
                const newSpot = pickRandom(farSpots.length > 0 ? farSpots : ANVIL_SPOTS);
                if (distToAnvil < 2.2) {
                  p.targetX = newSpot;
                  p.facing = newSpot >= p.x ? 1 : -1;
                  p.state = 'carry_anvil';
                  nextAnvil = { ...nextAnvil, carried: true };
                  p.bubble = pickRandom(SMITH_CARRY_QUIPS);
                  p.bubbleTimer = 2.8;
                } else {
                  p.wantsAnvilMove = true;
                  p.anvilDestinationX = newSpot;
                  p.targetX = nextAnvil.x;
                  p.facing = p.targetX >= p.x ? 1 : -1;
                  p.state = 'walk';
                }
              } else if (roll < 0.56) {
                // Walk back to his parked anvil and hammer!
                if (distToAnvil < 2.2) {
                  p.state = 'action';
                  p.timer = randRange(3.2, 5.0);
                  p.bubble = pickRandom(PROF_QUIPS.smith);
                  p.bubbleTimer = 2.3;
                } else {
                  p.wantsAnvilWork = true;
                  p.targetX = nextAnvil.x - 1.0;
                  p.facing = p.targetX >= p.x ? 1 : -1;
                  p.state = 'walk';
                }
              } else {
                // Visit a Study Hall station WITHOUT his anvil!
                const station = pickRandom(FAVORITE_STATIONS.smith);
                const dest = STATIONS[station].x + randRange(-2.5, 2.5);
                p.wantsAnvilWork = false;
                p.wantsAnvilMove = false;
                p.targetStation = station;
                p.targetX = Math.max(5, Math.min(93, dest));
                p.facing = p.targetX >= p.x ? 1 : -1;
                p.state = 'walk';
              }
            } else {
              // Other 4 professors: strongly prefer visiting interactive stations & mentoring students!
              const roll = Math.random();
              if (roll < 0.52) {
                const station = pickRandom(FAVORITE_STATIONS[p.id]);
                const dest = STATIONS[station].x + randRange(-2.2, 2.2);
                p.targetStation = station;
                p.targetX = Math.max(5, Math.min(93, dest));
                p.facing = p.targetX >= p.x ? 1 : -1;
                p.state = 'walk';
              } else if (roll < 0.78) {
                const [minX, maxX] = PATROL_ZONES[p.id];
                let dest = randRange(minX, maxX);
                if (Math.abs(dest - p.x) < 8) {
                  dest = p.x < (minX + maxX) / 2 ? randRange((minX + maxX) / 2, maxX) : randRange(minX, (minX + maxX) / 2);
                }
                p.targetX = dest;
                p.facing = dest >= p.x ? 1 : -1;
                p.state = 'walk';
              } else {
                p.state = 'action';
                p.timer = randRange(2.8, 4.4);
                p.facing = Math.random() < 0.5 ? 1 : -1;
                p.bubble = pickRandom(PROF_QUIPS[p.id]);
                p.bubbleTimer = 2.5;
              }
            }
          }
        }
      }

      profsRef.current = nextProfs;
      anvilRef.current = nextAnvil;

      renderAccum += dt;
      if (renderAccum >= 0.033) {
        renderAccum = 0;
        setProfs(nextProfs);
        setAnvilPos(nextAnvil);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleProfessorClick = (id: ProfId) => {
    const next = profsRef.current.map((p) => {
      if (p.id !== id) return p;
      const nearAnvil = Math.abs(p.x - anvilRef.current.x) < 3.0;
      const canAction = p.id !== 'smith' || nearAnvil;
      return {
        ...p,
        state: canAction ? ('action' as ProfState) : ('idle' as ProfState),
        timer: 3.4,
        bubble: pickRandom(PROF_QUIPS[p.id]),
        bubbleTimer: 2.8,
      };
    });
    profsRef.current = next;
    setProfs(next);
  };

  const smith = profs.find((p) => p.id === 'smith');
  const smithHammeringAtAnvil = smith?.state === 'action' && !anvilPos.carried;
  const showStandaloneAnvil = !anvilPos.carried && !smithHammeringAtAnvil;

  return (
    <div className="pointer-events-none absolute inset-0 z-[25] overflow-hidden">
      <style>{`
        @keyframes prof-pixel-breathe {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-1px); }
        }
        @keyframes prof-pixel-action {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-1.5px); }
        }
        @keyframes prof-smith-hammer {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          45% { transform: translateY(-1px) rotate(-2deg); }
          65% { transform: translateY(0px) rotate(2deg); }
        }
        @keyframes prof-spark-pop {
          0% { opacity: 0; transform: translate(0, 0) scale(0.5); }
          30% { opacity: 1; transform: translate(6px, -8px) scale(1.1); }
          100% { opacity: 0; transform: translate(14px, -16px) scale(0.3); }
        }
        @keyframes prof-magic-float {
          0% { opacity: 0; transform: translateY(2px) scale(0.6); }
          40% { opacity: 1; transform: translateY(-7px) scale(1.1); }
          100% { opacity: 0; transform: translateY(-16px) scale(0.4); }
        }
        @keyframes prof-ring-pulse {
          0% { opacity: 0.75; transform: translate(-50%, 0) scale(0.6); }
          100% { opacity: 0; transform: translate(-50%, 0) scale(1.55); }
        }
        @keyframes prof-flame-flicker {
          0%, 100% { transform: scaleY(1) scaleX(1); opacity: 0.92; }
          50% { transform: scaleY(1.18) scaleX(0.92); opacity: 1; }
        }
        @keyframes prof-carry-step {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-1px); }
        }
      `}</style>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* INTERACTIVE CAMPUS STATIONS IN THE LEFT & RIGHT FOREST CLEARINGS   */}
      {/* ═══════════════════════════════════════════════════════════════════ */}

      {/* 1. LEFT CLEARING: Enchanted Arcane Lectern & Noticeboard (x: 4.8%) */}
      <div
        className="pointer-events-none absolute -translate-x-1/2"
        style={{ left: '4.8%', bottom: '2.6%', zIndex: 18 }}
        aria-hidden="true"
      >
        {/* Floating glowing arcane rune mote */}
        <span
          className="absolute -top-4 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-violet-300 shadow-[0_0_8px_2px_rgba(196,181,253,0.95)]"
          style={{ animation: 'prof-magic-float 2.4s ease-out infinite' }}
        />
        <span
          className="absolute -top-2 left-1 h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_6px_#fbbf24]"
          style={{ animation: 'prof-magic-float 2.9s ease-out 0.9s infinite' }}
        />
        {/* Pixel-art wooden lectern & glowing open scroll */}
        <div className="relative flex flex-col items-center">
          {/* Glowing open parchment on lectern */}
          <div className="h-3.5 w-8 border-2 border-[#3b220d] bg-[#f6e4bc] shadow-[0_0_10px_rgba(196,181,253,0.65)]">
            <div className="mx-auto mt-0.5 h-[2px] w-5 bg-[#7c3aed]/70" />
            <div className="mx-auto mt-0.5 h-[2px] w-4 bg-[#92400e]/60" />
          </div>
          {/* Wooden stand */}
          <div className="h-6 w-2.5 border-x-2 border-[#2a1708] bg-[#694322]" />
          <div className="h-1.5 w-7 border-2 border-[#2a1708] bg-[#523217]" />
          <div className="h-1 w-8 rounded-full bg-black/55 blur-[1px]" />
        </div>
      </div>

      {/* 2. LEFT-INNER CLEARING: Cozy Glowing Study Lantern Post (x: 13.5%) */}
      <div
        className="pointer-events-none absolute -translate-x-1/2"
        style={{ left: '13.5%', bottom: '3.2%', zIndex: 17 }}
        aria-hidden="true"
      >
        <div className="relative flex flex-col items-center">
          {/* Warm glowing lantern head */}
          <span className="absolute -top-2 left-1/2 h-8 w-8 -translate-x-1/2 rounded-full bg-amber-300/35 blur-md animate-pulse" />
          <div className="h-1 w-4 bg-[#2a1708]" />
          <div className="h-3 w-3 border-2 border-[#2a1708] bg-amber-300 shadow-[0_0_8px_#fbbf24]" />
          <div className="h-10 w-1.5 border-x border-[#1e1005] bg-[#4a2f16]" />
          <div className="h-1.5 w-4 border border-[#1e1005] bg-[#3b2511]" />
          <div className="h-1 w-5 rounded-full bg-black/50 blur-[1px]" />
        </div>
      </div>

      {/* 3. RIGHT CLEARING: Runesmith's Glowing Forge Brazier (x: 95.2%) */}
      <div
        className="pointer-events-none absolute -translate-x-1/2"
        style={{ left: '95.2%', bottom: '2.6%', zIndex: 18 }}
        aria-hidden="true"
      >
        <div className="relative flex flex-col items-center">
          {/* Warm campfire glow */}
          <span className="absolute -top-5 left-1/2 h-11 w-11 -translate-x-1/2 rounded-full bg-orange-400/40 blur-lg animate-pulse" />
          {/* Rising forge embers */}
          <span
            className="absolute -top-4 left-2 h-1 w-1 rounded-full bg-amber-200"
            style={{ animation: 'prof-spark-pop 1.6s ease-out infinite' }}
          />
          <span
            className="absolute -top-3 right-2 h-1 w-1 rounded-full bg-orange-400"
            style={{ animation: 'prof-spark-pop 1.9s ease-out 0.7s infinite' }}
          />
          {/* Pixel fire flame */}
          <div
            className="flex items-end justify-center"
            style={{ animation: 'prof-flame-flicker 0.65s steps(2) infinite' }}
          >
            <div className="h-3.5 w-2 bg-orange-500" />
            <div className="h-5 w-2.5 bg-amber-300 shadow-[0_0_8px_#f59e0b]" />
            <div className="h-3 w-2 bg-orange-600" />
          </div>
          {/* Iron forge bowl */}
          <div className="-mt-0.5 h-3 w-9 border-2 border-[#18181b] bg-[#3f3f46]" />
          <div className="flex w-7 justify-between">
            <div className="h-2.5 w-1.5 bg-[#27272a]" />
            <div className="h-2.5 w-1.5 bg-[#27272a]" />
          </div>
          <div className="h-1 w-9 rounded-full bg-black/55 blur-[1px]" />
        </div>
      </div>

      {/* ── STANDALONE RUNESMITH ANVIL (STAYS PARKED UNTIL HE DECIDES TO MOVE IT!) ── */}
      {showStandaloneAnvil && (
        <div
          className="absolute -translate-x-1/2"
          style={{
            left: `${anvilPos.x}%`,
            bottom: `${anvilPos.y}%`,
            zIndex: 22,
          }}
        >
          <span className="absolute -top-1 left-1/2 h-3 w-4 -translate-x-1/2 rounded-full bg-orange-400/50 blur-[4px] animate-pulse" />
          <img
            src="/images/study-hall-chibi/smith-anvil.png"
            alt="Runesmith's Forge Anvil"
            className="relative h-6 w-auto object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)] lg:h-7"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="mx-auto -mt-0.5 h-1.5 w-7 rounded-full bg-black/55 blur-[1px]" />
        </div>
      )}

      {/* ── THE 5 LIVELY CHIBI PROFESSORS ── */}
      {profs.map((p) => {
        const isAction = p.state === 'action';
        const isWalking = p.state === 'walk' || p.state === 'carry_anvil';
        const walkFrame = Math.floor(p.walkPhase) % 2 === 0 ? 1 : 2;
        const spriteSrc = isWalking
          ? `/images/study-hall-chibi/${p.id}-walk${walkFrame}.png`
          : isAction
            ? `/images/study-hall-chibi/${p.id}-action.png`
            : `/images/study-hall-chibi/${p.id}-idle.png`;

        let animStyle = 'prof-pixel-breathe 1.8s steps(1) infinite';
        if (isWalking) {
          animStyle = 'none';
        } else if (isAction) {
          if (p.id === 'smith') animStyle = 'prof-smith-hammer 0.55s steps(2) infinite';
          else animStyle = 'prof-pixel-action 1.1s steps(1) infinite';
        }
        const walkStepOffsetY = isWalking && walkFrame === 2 ? -1 : 0;

        return (
          <button
            key={p.id}
            type="button"
            onClick={() => handleProfessorClick(p.id)}
            title={`${p.fullName} — Click to interact!`}
            className="pointer-events-auto group absolute -translate-x-1/2 cursor-pointer focus:outline-none"
            style={{
              left: `${p.x}%`,
              bottom: `${p.y}%`,
              zIndex: Math.round(30 - p.y),
            }}
          >
            {/* Tiny RPG Speech Bubble floating cleanly ABOVE the nameplate */}
            {p.bubble && (
              <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[3px] border border-[#b58c4d] bg-[#fbf1d6]/95 px-1.5 py-0.5 text-[8px] font-black tracking-tight text-[#2b1a09] shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                {p.bubble}
              </div>
            )}

            {/* Always-Visible Crisp RPG Nameplate ABOVE Head (Never Clipped!) */}
            <div className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[2px] border border-amber-400/45 bg-[#091510]/85 px-1.5 py-[1px] text-[7.5px] font-black uppercase tracking-wider text-amber-200 shadow-[0_1px_4px_rgba(0,0,0,0.9)] transition-colors group-hover:border-amber-300 group-hover:bg-[#1a1106] group-hover:text-amber-100">
              {p.shortName}
            </div>

            {/* If Runesmith is hilariously carrying his anvil to a new spot, show it resting overhead! */}
            {p.id === 'smith' && p.state === 'carry_anvil' && (
              <img
                src="/images/study-hall-chibi/smith-anvil.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -top-9 left-1/2 z-10 h-5 w-auto -translate-x-1/2 object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)]"
                style={{
                  imageRendering: 'pixelated',
                  animation: 'prof-carry-step 0.4s steps(1) infinite',
                }}
              />
            )}

            {/* ── PER-PROFESSOR SIGNATURE ACTION & IDLE PARTICLE EFFECTS ── */}
            {/* Wizard: Arcane violet/pink sparkles rising when casting */}
            {p.id === 'wizard' && isAction && (
              <>
                <span
                  className="pointer-events-none absolute -right-1 top-1 h-2 w-2 rounded-full bg-fuchsia-300 shadow-[0_0_8px_#e879f9]"
                  style={{ animation: 'prof-magic-float 1.1s ease-out infinite' }}
                />
                <span
                  className="pointer-events-none absolute left-0 top-2 h-1.5 w-1.5 rounded-full bg-violet-300 shadow-[0_0_6px_#a78bfa]"
                  style={{ animation: 'prof-magic-float 1.3s ease-out 0.45s infinite' }}
                />
              </>
            )}

            {/* Judge: Golden gavel shockwave aura when banging gavel */}
            {p.id === 'judge' && isAction && (
              <span
                className="pointer-events-none absolute bottom-2 left-1/2 h-4 w-10 rounded-full border border-amber-300/80"
                style={{ animation: 'prof-ring-pulse 1.0s ease-out infinite' }}
              />
            )}

            {/* Chronomancer: Golden/cyan time-magic motes floating around her */}
            {p.id === 'mage' && isAction && (
              <>
                <span
                  className="pointer-events-none absolute -left-1 top-0 h-1.5 w-1.5 rounded-full bg-amber-200 shadow-[0_0_8px_#fde047]"
                  style={{ animation: 'prof-magic-float 1.2s ease-out infinite' }}
                />
                <span
                  className="pointer-events-none absolute -right-1 top-1 h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]"
                  style={{ animation: 'prof-magic-float 1.4s ease-out 0.5s infinite' }}
                />
              </>
            )}

            {/* Grand Archivist (Scholar): Golden spellbook shimmer motes */}
            {p.id === 'scholar' && isAction && (
              <>
                <span
                  className="pointer-events-none absolute right-0 top-1 h-1.5 w-1.5 rounded-full bg-amber-200 shadow-[0_0_8px_#fcd34d]"
                  style={{ animation: 'prof-magic-float 1.3s ease-out infinite' }}
                />
                <span
                  className="pointer-events-none absolute right-2 top-3 h-1 w-1 rounded-full bg-sky-200 shadow-[0_0_6px_#7dd3fc]"
                  style={{ animation: 'prof-magic-float 1.5s ease-out 0.6s infinite' }}
                />
              </>
            )}

            {/* Runesmith: Forge sparks flying when hammering his anvil */}
            {p.id === 'smith' && isAction && (
              <>
                <span
                  className="pointer-events-none absolute right-0 top-1/2 h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_6px_#f59e0b]"
                  style={{ animation: 'prof-spark-pop 0.55s ease-out infinite' }}
                />
                <span
                  className="pointer-events-none absolute right-1 top-[44%] h-1 w-1 rounded-full bg-orange-400"
                  style={{ animation: 'prof-spark-pop 0.55s ease-out 0.25s infinite' }}
                />
              </>
            )}

            {/* Crisp Pixel-Art Character Sprite */}
            <div
              className="relative flex flex-col items-center"
              style={{
                animation: animStyle,
                transform: walkStepOffsetY !== 0 ? `translateY(${walkStepOffsetY}px)` : undefined,
              }}
            >
              <img
                src={spriteSrc}
                alt={p.fullName}
                className="h-10 w-auto object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)] lg:h-[46px]"
                style={{
                  imageRendering: 'pixelated',
                  transform: p.facing === -1 ? 'scaleX(-1)' : 'scaleX(1)',
                }}
              />
            </div>

            {/* Grounded Shadow Under Boots */}
            <div className="mx-auto -mt-1 h-1.5 w-8 rounded-full bg-black/55 blur-[1px]" />
          </button>
        );
      })}
    </div>
  );
}
