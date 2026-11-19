# SmartLearn UI Atmosphere and Encounter Objective Update

This update makes two presentation-only changes:

1. Adds a lightweight decorative atmosphere layer over the existing world background: four slow clouds moving in alternating directions and a softly glowing rotating sun in the upper-right area.
2. Enlarges and centers the Encounter Objective in the shared Code Terminal component, using bold high-contrast light text and a highlighted amber label. Since all authored encounters use this shared component, the change applies across the 345 encounters without editing their question content.

The atmosphere layer is `aria-hidden`, has `pointer-events: none`, and is rendered behind the app content. Reduced-motion preferences disable the animations. Existing background artwork and gameplay logic are unchanged.

Validation performed:
- `validate-game-content.cjs`: PASS (45 scenarios, 345 stages)
- `validate-gameplay-rules.cjs`: PASS
- `validate-question-variety.cjs`: PASS
- `npm ci` did not finish within the available execution window, so `typecheck` and `build` could not be run in this environment. Run them locally after extracting the ZIP.
