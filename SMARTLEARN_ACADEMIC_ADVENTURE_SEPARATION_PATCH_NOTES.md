# SmartLearn Academic / Adventure Separation Patch

This patch is based on `SMARTLEARN_FINAL_SYSTEM_AUDIT_SOURCE.zip`.

## Changes
- Student dashboard now presents a dedicated **Academic Subjects** section separate from **Independent Learning Subjects** (CP1, DS, DBM).
- Academic enrollment uses the existing `fetchStudentEnrollments` and `enrollStudentInSubject` data-service functions. Adventure subject cards remain independent and do not require enrollment.
- Academic subject quests shown on the student dashboard are limited to subjects the student is enrolled in; the student Quest Board uses the same enrollment boundary.
- Professor quest creation now offers only optional Quiz and Activity types, describes voluntary participation/no deadline, and writes `xp_reward: 0` so optional academic work does not award Adventure XP.
- Admin At-Risk classification remains disabled. Optional participation/scores are not treated as official grades or risk indicators. A defensible risk workflow requires a separate verified academic-grade source and policy decision.

## Safety / scope
- No Adventure realm content, student realm progress, guilds, leaderboard logic, or existing records were changed.
- No SQL migration was added or executed.
- `supabase/migrations/20` remains a known reproducibility gap in the supplied migration archive; Migration 21 depends on the manually applied Migration 20 behavior. Do not reset or replay migrations against the live database.

## Validation
- TypeScript transpilation syntax checks passed for the three edited TSX files.
- Full `npm run typecheck` / `npm run build` could not be rerun in this workspace because `node_modules` is not included in the uploaded ZIP. Run those in the extracted project after replacing the files.
