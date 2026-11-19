# SmartLearn V6 — Gameplay Fairness and Realm Coverage Update

## Realm coverage
- The authored catalogue is generated from all 15 canonical topics.
- Each topic has three difficulty variants: Difficult (guided/easy), Need Practice (intermediate), and Confident (advanced).
- Encounter counts remain 5, 8, and 10 respectively: 23 encounters per topic and 345 total.
- Topic Selection now checks the generated scenario catalogue instead of a hardcoded four-topic CP1 allowlist.
- Adventure Mode counts and displays only the exact topic + selected difficulty variant.

## Fair gameplay rules
- Every run starts with 3 shields/hearts.
- Each incorrect answer consumes one heart.
- On the third incorrect answer, the run ends immediately and the student can Retry or return to Realm Selection.
- Failed runs grant no XP, stars, or relic. They increment attempt history while preserving previous completed progress and rewards.
- A completed run earns 10 XP per correct encounter.
- XP is a personal-best total per topic/difficulty record. Replaying the same or a lower score grants 0 additional XP; improving the best score grants only the XP difference.
- Stars use consistent score bands: 1 star at 60–74%, 2 stars at 75–89%, and 3 stars at 90–100%.
- Relics unlock at 3 stars (90% or higher).
- Existing progress is retained; no database migration is required for these application-code changes.

## Verification
Run:
- `npm.cmd run validate:game-content`
- `npm.cmd run validate:gameplay-rules`
- `npx.cmd tsc --noEmit`
- `npm.cmd run build`

The content validator confirms scenario/map/stage/answer configuration. The gameplay-rules validator checks scoring, stars, failed runs, relics, and replay reward protection. TypeScript and production build must still be run in the user's installed project environment.
