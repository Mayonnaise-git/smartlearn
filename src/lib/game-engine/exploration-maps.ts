import type { CSSProperties } from 'react';

export interface ExplorationMapConfig {
  /** Human-readable scene name shown above the map. */
  name: string;
  width: number;
  height: number;
  spawn: { x: number; y: number };
  gate: { x: number; y: number };
  /** Blocked grid coordinates encoded as "x,y". */
  walls: string[];
  wallGlyph?: string;
  floorLabel?: string;
  /** Optional scenario-specific landmarks rendered by the shared map renderer. */
  landmarks?: Array<{
    id: string;
    x: number;
    y: number;
    glyph: string;
    label: string;
    interaction?: { prompt: string; message: string; once?: boolean };
    /** Required objective that must be collected before the exit gate unlocks. */
    requiredForGate?: boolean;
  }>;
  /** Optional presentation settings; gameplay logic remains shared. */
  gateGlyph?: string;
  lockedGateGlyph?: string;
}

const MAPS: Record<string, ExplorationMapConfig> = {
  'conditionals:c1': { "name": "Moat Drawbridge", "width": 7, "height": 6, "spawn": { "x": 0, "y": 5 }, "gate": { "x": 6, "y": 0 }, "walls": ["1,4", "2,4", "3,4", "3,3", "1,2", "2,2"] },
  'conditionals:c2': { "name": "Runic Portcullis", "width": 7, "height": 6, "spawn": { "x": 0, "y": 0 }, "gate": { "x": 6, "y": 5 }, "walls": ["1,1", "2,1", "4,1", "4,2", "2,3", "3,3", "4,3"] },
  'conditionals:c3': { "name": "Sanctuary of Twin Keys", "width": 7, "height": 6, "spawn": { "x": 0, "y": 5 }, "gate": { "x": 6, "y": 0 }, "walls": ["1,4", "1,3", "1,2", "3,2", "4,2", "5,2", "3,4"] },
  'loops:l1': { "name": "Clockwork Lift", "width": 7, "height": 6, "spawn": { "x": 3, "y": 5 }, "gate": { "x": 3, "y": 0 }, "walls": ["1,1", "2,1", "4,1", "5,1", "1,3", "5,3"] },
  'loops:l2': { "name": "Torchlight Corridor", "width": 7, "height": 6, "spawn": { "x": 0, "y": 3 }, "gate": { "x": 6, "y": 3 }, "walls": ["2,0", "2,1", "2,2", "4,3", "4,4", "4,5"] },
  'loops:l3': { "name": "Vault Dial Chamber", "width": 7, "height": 6, "spawn": { "x": 0, "y": 5 }, "gate": { "x": 6, "y": 0 }, "walls": ["1,4", "2,4", "4,4", "5,4", "2,2", "4,2", "5,1"] },
  'sequential:s1': { "name": "Memory Pipeline Hall", "width": 7, "height": 6, "spawn": { "x": 0, "y": 0 }, "gate": { "x": 6, "y": 5 }, "walls": ["2,0", "2,1", "2,2", "4,3", "4,4"] },
  'sequential:s2': { "name": "Arithmetic Forge", "width": 7, "height": 6, "spawn": { "x": 6, "y": 5 }, "gate": { "x": 0, "y": 0 }, "walls": ["5,4", "4,4", "3,4", "3,2", "2,2", "1,2"] },
  'arrays:a1': { "name": "Indexing Library", "width": 7, "height": 6, "spawn": { "x": 0, "y": 5 }, "gate": { "x": 6, "y": 0 }, "walls": ["1,4", "2,4", "4,4", "5,4", "2,2", "4,2"] },
  'arrays:a2': { "name": "Array Memory Vault", "width": 7, "height": 6, "spawn": { "x": 6, "y": 5 }, "gate": { "x": 0, "y": 0 }, "walls": ["5,4", "4,4", "2,4", "1,4", "2,2", "3,2", "4,2"] },

  'ds_linked_lists:ds1': { name: 'Head Pointer Crossing', width: 7, height: 6, spawn: { x: 0, y: 5 }, gate: { x: 6, y: 0 }, walls: ['1,4', '2,4', '4,3', '4,2', '2,1'] },
  'ds_linked_lists:ds2': { name: 'Linked Node Traversal', width: 7, height: 6, spawn: { x: 0, y: 0 }, gate: { x: 6, y: 5 }, walls: ['1,1', '2,1', '3,1', '3,3', '4,3', '5,3'] },
  'dbm_sql_basics:db1': { name: 'Schema Builder Crossing', width: 7, height: 6, spawn: { x: 0, y: 5 }, gate: { x: 6, y: 0 }, walls: ['1,4', '2,4', '2,3', '4,2', '5,2'] },
  'dbm_sql_basics:db2': { name: 'Query Gate Passage', width: 7, height: 6, spawn: { x: 6, y: 5 }, gate: { x: 0, y: 0 }, walls: ['5,4', '4,4', '2,3', '2,2', '4,1'] },
};

