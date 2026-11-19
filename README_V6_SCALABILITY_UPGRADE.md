# SmartLearn V6 — Scalability Upgrade

This update upgrades Adventure Mode exploration maps to a data-driven shared renderer.

## What changed
- Added `src/lib/game-engine/exploration-maps.ts` containing ten distinct encounter map configurations.
- Updated `src/components/game/PlayableRPGRoom.tsx` so one renderer handles configurable map dimensions, spawn points, exit locations, and obstacle coordinates.
- Updated the student realm page to resolve the map by scenario ID and stage ID.
- Updated `SCALABILITY_VALIDATION.md` with the architecture, map inventory, extension instructions, and acceptance checklist.

## Preserved
- Existing scenario learning content and challenge mechanics.
- Existing `GameWorldCanvas` and simulation panels.
- Existing XP, rewards, relics, realm progress calculations, and Supabase progress adapter.
- Existing student, professor, and admin portal code.
- Existing Supabase migrations and security configuration.

No database migration is required for this map configuration change.

## Add another encounter map
Open `src/lib/game-engine/exploration-maps.ts` and add a map entry keyed as `scenarioId:stageId`. Configure `name`, `width`, `height`, `spawn`, `gate`, and `walls`. The shared renderer will render it automatically. Ensure the player can reach a tile adjacent to the gate.

## Local update steps
1. Keep your current V6 folder as a backup.
2. Extract this ZIP into a NEW folder, or copy the included files over the matching files in your V6 working folder.
3. Do not replace `.env.local`; keep your existing local environment file.
4. Open terminal in the project folder and run `npm.cmd install` if needed.
5. Run `npx.cmd tsc --noEmit`.
6. Run `npm.cmd run dev`.
7. Test all realms and confirm each encounter displays its own map.

## Validation status
The ten map configurations were checked for a walkable path from their spawn tile to a tile adjacent to the gate. A full TypeScript/build validation could not be completed in this packaging environment because the uploaded ZIP did not include dependencies and dependency installation did not complete. Run the commands above on the local V6 machine before replacing your working copy.

This is a concrete scalability improvement for configurable exploration maps, not a claim that SmartLearn is a universal no-code game builder. Existing learning challenge mechanic types remain the current supported set.
