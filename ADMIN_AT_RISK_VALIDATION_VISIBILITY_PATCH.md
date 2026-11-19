# Admin Learning Support – Validation Record Visibility Patch

## Change
- Graded submissions attached to clearly titled `TEST`, `TESTING`, `DEMO`, or `SAMPLE` quests remain excluded from academic averages and Learning Support classifications.
- These records are now collected separately per student and displayed in an `Excluded test/demo records · audit only` section on the Admin Learning Support page.
- The audit-only section shows the activity title, subject code, saved score, maximum score, and normalized percentage.
- The section explicitly states that these records do not affect the student's average or risk status.

## Why
This preserves the academic-risk safeguards while making saved validation records visible to administrators. For example, Jubon's 100/100 and 40/100 test submissions should appear as audit-only records if they are graded, belong to an active CP1/DS/DBM subject, and are returned by the existing data service. They will not change his Learning Support classification.

## Scope
- Modified only `src/app/(dashboard)/admin/at-risk/page.tsx` plus this note.
- No database migration or data mutation.
- No changes to grading, submission, XP, guild, leaderboard, or Adventure Mode logic.

## Validation
- Source-level review completed.
- `npm run typecheck` could not complete because the dependency installation was incomplete in this environment (`TS2688` missing type definition packages for cookie, json5, node, prop-types, react, and react-dom). Run `npm ci`, then `npm run typecheck` and `npm run build` locally.
