# Long Exposure

**Type:** 3D · **Status:** playable · **Created:** 2026-12-01 · Spec: `progress/ideas/2026-12-01-long-exposure.md`

## Concept
Night-sky photography during the Geminids. Aim the camera, HOLD the shutter: every meteor whose head crosses the viewfinder while open lands on the plate (score = sum x combo multiplier). Passing headlights (warned ~1.6 s ahead) ruin an open plate; moving the camera smears catches (40%); max 7 s exposure. 8 plates, plates scoring >= 600 earn a bonus plate; night ends at dawn (150 s) or when film runs out.

## Current state
- Complete loop: start, ramp (meteor rate, fireballs, more frequent cars), game over (dawn / out of film), restart, persisted best.
- Keyboard (arrows/WASD + hold Space) and touch/mouse (drag the sky + hold the red button). Portrait uses a horizontal-fixed FOV.
- Assets: night HDRI, grass/dirt/asphalt textures, fir sapling, picnic table, male-adult-05 with retargeted idle, four vehicles.
- WebAudio sfx and crickets (M mutes). Streaks are thin emissive boxes on a sky dome.

## Next steps
1. Cloud banks that block part of the sky, tripod/ISO upgrades between nights, daily seed.
2. Seated pose for the stargazer, shooting stars reflected in a lake, moon phases.

## Notes
- Rules in `logic.ts`. `latched` forces a shutter release between plates (holding through a flash costs only one plate).
- HDRI is dimmed with `reflectionTexture.level` (0.42) so it reads as night.
