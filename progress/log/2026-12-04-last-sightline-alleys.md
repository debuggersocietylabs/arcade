# Last Sightline · Adaptive escape alleys · 2026-12-04

**Type:** continue-game / additions · **Games touched:** last-sightline

## Assessment
Fresh isolated main checkout, sibling published asset library, conventions, game queue/notes, recent sessions/PRs, locked npm install, Chromium and status reviewed. Played the public rooftop with native mouse/Z/Space in Classic and Endless. Both suspects used predictable exits after cover; right skyline sparse, imported vehicles misplaced on the plaza. A separate native scoped shot at the unspawned origin confirmed an invisible waiting suspect could award a hit. New regression failed on unchanged code before the fix.

## Scope
One substantial addition within the single-scene quality gate: impact-triggered alternate exits after the original finite cover pause. Two continuously joined alley paths and original street plates grow functional world content. Reuse existing adult animations/assets and Harbor City placement helpers. Correct grounded/centred facades and fitted vehicles; preserve eleven-model budget and low-distance cutoff. Fix invisible actor eligibility. Defer hostage pairing, new levels, weapons and progression.

## Validation
Nine focused unit cases and three browser cases passed: continuous finite routes, cover and reset, footprint clearance, native ghost-shot rejection, actual impact/reroute/scoped hit/fall, restart/credits, actual world model bounds and car dimensions. Screenshot inspection confirms coherent traffic placement and broader skyline; low-quality visuals and rig transition/grip refinements remain open. No new assets. Full validation, merge and public proof pending.

The latest manual Harbor City police run-over correction is included as a separate focused commit in the same validated release to avoid concurrent deployment and checkout conflicts. Its implementation and evidence are recorded in its own game notes/log.

Full combined check completed with exit 0: 358 unit tests and 61 browser tests, 19.2 minutes, no retries. Before publication, the user requested a single Endless Play mode with one civilian / three escapes ending the run. Preserve this tested milestone locally and incorporate that change before publishing the final release.

## Completed publication

Release `45a41378e6e089ad37838532b40a22744f3e68b0` merged to main and deployed through successful Pages run 47316749414. The complete local suite passed 360 unit and 61 browser tests; public HTML module hashes matched the tested build. Live native scoped shots rejected the invisible waiting target, triggered an alternate alley after cover, and hit a moving suspect whose body settled in place. One-button Endless stopped on one civilian death and three escapes, retained the best after lower runs, and banked results only once. Restart cleared plans; saved credits and best survived reload, and actual model centres/vehicle dimensions matched the layout. No runtime errors. Module `last-sightline-MLubNvpI.js`.

Final focused public screenshots inspected. This completion update changes Markdown only.


## Final verification and budget repair result

Pages run 47316749414 deployed `45a41378e6e089ad37838532b40a22744f3e68b0` successfully. The complete remote gate passed 360 unit/61 browser tests without retries (16.4-minute browser gate); full local application checks passed 360/61 without retries (19.0 minutes). Earlier47311709552 attempts remain recorded as cancelled, not green. Only the verification job's allowance changed; all individual tests/limits, assertions and deploy steps remain unchanged.

Official public native flows passed with module hashes matching the tested build: officer run-over/visible stationary fall/wanted state, authored civilian flight (2.76m in0.6 s), recovery and saved ammunition; sniper active-alley hit/fall, rejection of invisible waiting targets, both one-civilian and three-escape endings, one-time banking, reset and saved best40/credits10 after reload. No runtime errors. Public screenshots inspected, including the officer body clear of the car and both game-over screens.

This final completion record changes Markdown only. The deployed runtime code and tested asset hashes remain unchanged; skip duplicate documentation-only CI while preserving the completed full gameplay gate. Broader navigation/turn blends, grips, software performance and future roadmap items remain open.
