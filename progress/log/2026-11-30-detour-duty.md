# 2026-11-30 · New game: Detour Duty (3D road-crew cone placement)

**Type:** daily-new-game · **Games touched:** detour-duty

## What was done
- Researched (sushiparty viral browser games, Discord indie trending chart, FRVR 2026 browser games guide); spec in `progress/ideas/2026-11-30-detour-duty.md`.
- Built pure logic with 14 unit tests (including an idle-player vs cone-bot balance test), Babylon 3D scene from library assets (vehicles, cones, lamps, worker + animations, sunset HDRI, PBR textures), WebAudio, keyboard + touch, e2e test.
- Found and fixed: scene.pick silently failing without the Ray side-effect import (switched to createPickingRay), unfair hole spawns under cars already past the cone row, facade kit model unusable as a building (replaced by textured boxes).
- Checked screenshots at 1280x720 and 390x844. Installed Playwright browser with `npx playwright install chromium`.

## State left behind
- Game status: playable. See games/detour-duty/NOTES.md for gaps.

## Suggested next session
- Detour Duty polish (rain/night, power-up), or Crane Catch / Lamp Lighter from the backlog.
