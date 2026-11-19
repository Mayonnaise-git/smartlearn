# SmartLearn V5 — Hybrid RPG + Reusable Mini-Game Engine

## Current implementation
- Optional, self-paced student Adventure Mode at `/student/realm`.
- One shared Adventure Mode page and completion/progress flow.
- Typed scenario configurations in `src/lib/game-engine/scenarios.ts`.
- Three reusable interaction mechanics:
  - `path_selection` for branching/conditional logic.
  - `loop_maze` for loop tracing and iteration.
  - `sequence_pipeline` for sequential execution, memory registers, and array operations.
- Four configured programming topics:
  - Conditionals — The Logic Gate.
  - Loops — The Looping Labyrinth.
  - Sequential execution / variables — The Sequential Citadel.
  - Arrays — The Array Archive.
- Each stage carries its own learning objective, narrative, code snippet, state, answer options, outcome feedback, and explanation.
- Student practice XP and realm progress are separate from official academic grades.

## Scalability demonstration
The Sequential Citadel and Array Archive both use `sequence_pipeline`. The renderer and interaction flow are reused; the topic-specific learning content and state values are supplied through configuration. This is a concrete example of adding a topic without creating a separate game implementation.

See `SCALABILITY_VALIDATION.md` for the comparison table, defense demonstration protocol, and honest limitations.

## Persistence
Adventure Mode progress is read from and written to Supabase table `student_realm_progress`. The adapter can also migrate legacy browser-local progress into Supabase after a successful cloud read. The page checks the authenticated Supabase user matches the active profile before saving and reads the row back to confirm persistence.

## Honest scope
This is configuration-driven reuse for the supported mechanics, not a universal no-code game builder. New topics that fit an existing mechanic can be authored as scenario data. A genuinely new interaction mechanic still requires a new renderer once. Scenario content is currently maintained in TypeScript; a dynamic authoring interface, production load testing, and a full AI recommendation engine are not claimed as completed.
