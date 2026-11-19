# SmartLearn V8 — Adventure Leaderboard Final Patch

## Scope
- Individual rankings continue to use `get_student_leaderboard`, backed only by Adventure XP stored in `student_realm_progress`.
- Guild standings use the **combined Adventure XP** of current guild members for the guild's subject (not average XP).
- Professor-posted quizzes, assignments, grading, submissions, and academic XP transactions are excluded.
- Subject filters remain CP1, DS, and DBM.
- Migration 16 creates/updates the guild leaderboard RPC and enables Supabase Realtime publication for `student_realm_progress`, `guilds`, and `guild_members` when those tables/publication exist.
- Existing Adventure mechanics and saved progress are untouched.

## Apply
Run only `supabase/migrations/16_adventure_guild_leaderboard_and_realtime.sql` in Supabase SQL Editor for this patch. It is additive and safe to re-run. Do not rerun migrations 13–15 just for this change.

## Validate
1. Run `npm run typecheck`.
2. Open Student > Leaderboard.
3. Confirm Individual Rankings reflect Adventure realm XP only.
4. Confirm Guild Standings display the sum of each current member's Adventure XP for that guild's subject.
5. Grade a professor-posted activity and verify neither ranking changes.
6. Complete a realm or change guild membership in another browser/account and verify the leaderboard refreshes.

## Important data note
Legacy scenario IDs without a CP1/DS/DBM prefix cannot be safely assigned to a subject, so they are excluded from subject-specific standings. The global individual leaderboard sums all saved Adventure progress records. Subject-specific filters use the scenario ID prefixes; legacy IDs without a CP1/DS/DBM prefix are excluded from those filtered views.
