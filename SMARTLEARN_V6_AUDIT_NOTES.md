# SmartLearn V6 — Learning-Path Gating and Reusable Mechanics Update

## Learning-path workflow correction

Adventure Mode no longer lists every preconfigured scenario immediately.

- Student selects a subject in Adventure Mode.
- If no saved topic difficulty exists for that subject, the page shows a prompt linking to `/student/topics?subject=<CODE>`.
- Student must rate at least one topic and save before the subject has an active learning path.
- After preferences load from Supabase, only scenarios whose exact `topicId` has a saved difficulty rating are listed.
- Subject-card counts represent matching realms for rated topics, not all preconfigured scenarios.
- Existing scenario records, realm progress, XP, relics, and achievements are preserved.
- Saving with zero rated topics is blocked.
- Topic-to-realm links retain the subject code so they open the correct subject collection.

## Reusable mechanic registry

`src/lib/game-engine/mechanics/registry.ts` is the central registry for the three currently supported reusable mechanics:

1. `path_selection` — branching choices and decision paths.
2. `loop_maze` — iteration and repeated state changes.
3. `sequence_pipeline` — ordered instructions and variable/memory state changes.

`validate-content.ts` now checks that every stage uses a registered mechanic. New topic content should be authored as data-driven scenarios using these mechanics rather than implementing a one-off renderer per topic.

## Current scenario coverage

- CP1: 4 scenarios (conditionals, loops, sequential/variables, arrays).
- DS: 1 initial scenario (linked lists).
- DBM: 1 initial scenario (SQL fundamentals).

A subject may still have topics without matching playable content. Those topics remain selectable and their preferences can be saved, but SmartLearn must not recommend an unrelated realm.

## Remaining scalability work — not claimed complete

- Author and review scenarios for the remaining DS and DBM topics.
- Add genuine authored easy/medium/hard content variants. Current difficulty ratings personalize matching and labels; they do not yet swap to separately authored challenge sets.
- Expand automated tests for scenario/topic alignment, mechanic compatibility, answer correctness, and map reachability.
- Verify Supabase progress persistence against the live database and confirm migration state before applying any SQL.
- Run TypeScript and production build checks on the updated ZIP after extraction.

## Safety and data preservation

No Supabase migration is included as a required step for this UI/content update. Do not run migration 12 or 13 as part of this update without reviewing the live schema and migration history first.
