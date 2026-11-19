# SmartLearn V6 — Scalability and Gameplay Architecture Update

## What this update changes

- Centralizes mechanic evaluation in `src/lib/game-engine/mechanics/registry.ts`.
- Keeps the three reusable mechanics: `path_selection`, `loop_maze`, and `sequence_pipeline`.
- Routes stage evaluation through the registry. The Student Realm page no longer needs mechanic-specific answer logic.
- Adds authored exploration maps for the existing Data Structures & Algorithms and Database Management Systems scenarios. These stages no longer silently rely on the generic fallback map.
- Adds BFS reachability validation so every authored map must have a walkable route from spawn to gate.
- Expands content validation for duplicate scenario/stage/option IDs, canonical topic/subject matching, learning objectives, stage ordering, answer correctness, mechanic configuration, sequence state, loop traces, and map coverage.
- Exposes `GAME_SCENARIO_VALIDATION_ISSUES`; development mode logs content errors to the browser/server console.
- Adds `npm run typecheck`.

## Current playable content coverage

| Subject | Playable topics in this source | Status |
|---|---|---|
| CP1 | Variables, conditionals, loops, arrays | 4 scenarios |
| Data Structures & Algorithms | Linked lists | 1 scenario |
| Database Management Systems | SQL DDL/DML basics | 1 scenario |

The engine is reusable across the canonical topics, but content coverage is not yet complete. The remaining canonical topics need their own learning-objective-aligned scenario data. The engine deliberately does not display a realm for a topic that has no scenario.

## Adding a new topic or realm

1. Add or confirm the canonical topic in `src/lib/constants.ts`.
2. Add a `GameScenario` in `src/lib/game-engine/scenarios.ts` using an existing registered mechanic.
3. Author every stage with its learning objective, example/code, answer options, correct answer, feedback, and explanation.
4. Add a unique exploration map for each `${scenarioId}:${stageId}` in `src/lib/game-engine/exploration-maps.ts`.
5. Ensure the map has valid dimensions, spawn/gate coordinates, no blocked spawn/gate, and a reachable gate.
6. Run `npm run typecheck` and `npm run build`.
7. Confirm `GAME_SCENARIO_VALIDATION_ISSUES` is empty in development.

A genuinely new mechanic should be added once to the shared type and registry, with its reusable evaluator/renderer behavior. Do not create a one-off game page for each topic.

## Difficulty note

Saved topic self-assessments currently determine which matching realms are shown and how recommendations are labeled. The source still needs authored, pedagogically distinct challenge variants for Confident, Need Practice, and Difficult. Do not describe those labels as fully adaptive difficulty until the actual scenario challenge content or reusable difficulty rules are implemented and tested.

## Data and migration safety

- No Supabase migration was added or changed by this update.
- Do not run `APPLY_MIGRATION_12_FIRST.md` or any other migration as part of this gameplay update.
- Existing `student_realm_progress`, topic preferences, XP, relics, and user records are preserved.
- This update does not clear or rewrite historical professor activities or leaderboard records.

## Verification performed on this source package

- TypeScript strict check of the game-engine modules and scenario content: passed using the installed TypeScript compiler with minimal type stubs for external React types.
- Runtime scenario content audit: 6 scenarios loaded; 0 validation issues.
- Exploration-map reachability audit: all 14 authored maps have a route from spawn to gate.
- Full Next.js build was not run in this environment because this uploaded source ZIP does not include `node_modules`. Run `npm ci`, `npm run typecheck`, and `npm run build` on the Windows project folder before replacing the working copy.
