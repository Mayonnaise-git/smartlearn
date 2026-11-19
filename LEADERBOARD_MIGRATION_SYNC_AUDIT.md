# SmartLearn V8 Leaderboard Migration Sync Audit

## Changes in this source package

1. `supabase/migrations/14_adventure_leaderboards.sql` now defines both leaderboard RPCs using the current Adventure-only rules:
   - Individual ranking reads XP only from tagged CP1/DS/DBM `student_realm_progress` records.
   - Individual visibility is limited to students who share at least one enrolled CP1/DS/DBM subject with the signed-in student.
   - Guild ranking is the combined Adventure XP of current guild members for that guild's subject.
   - Academic submissions, professor-posted quest XP, `xp_transactions`, and the denormalized `guilds.xp` value are not used.
   - Both RPCs validate the signed-in student role and normalize subject filters.
   - Uses `CREATE OR REPLACE FUNCTION` so rerunning does not require dropping functions.
2. `src/app/(dashboard)/student/leaderboard/page.tsx` now shows only CP1, DS, and DBM in its subject filter, matching the RPC's supported subject codes.
3. Updated the Guild standings warning so it no longer refers to an outdated V7 migration.

## Existing migration sequence

- Migration 14 creates the Adventure-only individual and guild RPCs.
- Migration 15 publishes `student_realm_progress` for Supabase Realtime.
- Migration 16 reasserts the combined-XP guild RPC and publishes `guilds` and `guild_members` as well.

Migration 16 remains compatible with the corrected Migration 14. The live database was previously reported as having the corrected individual RPC, combined-XP guild RPC, and required Realtime publication entries. Do not rerun migrations just because this source file was synchronized; only apply a migration if the live database is missing the corresponding definition/publication.

## Validation performed

Passed:
- `node scripts/validate-game-content.cjs` — 45 scenarios, 345 stages, 0 issues.
- `node scripts/validate-gameplay-rules.cjs` — gameplay rules and replay/progress checks passed.
- `node scripts/validate-question-variety.cjs` — 0 repeated encounters across 45 scenarios.

Not completed:
- TypeScript check / Next.js build. `npm ci` did not complete within the available execution window, so dependencies were not installed in this audit environment.
- Live Supabase RPC and Realtime behavior cannot be re-verified from the source ZIP alone.

## Protected areas

No changes were made to Adventure encounter generation, scoring, shields, stars, relic unlock thresholds, achievement requirements, or saved student progress.
