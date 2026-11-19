'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CharacterConfig, DEFAULT_CHARACTER, PixelCharacter } from '@/components/character/PixelCharacter';
import type { ExplorationMapConfig } from '@/lib/game-engine/exploration-maps';

type Point = { x: number; y: number };

interface PlayableRPGRoomProps {
  stageTitle: string;
  characterConfig?: CharacterConfig;
  mapConfig: ExplorationMapConfig;
  onReachGate: () => void;
}

/**
 * Shared, data-driven top-down exploration renderer.
 * New encounters can supply a different map configuration without changing
 * movement, collision, keyboard controls, or gate interaction code.
 */
export function PlayableRPGRoom({
  stageTitle,
  characterConfig = DEFAULT_CHARACTER,
  mapConfig,
  onReachGate,
}: PlayableRPGRoomProps) {
  const [player, setPlayer] = useState<Point>(mapConfig.spawn);
  const [gateOpened, setGateOpened] = useState(false);
  const [activatedLandmarks, setActivatedLandmarks] = useState<string[]>([]);
  const [message, setMessage] = useState(
    `Explore ${mapConfig.name}. Find and collect the realm objective before opening the gate.`
  );

  const wallSet = useMemo(() => new Set(mapConfig.walls), [mapConfig.walls]);
  const landmarkByPosition = useMemo(
    () => new Map((mapConfig.landmarks ?? []).map((item) => [`${item.x},${item.y}`, item])),
    [mapConfig.landmarks]
  );
  const requiredLandmarks = (mapConfig.landmarks ?? []).filter((item) => item.requiredForGate !== false);
  const completedRequiredLandmarks = requiredLandmarks.filter((item) => activatedLandmarks.includes(item.id));
  const gateUnlocked = requiredLandmarks.length > 0 && completedRequiredLandmarks.length === requiredLandmarks.length;
  const remainingObjectives = requiredLandmarks.filter((item) => !activatedLandmarks.includes(item.id));
  const adjacent = Math.abs(player.x - mapConfig.gate.x) + Math.abs(player.y - mapConfig.gate.y) <= 1;
  const nearbyLandmark = (mapConfig.landmarks ?? []).find((item) =>
    Math.abs(player.x - item.x) + Math.abs(player.y - item.y) <= 1 &&
    item.interaction &&
    (!activatedLandmarks.includes(item.id) || (!item.interaction.once && item.requiredForGate === false))
  );

  const move = useCallback((dx: number, dy: number) => {
    if (gateOpened) return;
    const next = {
      x: Math.max(0, Math.min(mapConfig.width - 1, player.x + dx)),
      y: Math.max(0, Math.min(mapConfig.height - 1, player.y + dy)),
    };
    if (wallSet.has(`${next.x},${next.y}`)) {
      setMessage('A stone obstacle blocks this tile. Try another route.');
      return;
    }
    if (next.x === mapConfig.gate.x && next.y === mapConfig.gate.y) {
      setMessage(gateUnlocked
        ? 'The gate is unlocked. Stand beside it and press E to enter.'
        : 'The gate is sealed. Find and collect the required realm objective first.');
      return;
    }
    setPlayer(next);
    setMessage(`Exploring ${mapConfig.name}. Keep moving toward the glowing gate.`);
  }, [gateOpened, gateUnlocked, mapConfig, player, wallSet]);

  const interact = useCallback(() => {
    if (gateOpened) return;
    if (nearbyLandmark?.interaction) {
      setMessage(nearbyLandmark.interaction.message);
      setActivatedLandmarks((current) => current.includes(nearbyLandmark.id)
        ? current
        : [...current, nearbyLandmark.id]);
      return;
    }
    if (!adjacent) {
      setMessage('You are not close enough. Move beside an object or the gate, then press E or Interact.');
      return;
    }
    if (!gateUnlocked) {
      const names = remainingObjectives.map((item) => item.label).join(', ');
      setMessage(`The gate remains locked. Collect the required objective${remainingObjectives.length === 1 ? '' : 's'} first: ${names}.`);
      return;
    }
    setGateOpened(true);
    setMessage('Gate unlocked and reached! The learning encounter is now available.');
    onReachGate();
  }, [adjacent, gateOpened, gateUnlocked, nearbyLandmark, onReachGate, remainingObjectives]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '')) return;
      const key = event.key.toLowerCase();
      const directions: Record<string, Point> = {
        arrowup: { x: 0, y: -1 }, w: { x: 0, y: -1 },
        arrowdown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
        arrowleft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
        arrowright: { x: 1, y: 0 }, d: { x: 1, y: 0 },
      };
      if (directions[key]) {
        event.preventDefault();
        move(directions[key].x, directions[key].y);
      } else if (key === 'e' || key === ' ') {
        event.preventDefault();
        interact();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [move, interact]);

  const cells = Array.from({ length: mapConfig.width * mapConfig.height }, (_, index) => {
    const x = index % mapConfig.width;
    const y = Math.floor(index / mapConfig.width);
    const isWall = wallSet.has(`${x},${y}`);
    const isGate = x === mapConfig.gate.x && y === mapConfig.gate.y;
    const isPlayer = player.x === x && player.y === y;
    const landmark = landmarkByPosition.get(`${x},${y}`);
    return { x, y, isWall, isGate, isPlayer, landmark };
  });

  return (
    <section className="overflow-hidden border-2 border-amber-700 bg-[#091710] text-emerald-50 shadow-[0_6px_0_#030806]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900 bg-[#10251a] px-4 py-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[.2em] text-amber-300">Playable Exploration · {mapConfig.name}</p>
          <h3 className="mt-1 text-sm font-black text-emerald-100">{stageTitle}</h3>
        </div>
        <span className="text-[9px] font-mono text-emerald-300/70">WASD / ARROWS · E TO INTERACT</span>
      </div>

      <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_190px]">
        <div
          className="mx-auto grid w-full max-w-[560px] gap-1"
          style={{ gridTemplateColumns: `repeat(${mapConfig.width}, minmax(0, 1fr))` }}
          role="grid"
          aria-label={`${mapConfig.name} exploration map`}
        >
          {cells.map(({ x, y, isWall, isGate, isPlayer, landmark }) => (
            <div
              key={`${x}-${y}`}
              role="gridcell"
              aria-label={isPlayer ? 'Player position' : isGate ? 'Exit gate' : isWall ? 'Obstacle' : landmark ? landmark.label : 'Walkable tile'}
              className={`relative flex aspect-square min-h-8 items-center justify-center border text-lg sm:text-2xl ${
                isWall ? 'border-stone-700 bg-stone-800' :
                isGate ? gateUnlocked ? 'border-lime-400 bg-lime-900/60 shadow-[0_0_12px_rgba(132,204,22,.25)]' : 'border-amber-400 bg-amber-950/70 shadow-[0_0_12px_rgba(251,191,36,.25)]' :
                'border-emerald-900 bg-[#10251a]'
              }`}
            >
              {isWall ? (mapConfig.wallGlyph ?? '🧱') :
                isGate ? gateUnlocked ? (mapConfig.gateGlyph ?? '🚪') : (mapConfig.lockedGateGlyph ?? '🔒') :
                isPlayer ? <div className="scale-75"><PixelCharacter config={characterConfig} size={0.55} animate /></div> :
                landmark ? <span title={landmark.label}>{activatedLandmarks.includes(landmark.id) ? '✓' : landmark.glyph}</span> : ''}
              {isPlayer && <span className="absolute bottom-0.5 right-1 text-[7px] font-black text-amber-200">YOU</span>}
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <div className="min-h-[58px] border border-emerald-800 bg-black/20 p-3 text-[10px] leading-5 text-emerald-100/80" aria-live="polite">
            {message}
          </div>
          <div className="grid grid-cols-3 gap-1">
            <span />
            <button onClick={() => move(0, -1)} className="border border-emerald-700 bg-emerald-950 p-2 text-sm hover:bg-emerald-800" aria-label="Move up">▲</button>
            <span />
            <button onClick={() => move(-1, 0)} className="border border-emerald-700 bg-emerald-950 p-2 text-sm hover:bg-emerald-800" aria-label="Move left">◀</button>
            <button onClick={() => move(0, 1)} className="border border-emerald-700 bg-emerald-950 p-2 text-sm hover:bg-emerald-800" aria-label="Move down">▼</button>
            <button onClick={() => move(1, 0)} className="border border-emerald-700 bg-emerald-950 p-2 text-sm hover:bg-emerald-800" aria-label="Move right">▶</button>
          </div>
          <button onClick={interact} disabled={gateOpened} className="border border-amber-500 bg-amber-700 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-amber-50 hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50">
            {gateOpened ? 'Gate Reached ✓' : nearbyLandmark ? `${nearbyLandmark.interaction?.prompt ?? 'Collect'} (E)` : adjacent && !gateUnlocked ? 'Gate Locked — Objective Needed' : 'Interact (E)'}
          </button>
          <p className="text-[9px] leading-4 text-stone-400">
            Objective: {completedRequiredLandmarks.length}/{requiredLandmarks.length} collected. Collect the required map item, then stand beside the unlocked gate and press E.
          </p>
        </div>
      </div>
    </section>
  );
}
