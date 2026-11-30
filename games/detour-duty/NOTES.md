# Detour Duty

**Type:** 3D · **Status:** playable · **Created:** 2026-11-30 · **Spec:** progress/ideas/2026-11-30-detour-duty.md

## Concept
Five lanes of traffic drive toward the camera. Sinkholes open in random lanes (flashing warning, then deadly). The player never drives: tap a lane (or press 1-5) to drop a cone at a fixed row upstream. Cars that see a cone or wreck swerve into a free neighbouring lane (or queue if none). Cars do NOT avoid holes themselves. 3 strikes (crash or ambulance held up >3 s) end the run. Streak multiplier up to x5.

## Current state
- Complete loop: start screen, ramp (spawn rate, speed, up to 3 simultaneous holes), game over, restart, high score, WebAudio, keyboard + touch.
- Assets: ambulance/sedan/taxi/van/pickup vehicles, traffic cones, street lamps, construction worker (+ shared male animations), sunset HDRI, asphalt and sidewalk PBR textures, facade textures on box buildings (all from arcade-assets). Credits are in /arcade-assets/CREDITS.md.

## Next steps
1. Rain / night mode, tow-truck power-up (clears a wreck), daily seed, ambient music.
2. Wheel spin and brake lights; shadows.
3. Better buildings (library building sets); fix the phone HUD overlapping the back link.

## Design / technical notes
- Rules in `logic.ts`: fixed cone row (CONE_Z) and hazard zone; hazards only spawn in lanes with no car stuck between cone row and hole (fairness), cars prefer swerving to lanes without hazards. A balance test pits an idle player and a cone bot against the sim.
- `game.ts`: `fit()` scales any library model to a target length and stands it on y=0. Picking is done with `scene.createPickingRay` (needs `import '@babylonjs/core/Culling/ray'`). `?quality=low` (auto on software GL) drops normal maps/anisotropy.
- Under software WebGL the game runs at a few fps; game time is clamped (dt <= 0.05) so e2e tests use `command('crash')` instead of waiting.

## Known issues
- Cars are not animated (no wheel spin). Worker animation is wave/idle only.