const MAP_LANDMARKS: Record<string, ExplorationMapConfig['landmarks']> = { "conditionals:c1": [{ "id": "sentinel", "x": 5, "y": 1, "glyph": "🗿", "label": "Guardian sentinel" }], "conditionals:c2": [{ "id": "rune", "x": 3, "y": 4, "glyph": "🔮", "label": "Runic marker" }], "conditionals:c3": [{ "id": "key-a", "x": 2, "y": 5, "glyph": "🗝️", "label": "First key shrine" }], "loops:l1": [{ "id": "gear", "x": 3, "y": 3, "glyph": "⚙️", "label": "Clockwork gear" }], "loops:l2": [{ "id": "torch", "x": 1, "y": 3, "glyph": "🔥", "label": "Torch stand" }], "loops:l3": [{ "id": "dial", "x": 3, "y": 3, "glyph": "🧭", "label": "Vault dial marker" }], "sequential:s1": [{ "id": "crystal", "x": 3, "y": 1, "glyph": "💎", "label": "Memory crystal" }], "sequential:s2": [{ "id": "forge", "x": 1, "y": 4, "glyph": "🔥", "label": "Forge brazier" }], "arrays:a1": [{ "id": "shelf", "x": 3, "y": 3, "glyph": "📚", "label": "Indexing shelves" }], "arrays:a2": [{ "id": "memory", "x": 3, "y": 1, "glyph": "💠", "label": "Array memory node" }] };

/**
 * Validate map data at the configuration boundary. Invalid coordinates are
 * discarded and invalid dimensions/spawn/gate positions fall back safely.
 * This keeps the renderer generic and prevents a malformed new scenario from
 * breaking the entire student realm.
 */
