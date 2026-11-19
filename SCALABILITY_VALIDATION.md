# SmartLearn V6 — Data-Driven Exploration Scalability

## Implemented architecture

Adventure Mode now uses a shared `PlayableRPGRoom` renderer with encounter-specific map data.

- `src/components/game/PlayableRPGRoom.tsx` owns grid rendering, player movement, wall collision, keyboard controls, touch/click controls, and gate interaction.
- `src/lib/game-engine/exploration-maps.ts` owns the map configurations.
- `src/app/(dashboard)/student/realm/page.tsx` resolves a map by scenario and stage ID and passes it to the shared renderer.
- The learning challenge, feedback, rewards, and Supabase progress flow remain in their existing components and adapters.

## Current configured maps

| Realm | Encounter | Map |
|---|---|---|
| The Logic Gate | Guardian's Drawbridge | Moat Drawbridge |
| The Logic Gate | Modulo Portcullis | Runic Portcullis |
| The Logic Gate | Sanctuary of Twin Keys | Sanctuary of Twin Keys |
| The Looping Labyrinth | Clockwork Lift | Clockwork Lift |
| The Looping Labyrinth | Torchlight Corridor | Torchlight Corridor |
| The Looping Labyrinth | Vault Dial | Vault Dial Chamber |
| The Sequential Citadel | Memory Pipeline | Memory Pipeline Hall |
| The Sequential Citadel | Arithmetic Forge | Arithmetic Forge |
| The Array Archive | Indexing Library | Indexing Library |
| The Array Archive | Array Memory Vault | Array Memory Vault |

Every configured encounter has a distinct 7×6 layout, spawn point, exit position, and obstacle arrangement. All ten layouts were checked for a walkable route from spawn to a tile adjacent to the exit.

## How to add a map

Add one entry to `MAPS` in `src/lib/game-engine/exploration-maps.ts`, using the key `${scenarioId}:${stageId}`. Set its dimensions, spawn, gate, and blocked coordinates. The shared renderer does not need to be edited.

For a new scenario, add the scenario configuration to `src/lib/game-engine/scenarios.ts` and add map entries for its stages. Existing learning mechanics and progress persistence can be reused independently of map layout.

## Honest scalability boundary

This is configuration-driven map reuse for the existing grid exploration mechanic. It is not a no-code level editor or a universal game engine. A genuinely new interaction type still requires implementing that interaction once in the shared engine. The learning challenge renderer still supports the existing mechanic types (`path_selection`, `loop_maze`, and `sequence_pipeline`).

## Validation checklist

- [ ] `npx.cmd tsc --noEmit`
- [ ] `npm.cmd run build`
- [ ] Visit each of the ten encounters and confirm its map title/layout differs.
- [ ] Confirm keyboard and on-screen movement.
- [ ] Confirm walls block movement and the exit only activates when adjacent.
- [ ] Complete an encounter and verify XP/relic/progress persistence in Supabase.
