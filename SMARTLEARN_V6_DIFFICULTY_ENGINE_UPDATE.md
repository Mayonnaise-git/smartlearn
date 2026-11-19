# SmartLearn V6 Difficulty Engine Update

## Implemented in this package

- Replaced the six-scenario-only catalogue with 45 topic/difficulty configurations: 15 canonical topics × 3 tiers.
- CP1, Data Structures & Algorithms, and Database Management Systems each have five topics and three authored learning checks per topic.
- Student self-assessment maps to game challenge as follows:
  - `struggling` / Difficult → `easy` guided gameplay.
  - `moderate` / Need Practice → `intermediate` gameplay.
  - `confident` / Confident → `advanced` mastery gameplay.
- Each variant has a unique scenario ID (`<topicId>__<tier>`), question content, answer options, relic identity, and generated map configuration.
- The existing shared `path_selection` mechanic is reused. No per-topic or per-difficulty game engine was added.
- Map layouts vary by topic and tier. The content validator checks map bounds and spawn-to-gate reachability.
- Progress remains separated because each tier has its own scenario ID and the existing persistence key additionally includes the student's self-assessment rating.
- No Supabase migration was added or run. Existing rows are left untouched.

## Validation performed

Command:

```bash
node scripts/validate-game-content.cjs
```

Result:

- Scenarios: 45
- Stages: 45
- Answer options evaluated: 135
- Coverage: CP1=15, DS=15, DBM=15
- Validation issues: 0

## Not yet verified in this environment

The dependency installation did not finish in the packaging environment, so a full TypeScript check and Next.js production build could not be run here. Run the checks on the Windows project folder after extracting this update:

```cmd
npx.cmd tsc --noEmit
npm.cmd run validate:game-content
npm.cmd run build
```

Do not run Migration 12 or Migration 13 as part of this update. No database schema change is required for these scenario IDs; the existing `student_realm_progress` table stores the IDs as text.

## Gameplay note

Each realm currently contains one authored encounter/stage. The 45 variants have different learning questions and generated map layouts, but additional multi-stage narrative content can be expanded later without changing the reusable engine architecture.