function normalizeMapConfig(config: ExplorationMapConfig): ExplorationMapConfig {
  const validDimensions =
    Number.isInteger(config.width) && Number.isInteger(config.height) &&
    config.width >= 3 && config.height >= 3 && config.width <= 30 && config.height <= 30;

  if (!validDimensions) {
    return FALLBACK_MAP;
  }

  const inBounds = (point: { x: number; y: number }) =>
    Number.isInteger(point.x) && Number.isInteger(point.y) &&
    point.x >= 0 && point.y >= 0 && point.x < config.width && point.y < config.height;

  if (!inBounds(config.spawn) || !inBounds(config.gate)) {
    return FALLBACK_MAP;
  }

  const walls = Array.from(new Set(config.walls)).filter((coordinate) => {
    const [x, y, extra] = coordinate.split(',').map(Number);
    return extra === undefined && Number.isInteger(x) && Number.isInteger(y) &&
      x >= 0 && y >= 0 && x < config.width && y < config.height &&
      !(x === config.spawn.x && y === config.spawn.y) &&
      !(x === config.gate.x && y === config.gate.y);
  });

  const configuredLandmarks = config.landmarks ?? [];
  const landmarks = configuredLandmarks
    .filter((item) =>
      Boolean(item.id && item.glyph && item.label) && inBounds(item) &&
      !(item.x === config.spawn.x && item.y === config.spawn.y) &&
      !(item.x === config.gate.x && item.y === config.gate.y) &&
      !walls.includes(`${item.x},${item.y}`)
    )
    .map((item) => ({
      ...item,
      requiredForGate: item.requiredForGate ?? true,
      interaction: item.interaction ?? {
        prompt: 'Collect',
        message: `${item.label} collected! The exit gate is now unlocked.`,
        once: true,
      },
    }));

  // Every encounter must have at least one required objective. Older authored
  // maps without a landmark receive a safe, reachable objective tile.
  if (!landmarks.some((item) => item.requiredForGate !== false)) {
    const blocked = new Set(walls);
    const queue = [config.spawn];
    const visited = new Set([`${config.spawn.x},${config.spawn.y}`]);
    const reachable: Array<{ x: number; y: number }> = [];
    const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let index = 0; index < queue.length; index += 1) {
      const current = queue[index];
      reachable.push(current);
      for (const [dx, dy] of directions) {
        const next = { x: current.x + dx, y: current.y + dy };
        const key = `${next.x},${next.y}`;
        if (!inBounds(next) || blocked.has(key) || visited.has(key)) continue;
        visited.add(key);
        queue.push(next);
      }
    }
    const candidates = reachable
      .filter((point) => !(point.x === config.spawn.x && point.y === config.spawn.y) &&
        !(point.x === config.gate.x && point.y === config.gate.y))
      .sort((a, b) => {
        const centerX = (config.width - 1) / 2;
        const centerY = (config.height - 1) / 2;
        const da = Math.abs(a.x - centerX) + Math.abs(a.y - centerY);
        const db = Math.abs(b.x - centerX) + Math.abs(b.y - centerY);
        return da - db;
      });
    const objective = candidates[0];
    if (objective) {
      const glyphs = ['💎', '🍄', '🔮', '🗝️', '🌟'];
      const glyphIndex = Array.from(config.name).reduce((sum, char) => sum + char.charCodeAt(0), 0) % glyphs.length;
      landmarks.push({
        id: 'required-realm-objective',
        ...objective,
        glyph: glyphs[glyphIndex],
        label: 'Realm objective',
        requiredForGate: true,
        interaction: { prompt: 'Collect', message: 'Realm objective collected! The exit gate is now unlocked.', once: true },
      });
    }
  }

  return { ...config, walls, landmarks };
}

const FALLBACK_MAP: ExplorationMapConfig = {
  name: 'Training Grounds',
  width: 7,
  height: 6,
  spawn: { x: 0, y: 5 },
  gate: { x: 6, y: 0 },
  walls: ['1,3', '2,3', '4,2'],
};

function getDifficultyMap(scenarioId: string, stageId: string): ExplorationMapConfig | null {
  const match = scenarioId.match(/^(.*)__(easy|intermediate|advanced)$/);
  if (!match) return null;
  const [, topicId, tier] = match;
  const tierIndex = tier === 'easy' ? 0 : tier === 'intermediate' ? 1 : 2;
  const topicHash = Array.from(topicId).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const stageHash = Array.from(stageId).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const stageIndex = (stageHash + topicHash) % 17;
  const width = 7 + (topicHash % 3);
  const height = 6 + (Math.floor(topicHash / 3) % 3);
  const spawn = { x: 0, y: height - 1 };
  const gate = { x: width - 1, y: 0 };
  const walls = new Set<string>();
  const barriers = [2, 4, 6].filter((x) => x < width - 1);
  barriers.forEach((barrierX, index) => {
    const gap = (topicHash + tierIndex * (index + 1) + stageIndex + index) % height;
    for (let y = 0; y < height; y++) if (y !== gap) walls.add(`${barrierX},${y}`);
  });
  walls.delete(`${spawn.x},${spawn.y}`);
  walls.delete(`${gate.x},${gate.y}`);
  const landmark = { x: Math.floor(width / 2), y: Math.floor(height / 2) };
  walls.delete(`${landmark.x},${landmark.y}`);
  return { name: `${topicId.replace(/_/g, ' ')} · ${tier} · ${stageId}`, width, height, spawn, gate, walls: Array.from(walls), landmarks: [{ id: 'learning-marker', ...landmark, glyph: tier === 'easy' ? '📘' : tier === 'intermediate' ? '🧩' : '💎', label: `${tier} learning marker` }] };
}

export function getExplorationMap(scenarioId: string, stageId: string): ExplorationMapConfig {
  const key = `${scenarioId}:${stageId}`;
  const configured = MAPS[key] ?? getDifficultyMap(scenarioId, stageId) ?? FALLBACK_MAP;
  return normalizeMapConfig({
    ...configured,
    landmarks: MAP_LANDMARKS[key] ?? configured.landmarks,
  });
}

