# 2026-12-03 · Harbor City: third-person aiming and training yard

**Type:** continue-game / additions · **Games touched:** harbor-city

## Assessment and selection
- Fresh isolated checkout of main (80779a2) with sibling asset library; npm ci/status/Chromium installed, notes/backlog/conventions and recent PRs reviewed; no open PRs to recover.
- Played the current game with actual mouse/Space, walking, vehicle entry/driving/braking; inspected a baseline screenshot and observed no runtime errors. Mouse drag only orbited the camera; there was no aiming stance.
- Highest-priority additions request: mouse/trackpad aiming with third-person crosshairs and Space firing.
- The previous additions log, 2026-12-02-1000-harbor-city.md, shipped carjacking with no realism/world growth and explicitly required both next time. This session adds a functional 24 × 26 m training yard on the quay. Map bounds/district count are unchanged; world content grows. The next additions session may focus on another feature; the following additions session must grow world/map content again at the latest.

## What was done
- Shoulder camera, mouse-hold/V/touch aiming, immediate view response, ordinary crosshairs and separate pure 3D camera/muzzle traces. Nearby cover and actual vehicle footprints block shots; vertical misses stay misses; manual aim does not snap onto other actors.
- Fixed fire taps being lost between frames by executing initial trigger input immediately while retaining hold/cooldown rules. Driving Space remains the handbrake; health/death guards, inventory and saves are preserved.
- New data-driven Harbor Training Yard: reserved warehouse/container footprint, three steel plates, low/high concrete barrier cover, back/side walls, textured sign/backstop, firing line, minimap marker and distance guidance. Legal plate hits consume rounds, enforce cooldown, ring/wobble and count session hits without crime heat.
- Corrected the held pistol kit (one assembled variant, no spare magazines/rounds), mirrored scale, world barrel direction and barrel-origin muzzle effects. Authored pistol upper-body hold/torso pitch is layered over walking legs; dedicated strafe/backward/long-gun poses remain open.
- Tested the optional male KayKit rifle retarget; it produced spread arms on the police player and was not enabled or loaded in the final build. Reused existing licensed assets/credits and verified published URLs; no asset-repository changes.
- Shared street/range barrier placements are merged before the source mesh is baked/instanced, avoiding repeated source mutation. Fixed an initial pistol-root filtering error caught by the component-visibility browser assertion; retained its failure trace and before/after screenshots in the task workspace.

## Validation and state left behind
- Fifteen new pure unit cases cover slab geometry, height, oriented vehicle cover, explicit misses, camera-vs-muzzle obstruction, real pedestrian/officer hits, range heat/ammo/cooldown, shotgun pellets, ground heights, invalid rays, driving guards and clear yard placement across twelve seeds.
- Three focused browser scenarios passed before full-suite validation. The extended desktop flow also shoots a moving adult pedestrian, checks wanted heat/fallen state, restarts and preserves ammunition across reload. Touch taps and driving handbrake guards are covered. No existing tests or assertions were removed/weakened.
- Brief instrumented software-WebGL comparison, same 1280 × 720 viewport/quality=low and five-second sample: baseline 4.4 FPS, 193 draws/frame, ~178 MB JS heap, 6.0 s ready; new 5.4 FPS, 189 draws/frame, ~183 MB JS heap, 5.2 s ready; no runtime errors. Short sequential/cache-dependent observations, not a guaranteed speedup or total GPU memory figure. Software performance remains a backlog concern.
- Full `npm run check` passed: typecheck, 287 unit tests, production build and 45 browser tests (13.3 minutes, no retries). Auto-merge run 47073519732 passed all 45 browser tests without retries; npm run wait-merge exited 0. Merged gameplay commit 39b8debab8903563fe985c98936c06017c65a5a1; branch deleted. Pages 47074981907 succeeded: 44 first-pass browser successes and one unrelated Hue Hush retry (movement assertion); no game assertions weakened.
- Live HTML script ../../assets/games/harbor-city-BGUVoJZ-.js matched the tested production build. Actual mouse/Space input hit the centre plate, cover blocked the second shot, reticle release worked and 10 rounds survived reload; no runtime errors. Inspected both live screenshots. Only after this proof were the two milestones checked off. This completion commit changes documentation only; executable code is identical to the deployed release.
- Remaining: aim strafe/backward/long-gun animation, NPC weapon-kit audit, legacy 2D assisted-fire cover, decorative prop collision, vehicle smoke/destruction, map districts and broader streaming/performance work.

## Suggested next session
- Additions: vehicle damage/smoke/explosions from the user queue; continue visible realism. Track world growth as above.
- Fixing: run/animation validation and weapon/NPC pose issues; preserve all wanted, store, collision, death/restart and mixed-gameplay regressions.
