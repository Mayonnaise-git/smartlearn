OVERALL GUILD UPDATE — Migration 21

1. Back up the project folder and database first.
2. Apply supabase/migrations/21_overall_guilds.sql in Supabase SQL Editor AFTER Migration 20.
3. If it aborts because duplicate memberships exist, do not remove rows blindly; inspect duplicates first.
4. Replace the project source with this ZIP's files (keep your existing .env.local).
5. Run npm install, npm exec -- tsc --noEmit, npm run build, then npm run dev.

This update makes guilds global across CP1, DS, and DBM. Existing guilds retain their IDs and names; their subject_id is set to NULL. Adventure progress is untouched.
