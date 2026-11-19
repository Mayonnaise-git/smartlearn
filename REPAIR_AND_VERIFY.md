# SmartLearn V6 — Source Repair Package

## What was corrected
- Root TypeScript configuration excludes legacy backup/copy/old snapshots stored under `src/`. The files are retained, but are not treated as active application source.
- React type packages are pinned to the exact React 18-compatible versions already resolved in this lockfile (`@types/react` 18.3.31 and `@types/react-dom` 18.3.7).
- No application data, Supabase schema, migrations, authentication, or student progress records were changed.
- No migration is required for this source/configuration repair.

## Clean dependency install (important)
The previous build reported that React has no exported `useState` member. `useState` is part of React 18; that error points to stale, mismatched, or damaged installed type packages. Replacing source files while retaining old `node_modules` can preserve the issue.

In Windows CMD, from the project root:

1. Stop the dev server with `Ctrl+C`.
2. Remove only installed dependencies and generated Next.js build cache:
   ```cmd
   rmdir /s /q node_modules
   rmdir /s /q .next
   ```
   If Windows says a folder does not exist, continue.
3. Install from the included lockfile:
   ```cmd
   npm.cmd ci
   ```
4. Run:
   ```cmd
   npm.cmd run typecheck
   npm.cmd run build
   ```

Do not delete `.env.local`, `src`, `public`, `supabase`, or migration files.
Do not run `APPLY_MIGRATION_12_FIRST.md`, migration 12, migration 13, or any SQL migration as part of this repair.

## Scalability status — honest scope
The supplied source contains a reusable registry for three mechanics: `path_selection`, `loop_maze`, and `sequence_pipeline`. It also contains scenario validation and authored map reachability validation, plus one initial DS scenario and one initial DBM scenario. Playable coverage is not complete across every canonical topic. Difficulty labels/preferences do not yet represent separately authored Confident / Need Practice / Difficult challenge variants. Do not claim those areas are complete until content is authored and tested.

## Verification limitation
The game-engine strict TypeScript check passed separately using the included minimal stubs. A full Next.js typecheck/build could not be completed in this packaging environment because dependency installation did not finish. The Windows clean-install commands above are required to verify the complete application.
