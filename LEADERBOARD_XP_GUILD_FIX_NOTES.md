# Leaderboard XP and Guild Visibility Fix

## Root causes found
1. Individual leaderboard SQL used the signed-in student's academic enrollments to decide which Adventure subjects were visible. Jubon was only enrolled in CP1 and INT1, so All Subjects counted only CP1 (510 XP), excluding DS (300 XP) and DBM (110 XP).
2. Guild leaderboard SQL depended entirely on `guild_members`. Older guilds can exist in `guilds` without the creator being present in `guild_members` if the creator-membership trigger/backfill from migration 08 was not active when created. The prior `HAVING member_count > 0` then hid those guilds.

## Fix
- Individual leaderboard now aggregates tagged Adventure progress across CP1 + DS + DBM without academic enrollment filtering. Subject filters still isolate one subject.
- Only student profiles with at least one tagged Adventure progress record are ranked. XP is read exclusively from `student_realm_progress`.
- Guild standings build the roster from the union of `guilds.created_by` and `guild_members`, so a guild creator is counted even if the historical membership row is missing.
- Guilds in CP1, DS, or DBM are listed even when XP is zero; XP remains the combined Adventure XP of the guild's current roster for that guild's subject.
- No saved XP, academic submission, XP transaction, Adventure gameplay, achievement, or relic data is modified.

## Apply to existing Supabase database
Run only `supabase/migrations/17_adventure_leaderboard_enrollment_free_and_guild_roster.sql` in Supabase SQL Editor. This is an additive `CREATE OR REPLACE FUNCTION` migration; it does not rewrite student data. Do not rerun migrations 14 or 16 manually.

## Expected Jubon All Subjects total from the supplied SQL records
- CP1: 510
- DS: 300
- DBM: 110
- Total: 920 Adventure XP
- Legacy scenario IDs (`arrays`, `conditionals`, `loops`, `sequential`): excluded.

## Validation status
Source-level logic and migration definitions updated. The existing database must still receive migration 17, then verify both RPCs in the logged-in student UI. Guild visibility is corrected at the RPC level by including `created_by` in the roster; guild membership management itself is unchanged.
