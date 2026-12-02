# Plaza Rinse

**Type:** 3D · **Status:** playable · **Created:** 2026-12-02 · Spec: `progress/ideas/2026-12-02-plaza-rinse.md`

## Concept
Pressure-wash a snowy plaza until the lamps come on at dusk (100 s). Commuters leave muddy footprints and slush falls from
roofs; keep >50% of the ground clean, manage the water tank, and never spray a passer-by (3 soakings = fired).

## Current state
- Complete loop: start, play, win (lamps lit), lose (mess or complaints), restart, persisted best, WebAudio, keyboard + mouse + touch.
- Logic: `logic.ts` (grime grid, tank, walkers, balance tests with a bot). Rendering: `game.ts` (grime DynamicTexture overlay, pooled animated pedestrians).

## Next steps (highest value first)
1. Ice patches (wet cells freeze), salt-spreader power-up, delivery van that tracks lots of slush.
2. Daily seed, ambient carols, soaked pedestrians reacting (angry animation).
3. Phone: bigger touch offset option; operator hose visual.

## Design / technical notes
- Overlay: one texel per 0.25 m cell, bilinear filtered; repainted every 3rd frame.
- `fit()` must instantiate with identity node names so `retarget()` can find the bones.
- Portrait cameras pan with the nozzle; landscape uses a fixed view.

## Known issues
- Pedestrians are not visibly "muddy"; only their footprints tell.
- Software WebGL runs at a few fps; animations look stiff in headless screenshots.
