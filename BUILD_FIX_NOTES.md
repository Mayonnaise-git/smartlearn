# SmartLearn V6 - Build Fix

## Root cause
Removed the root-level `check-stubs.d.ts` file.

That file declared an ambient module named `react` containing only a CSSProperties export:
`declare module 'react' { export type CSSProperties = ... }`

Because it was an ambient module declaration without importing/augmenting React, it shadowed the actual React type package and caused errors such as:
`Module '"react"' has no exported member 'useState'.`

The project already declares React 18 and @types/react 18 in package.json/package-lock.json, so the custom stub is unnecessary.

## Applied change
- Removed `check-stubs.d.ts`.
- No application source files, Supabase migrations, credentials, or database policies were changed.
- No SQL migration is required for this fix.

## Verify locally
From the project root, run:
1. `npm.cmd ci`
2. `npx.cmd tsc --noEmit`
3. `npm.cmd run build`

Do not run `npm audit fix --force` as part of this repair.
