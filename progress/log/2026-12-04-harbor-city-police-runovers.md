# Harbor City · Police run-over correction · 2026-12-04

**Type:** fix · **Games touched:** harbor-city

User-reported regression reproduced: driven vehicles affected pedestrians but omitted both police officer lists. Added the same speed/physical-footprint gate to the existing officer damage path before officer movement. Death retains existing authored collapse, heat and one-time reward; nearby surviving civilians flee. Preserve health, stores, pursuit, saves and controls.

Four focused rules pass (forward/reverse, peaceful/pursuing officers, slow and adjacent misses, single rewards, stationary bodies and nearby civilian reactions). Native keyboard vehicle impact plus visible falling-state/hip-height and fixed-body assertions passes. Captured and inspected a screenshot; the car obscures part of the body, so automated pose/position assertions remain necessary. No new assets. Full combined validation and live deployment pending.

Full combined check completed with exit 0: 358 unit tests and 61 browser tests, 19.2 minutes, no retries. Before publication, the user requested a single Endless Play mode with one civilian / three escapes ending the run. Preserve this tested milestone locally and incorporate that change before publishing the final release.

## Completed publication

Release `45a41378e6e089ad37838532b40a22744f3e68b0` merged to main and deployed through successful Pages run 47316749414. The complete local suite passed 360 unit and 61 browser tests; public HTML module hashes matched the tested build. Live native vehicle acceleration ran over an officer, raised wanted heat, and left a fixed authored fallen body (hip 0.26 m). No runtime errors. Module `harbor-city-irtDjED_.js`.

Final focused public screenshots inspected. This completion update changes Markdown only.


## Final verification and budget repair result

Pages run 47316749414 deployed `45a41378e6e089ad37838532b40a22744f3e68b0` successfully. The complete remote gate passed 360 unit/61 browser tests without retries (16.4-minute browser gate); full local application checks passed 360/61 without retries (19.0 minutes). Earlier47311709552 attempts remain recorded as cancelled, not green. Only the verification job's allowance changed; all individual tests/limits, assertions and deploy steps remain unchanged.

Official public native flows passed with module hashes matching the tested build: officer run-over/visible stationary fall/wanted state, authored civilian flight (2.76m in0.6 s), recovery and saved ammunition; sniper active-alley hit/fall, rejection of invisible waiting targets, both one-civilian and three-escape endings, one-time banking, reset and saved best40/credits10 after reload. No runtime errors. Public screenshots inspected, including the officer body clear of the car and both game-over screens.

This final completion record changes Markdown only. The deployed runtime code and tested asset hashes remain unchanged; skip duplicate documentation-only CI while preserving the completed full gameplay gate. Broader navigation/turn blends, grips, software performance and future roadmap items remain open.
