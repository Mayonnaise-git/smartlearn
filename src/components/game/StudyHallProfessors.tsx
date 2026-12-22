'use client';

import React, { useEffect, useRef, useState } from 'react';

type ProfId = 'wizard' | 'judge' | 'mage' | 'smith' | 'scholar';
type ProfState = 'idle' | 'walk' | 'action' | 'carry_anvil';

interface ProfRuntime {
  id: ProfId;
  name: string;
  x: number; // percentage 3..95 across full-width stage
  y: number; // bottom offset in % (2..8) for depth layering
  targetX: number;
  facing: 1 | -1; // 1 = right, -1 = left
  state: ProfState;
  timer: number; // seconds remaining in current state
  speed: number; // % per second
  bubble: string | null;
  bubbleTimer: number;
  // Smith-only anvil state
  wantsAnvilWork?: boolean;
  wantsAnvilMove?: boolean;
  anvilDestinationX?: number;
}

const PROF_QUIPS: Record<ProfId, string[]> = {
  wizard: ['Check your syntax!', 'Variables first!', 'Read Week 1!', '✨ Magic!'],
  judge: ['Order in the Hall!', 'True or False?', 'Solid logic!', '⚖️ Fair!'],
  mage: ['Watch your loops!', 'Time to review!', 'Tick-tock!', '⏳ Ready!'],
  smith: ['CLANG! Clean code!', 'Forge functions!', 'Build it strong!', '🔨 Nice!'],
  scholar: ['Great notes here!', 'Mark it Read!', 'Keep studying!', '📖 Brilliant!'],
};

const SMITH_CARRY_QUIPS = ['Moving my anvil!', 'Heavy... oof!', 'New forge spot!'];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

const INITIAL_PROFS: ProfRuntime[] = [
  {
    id: 'wizard',
    name: 'Archmage Wizard',
    x: 9,
    y: 2.2,
    targetX: 9,
    facing: 1,
    state: 'idle',
    timer: 2.2,
    speed: 4.6,
    bubble: null,
    bubbleTimer: 0,
  },
  {
    id: 'scholar',
    name: 'Grand Archivist',
    x: 20,
    y: 1.4,
    targetX: 20,
    facing: 1,
    state: 'action',
    timer: 3.0,
    speed: 4.1,
    bubble: '📖 Study up!',
    bubbleTimer: 2.6,
  },
  {
    id: 'judge',
    name: 'Citadel Judge',
    x: 56,
    y: 2.4,
    targetX: 56,
    facing: -1,
    state: 'idle',
    timer: 2.8,
    speed: 4.3,
    bubble: null,
    bubbleTimer: 0,
  },
  {
    id: 'mage',
    name: 'Chronomancer',
    x: 80,
    y: 2.8,
    targetX: 80,
    facing: -1,
    state: 'idle',
    timer: 1.9,
    speed: 5.0,
    bubble: null,
    bubbleTimer: 0,
  },
  {
    id: 'smith',
    name: 'Master Runesmith',
    x: 90,
    y: 1.8,
    targetX: 90,
    facing: -1,
    state: 'action',
    timer: 3.6,
    speed: 4.4,
    bubble: '🔨 CLANG!',
    bubbleTimer: 2.5,
  },
];

// Cozy patrol zones (keeping professors spread across side clearings & courtyard)
const PATROL_ZONES: Record<ProfId, [number, number]> = {
  wizard: [4, 34],
  scholar: [12, 52],
  judge: [34, 68],
  mage: [60, 93],
  smith: [10, 92],
};

// Preferred spots where the Runesmith can park his anvil (side clearings!)
const ANVIL_SPOTS = [8, 14, 86, 92];

