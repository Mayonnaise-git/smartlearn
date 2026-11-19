# SmartLearn V6 — Scalability Phase 2

## What changed
- Extended `ExplorationMapConfig` with optional, data-driven landmarks and configurable gate glyphs.
- Kept `PlayableRPGRoom` as the shared renderer; landmarks are rendered from configuration rather than topic-specific JSX.
- Added map-boundary validation for dimensions, spawn/gate coordinates, walls, and landmarks.
- Existing map layouts, movement controls, gate interaction callback, challenge flow, rewards, and Supabase progress logic are preserved.

## How to add another map
1. Add a new entry to `MAPS` in `src/lib/game-engine/exploration-maps.ts`.
2. Provide `name`, `width`, `height`, `spawn`, `gate`, and `walls`.
3. Optionally add a `MAP_LANDMARKS` entry keyed by `scenarioId:stageId`.
4. The shared `PlayableRPGRoom` renders the map and landmarks without a new renderer branch.

## Current limitation
Landmarks are visual, non-blocking scenery. The current encounter gate still launches the existing challenge UI. Correct/wrong answer consequences and more varied interactive object types are a separate gameplay-engine milestone and must be implemented and tested without changing the existing progress schema.
