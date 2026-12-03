# 2026-12-03 · Combat feedback, controls and world alignment

**Type:** fix / requested vehicle damage milestone · **Games touched:** harbor-city, last-sightline

## What was done
- Played both starting scenes with native mouse/keyboard before choosing changes; captured low/high Harbor City placement audits.
- Reproduced offset police geometry, overwritten tower normalization, missing decorative colliders and render pools smaller than simulated police. Both officer and cruiser render pools now grow to cover every physical entity, including wrecks awaiting tow-away. Kept the existing correct left-handed triangle winding; did not flip facade triangles.
- Implemented hold-to-sprint and double-click-and-hold aiming; retained V/touch, camera-directed movement and default third-person sights.
- Added cruiser crew deployment and physical vehicle cover, a damage vignette, shootable vehicles with smoke/explosion/wreck state, exact fitted model bounds, convex tower/rotated street furniture footprints and trunk collisions.
- Added six CC0 Kenney masks through arcade-assets tooling/catalog/license validation. Published asset commit ebde049f5ba6430fc4189d5b64182e465162a1d4; Pages 47160032285 succeeded, all six public downloads matched SHA256. Reused existing licensed Poly Haven tree models, full geometry in normal quality and LODs for software rendering.
- Required scope for Last Sightline firing; added pooled dust/sparks/debris and fading surface scars to both games. The new low-frame-rate decay regression found capped particle time in Last Sightline; effects and shot recoil now use elapsed time.

## State left behind
- Complete local `CI=1 npm run check` passed: typecheck, 331 unit tests, build and all 55 Chromium tests (15.8 minutes, no retries). Earlier runs were stopped for an environment restart and the discovered cruiser-pool correction; the final frozen-source check exited 0. New browser coverage retains existing hit/score/save/cover assertions while intentionally updating superseded Shift/autorun/unscoped-fire behavior.
- Backlog milestones remain unchecked until public verification. Preserve saves and credits; new per-world vehicle damage is optional on old state.

## Suggested next session
- Review authored locomotion/weapon grips and exit blending; low-detail foliage remains sparse. Profile software rendering and add dedicated collision meshes for concave courtyards. Audit Last Sightline background tower source offsets separately from active rooftop routes.
