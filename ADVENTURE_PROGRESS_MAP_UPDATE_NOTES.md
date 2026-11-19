# Adventure Progress Map Update

## What changed
- Added a student-only page at `/student/progress-map`.
- Added a `Progress Map` item to the student sidebar only.
- Displays the 15 canonical Adventure Mode topics grouped by CP1, DS, and DBM.
- Reads the signed-in student's saved topic difficulty preferences and existing `student_realm_progress` records.
- Shows each topic as: Set topic difficulty, Available to play, Completed, or Scenario not authored yet.
- Displays saved best score, XP, stars, and relic status when a record exists for the student's selected difficulty tier.
- Available/completed realms link directly into the existing Adventure Mode runtime.
- Added a query-driven scenario launch to the existing realm page. It only starts a scenario if it belongs to the student's currently selected subject and saved difficulty; otherwise the existing realm selection remains unchanged.
- Professor-created quizzes, activities, and quests are not included.

## Database
No new migration was added. The page uses the existing `student_topic_difficulties` and `student_realm_progress` tables. The latter is introduced by the already-present migration `13_student_realm_progress.sql`. Verify that the migration has already been applied to the target Supabase project before deployment; do not re-run migrations blindly.

## Validation performed
- `node scripts/validate-game-content.cjs` — PASS (45 scenarios, 345 stages, 0 validation issues).
- `node scripts/validate-gameplay-rules.cjs` — PASS.
- `node scripts/validate-question-variety.cjs` — PASS (0 repeated encounters reported).
- `npm ci` did not finish within the available execution window, so `npm run typecheck` and `npm run build` could not be run here. Run both in the local project before deploying.
