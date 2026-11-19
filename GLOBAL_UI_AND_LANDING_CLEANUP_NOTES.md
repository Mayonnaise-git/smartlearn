SmartLearn Global Atmosphere + Landing Page Cleanup
==================================================

Changes in this patch:
- Kept the existing shared animated atmosphere (left-to-right and right-to-left clouds, slowly rotating sun) in the root layout.
- Made the shared world background and atmosphere visible through Student, Professor, and Admin/Dean portal shells instead of painting an opaque shell background over them.
- Made login and registration/auth screens use the same shared background/atmosphere.
- Updated the landing headline to: "Transform CITCS Education with Adventure, Quests, Guilds & Realtime Rewards".
- Removed the "Pilot CITCS Subjects" heading and pilot-scope subtitle while preserving the three existing subject cards and their existing Explore Subject links.
- Removed the "ISO/IEC 25010 Evaluated" badge.
- Removed the four feature cards: Reward Engine, Quest Progress Map, Realtime Leaderboards, and At-Risk Interventions.

Preservation:
- No gameplay, encounter, question bank, database, Supabase, authentication, or migration logic was intentionally changed.
- Existing landing subject cards, login/register form logic, dashboard layouts, and adventure content remain in place.

Validation:
- Source-level checks confirmed the removed landing copy/cards are absent and the new headline is present.
- npm install, typecheck, and production build have not been run in this environment. Run them locally before replacing your working project.
