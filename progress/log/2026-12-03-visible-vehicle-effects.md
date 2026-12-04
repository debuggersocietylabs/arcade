# 2026-12-03 · Keep vehicle effects outside the bodywork

**Type:** fix · **Games touched:** harbor-city

## What was done
- The core release and driver correction at 52eaea3 deployed successfully in Pages 47205247233 attempt 2. All 333 unit/55 browser tests passed there without per-test retries (8.1 minutes), and both live script hashes and native controls, destruction state, driver damage and scoped ground impacts were verified.
- A close-up render review caught a gap in the destruction checks: enabled fire/smoke could be largely hidden inside the opaque car body. An isolated rendered box reproduced this, and a focused unit test failed at a one-metre blast centre below the body roof.
- Raise emission cores above cars and taller vans, make the short blast readable, and retain fixed effect pools. Extend the real firing test to compare actual effect world centres against the rendered car roof and capture the explosion before it fades. No damage rules or save formats change.
- The close-up also identified the implausible gold streaks: inactive spark cards grew while hidden, then fire enabled them without resetting scale. A red regression measured scale 201 on the first metal impact after idle. Reset the pooled scale before rendering; cover first use and slot reuse in both games’ shared effect path.

## State left behind
- Focused emission-clearance regression passes. Full validation and corrected visual publication pending; game backlog completion remains pending until final public verification.
- Preserve the observed free-roam/Hue Hush CI timing issues as follow-up work; never delete or weaken tests to hide them.

## Suggested next session
- Continue animation/foot planting and low-detail foliage refinement, using the authoritative game backlog.
