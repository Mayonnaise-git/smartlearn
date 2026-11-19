# SmartLearn V6 Gameplay Fairness Patch

## Applied changes
- Added a pure gameplay rule: each incorrect answer consumes one shield; the third incorrect answer ends the run.
- Added a synchronous encounter-resolution lock so rapid repeated clicks cannot submit the same encounter multiple times.
- Reset `stageCompleted` when advancing to the next encounter.
- Kept failed attempts separate from completion rewards; the existing progress helper preserves prior best score, stars, XP, and relics.
- Completion screen now says the result was saved only after Supabase write + read-back confirmation. If saving fails or there is no authenticated profile, it clearly says the result is not confirmed as saved.
- Added automated assertions for the three-mistake rule, score bands, XP amounts, replay protection, and failed-run preservation.

## Confirmed by source validation
- 45 scenario configurations (15 topics × 3 difficulty tiers).
- 345 total encounters: Difficult 75 (15 × 5), Need Practice 120 (15 × 8), Confident 150 (15 × 10).
- 1,035 answer options evaluated.
- All 15 topics have all three difficulty configurations.
- Content validator reports zero issues.
- Gameplay fairness validator passes.

## Not changed deliberately
- No Supabase migration was run or altered.
- No database tables, student records, auth users, XP, enrollment records, or progress rows were deleted.
- `student_realm_progress` is still required by the current Adventure Mode progress code. Do not drop it.
- Migration 12/13 must not be run blindly; verify the live schema and migration history first.

## Important remaining content-quality limitation
The current scenario generator reuses the same tier-specific question prompt for all encounters within a realm (the answer order changes, but the underlying prompt is repeated). The 5/8/10 encounter counts and maps validate, but this does not yet provide 5/8/10 distinct authored questions per realm. This needs a separate content-authoring pass before claiming every encounter is pedagogically unique.

## Verification status
- `npm run validate:gameplay-rules`: PASS
- `npm run validate:game-content`: PASS (45 scenarios, 345 stages, 1,035 answer options, 0 issues)
- `npx tsc --noEmit`: NOT VERIFIED in this environment. An attempted dependency installation timed out and left an incomplete `node_modules`, so TypeScript reported missing type definitions. Delete `node_modules`, run `npm ci` locally, then run `npx.cmd tsc --noEmit` and `npm.cmd run build`.
