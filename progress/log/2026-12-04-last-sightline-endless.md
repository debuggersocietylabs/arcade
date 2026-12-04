# Last Sightline · One-button Endless · 2026-12-04

**Type:** continue-game / user-requested change · **Games touched:** last-sightline (plus corrected Harbor City control instructions)

User requested this before publication of the independently tested police-impact/alley milestones. Preserve their two local commits; do not publish the obsolete finite menu as the final release.

One Play button starts Endless. First civilian death or third escape ends the game; bounded pool/arrival timing, authored falls, scoped firing, credits/profile v1 and persisted best key are retained. Add one-time settlement and stop processing escapes at the terminal threshold. HUD/result explain limits and cause. Earlier finite-menu browser assertions intentionally change to four-hit continuation and strict new failure boundaries; keep pure legacy mission rules tested and retain input/pose/reward/storage assertions. Two new pure regressions failed before implementation, then passed. Focused native-browser and final full validation/public release pending.

Final full check completed with exit 0: 360 unit tests and 61 browser cases, no retries. Inspected both game-over screenshots (civilian death retained Best 160; three escapes showed Score 25 / Best 25 / six credits). All pre-existing pose/input/cover/physics/save assertions remain. Ready for the user-authorized normal fast-forward push to main and the unchanged Pages verification gate.


## Pages verification budget recovery

Source a87ae0c is on main (normal authorized push; required wait helper confirmed). Pages 47311709552 attempt 1 passed typecheck and all 360 units, plus every newly added gameplay case, but the 15-minute job budget cancelled the browser stage after 42 original cases. The unchanged Hue Hush spotted/phase predicate timed out once and passed on retry. Deployment did not run; do not represent that attempt as green. Retrying the unchanged failed job before considering an infrastructure repair.

An ordered local SwiftShader viewport probe (3 s warmup /8 s samples, fixed aspect, repeated full-size baseline) measured Harbor City ~1.62–1.87 FPS at 640×360 internal, 2.12 at480×270 and1.87 at384×216; Last Sightline ~1.62 initially and2.62 on the repeated640×360 baseline, 1.62 at480×270 and2.50 at384×216. Warmup/order variance prevents a reliable pixel-cost conclusion; no resolution/quality change is justified from these short samples. Preserve the open software-performance work instead of sacrificing image quality to meet CI. JSON/log retained outside the checkout.


The unchanged second Pages attempt also exhausted the 15-minute allowance, after 45 browser checks passed; its entire unit gate and all new gameplay cases passed. This reproduces a job-budget infrastructure blocker, not a new rule failure. The user explicitly authorizes recovery of test/build/deployment blockers and expects live delivery. Extend only CI verification's whole-job timeout from15 to 30 minutes; all per-test timeouts, assertions, commands, dependencies and the deployment workflow remain identical. The repository's general no-workflow-edit convention yields to this authorized, necessary verification-budget repair. No checks are skipped.

Validation of the infrastructure edit: exact one-line diff; reverse substitution reproduces the original CI file byte-for-byte. Current application/build/test sources are identical to a87ae0c, whose full local check passed 360 units/61 browser cases without retries and whose native production-build delivery flow passed both games with no runtime errors. The next remote gate must run the entire suite to completion before publication.

## Completed publication

Release `45a41378e6e089ad37838532b40a22744f3e68b0` merged to main and deployed through successful Pages run 47316749414. The complete local suite passed 360 unit and 61 browser tests; public HTML module hashes matched the tested build. Live native scoped shots rejected the invisible waiting target, triggered an alternate alley after cover, and hit a moving suspect whose body settled in place. One-button Endless stopped on one civilian death and three escapes, retained the best after lower runs, and banked results only once. Restart cleared plans; saved credits and best survived reload, and actual model centres/vehicle dimensions matched the layout. No runtime errors. Module `last-sightline-MLubNvpI.js`.

Final focused public screenshots inspected. This completion update changes Markdown only.


## Final verification and budget repair result

Pages run 47316749414 deployed `45a41378e6e089ad37838532b40a22744f3e68b0` successfully. The complete remote gate passed 360 unit/61 browser tests without retries (16.4-minute browser gate); full local application checks passed 360/61 without retries (19.0 minutes). Earlier47311709552 attempts remain recorded as cancelled, not green. Only the verification job's allowance changed; all individual tests/limits, assertions and deploy steps remain unchanged.

Official public native flows passed with module hashes matching the tested build: officer run-over/visible stationary fall/wanted state, authored civilian flight (2.76m in0.6 s), recovery and saved ammunition; sniper active-alley hit/fall, rejection of invisible waiting targets, both one-civilian and three-escape endings, one-time banking, reset and saved best40/credits10 after reload. No runtime errors. Public screenshots inspected, including the officer body clear of the car and both game-over screens.

This final completion record changes Markdown only. The deployed runtime code and tested asset hashes remain unchanged; skip duplicate documentation-only CI while preserving the completed full gameplay gate. Broader navigation/turn blends, grips, software performance and future roadmap items remain open.