export function StudyHallProfessors() {
  const [profs, setProfs] = useState<ProfRuntime[]>(INITIAL_PROFS);
  const [anvilPos, setAnvilPos] = useState<{ x: number; y: number; carried: boolean }>({
    x: 91.2,
    y: 1.8,
    carried: false,
  });

  const profsRef = useRef<ProfRuntime[]>(INITIAL_PROFS);
  const anvilRef = useRef(anvilPos);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let renderAccum = 0;

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const nextProfs = profsRef.current.map((p) => ({ ...p }));
      let nextAnvil = { ...anvilRef.current };

      for (const p of nextProfs) {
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
                p.timer = randRange(3.2, 5.0);
                p.bubble = 'CLANG! Perfect spot!';
                p.bubbleTimer = 2.4;
              } else if (p.wantsAnvilMove) {
                // Arrived at anvil to pick it up and relocate it!
                p.wantsAnvilMove = false;
                const dest = p.anvilDestinationX ?? pickRandom(ANVIL_SPOTS);
                p.targetX = dest;
                p.facing = dest >= p.x ? 1 : -1;
                p.state = 'carry_anvil';
                nextAnvil = { ...nextAnvil, carried: true };
                p.bubble = pickRandom(SMITH_CARRY_QUIPS);
                p.bubbleTimer = 2.8;
              } else if (p.wantsAnvilWork) {
                // Arrived back at anvil to hammer!
                p.wantsAnvilWork = false;
                p.facing = nextAnvil.x >= p.x ? 1 : -1;
                p.state = 'action';
                p.timer = randRange(3.2, 5.2);
                p.bubble = pickRandom(PROF_QUIPS.smith);
                p.bubbleTimer = 2.4;
              } else {
                // Finished strolling around without anvil — idle & check on students
                p.state = 'idle';
                p.timer = randRange(2.0, 3.8);
                if (Math.random() < 0.4) {
                  p.bubble = pickRandom(['Looking good!', 'Need a forge tip?', 'Keep at it!']);
                  p.bubbleTimer = 2.2;
                }
              }
            } else {
              // Other 4 professors: pause to either idle or do their signature action!
              if (Math.random() < 0.58) {
                p.state = 'action';
                p.timer = randRange(2.8, 4.6);
                if (Math.random() < 0.65) {
                  p.bubble = pickRandom(PROF_QUIPS[p.id]);
                  p.bubbleTimer = 2.5;
                }
              } else {
                p.state = 'idle';
                p.timer = randRange(1.8, 3.4);
              }
            }
          } else {
            p.x += Math.sign(dx) * stepDist;
            p.facing = dx >= 0 ? 1 : -1;
          }
        } else {
          // Currently in 'idle' or 'action'
          p.timer -= dt;
          if (p.timer <= 0) {
            if (p.id === 'smith') {
              const roll = Math.random();
              const distToAnvil = Math.abs(p.x - nextAnvil.x);

              if (roll < 0.18) {
                // ~18% chance: Hilariously decide to move the anvil to another spot!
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
                  // Walk over to the anvil first, then carry it
                  p.wantsAnvilMove = true;
                  p.anvilDestinationX = newSpot;
                  p.targetX = nextAnvil.x;
                  p.facing = p.targetX >= p.x ? 1 : -1;
                  p.state = 'walk';
                }
              } else if (roll < 0.54) {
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
                // Stroll around the Study Hall WITHOUT the anvil!
                const [minX, maxX] = PATROL_ZONES.smith;
                let dest = randRange(minX, maxX);
                if (Math.abs(dest - p.x) < 10) dest = p.x > 50 ? randRange(12, 42) : randRange(58, 88);
                p.wantsAnvilWork = false;
                p.wantsAnvilMove = false;
                p.targetX = dest;
                p.facing = dest >= p.x ? 1 : -1;
                p.state = 'walk';
              }
            } else {
              // Other 4 professors: mix of walking to a new spot, turning around, or doing an action
              const roll = Math.random();
              if (roll < 0.68) {
                const [minX, maxX] = PATROL_ZONES[p.id];
                let dest = randRange(minX, maxX);
                if (Math.abs(dest - p.x) < 7) {
                  dest = p.x < (minX + maxX) / 2 ? randRange((minX + maxX) / 2, maxX) : randRange(minX, (minX + maxX) / 2);
                }
                p.targetX = dest;
                p.facing = dest >= p.x ? 1 : -1;
                p.state = 'walk';
              } else if (roll < 0.88) {
                // Perform action right here!
                p.state = 'action';
                p.timer = randRange(2.8, 4.4);
                p.facing = Math.random() < 0.5 ? 1 : -1;
                if (Math.random() < 0.65) {
                  p.bubble = pickRandom(PROF_QUIPS[p.id]);
                  p.bubbleTimer = 2.4;
                }
              } else {
                // Idle glance around
                p.state = 'idle';
                p.facing = p.facing === 1 ? -1 : 1;
                p.timer = randRange(1.6, 2.8);
              }
            }
          }
        }
      }

      profsRef.current = nextProfs;
      anvilRef.current = nextAnvil;

      // Throttle React state updates to ~30fps for buttery smooth motion & low CPU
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
      // If Smith is away from his anvil, he cheers in idle instead of spawning a duplicate anvil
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

  // Hide standalone anvil while Smith is carrying it OR actively hammering right on it (smith-action already shows the anvil!)
  const smith = profs.find((p) => p.id === 'smith');
  const smithHammeringAtAnvil = smith?.state === 'action' && !anvilPos.carried;
  const showStandaloneAnvil = !anvilPos.carried && !smithHammeringAtAnvil;

  return (
    <div className="pointer-events-none absolute inset-0 z-25 overflow-hidden">
      <style>{`
        @keyframes prof-idle-bob {
          0%, 100% { transform: translateY(0px) scaleY(1); }
          50% { transform: translateY(-2px) scaleY(1.02); }
        }
        @keyframes prof-walk-waddle {
          0%, 100% { transform: translateY(0px) rotate(-3deg); }
          25% { transform: translateY(-4px) rotate(0deg); }
          50% { transform: translateY(0px) rotate(3deg); }
          75% { transform: translateY(-4px) rotate(0deg); }
        }
        @keyframes prof-action-cast {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-3px) scale(1.03); }
        }
        @keyframes prof-mage-hover {
          0%, 100% { transform: translateY(-1px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes prof-smith-hammer {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          35% { transform: translateY(-2px) rotate(-4deg); }
          60% { transform: translateY(1px) rotate(4deg); }
        }
        @keyframes prof-spark-pop {
          0% { opacity: 0; transform: translate(0, 0) scale(0.5); }
          30% { opacity: 1; transform: translate(6px, -8px) scale(1.1); }
          100% { opacity: 0; transform: translate(14px, -16px) scale(0.3); }
        }
        @keyframes prof-carry-bob {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
        }
      `}</style>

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
          {/* Warm forge ember glow on top of parked anvil */}
          <span className="absolute -top-1 left-1/2 h-3 w-4 -translate-x-1/2 rounded-full bg-orange-400/50 blur-[4px] animate-pulse" />
          <div className="mx-auto h-1.5 w-7 rounded-full bg-black/55 blur-[1px] translate-y-1" />
          <img
            src="/images/study-hall-chibi/smith-anvil.png"
            alt="Runesmith's Forge Anvil"
            className="relative h-6 w-auto object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)] lg:h-7"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>
      )}

      {/* ── THE 5 LIVELY CHIBI PROFESSORS ── */}
      {profs.map((p) => {
        const isAction = p.state === 'action';
        const isWalking = p.state === 'walk' || p.state === 'carry_anvil';
        const spriteSrc =
          isAction
            ? `/images/study-hall-chibi/${p.id}-action.png`
            : `/images/study-hall-chibi/${p.id}-idle.png`;

        let animStyle = 'prof-idle-bob 2.2s ease-in-out infinite';
        if (isWalking) {
          animStyle =
            p.id === 'mage'
              ? 'prof-mage-hover 1.1s ease-in-out infinite'
              : 'prof-walk-waddle 0.48s ease-in-out infinite';
        } else if (isAction) {
          if (p.id === 'smith') animStyle = 'prof-smith-hammer 0.55s ease-in-out infinite';
          else if (p.id === 'mage') animStyle = 'prof-mage-hover 1.3s ease-in-out infinite';
          else animStyle = 'prof-action-cast 1.2s ease-in-out infinite';
        }

        return (
          <button
            key={p.id}
            type="button"
            onClick={() => handleProfessorClick(p.id)}
            title={`${p.name} — Click to interact!`}
            className="pointer-events-auto group absolute -translate-x-1/2 cursor-pointer focus:outline-none"
            style={{
              left: `${p.x}%`,
              bottom: `${p.y}%`,
              zIndex: Math.round(30 - p.y),
            }}
          >
            {/* Tiny RPG Speech Bubble when greeting or performing an action */}
            {p.bubble && (
              <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[3px] border border-[#b58c4d] bg-[#fbf1d6]/95 px-1.5 py-0.5 text-[8px] font-black tracking-tight text-[#2b1a09] shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                {p.bubble}
              </div>
            )}

            {/* Hover Nameplate */}
            <div className="pointer-events-none absolute -bottom-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/80 px-1 py-0.2 text-[7px] font-bold uppercase tracking-wider text-amber-200 opacity-0 transition-opacity group-hover:opacity-100">
              {p.name}
            </div>

            {/* If Runesmith is hilariously carrying his anvil to a new spot, show it bobbing overhead! */}
            {p.id === 'smith' && p.state === 'carry_anvil' && (
              <img
                src="/images/study-hall-chibi/smith-anvil.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -top-5 left-1/2 z-10 h-5 w-auto -translate-x-1/2 object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)]"
                style={{
                  imageRendering: 'pixelated',
                  animation: 'prof-carry-bob 0.45s ease-in-out infinite',
                }}
              />
            )}

            {/* Forge sparks flying when Smith is hammering his anvil */}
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
              style={{ animation: animStyle }}
            >
              <img
                src={spriteSrc}
                alt={p.name}
                className="h-12 w-auto object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)] transition-transform lg:h-[54px]"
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
