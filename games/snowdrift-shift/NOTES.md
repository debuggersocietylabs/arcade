# Snowdrift Shift

**Type:** 3D · **Status:** playable · **Created:** 2026-11-29 · Spec: `progress/ideas/2026-11-29-snowdrift-shift.md`

## Concept
Snow keeps landing on a village road. Drive a plough and push drifts off the edges. Drifts that touch merge (mass adds up): bigger drifts score more per unit but slow the plough, so you choose between quick small shoves and gathering a giant. Snow on road >= LIMIT (60) ends the run.

## Current state
- Complete loop: start screen, endless ramp (snowfall rate and gust bursts), game over, restart, persisted best.
- Keyboard (arrows/WASD tank steering) and touch (hold a finger: plough drives to that ground point). Landscape and portrait camera layouts.
- Procedural art only, WebAudio sfx and engine hum (M mutes). No assets.

## Next steps
1. Salt-spreader power-up, ice patches that skid the plough, daily seed.
2. Ambient music, more vehicles, score pop-ups in world space.

## Design / technical notes
- Rules in `logic.ts`: circle piles, plough = body circle + 3 blade circles, push-out collisions, merge when overlapping, clear when pile centre leaves the road rectangle. Tuning constants at the top (`LIMIT`, `snowfallRate`, `MAX_SPEED`).
- Tests include a scripted bot surviving 60 s on 8 seeds and an idle run that must lose in 50-150 s.
- Fog mode must be linear (3) for the look; `?seed=N` seeds snowfall.

## Known issues
- Touch input only tested via scripted pointer logic (no real device).
