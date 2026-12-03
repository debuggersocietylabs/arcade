# 2026-12-03 · Harbor City loading feedback repair

**Type:** fix · **Games touched:** harbor-city

## What was done
- Fresh isolated checkout of main; reviewed notes/backlog and open PRs (none). Installed dependencies/Chromium and ran status.
- Played the current game using keyboard movement/run, vehicle entry/driving/braking and a single wanted increase. Captured baseline street and loading screens with no runtime errors. Delayed GLBs reproduced a static loading screen with zero animations.
- Replaced static feedback with HTML-first animated ring/activity bar and accurate stage messages; no fabricated percentage. Respect reduced motion and keep Arcade navigation available.
- Hold loading feedback until textures/scene are ready and a frame has rendered. Remove it on failure and dispose failed engine initialization.
- Added three browser regressions for delayed scripts/models/textures, keyboard and touch after loading, reduced motion, and model-failure cleanup. No game rules changed; no new rule unit tests needed.

## State left behind
- `npm run check` passed: typecheck, 265 unit tests, production build and all 39 browser tests (10.8 minutes, no retries). New browser tests cover delayed scripts/models/textures, first-frame readiness, failure cleanup and touch/reduced motion. `git diff --check` passed.
- Merge/deployment and live hash/input verification are still required before closing the backlog item.
- Existing wanted grace/search behavior retained; mixed-action and single-crime regressions remain part of the full suite.
- Remaining game requests stay in the game backlog. Last Sightline is untouched. No new assets or deployment workflow changes.

## Suggested next session
- Fixing: verify run/animation synchronization and police pathfinding. Adding: third-person aiming, then vehicle smoke/destruction.
