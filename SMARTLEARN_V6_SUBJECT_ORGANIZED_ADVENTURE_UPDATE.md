# SmartLearn V6 — Subject-Organized Adventure Mode Update

## Changes
- Adventure Mode now has subject tabs for CP1, DS, and DBM.
- Each subject tab filters the catalogue to scenarios whose `subjectCode` matches that subject.
- Subjects without configured scenarios display an explicit empty state rather than unrelated realms.
- The Adventure Mode page reads an optional `?subject=CP1|DS|DBM` query parameter so the saved learning path can open the correct subject collection.
- The topic selection page now displays a clear "Learning Path Saved" confirmation and a button to continue to the selected subject's Adventure Mode collection.
- Existing game scenario definitions, gameplay, progress persistence, XP, relics, Supabase schema, and enrollment records are unchanged.

## Current coverage
- CP1 currently has four configured playable realms: variables/sequential, conditionals, loops, and arrays.
- DS and DBM currently have no configured RPG scenarios in `GAME_SCENARIOS`; their subject tabs therefore show an honest "No playable realms yet" message.
- This update does not invent realms or claim that every topic/difficulty has its own playable variant.

## Difficulty handling
- Existing student topic difficulty ratings remain visible on matching realm cards.
- This update does not yet create separate game content variants for Confident, Need Practice, and Difficult. Those require authored/configured stage variants and objective-aligned validation, which should be implemented topic by topic using the reusable mechanics.

## Database
- No Supabase migration is required for this UI/catalogue change.
- No enrollment tables, rows, or policies are deleted or modified.
