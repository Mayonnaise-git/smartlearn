# SmartLearn V5 – consolidated source update

## Scope
This V5 update is intentionally focused on the first verified gap in the supplied source:
the professor quest-authoring page did not expose interactive lesson content, and
`createNewQuest()` did not persist `quest_type` or `interactive_data` to Supabase.

## Changes
- Professor quest creation now has an optional JSON editor for professor-authored
  concept summaries, key takeaways, multiple-choice knowledge checks, and optional
  code keyword checks.
- The editor validates the JSON shape before saving and displays validation/save errors.
- `createNewQuest()` now persists `quest_type` and `interactive_data`.
- Added `supabase/migrations/09_interactive_quest_content.sql`, an additive migration
  that adds a nullable JSONB column to `public.quests`.
- Added `supabase/migrations/10_student_topic_difficulties.sql` for the optional
  student topic self-assessment page. It creates a per-student preference table
  with row-level security so students can read and change only their own ratings.
- Existing student renderer already reads `interactive_data` and displays the lesson,
  quiz, hints, and keyword checks. Existing XP/grading workflow remains unchanged.

## Important limitations
- This is not a full game engine replacement. It extends the existing quest flow.
- Code checks are browser-side keyword checks; they do not compile or execute code.
- Quiz answer keys are present in data delivered to the browser in the current student
  renderer. Do not use this client-side implementation for high-stakes examinations.
- No AI functionality is added. Content remains professor-authored and rule-based.
- No production database was accessed or changed during preparation of this ZIP.
- The uploaded source did not include `.env.local`, `node_modules`, or `.git`.
- A full `npm run build` and live Supabase integration test have not been completed
  in this environment.

## Installation (do not skip verification)
1. Make a separate copy of the current working project.
2. Replace only:
   - `src/lib/data-service.ts`
   - `src/app/(dashboard)/professor/subjects/[id]/quests/new/page.tsx`
3. Review `supabase/migrations/09_interactive_quest_content.sql`.
4. Confirm the active Supabase project and verify `public.quests` and whether
   `public.student_topic_difficulties` already exist. Review both migration files.
5. Run migrations 09 and 10 only if their intended changes are not already present.
   Run them in Supabase SQL Editor in numeric order, once each, after confirming
   the project and current backup.
6. In the project terminal, run:
   - `npx tsc --noEmit`
   - `npm run build`
7. Test with a newly created, non-critical test quest only. Do not alter existing
   graded quests or submissions.
8. Confirm the new quest appears in the student portal and that concept content and
   quiz questions render. Test professor creation errors and normal non-interactive
   quests too.

## Rollback
The ZIP contains `backup/` copies of the two original source files. Restore those
files if the update causes a regression. The database migration is additive; dropping
the column is not recommended while any V5-created content exists.
