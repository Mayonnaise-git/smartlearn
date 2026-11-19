# SmartLearn V6 Multi-Stage Gameplay Update

## Encounter sequence targets
- Difficult (guided gameplay): 5 encounters per topic
- Need Practice (intermediate gameplay): 8 encounters per topic
- Confident (advanced gameplay): 10 encounters per topic
- 15 canonical topics × 23 encounters = 345 total encounter stages
- 45 topic/difficulty scenario configurations remain backed by the shared game engine.

## Architecture
SmartLearn uses one reusable game engine and a shared path-selection mechanic for these generated stages. Scenario data supplies the topic, difficulty, learning objective, question content, options, feedback, and progression. Exploration maps are generated from topic, tier, and stage identity, so each encounter has its own map configuration. The existing stage state machine advances through the encounter sequence and only completes the realm after its final stage.

## Important content limitation
This update expands runtime progression to 345 encounter stages, with unique stage IDs, stage numbers, map configurations, answer-option IDs, and per-stage progression. The current authored `CONTENT` catalogue still provides one primary question per topic per tier (three question archetypes per topic). Those question archetypes are reused across that tier's encounter sequence. Therefore, 345 is the validated encounter-stage count, **not 345 independently authored question prompts**. Before a formal panel demonstration, each repeated encounter should be given its own question/task variation and corresponding answer/explanation. Do not claim 345 unique authored questions.

## Validation
Run:
```bash
npm.cmd ci
npm.cmd run validate:game-content
npx.cmd tsc --noEmit
npm.cmd run build
```
The content validator checks scenario coverage, required encounter counts, map reachability/configuration, unique stage/option IDs, and mechanic answer evaluation.

No Supabase migration is included or required for this gameplay-content change. Do not run migrations 11–13 as part of installing this ZIP.
