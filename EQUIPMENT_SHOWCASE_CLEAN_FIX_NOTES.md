# Equipment Showcase Clean Fix

Base: `SMARTLEARN_QUIZ_ACTIVITY_SEPARATION_FIX - Copy` (uploaded working source)

## What changed
- Rebuilt the Equipment Showcase modal as a fixed-height flex column with a single dedicated scroll region. Header, category tabs, and footer stay in place; reward cards scroll only inside the center panel.
- Replaced generic reward icons with the supplied pixel-art badge, relic, and level-reward artwork.
- Corrected the medal mapping: 100 points = bronze, 500 = silver, 1,000 = gold.
- Added CP1, DS, and DBM Conqueror entries to the Relics selection. Each unlocks only after all 15 realms for its subject are completed.
- Grand Champion remains a separate reward and unlocks after all 45 Adventure realms are completed.
- Added the actual equipped reward artwork beside the student's level in the compact Showcase button.
- Normalized reward-card layout, image frames, text wrapping, and action-button sizing.
- No SQL migration is required. Existing profile fields and `updateStudentEquippedReward` persistence are retained.

## Files changed
- `src/components/dashboard/PixelHUD.tsx`
- `public/images/rewards/*` (new reward artwork assets)

## Validation
- PixelHUD.tsx passed TypeScript/TSX transpile syntax validation.
- Full Next.js build was not run in this environment because the project dependencies and local Supabase environment are not installed/configured here.
