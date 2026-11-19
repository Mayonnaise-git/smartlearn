# SmartLearn V6 Gameplay Audit & Implementation Notes

## Audit result from uploaded source

The source currently contains 6 playable scenario definitions:
- CP1: conditionals, loops, sequential/variables, arrays
- DS: linked lists
- DBM: SQL basics

The canonical topic catalogue contains 15 topics (5 per subject), so 9 topics do not yet have dedicated Adventure Mode scenarios:
- CP1: Modular Functions & Scope
- DS: Pointers & Dynamic Memory; Stacks & Queues; Binary Search Trees & Traversals; Sorting & Big-O Complexity
- DBM: Relational Schema & Keys; 3NF Normalization & Anomalies; Multi-Table JOINs & Aggregations; Transactions, ACID & Indexing

The current engine has three registered reusable mechanics:
- `path_selection`
- `loop_maze`
- `sequence_pipeline`

The current `GameScenario` data model does not contain difficulty-specific stage content. The student-selected difficulty is currently displayed as a recommendation label; it does not select a distinct authored map/question set. The exploration map keys are currently scenario/stage keys, not difficulty-specific keys.

## Critical fixes included in this handoff

1. `normalizeBestScore` no longer infers a score or mastery from XP. XP can come from legacy reward sources and is not proof that a realm was completed.
2. Adventure Mode progress is now keyed by scenario AND self-selected difficulty:
   - `<scenarioId>::confident`
   - `<scenarioId>::moderate`
   - `<scenarioId>::struggling`
   This prevents a result from one difficulty from appearing as completion of another. Older scenario-only records remain in Supabase and are not deleted, but are not treated as completion of a difficulty-specific run.

## Required content architecture

Do not create 45 separate game engines or 45 bespoke renderers. Use the existing three mechanics as reusable engines. Author topic/difficulty scenario data that configures:
- learning objective and prerequisite knowledge
- difficulty-specific stage count and question set
- distinct map layout (spawn, gate, walls, landmarks)
- decision options and explanations
- scoring/reward thresholds

Suggested difficulty progression:
- Confident: transfer/mastery tasks, multi-step reasoning, fewer hints, more complex distractors.
- Need Practice: guided application, moderate complexity, feedback after each stage.
- Difficult: scaffolded foundational tasks, worked-example hints, smaller conceptual steps, then gradual removal of support.

A difficulty label alone is not an implementation. Each variant must have its own validated authored content and map. Progress must remain isolated by difficulty.

## 15-topic authoring matrix

### CP1 — Computer Programming 1
| Topic | Reusable mechanic | Confident | Need Practice | Difficult |
|---|---|---|---|---|
| Variables, Types & Expressions | sequence_pipeline | trace mixed expressions and type conversions | trace arithmetic and assignment | identify types, initialization, and simple expression results |
| Control Structures & Branching | path_selection | nested conditions and compound Boolean paths | if/else and relational branching | single conditions and true/false branch tracing |
| Iteration & Loops | loop_maze | nested loops, break/continue, cumulative state | for/while loops and loop bounds | count iterations and trace one loop variable |
| Modular Functions & Scope | sequence_pipeline + path_selection | parameter passing, return flow, scope interactions | function calls, parameters, return values | identify prototype, arguments, and local variables |
| Arrays & Memory Blocks | loop_maze + sequence_pipeline | multidimensional traversal and boundary analysis | indexing, traversal, updates | zero-based indexing and basic element access |

### DS — Data Structures & Algorithms
| Topic | Reusable mechanic | Confident | Need Practice | Difficult |
|---|---|---|---|---|
| Pointers & Dynamic Memory | path_selection + sequence_pipeline | pointer aliasing and ownership reasoning | dereference and pointer updates | address/value distinction and safe pointer basics |
| Linked List Architecture | path_selection + sequence_pipeline | insert/delete edge cases and reverse traversal | insertion, deletion, traversal | head/next relationships and basic traversal |
| Stacks & Queues | loop_maze + path_selection | mixed operation traces and overflow/underflow reasoning | push/pop and enqueue/dequeue sequences | LIFO/FIFO identification and single-step operations |
| Binary Search Trees & Traversals | path_selection + sequence_pipeline | insert/delete and traversal reconstruction | BST insertion and traversal orders | parent/child, root, and ordering rules |
| Sorting & Big-O Complexity | loop_maze + sequence_pipeline | compare algorithm traces and complexity | trace Bubble/Insertion/Quick/Merge concepts | compare simple growth rates and one-pass sorting |

### DBM — Database Management Systems
| Topic | Reusable mechanic | Confident | Need Practice | Difficult |
|---|---|---|---|---|
| Relational Schema & Keys | path_selection + sequence_pipeline | resolve key constraints and relationships | identify PK/FK and cardinality | identify entities, attributes, and primary keys |
| 3NF Normalization & Anomalies | path_selection | analyze dependencies and decompose relations | identify 1NF/2NF/3NF violations | recognize repeating groups and simple dependencies |
| SQL DDL & DML Fundamentals | path_selection + sequence_pipeline | multi-statement query reasoning | CREATE/INSERT/UPDATE/DELETE/SELECT | basic SELECT and simple table definitions |
| Multi-Table JOINs & Aggregations | path_selection + loop_maze | multi-join, grouping, HAVING, subquery reasoning | INNER/LEFT JOIN and GROUP BY | match related rows and identify join keys |
| Transactions, ACID & Indexing | sequence_pipeline + path_selection | isolation anomalies and index trade-offs | COMMIT/ROLLBACK and ACID scenarios | identify ACID properties and transaction boundaries |

## Important release blockers (not represented as completed)

- Difficulty-specific playable content is not yet authored for all 45 topic/difficulty combinations.
- Only the six scenario definitions listed above exist in the uploaded source.
- The current scenarios need actual difficulty-specific map and question variants before claiming the difficulty requirement is complete.
- Do not run Migration 12 as part of this gameplay update. Database migration changes require a separate schema/RLS audit.
- Do not run `npm audit fix --force`; dependency remediation can introduce breaking changes.
- A clean production build has NOT been re-run in this handoff environment after the progress patch. Run the verification commands below on the user's machine.

## Local verification

From the project folder:
1. `npx.cmd tsc --noEmit`
2. `npm.cmd run validate:game-content`
3. `npm.cmd run build`

If all pass, test a student account with a clean progress record:
- Start a realm at Difficult and complete only some stages.
- Confirm its score/stars reflect only that run.
- Change the same topic to Confident.
- Confirm it starts without inheriting Difficult completion.
- Complete Confident and confirm only its own record changes.
- Reload the page and confirm both records persist independently.

Do not wipe existing Supabase progress to perform this test.
