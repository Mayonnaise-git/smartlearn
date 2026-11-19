SMARTLEARN GAMEPLAY SIMULATION PATCH

Files included:
- src/app/(dashboard)/student/realm/page.tsx
- src/components/game/GameWorldCanvas.tsx

What this patch changes:
1. Execute Decision now runs a visible step-by-step simulation before revealing the result.
2. Loop challenges use their authored iteration trace as the simulation sequence.
3. Conditional and sequence challenges show three consistent phases: evaluate, resolve, and apply outcome.
4. The canvas displays simulation progress and completed/current steps.
5. Existing scenario definitions, scoring rules, XP calculation, relics, and Supabase persistence are not intentionally changed.

INSTALL:
1. Make a backup copy of these two existing files first.
2. Extract this ZIP into the SmartLearn_V5_SCALABLE project root.
3. Allow Windows to overwrite the two matching files.
4. In the project terminal, run:
   npx.cmd tsc --noEmit
5. If no TypeScript errors appear, run:
   npm.cmd run dev
6. Test one realm from each mechanic, especially a loop challenge.
7. Confirm existing saved progress still appears in the realm hub.

If TypeScript reports an error, do not continue editing other files. Send the full error here.
