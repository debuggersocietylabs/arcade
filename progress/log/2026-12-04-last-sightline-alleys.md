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
