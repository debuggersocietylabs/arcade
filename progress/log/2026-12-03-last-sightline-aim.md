# 2026-12-03 · Last Sightline scope response repair

**Type:** fix · **Games touched:** last-sightline

## What was done
- Fresh isolated checkout of main with sibling assets; installed dependencies/Chromium, ran status, reviewed conventions/backlog/notes and recent merged PRs. No open PRs to recover.
- Played the rooftop prototype in Chromium with real mouse movement, scope toggle/hold and firing; inspected scoped screenshots. Extra missions/Free Play/purchases remain hidden per prototype direction; preserved their existing rules and save format.
- Measured the 100-pixel scoped sight change at 0.03822 rad versus 0.10424 rad unscoped (36.7%), with zero delayed yaw. Two browser regressions failed first on unchanged main: reduced response and event-batching-dependent endpoints.
- Replaced zoom-dependent per-event picking rays/setTarget with pure direct angular input calibrated to the normal view. Preserve cursor-direction scope entry and centred crosshairs; account for aspect ratio, retain pitch limits and disable camera inertia.
- Measured the repaired 100-pixel response at 0.09736 rad (93.4% of the unscoped ray change), with no trailing yaw. Coarse/fine event endpoints now match.
- Seven new unit cases and three focused browser scenarios passed, including current-crosshair shots after panning, recoil gain, keyboard input, restart and saved rewards. No shared APIs, assets or saves changed; no assertions weakened.

## State left behind
- `npm run check` passed: typecheck, 272 unit tests, production build and all 42 browser tests (11.8 minutes, no retries). `git diff --check` passed. Merge, deployment and live hash/input verification pending; leave the scope backlog item unchecked until then.
- Recorded the earlier intermittent pursuit-test miss from Pages run 47011209561 without changing its assertions or claiming it reproduces on unchanged main.

## Suggested next session
- Fixing: animated loading feedback, then animation/weapon-grip quality and pursuit-test timing investigation. Additions remain gated on single-scene visual quality.
