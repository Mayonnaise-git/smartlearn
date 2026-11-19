# SmartLearn V6 – Final Review Update

## Scope of this update
This update aligns the existing V6 project with the agreed student-centered, independent-learning direction while preserving the existing Professor and Admin portals.

## Changes made

### 1. Student dashboard: independent subjects
- Added the three predefined pilot subjects (CP1, Data Structures & Algorithms, and Database Management Systems) as a separate **Independent Learning Subjects** section.
- Each subject opens the topic-selection page directly.
- Students can browse the predefined subject topics without first joining a professor-created subject.
- Existing professor-managed subject joining remains available as a separate optional area; it was not deleted.

### 2. Topic selection: explicit realm availability
- Topic selection can open with a subject preselected using the `?subject=CP1` query parameter (also DS and DBM).
- Added direct links from topics with existing matching RPG realms to the corresponding realm card:
  - `cp1_variables` → Sequential Citadel
  - `cp1_conditionals` → The Logic Gate
  - `cp1_loops` → The Looping Labyrinth
  - `cp1_arrays` → The Array Archive
- Topics without a configured playable realm are explicitly labeled as not yet having a dedicated RPG realm. No new realm content was fabricated.
- Added stable anchor IDs to realm cards for the topic-to-realm links.

### 3. Admin: removed academic at-risk inference
- The old at-risk queue inferred academic risk from professor-graded scores. That inference does not fit the independent/voluntary learning model and could be misleading.
- `fetchAtRiskQueue()` now returns an empty list instead of deriving academic-risk flags from graded submissions.
- Replaced the old at-risk surveillance page with a Learning Support Overview explaining the distinction between voluntary platform activity and official academic standing.
- Updated Admin dashboard and sidebar wording accordingly.
- No official academic-risk or dropout prediction is calculated by this update.

### 4. Preserved
- Existing Professor Portal and optional professor-managed activities.
- Existing Admin user management and platform analytics.
- Existing four RPG realms, mechanics, rewards, realm progress persistence, Supabase integration, authentication, and database migrations.
- No database migration is required for these code changes.

## Important limitations / next verification
- Only four of the canonical topics currently have corresponding playable RPG realms. Other topics are listed honestly as not yet having a dedicated realm.
- Topic-to-realm links navigate to the correct realm card; they do not automatically launch the game.
- This environment could not complete `npm ci` (dependency installation timed out), so a full local TypeScript check and Next.js production build were not available here. The six changed TypeScript/TSX files passed TypeScript transpilation syntax checks, but this is not a substitute for a full typecheck/build.
- After extracting this ZIP on the development PC, run:
  1. `npm.cmd ci`
  2. `npx.cmd tsc --noEmit`
  3. `npm.cmd run build`
  4. `npm.cmd run dev`
- Test login, all three independent subject links, topic preference save/load, the four topic-to-realm links, existing realm gameplay and Supabase progress, professor optional activities, Admin user management, and Admin analytics.

## Security
- `.env.local` is intentionally not included. Keep the local environment file private and do not upload Supabase credentials.


## Enrollment-free core subject workflow (V6 review update)

- Student dashboard always displays the three predefined core subjects from `PILOT_SUBJECTS`; the Join Subject modal and professor-subject enrollment panel have been removed from the student dashboard.
- Student Quest Board and dashboard optional activity list now load published activities linked to CP1, DS, or DBM without filtering by student enrollment.
- Student sidebar subject links show the predefined core subject records rather than enrolled subjects.
- Professor dashboards and subject management now present the three core subjects as a fixed catalog. Professors create optional quests/activities under an existing core subject; subject creation and deletion are no longer offered in the normal UI.
- Existing enrollment tables and guild-related logic are retained for backward compatibility. They are not required for independent learning or optional core-subject activities.

### Required Supabase migration

Before testing optional professor-created activities, apply `supabase/migrations/12_enrollment_free_core_subjects.sql` in the Supabase SQL Editor after the existing migrations. It seeds/updates the three core subject records, allows students to read published core-subject activities without enrollment, allows professors to manage optional activities within those core subjects, and updates the protected grading RPC so voluntary submissions do not fail an enrollment check.

Do not run `npm audit fix --force` as part of this update. The local dependency audit reported vulnerabilities that need a separate, reviewed dependency upgrade plan.
