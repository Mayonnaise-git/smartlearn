# SmartLearn V6 — Release Handoff

**Project:** SmartLearn: A Scalable Gamified Learning Management System for CITCS Programs at PLMun  
**Current stack:** Next.js 14.2.24, React 18, TypeScript, Supabase  
**Primary experience:** optional, student-directed, self-paced learning through Adventure Mode

## Run locally

1. Keep your private `.env.local` in the project root. It is intentionally excluded from this source package.
2. Install the exact dependencies from the lockfile:
   ```cmd
   npm.cmd ci
   ```
3. Run the checks:
   ```cmd
   npm.cmd run typecheck
   npm.cmd run validate:game-content
   npm.cmd run build
   ```
4. Start the development server:
   ```cmd
   npm.cmd run dev
   ```
5. Open `http://localhost:3000`.

Do not delete `.env.local`, `src`, `public`, `supabase`, or migration files while repairing dependencies. Do not use `npm audit fix --force`.

## Student learning workflow

- Students can access the three predefined subject catalogs without academic enrollment or professor approval: CP1, Data Structures & Algorithms (DS), and Database Management Systems (DBM).
- Students choose topics and self-assess their difficulty.
- Adventure Mode filters to scenarios matching the student's saved topic selections.
- Exploration maps, encounter questions, feedback, rewards, and independent realm progress are handled through reusable game components and mechanics.
- Professor-created activities are optional and separate from independent Adventure Mode progression.

## Current authored Adventure Mode coverage

| Subject | Playable scenarios | Topics represented |
|---|---:|---|
| CP1 | 4 | Variables/sequential execution, conditionals, loops, arrays |
| DS | 1 | Linked lists |
| DBM | 1 | SQL DDL/DML fundamentals |
| **Total** | **6** | **6 of 15 canonical topics** |

The remaining canonical topics can still be selected and saved, but do not have dedicated playable scenarios yet. The application must not recommend an unrelated realm to fill those gaps.

The three reusable mechanics are:
- `path_selection`
- `loop_maze`
- `sequence_pipeline`

Difficulty self-assessment currently filters and labels matching realms. It does **not** yet load separately authored Confident / Need Practice / Difficult challenge sets.

## Supabase migration caution

The source includes migrations 01–13. The current live database migration state was not included with this source ZIP, so this package does not authorize blindly running any migration.

- Migration 10 creates student topic-difficulty storage.
- Migration 12 changes access for the predefined core subjects and optional professor activities, and replaces the grading RPC to remove enrollment dependence.
- Migration 13 creates independent Adventure Mode progress storage and its RLS policies.

Before running migrations 10, 12, or 13, inspect the live database migration history, tables, policies, and function definitions. Apply only migrations that are confirmed missing, in order, after backing up the database. Do not delete enrollment tables or existing records as part of this release.

## Verification status

- Authored game-content validator: **PASS** — 6 scenarios, 14 stages, 42 answer options, 0 content/map validation issues.
- All 14 authored exploration maps have a reachable route from spawn to gate.
- All 42 answer options were checked against their registered mechanic evaluator; no mismatches found.
- Full application TypeScript typecheck and Next.js production build still require a clean dependency installation on the development PC. The packaging environment's `npm ci` timed out, so a full application build is not claimed here.

See `SMARTLEARN_V6_RELEASE_AUDIT.md` for scope, remaining work, and the final manual verification checklist.

## Multi-Stage Gameplay Update
See `SMARTLEARN_V6_MULTISTAGE_GAMEPLAY_UPDATE.md` for the 345-stage target, shared-engine architecture, validation commands, and current authored-question limitation.
