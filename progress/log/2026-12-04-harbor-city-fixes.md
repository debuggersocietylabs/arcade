# 2026-12-04 · Recover and publish visible combat effects

**Type:** fix · **Game:** harbor-city

## Recovered work
- Resumed the unfinished isolated `claude/fix-visible-vehicle-effects-2026-12-03` checkout before selecting any duplicate work. Its parent is the latest main, 52eaea3; no new features or deployment configuration changes.
- Earlier real-input play and close-up screenshots found smoke/blast cores hidden inside car bodies and pooled metal sparks appearing at scale 201 after idle. Keep emissions above opaque roofs, reset spark size before reuse, and preserve the bounded rendering pools. The shared impact renderer is also consumed by Last Sightline; no mission/progression changes.
- Focused red/green regressions cover normal and taller vehicle bodies, idle and reused spark slots. The browser firing regression compares actual effect world centres with the fitted car roof and captures the burst before it fades.
- Recovered full `CI=1 npm run check` completed successfully: typecheck, 335 unit tests, production build and all 55 Chromium cases (17.4 minutes, no retries). Long mixed-action shopping/driving/combat/save flows and wanted/police/death regressions passed. Reinstalled locked dependencies and checked Chromium availability for recovery.

## Publication
- Merge, Pages and fresh live verification completed; backlog milestones were checked only after public proof.
- Earlier source 52eaea3 is already live; Pages 47205247233 passed on a fresh-runner retry (333 unit/55 browser tests, no per-test retries). The initial attempt's free-roam timing and unchanged Hue Hush failures remain known issues, not hidden or weakened assertions.

## Next work
- Harden the long free-roam replay under concurrent software rendering while retaining all purchase, inventory, ammo, health and save assertions. Continue animation transitions and foliage/collision detail from the game backlog.

## Public completion

Verified on the public deployment at `93cb901e5f3aad6dc4cdf13708df27c5683a113c`; Pages run 47248842459 succeeded. Full validation passed 335 unit tests and 55 Chromium cases. Live HTML module hashes matched the tested build, and native-input flows passed without runtime errors.

- harbor-city: https://debuggersocietylabs.github.io/arcade/assets/games/harbor-city-FbwZ5dKC.js
- last-sightline: https://debuggersocietylabs.github.io/arcade/assets/games/last-sightline-E_Ony_Ta.js

Live native inputs confirmed held sprint/aim release, visible smoke and one explosion above the rendered car roof, a wreck, dismounted police reducing driver health with a red screen-edge pulse, scoped-only Last Sightline fire and ground dust/scar decay. Visual screenshots confirmed the blast and absence of the former oversized spark streaks.

## Workflow recovery

The enabled branch checks were initially absent after the push. Opened ready PR #4 and explicitly dispatched the unchanged ci.yml on the tested branch; run 47240875706 passed all 335 unit/55 browser cases without retries. Delayed duplicate jobs then appeared: auto-merge 47241731979 ended cancelled and PR CI 47242018393 failed the V-toggle visibility wait, with an unchanged Hue Hush flake. The duplicate auto run also observed garage timing and an unchanged Snowdrift Shift startup assertion. Pages 47244291174 attempts 1 and 2 both hit the existing 15-minute verification limit with aim UI waits and unchanged Hue Hush failures; attempt 2 also observed the existing garage time budget. Serial-CI recovery 93cb901 limits browser execution to one worker while preserving all cases, assertions, retries, budgets and workflow gates. A fresh one-worker full check from the separate latest-main Last Sightline checkout passed all 335 unit/55 browser cases without retries (17.4 minutes). The retained duplicate trace shows a healthy on-foot player (100 HP, no wanted level) immediately before the two V inputs, while the reticle remains data-aim=false after the second input; it does not support blaming death or police damage. Frame/UI synchronization remains to be reproduced in isolation. Preserve these results as known issues. Merged the exact validated head through the normal GitHub PR API with an expected-head guard; no protection or workflow configuration was changed. Pages verifies the merged release again. Allow event propagation and inspect existing runs before dispatching duplicates; dispatch the existing deploy.yml only if publication genuinely does not start. Never leave only an open PR, bypass protection or edit workflows to obtain a pass.

The final serialized Pages run 47248842459 passed all 335 unit and 55 browser cases without retries (11.4-minute browser stage, 12-minute verification job), then built and deployed successfully. GitHub status API 500/503 failures and stale/inconsistent step fields were recovered by reconnecting the watcher; no duplicate release was dispatched. Public screenshots were inspected after the successful native-input replay. A dark/coarse low-quality cruiser fascia remains an explicit visual-audit item.
