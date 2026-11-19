# SmartLearn V7 release work

## Implemented in this source update
- Added `fetchGuildLeaderboard()` client service using the dedicated `get_guild_leaderboard` RPC.
- Updated the student leaderboard copy to identify Adventure Mode XP rather than professor grading XP.
- Connected the Guild Standings tab to actual guild leaderboard rows and average Adventure XP.
- Added `supabase/migrations/14_adventure_leaderboards.sql`, an additive migration that reads `student_realm_progress` and current `guild_members`. It does not delete or rewrite student data.

## Important deployment order
1. Back up the Supabase project and inspect the current migration history.
2. Confirm migrations 12 and 13 are already applied and the live schema matches the supplied audit.
3. Review migration 14 in Supabase SQL Editor before running it.
4. Do not run migrations 12, 13, or 14 blindly or out of order.

## Known release blockers
- `difficulty-scenarios.ts` currently reuses one authored question for every encounter within a topic/difficulty tier. Unique stage IDs do not make the learning questions unique. This requires a genuine per-encounter question bank before claiming full content variety.
- Full `npm ci`, `typecheck`, and production build were not verified in this environment because dependency installation timed out. Run these locally after extracting the release ZIP.
- The migration is not applied to the live database by this source change.
