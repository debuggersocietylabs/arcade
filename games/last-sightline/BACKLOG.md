# Last Sightline backlog

## Keyboard aiming repair — 2026-12-06

- [ ] **[fix] Consistent keyboard aim at low frame rates:** consume the same elapsed time as the pursuit for both scoped camera panning and unscoped reticle movement. A 500ms hold previously produced only 20% of five 100ms frames' movement. Preserve the one-second catch-up limit, aspect gain, pitch/reticle bounds and mouse/touch behaviour. Focused rules/browser regressions pass; full gate/deployment/public verification pending.
- [ ] **[fix] Stop carried arrow input at run boundaries:** clear held directions at start/finish and gate keyboard movement to active play. Reproduced menu drift after ending while holding an arrow; verify stable menu, clean restart, release and touch firing. Focused checks pass; full/public validation pending.

## Latest user direction — 2026-12-04

This supersedes the earlier configurable finite-pursuit menu: expose only **Play**, always Endless. One civilian death or three escaped suspects ends the game; show and persist high scores. Keep the four-slot actor pool, staggered arrivals, authored falls, credits and old saved profiles.

- [x] **[add/fix] Single Endless Play mode:** remove the selector, enforce both terminal thresholds, prevent duplicate end-of-run rewards, retain best scores across lower runs/reloads and update actual-input regressions and instructions. Verified on the public release recorded below.


## Current additions milestone — 2026-12-04

- [x] **[add] Adaptive escape alleys:** nearby impacts can change a suspect’s exit after its existing finite cover pause. Join paths continuously, retain hittable moving actors/falls, reset on restart and pooled arrivals, and add two labelled functional alleys within the current rooftop scene. Verified on the public release recorded below.
- [x] **[fix] Invisible waiting suspects:** reject unspawned/disabled pooled actors during projection and shot picking. Reproduced before the fix and verified on the public release recorded below.


## Verified scope and impact corrections — 2026-12-03

Verified on the public deployment at `93cb901e5f3aad6dc4cdf13708df27c5683a113c`; Pages run 47248842459 succeeded. Full validation passed 335 unit tests and 55 Chromium cases. Live HTML module hashes matched the tested build, and native-input flows passed without runtime errors.

- [x] **[fix] Require aim before firing:** desktop Space and touch firing must not expend a shot, alter rewards, start reactions or emit effects while unscoped. A first unscoped touch can enter scope; a scoped shot uses the existing crosshairs. Preserve hold/Z/touch controls.
- [x] **[fix] Ground impact feedback:** use licensed CC0 particle masks for short muzzle flash, dust, metal-only sparks, small debris and surface-oriented fading scars; no long bullet line. Reset reused metal-spark scale so the first frame cannot become a giant streak. Test actual scoped paving shots, decay and unchanged scores for ignored unscoped attempts.

2026-12-04: the inherited source-offset placement issue is corrected and verified with route-clearance and actual world-bounds regressions; see release proof below.

This is the authoritative work queue for both Last Sightline scheduled runs. Read this file and `NOTES.md` before choosing work, then play the current deployed game. Prioritize the quality of the single Harbor City rooftop pursuit: moving adult civilians, armed suspects, and a deadline before escape. The user explicitly requested configurable suspect counts and endless replenishment on 2026-12-03; this is allowed within the existing rooftop scene. Do not expand levels, weapons or progression until the scene is visually acceptable.

## Queue rules

- Fixing/optimization sessions add no features. Adding sessions select a substantial gameplay addition and visible realism improvement; track world/content growth at least every other adding session after the prototype quality gate is met.
- Choose the highest-priority feasible unchecked item matching the session type. User requests take priority. Split large work into verifiable milestones and record dependencies/blockers; preserve unfinished items.
- Mark complete only after actual gameplay works, focused unit and browser tests pass, the full required suite passes, and the change is merged and verified on the live site. Never weaken tests to obtain a pass. Preserve saves and credits.
- New ideas requested by the user are added here for future scheduled runs. Selection depends on priority, session type and dependencies; inclusion does not promise a particular run or completion date.
- Desktop/laptop browser controls and performance take priority; preserve working touch support where practical. Native/Unity ports are hypothetical, outside this queue.

## New user request — 2026-12-03

Shipped in 5b9374d; full local check passed 317 unit / 52 browser tests without retries. Pages run 47148738701 succeeded. Both public game script hashes matched the intended release and native-input live flows passed without runtime errors.

- [x] **[add] Configurable rooftop pursuits.** Initial setup offers 2, 4 (default), 6 or 10 suspects and Endless. Stagger arrivals, keep a bounded four-slot suspect pool, retain fallen actors for four seconds before reuse, replenish escaped suspects in Endless and preserve credits/restart. Unit and native-input browser coverage implemented; verified after deployment. This request does not open additional levels or weapon progression.

## Priority user requests — 2026-12-02

- [x] **[fix] Scoped mouse response.** Investigate the reported scope lag: compare mouse movement, camera direction and rendering, including zoom-dependent sensitivity, input batching, inertia and firing recoil. Keep cursor-directed scope entry and centred scope crosshairs, make scoped panning immediate and predictable, and test real pointer movement and firing against the current camera projection. Record the measured cause rather than assuming one. 2026-12-03: reproduced 36.7% angular response when scoped (no delayed settling); direct FOV-independent angular input now measures 93.4%, with identical coarse/fine event endpoints. Shipped in d2dee90; full local suite passed 272 unit/42 browser tests. Pages 47020823041 succeeded with all 42 browser tests passing without retries. Live script hash, 93.4% angular response, current-crosshair shot, restart and saved credits verified without runtime errors.
- [x] **[fix] Animated loading feedback.** Show visible movement throughout asset loading and scene preparation. Use a percentage only for genuinely measurable progress; otherwise use an animated indeterminate indicator. Test delayed assets, successful completion and failure cleanup. Verified in the 2026-12-03 release recorded above.
- [ ] **[fix] Animation and shot quality.** Improve running/locomotion, authored falling, weapon grips and transitions using compatible imported animation files. Verify suspects visibly run and fallen civilians/suspects remain at their impact location. Refine brief muzzle flash, recoil and impact effects; avoid the previous long bullet line. Use the scope's own crosshairs, with no cursor dot; retain no laser unless a convincing beam is feasible.
- [ ] **[fix] Longer mixed-input gameplay tests.** Exercise scope hold/toggle/release, repeated pointer changes, moving civilian/suspect discrimination, cover, hits/misses, suspect escape, falls and restart across deterministic seeds. Assert correct shots, stable bodies, finite state and no runtime errors; inspect screenshots/traces for visual regressions.

