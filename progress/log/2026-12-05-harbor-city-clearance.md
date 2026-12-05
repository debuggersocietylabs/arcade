# 2026-12-05 · Police cruiser and crew clearance

**Type:** fix · **Games touched:** harbor-city

## Assessment
Fresh isolated checkout of latest main c3c59d2, sibling asset library, locked npm install/Chromium/status, conventions/queues/notes/recent PRs read. No open PR to recover; no AGENTS.md found. Existing asset guide/catalog reviewed; no new assets required. Public main remains the verified 45a4137 runtime.

Played real Chromium keyboard entry/driving/braking/exit, drag, aim and Space, then inspected a stopped cruiser beside a parked vehicle. Officers emerged through the other vehicle, and the cruiser could overlap it and keep turning under its crew. Screenshot and position samples captured (42 overlapping officer samples in the first ad hoc setup). The focused baseline uses physically separate adjacent cars; both desktop and native touch entry/exit reproduced two crew exiting instead of using the one free door. Seven pure regressions also failed on baseline. Traces preserved outside the checkout.

## Fix
Model-sized oriented cruiser footprint for walls, convex bases, round props and civilian/traffic/police vehicles. Retain player-driver ramming. Stop steering a deployed, stationary cruiser. Validate the whole short door corridor, ignore only the linked cruiser, and wait/resume around new obstructions; do not shoot during exit. Ten new pure cases cover root causes, geometry and post-search cleanup. Keep existing adult rigs, animations, credits, controls, saves and shops.

## Validation and remaining work
Focused rules, legacy law/officers/run-over cases and typecheck pass. Existing vehicle-smoke/explosion and visible cruiser-crew/damage browser cases pass. Initial new browser fixture expected damage while the player was protected by cars and used a nonexistent touch selector; corrected by walking into sight and using the actual labelled aim button. No assertion, per-test limit or old test was weakened. The final desktop case passes with native parking, free-door emergence, no physical overlap, fixed heading while moving, visible damage response and saved ammunition. Touch and remaining targeted cases/full check/public release are pending.

Broad detour/path planning through crowded cars and harbor obstacles and authored seat/door transitions remain in the game queue. Preserve physical cover rather than forcing damage through it. No map growth or features in this fixing session; the next adding session's world-growth requirement remains unchanged.


All four final focused browser cases passed without retries (2.1 minutes): new desktop/touch clearance, prior officer run-over, and single-crime wanted persistence. Earlier vehicle smoke/explosion and the cruiser stress/damage case also passed. New desktop/touch screenshots inspected. The first six-case draft was interrupted after the fixture failures and was not counted as a passing run. Corrected fixtures retain all damage, geometry, health, input, reset and save assertions. A portrait job-banner/wanted-toast overlap was observed and queued at lower priority; broad low-quality performance remains open. Full final check now required.


## Aiming presentation regression found by the full gate

The initial full check passed 369 unit cases but failed the existing V-visibility assertion twice at aim.e2e.ts:47. The failed phase has no wanted heat or active police; none of the changed police paths are active. That full run was stopped after this confirmed failure and is not counted as green. Its failure traces are preserved separately.

Native keyboard and touch checks on unchanged public main reproduce a deterministic model/DOM mismatch with scene-frame delivery paused: logical aim=true, reticle data-aim=false (both cases failed). Input changed the model/camera immediately, while HUD presentation waited for the render loop. Fix the game’s feedback path directly: reuse the normal aim-view update from V, double-click pointer down/up and touch toggle handlers. Cover/shot rules and pure desktop-input logic are unchanged. Added two browser cases; kept every original aim, hit, pose, fall, save and input assertion and every existing test budget. This is a scoped Harbor City input defect, not a test-relaxation workaround. Full revalidation and live proof required.


The new no-render feedback cases and all three original aim/cover/touch-fire cases pass with zero retries (five cases, 2.7 minutes). The old V visibility assertion now passes unchanged. No game-rule or pure-input implementation changed for this UI repair; existing unit coverage is retained. Re-run the full suite for the final combined source (369 unit / 65 browser cases expected), keeping the original failed attempt and its traces distinct. Recent merged police/combat/visible-effect PRs reviewed; no open PR or labelled bug issue needs recovery. Shared asset main is still ebde049; untracked asset audits were preserved.


A final rule review identified a cleanup edge created by pausable exits: an officer could remain blocked indefinitely even after the search ended and the player moved away. A tenth focused rule failed (nine prior cases remained green), then passed after applying existing distant-officer cleanup before the exit-wait branch. Nearby exit behavior and fallen-body linger are unchanged. The early second full-check attempt was stopped for this verified correction (four browser cases had passed, one was interrupted); it was not counted as a completed pass. Restart the full final suite for the combined source: 370 units and 65 browser cases expected.


## Final local gate

The combined source passed `CI=1 npm run check`: typecheck, 370 unit tests, production build and all 65 Chromium cases (22.0 minutes), with no retries or failures. This includes the longer mixed-action free-roam flow and the unchanged aim, run-over, wanted, crew-damage and vehicle-explosion tests. `git diff --check` is clean. Local module is `harbor-city-BtoQGtb3.js`. Publish through the existing verified branch workflow, then require successful Pages deployment and native desktop/touch checks against that exact live module before checking off milestones.


## Merge gate

Existing auto-merge run 47466173949 succeeded: 370 unit tests and all 65 browser cases (18.2 minutes), no retries. The helper confirmed merge and branch deletion. Main source commit is `6f4e4698717850c6f6fce0aa0693727704a3cada`; Pages run 47468133221 started for the same SHA. Public proof remains pending.


## Public release — 2026-12-05

Merged source `6f4e4698717850c6f6fce0aa0693727704a3cada`. Pages run [47468133221](https://github.com/debuggersocietylabs/arcade/actions/runs/47468133221) succeeded, including all 370 unit / 65 browser cases (browser phase 14.5 minutes, no retries). The native public checks used `https://debuggersocietylabs.github.io/arcade/games/harbor-city/` with the release SHA query and asserted live module `harbor-city-BtoQGtb3.js` on each boot. All four passed without retries (1.9 minutes): paused-frame V/double-click/touch feedback, desktop parking/free-door emergence/no overlap/stable heading/visible gunfire damage/save reload, and native-touch entry/exit/aim. Inspected both retained screenshots. No runtime errors were recorded.

Only these two verified milestones are checked off. Crowded route planning, authored seat/door transitions, the portrait job/wanted-banner overlap, low-quality cruiser-front appearance and broader performance work remain open. No new assets, features, deployment changes or other-game edits were made.
