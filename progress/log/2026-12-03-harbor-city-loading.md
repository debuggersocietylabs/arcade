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
- Auto-merge run [47010182617](https://github.com/debuggersocietylabs/arcade/actions/runs/47010182617) passed and merged commit `73f038eab6a640628be2d1c9f406b2d9cbbcecc5`; `npm run wait-merge` exited 0. Branch: `claude/fix-harbor-city-loading-2026-12-03` (automatically deleted after merge).
- [Pages run 47011209561](https://github.com/debuggersocietylabs/arcade/actions/runs/47011209561) succeeded. Live script `../../assets/games/harbor-city-D2VIgw7_.js` matched the tested build. Live animated loading and keyboard vehicle entry/driving/braking/exit passed with zero runtime errors; screenshots inspected. [Live game](https://debuggersocietylabs.github.io/arcade/games/harbor-city/).
- Remote branch CI needed one retry for the weapon-switch/fire poll (ammo stayed six within five wall-clock seconds); the deployment gate needed one unrelated Last Sightline pursuit retry. Both suites ultimately succeeded. Local full suite passed without retries. Retained every assertion and recorded the Harbor City timing issue as an unchecked follow-up; no claim that it reproduces on unchanged main.
- Closed the loading backlog item only after successful live verification. This final release-record update changes documentation only; executable code is identical to the tested/deployed release.
- Existing wanted grace/search behavior retained; mixed-action and single-crime regressions remain part of the full suite.
- Remaining game requests stay in the game backlog. Last Sightline is untouched. No new assets or deployment workflow changes.

## Suggested next session
- Fixing: verify run/animation synchronization and police pathfinding. Adding: third-person aiming, then vehicle smoke/destruction.
