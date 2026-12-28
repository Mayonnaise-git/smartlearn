# SmartLearn Project Guidelines

## Asset & Deployment Hygiene (Vercel Hobby Storage)
- **Use WebP for large images (`≥ 150 KB`)**: After adding new backgrounds, cutscenes, or large sprites under `public/images/`, run `npm run optimize:images` (or `npm run optimize:images:dry` to preview) to convert literally-referenced PNGs to crisp WebP (`quality=85`) and update `src/` references automatically.
- **Avoid dead assets**: Remove superseded sprite sheets/frames from `public/images/` once replaced.
- **Batch Vercel deploys**: Do not run `vercel --prod` after every tiny tweak. Group related changes into one deploy so Deployment Storage stays well under the 10 GB Hobby limit.