export function getExplorationMapKeys(): string[] {
  return Object.keys(MAPS);
}


export interface ExplorationMapValidationIssue {
  message: string;
}

/** Validate authored map geometry and ensure the exit is reachable. */
export function validateExplorationMapConfig(
  config: ExplorationMapConfig
): ExplorationMapValidationIssue[] {
  const issues: ExplorationMapValidationIssue[] = [];
  const validDimensions =
    Number.isInteger(config.width) && Number.isInteger(config.height) &&
    config.width >= 3 && config.height >= 3 && config.width <= 30 && config.height <= 30;
  if (!validDimensions) return [{ message: 'Map dimensions must be integers between 3 and 30.' }];

  const inBounds = (point: PointLike) =>
    Number.isInteger(point.x) && Number.isInteger(point.y) &&
    point.x >= 0 && point.y >= 0 && point.x < config.width && point.y < config.height;

  if (!inBounds(config.spawn)) issues.push({ message: 'Map spawn is outside the map.' });
  if (!inBounds(config.gate)) issues.push({ message: 'Map gate is outside the map.' });
  if (issues.length) return issues;

  const walls = new Set<string>();
  for (const coordinate of config.walls) {
    const parts = coordinate.split(',');
    const x = Number(parts[0]);
    const y = Number(parts[1]);
    if (parts.length !== 2 || !Number.isInteger(x) || !Number.isInteger(y) ||
      x < 0 || y < 0 || x >= config.width || y >= config.height) {
      issues.push({ message: `Invalid wall coordinate: ${coordinate}.` });
      continue;
    }
    if ((x === config.spawn.x && y === config.spawn.y) ||
      (x === config.gate.x && y === config.gate.y)) {
      issues.push({ message: `Wall ${coordinate} overlaps the spawn or gate.` });
    }
    if (walls.has(coordinate)) issues.push({ message: `Duplicate wall coordinate: ${coordinate}.` });
    walls.add(coordinate);
  }

  const visited = new Set<string>();
  const queue: Array<{ x: number; y: number }> = [config.spawn];
  visited.add(`${config.spawn.x},${config.spawn.y}`);
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (queue.length) {
    const current = queue.shift()!;
    for (const [dx, dy] of directions) {
      const next = { x: current.x + dx, y: current.y + dy };
      const key = `${next.x},${next.y}`;
      if (!inBounds(next) || walls.has(key) || visited.has(key)) continue;
      visited.add(key);
      queue.push(next);
    }
  }
  if (!visited.has(`${config.gate.x},${config.gate.y}`)) {
    issues.push({ message: 'Map gate is unreachable from the spawn.' });
  }

  const landmarkIds = new Set<string>();
  for (const landmark of config.landmarks ?? []) {
    if (!landmark.id.trim() || !landmark.label.trim() || !landmark.glyph.trim()) {
      issues.push({ message: 'Every landmark requires an ID, label, and glyph.' });
    }
    if (landmarkIds.has(landmark.id)) issues.push({ message: `Duplicate landmark ID: ${landmark.id}.` });
    landmarkIds.add(landmark.id);
    if (!inBounds(landmark)) issues.push({ message: `Landmark ${landmark.id} is outside the map.` });
    if (walls.has(`${landmark.x},${landmark.y}`)) issues.push({ message: `Landmark ${landmark.id} overlaps a wall.` });
  }
  return issues;
}

type PointLike = { x: number; y: number };

export function getAuthoredExplorationMap(
  scenarioId: string,
  stageId: string
): ExplorationMapConfig | null {
  const key = `${scenarioId}:${stageId}`;
  const config = MAPS[key] ?? getDifficultyMap(scenarioId, stageId);
  if (!config) return null;
  return { ...config, landmarks: MAP_LANDMARKS[key] ?? config.landmarks };
}

export function hasAuthoredExplorationMap(scenarioId: string, stageId: string): boolean {
  return Object.prototype.hasOwnProperty.call(MAPS, `${scenarioId}:${stageId}`) || Boolean(getDifficultyMap(scenarioId, stageId));
}
