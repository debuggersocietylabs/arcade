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
- `npm run check` passed: typecheck, 272 unit tests, production build and all 42 browser tests (11.8 minutes, no retries). `git diff --check` passed. Auto-merge run [47019352830](https://github.com/debuggersocietylabs/arcade/actions/runs/47019352830) passed and merged `d2dee90b0123133a400704267fd97437e7d05340`; `npm run wait-merge` exited 0 after its initial nine-minute wait window expired. Branch `claude/fix-last-sightline-aim-2026-12-03` was automatically deleted.
- [Pages run 47020823041](https://github.com/debuggersocietylabs/arcade/actions/runs/47020823041) succeeded; its 42 browser tests all passed without retries (6.9 minutes). Branch CI needed one retry of the unchanged Harbor City shotgun-fire timing assertion, already recorded in the Harbor City backlog; all Last Sightline cases passed first try.
- [Live game](https://debuggersocietylabs.github.io/arcade/games/last-sightline/) script `../../assets/games/last-sightline-Bx7q-gyg.js` matched the tested production build. Verified 0.93397 angular response, zero trailing yaw, a real mouse/Space hit after panning, one fallen suspect, restart and 10 credits preserved across reload, with no runtime errors. Inspected live scoped and shot screenshots.
- Corrected the standalone live harness to wait for new render frames after restart before reading projected actors; its first attempt queried stale visibility data. No game code or test assertion was changed for this timing correction.
- Closed the scoped-response backlog item only after live verification. This final release-record update changes documentation only; executable code remains identical to the tested/deployed release.
- Recorded the earlier intermittent pursuit-test miss from Pages run 47011209561 without changing its assertions or claiming it reproduces on unchanged main.

## Suggested next session
- Fixing: animated loading feedback, then animation/weapon-grip quality and pursuit-test timing investigation. Additions remain gated on single-scene visual quality.
