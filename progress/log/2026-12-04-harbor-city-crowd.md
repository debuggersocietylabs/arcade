# 2026-12-04 · Harbor City civilian reactions

**Type:** continue-game / additions · **Games touched:** harbor-city

## Assessment and selection
- Fresh isolated checkout of main 3c553e4, sibling asset library, locked npm install, Chromium, status, conventions/notes/backlog and recent PRs reviewed. No open PRs to recover. The preceding documentation-only Pages run 47250993767 hit the 15-minute verification limit; the gameplay release 93cb901 remains live. Preserve that baseline infrastructure failure.
- Played in Chromium with actual vehicle entry, acceleration, braking, exit, view drag and Space. A confirmed paving shot beside a visible civilian consumed ammunition, but the civilian continued walking normally. No runtime errors. Baseline screenshot captured.
- Select the unfinished NPC-reactions roadmap milestone: civilian flight from nearby violence, paired with authored running/blocked-idle gait. This is one bounded crowd-system addition, not new police/economy rules.
- Previous completed additions expanded the Harbor Training Yard. No world/map growth this session; the next completed Harbor City additions session must grow map or functional world content.

## Implementation
- Living bystanders hear player/police firearm reports within 32 m and flee for eight seconds. Nearby deaths alarm survivors within 18 m for ten seconds; vehicle blasts alarm within 45 m for twelve seconds. Failed/dry/cooldown shots and harmless melee do not trigger alarms. Repeated danger refreshes a bounded timer, with no invented crime heat or additional random draws.
- Choose an away-facing direction on the existing sidewalk ring, run at 4.6 m/s, and integrate expiration without snapping to a separate route. Check building/prop and oriented vehicle footprints; try the opposite sidewalk direction around a solid, wait when both paths are blocked or a moving vehicle is close.
- Rendering uses actual movement to select the existing licensed adult jog/walk/idle, calibrated to 2.9/1.6 m/s source gaits. Dead civilians retain their impact positions and clear their transient fear. Save schema v1, inventory, controls, stores, patrol response and health/restart are preserved.
- Reused existing MIT adult models/actions; verified both published action-pack URLs return 200 and catalog contains jog clips. No new asset files, licenses or shared APIs. Credits remain visible. Intro text explains the reaction.

## Validation
- Red/green rule tests: five behavior failures on unchanged code, then nine focused cases pass covering real shots, non-events, victim/survivor handling, expiration, deterministic bounds, blast/police propagation and blocked routes.
- Native desktop/touch scenarios pass: a real nearby paving shot, ammo/casualty checks, visible run displacement and changing calf pose, fear expiration, recovery and saved ammo after reload. An initial fixture checked rendered shot feedback before advancing a frame; retained the assertion and corrected the frame sequence. Failure trace/screenshots retained in the task workspace. Inspected the final running screenshot.
- Extended the existing long mixed driving/shopping/combat/restart flow with finite crowd position and bounded fear/gait assertions, retaining all existing ownership, inventory, health, save and input checks.
- Full `CI=1 npm run check` passed typecheck, all 344 unit tests, production build and all 57 browser cases (17.7 minutes, no retries), including the two-minute mixed-action session. Source remained unchanged throughout the full check; only session Markdown was prepared while it ran. Merge/publication and live verification are pending; keep milestones unchecked.

## Remaining work
- Sidewalk flight is not district navigation or personal-space avoidance. Crowd separation, smoother transitions/turns, larger-obstacle detours, civilian witness calls, phone/conversation activities and broader software-rendering performance remain open. Keep the full world/feature roadmap intact.

## CI recovery — pedestrian collision cost

Auto-merge 47259777661 stopped before browser tests: the unchanged 2,000-step weapon-pickup/respawn test exceeded its existing 5,000 ms limit; 343 other unit cases passed. Local isolated profiling measured 3,802 ms. Pedestrian collision checks were reconstructing each vehicle body per pedestrian and running full facade contact on distant buildings. Reuse body geometry for the crowd, skip crowd collision setup when none are alive, and use a conservative AABB broad phase before the existing exact prop/building checks. The same pickup test then measured 1,821 ms locally; test, step count and timeout are unchanged. A tenth rule regression checks world-level clearance and alternate routing at a thin prop and the actual parked-car footprint. A fresh complete check is required before pushing this recovery.

The required merge waiter returned exit 2 after nine minutes even though the authenticated GitHub run status already showed the unit failure. Follow authenticated CI status while recovering; the source branch remains unmerged. The helper visibility discrepancy is recorded in the global infrastructure backlog, without changing deployment scripts/workflows.

The first optimized full check passed 345 unit cases and 51 browser cases before the execution session was interrupted; it had no complete exit result and was not counted as a pass. Restarted the exact unchanged optimized source: `CI=1 npm run check` completed with exit 0, 345 unit tests and all 57 browser cases (17.5 minutes, no retries). All gameplay/geometry assertions and time budgets remain unchanged. The optimized recovery is now ready for normal branch CI and publication.


## Merge and deployment recovery

Optimized commit 803fefaefb49063f06031d67ca530d97d49a7e5e passed branch verification (47301070528), fast-forwarded main and deployed in Pages 47302993739 at 09:21:48 UTC. Pages attempt 1 timed out in the unchanged Echo Bat five-second traversability unit case; the failed-job retry passed 345 units and all 57 browser cases, with one existing rain/paint/save browser retry (56 first-try, one flaky). No tests were weakened. Public native gameplay/hash proof is still pending and will be recorded with the immediately following officer-impact release, which preserves this change.


## Live civilian reaction proof before the next release

Public 803fefa (Pages 47302993739) matched local module harbor-city-DAkBghFu.js. The initial ad hoc probe combined driving first and then selected civilian 20000 near a corner pole; its straight-line displacement assertion failed. A 100 ms trace confirmed six 0.46 m steps, with the last step reversing at x≈96.5: 2.76 m travelled, but only 1.84 m net displacement. Screenshot confirms real street furniture at that corner. This is the intended bounded solid-avoidance path, not lost simulation time; abrupt reversal remains an explicit navigation/turn-blending follow-up. Keep the failed probe and trace in the workspace.

Using the same fresh foot/shot setup as the repository regression (retaining its >2 m straight-line assertion) passed publicly: 2.76 m displacement in 0.6 simulation seconds, authored run/calf change, fear expiry to walking, ammunition saved through reload and no runtime errors. The live flight screenshot was inspected. The original combined probe was not represented as passing or used to weaken any test. Native driving was already exercised before its failure; the upcoming live officer-impact flow independently verifies driving on the final release.

## Public completion

Deployed `45a41378e6e089ad37838532b40a22744f3e68b0` through Pages run 47316749414 (successful). Full local and release validation passed 360 unit and 61 browser tests; live module `harbor-city-irtDjED_.js` matched the tested build. A real nearby shot verified flight with authored gait, 2.76 m of travel in 0.6 seconds, recovery, saved ammunition and no runtime errors.

The new live flight screenshot was inspected. Map/world content growth is due in the next additions session. This completion update changes only Markdown; executable game code and the verified browser bundle are unchanged.
