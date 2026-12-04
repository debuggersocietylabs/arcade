# Harbor City · Police run-over correction · 2026-12-04

**Type:** fix · **Games touched:** harbor-city

User-reported regression reproduced: driven vehicles affected pedestrians but omitted both police officer lists. Added the same speed/physical-footprint gate to the existing officer damage path before officer movement. Death retains existing authored collapse, heat and one-time reward; nearby surviving civilians flee. Preserve health, stores, pursuit, saves and controls.

Four focused rules pass (forward/reverse, peaceful/pursuing officers, slow and adjacent misses, single rewards, stationary bodies and nearby civilian reactions). Native keyboard vehicle impact plus visible falling-state/hip-height and fixed-body assertions passes. Captured and inspected a screenshot; the car obscures part of the body, so automated pose/position assertions remain necessary. No new assets. Full combined validation and live deployment pending.

Full combined check completed with exit 0: 358 unit tests and 61 browser tests, 19.2 minutes, no retries. Before publication, the user requested a single Endless Play mode with one civilian / three escapes ending the run. Preserve this tested milestone locally and incorporate that change before publishing the final release.