## Scene realism and next additions

- [x] **[add] Reactive rooftop pursuit milestone:** nearby civilians flee from impacts, alerted suspects briefly crouch behind real concrete cover before resuming escape, cover blocks shots and hidden markers cannot be used through it. Maintain continuous routes and correct deadlines at low frame rates. Shipped 2026-12-03 in ff0d6aa; full local and Pages checks passed 303 unit/46 browser tests without retries. Pages 47090914060 succeeded. Live hash, native pointer/Space cover and exposed-target shots, persistent fall, saved 10 credits and normal-clock panning verified with no runtime errors. This is a feasible single-scene addition while paired hostage motions remain unavailable.

- [ ] **[fix] Smooth stand/crouch and walk/run transitions** with compatible authored entry/exit clips; current native crouch and run loops switch directly. Add calm/alert anticipation and avoidance without sliding.
- [ ] **[fix] Crowd separation** at busy path crossings without sliding, overlap or implausible motion.
- [x] **[add] Coherent distant skyline/plaza backdrop**: the right-hand horizon is still bare. Improve the rooftop surroundings without undoing low-quality rendering savings.
- [ ] **[fix] Dedicated aiming/two-handed weapon grips**, correct finger placement, weapon orientation and animation blending.
- [ ] **[add] Authored hostage scenario**, gated on suitable paired adult animations and coherent civilian/suspect behavior. No placeholder standing-and-sliding actors.
- [ ] **[fix] Profile desktop and software-rendered low-quality performance**, load time, memory and draw calls; use instancing and LOD without loading the whole library. 2026-12-03 partial work: low-detail trees, a smaller render buffer and static building matrices reduced a short SwiftShader sample from ~315k to ~191k triangles and ~1.0 to ~1.8 warm FPS. Software rendering remains too slow; do not mark this complete.
- [ ] **[fix, lower priority] Physical-phone performance/touch validation** after desktop quality work; no mobile redesign is currently requested.

## Later roadmap — gated on rooftop quality

- [ ] **[add] Distinct missions and environments**, with clear adult hostile/civilian identification.
- [ ] **[add] Free Play**, rewarding accurate shots and penalizing civilian harm.
- [ ] **[add] Points/credits, purchasable weapons and upgrades**, preserving compatible existing progress. Keep the current armory hidden until the rooftop prototype is acceptable.

## Shared assets available

The proactive library expansion is committed in `debuggersocietylabs/arcade-assets` at `1f5a66b01a4f631f9428620b35256a8160901817`: 541 added entries, 738 total, including adult skins, realistic props/nature, LODs, materials, skies and 21 animation-pack files. Read `ASSET_GUIDE.md`, catalog and credits. Verify live asset URLs before depending on them; choose only needed assets, match the adult rig and retarget raw KayKit motions before use. Paired hostage clips remain a gap. Asset availability does not mean the game already uses every pack.

## Previously shipped — retain regression coverage

- [x] Suspect weapons attached to the rig and running leg motion checked in browser tests.
- [x] Persistent authored skeletal collapse; bodies stop route movement.
- [x] Replace line tracers/laser dot with brief muzzle bloom and impact debris.
- [x] Cursor-directed scope entry, centred crosshairs, mouse panning and current-camera hit detection. The remaining reported lag is tracked above.

## Test reliability follow-up — 2026-12-03

- [x] Investigate intermittent pursuit test misses under concurrent software WebGL: Pages run 47011209561 needed a retry of `last-sightline.e2e.ts:21` after a moving target's screen coordinates were sampled before mouse movement/firing. Determine whether projection age, target movement or hit rules cause the miss; compare unchanged main, preserve real pointer/Space input and exact hit assertions. Resolved 2026-12-03: traces identified variable render/input delivery delays invalidating saved target coordinates. Precision flows now step actual scene frames with native inputs and exact hit/casualty assertions; real-time scope, touch and resumed-wall-clock escape remain required. The complete local and Pages suites passed all 46 cases without retries; no actor/projectile hitbox or score rule was weakened. Software input latency remains an open performance issue.


### Adaptive alley release proof · 2026-12-04

Release `45a41378e6e089ad37838532b40a22744f3e68b0` merged to main and deployed through successful Pages run 47316749414. The complete local suite passed 360 unit and 61 browser tests; public HTML module hashes matched the tested build. Live native scoped shots rejected the invisible waiting target, triggered an alternate alley after cover, and hit a moving suspect whose body settled in place. One-button Endless stopped on one civilian death and three escapes, retained the best after lower runs, and banked results only once. Restart cleared plans; saved credits and best survived reload, and actual model centres/vehicle dimensions matched the layout. No runtime errors. Module `last-sightline-MLubNvpI.js`.

This additions session grew functional world content with two alternate alleys in the existing scene. Broader animation transitions, grips, crowd separation and software-rendering optimization remain unchecked. No new levels or weapon progression were opened.
