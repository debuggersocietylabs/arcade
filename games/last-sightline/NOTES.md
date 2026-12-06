# Last Sightline

## Verified scope and impact corrections — 2026-12-03

Verified on the public deployment at `93cb901e5f3aad6dc4cdf13708df27c5683a113c`; Pages run 47248842459 succeeded. Full validation passed 335 unit tests and 55 Chromium cases. Live HTML module hashes matched the tested build, and native-input flows passed without runtime errors.

- [x] **[fix] Require aim before firing:** desktop Space and touch firing must not expend a shot, alter rewards, start reactions or emit effects while unscoped. A first unscoped touch can enter scope; a scoped shot uses the existing crosshairs. Preserve hold/Z/touch controls.
- [x] **[fix] Ground impact feedback:** use licensed CC0 particle masks for short muzzle flash, dust, metal-only sparks, small debris and surface-oriented fading scars; no long bullet line. Reset reused metal-spark scale so the first frame cannot become a giant streak. Test actual scoped paving shots, decay and unchanged scores for ignored unscoped attempts.

2026-12-04 update: the source-offset placement follow-up is fixed with grounded/centred building and fitted vehicle helpers, clear routes and actual world-bounds regressions. See the current public release proof below.

Current game: a single Play button starts an Endless rooftop pursuit in Harbor City. Armed adult suspects arrive in a bounded four-slot pool while 22 adult civilians walk and flee nearby impacts. One civilian death or three escaped suspects ends the game. Surviving escapes cost five points and replenish after one second; fallen suspects remain visible for four seconds before slot reuse. Best scores survive reload through the existing best-score key; credits and owned equipment use compatible profile-v1 saves. The armory stays hidden. Nearby impacts can change a suspect’s exit after its finite cover pause.

## 2026-12-03 · Configurable rooftop pursuits and loading (deployed and verified)

- Setup now offers finite lengths and Endless, explicitly requested by the user despite the earlier two-suspect quality gate. All remain in the existing rooftop scene; no new weapons, levels or visible armory.
- Pure `encounter.ts` controls a bounded four-slot suspect pool: two arrive immediately, two after three seconds, fallen suspects remain at impact for at least four seconds before slot reuse, escapes replenish after one second in Endless. Finite goals cap total arrivals; exact hit and civilian penalties are unchanged. `Run.goal/limit` supports configurable goals while preserving legacy mission defaults and profile v1 saves.
- HTML-first animated loading feedback stays visible before JavaScript and through assets/first render, with stage text, reduced-motion support and failure cleanup. It uses indeterminate motion rather than a guessed percentage.
- Focused tests cover default-four completion/rewards/reload, endless fall/replenishment/escapes/restart without actor-pool growth, delayed loading and reduced-motion startup failure. Existing two-suspect regressions explicitly choose Classic and retain their exact hit, score, cover, scope and touch assertions.
- Remaining scene-quality work (crowd separation, animation blends/grips and software-rendered performance) remains in BACKLOG.md.

Public release: Shipped in 5b9374d; full local check passed 317 unit / 52 browser tests without retries. Pages run 47148738701 succeeded. Both public game script hashes matched the intended release and native-input live flows passed without runtime errors.

## Controls

Mouse or arrows aim, hold mouse/trackpad to scope, Z toggles scope, and Space fires only while scoped. On touch, enter scope before tapping a target or its marker.

## Assets and animation

Reuse Harbor City's tower pack, people library and retargeted walk/run animations, street props, vehicles, sky and surface textures. Shared asset credits are linked in the game. Quaternius UAL1 Standard action clips were added to the shared library, retargeted offline onto both Rocketbox rigs.

## Known issues and next work

- [ ] Refine character separation at crowded path crossings.
- [x] Attach suspect weapons to the correct rig bone; verify running leg motion in browser tests.
- [ ] Refine dedicated aiming and weapon-grip poses.
- [ ] Add an authored hostage scenario after an appropriate paired animation is available.
- [ ] Profile performance and touch input on a physical phone.
- [x] Replace line tracers and laser dot with muzzle bloom/impact debris; use an authored skeleton collapse.
- [x] Centre the scope on the pointer direction on entry; mouse movement pans the scoped camera beneath fixed crosshairs.
- [ ] Blend between locomotion and action clips, refine finger grips and weapon orientation.

## 2026-12-02 · Scope and action animation pass

Z or holding the primary mouse button scopes onto the direction under the cursor, then mouse deltas pan the view with centred crosshairs. The laser has been removed. Brief lens recoil, muzzle bloom, impact debris and audio provide firing feedback without a continuous bullet line. Running uses an imported jogging clip matched to escape speed; death is sampled to its final pose and bodies stay at their impact locations. Browser regressions cover scope direction preservation, mouse panning, scope position, firing effects, bone motion and final pelvis height.

## 2026-12-02 · Deferred user requests

See [BACKLOG.md](BACKLOG.md) for the authoritative scheduled-session queue. The user requested that the remaining loading, aiming, animation and gameplay changes be queued rather than implemented in this session. Existing behavior is unchanged; only previously verified work is checked off.

## 2026-12-03 · Scoped input response

Measured the reported scope lag in the running game. The previous per-event picking ray used the current zoomed FOV: a 100-pixel move changed the sight direction by 0.03822 rad versus 0.10424 rad unscoped (36.7%). There was no later yaw change after input stopped. Repeated projection/setTarget operations also made the endpoint depend on the number of mouse events.

Scoped mouse and keyboard panning now use pure direct yaw/pitch deltas calibrated to the normal view, independent of zoom, recoil and frame rate. Vertical gain accounts for viewport aspect ratio; the existing pitch limits remain. Camera inertia is explicitly disabled. Scope entry still preserves the direction under the cursor, the reticle remains centred, and hit testing refreshes the current camera projection. The same 100-pixel move now produces 0.09736 rad (93.4% of the unscoped ray change, with normal yaw/pitch projection differences), with zero trailing yaw. No models, progression, saves or shared APIs changed.

Seven focused unit cases and three browser regressions cover angular response, fine/coalesced events, aspect ratios, limits, current-crosshair shots, recoil, keyboard input, restart and saved credits. Existing touch and civilian/hostile tests remain required. Free Play, extra missions and weapon purchasing remain hidden in this single-scene prototype per current user direction; their retained rules/save compatibility are covered by unit tests. Loading feedback and broader animation work remain queued.

Release verified: `d2dee90b0123133a400704267fd97437e7d05340`, auto-merge run `47019352830`, Pages run `47020823041` (successful). Live script `games/last-sightline-Bx7q-gyg.js` matched the tested build. Real mouse/Space aiming hit a suspect, saved credits survived reload, and no runtime errors occurred. Live response ratio was 0.93397 with no trailing yaw. Local full suite: 272 unit/42 browser tests, no retries; Pages gate: all 42 browser tests passed without retries. Branch CI needed one retry of the unchanged Harbor City weapon-timing test, already tracked in that game's backlog. Loading and animation queue items remain open.


## 2026-12-03 · Reactive rooftop pursuit

Rifle reports alert both suspects. Each uses its next concrete shelter once, crouches for four simulation seconds, then resumes the existing escape route; shots cannot extend that pause indefinitely. Civilians within 16 metres of the impact flee for five seconds using the existing authored jog. Per-actor distance integration prevents speed changes from teleporting actors or moving them backwards. Bodies remain at their impact locations. Restart clears reactions; profile version 1 is unchanged.

Two instanced Poly Haven Concrete Road Barrier 02 props (CC0, Amal Kumar, already credited in the library) extend the single plaza scene. Matching metre-sized collision boxes stop bullets; exposed heads can still be hit. Hidden suspect markers disappear behind cover, including on touch. One civilian route moves clear of the shelter. The hostage scenario stays blocked by missing paired adult clips; new missions, armory and progression remain hidden.

Miss impact picking now excludes invisible/disabled source models. Suspect pistols select one assembled variant, exclude spare kit pieces and compensate for mirrored rig units. Dedicated finger grips and transition blending still need work. The existing native crouch clip is reused; no new animation files or library publication are needed for this milestone.

A long unattended escape regression exposed frame-based slow motion: about nine game seconds elapsed in 85 real seconds at very low software-WebGL frame rates. Movement, reactions and the mission timer now advance by elapsed time (capped at one second for a single stall, paused in hidden tabs), rather than discarding everything above 0.1 seconds each frame. Optical input sensitivity and save format remain unchanged. Touch-marker intent now tolerates at most two painted frames / 1.5 seconds of input delivery delay, within a 56-pixel icon area; it still checks current cover/visibility and clears on restart. Focused checks passed (16 new pure cases, real blocked shot/emergence/hit/fall, native marker intent with zero civilian casualties, escape and saves). Full checks and public verification subsequently passed; see release proof below.

Software-rendering follow-up: an instrumented 1280×720 SwiftShader sample showed about 1.0 warm FPS, ~315k triangles and 273 draws/frame. Low mode now uses the existing CC0 Island Tree 02 LOD (269 KB / 2,547 triangles instead of 2.7 MB / 30,319 triangles), a 640×360 internal buffer, static building matrices and a cheaper distant-scenery selection. The short follow-up sample measured ~1.8 warm FPS, ~191k triangles and 274 draws/frame. This is a limited sequential measurement, not a guarantee of playable no-GPU performance; more optimization remains open. Normal/high rendering retains the original full tree and resolution.

Precision browser flows use Playwright's frame clock while still issuing native mouse/keyboard inputs, preserving exact hit, civilian, cover, movement, falling, save and reward assertions. They advance the scene along a prescribed timeline between inputs instead of estimating a changing software-GPU delay. Real-time scope response/coalescing, touch-marker input and the final unattended escape regression still run on the normal clock. The first full check exposed three unstable aiming samples; all other 43 browser cases passed. No actor/projectile hitbox was expanded, target motion slowed, hit assertion weakened or shot shortcut introduced to obtain a pass. Full final validation and public release subsequently passed; see release proof below.


Final local validation: `npm run check` passed typecheck, all 303 unit tests, production build and all 46 browser tests (13.6 minutes, no retries). The older hold-zoom/falling-body precision flow now uses the same deterministic frame timing, retaining all its pose, control, shot and body assertions. Merge, Pages and public verification subsequently passed; see release proof below.


Release verified: gameplay commit `ff0d6aa11feef09c2104b9989b61f769a48f53fa`, auto-merge run `47089396232`, Pages run `47090914060` (successful). The initial nine-minute merge wait expired while the merge job was starting; the repeated wait confirmed the commit on main and branch deletion. Branch CI passed with retries of the existing Harbor City weapon-timing and Hue Hush tests; all Last Sightline cases passed first try. Pages passed all 303 unit/46 browser tests without retries (7.7-minute browser gate). A transient GitHub status API 503 was recovered by reconnecting the watcher; deployment was unaffected.

Live HTML script `games/last-sightline-C_-wiMbP.js` matched the tested production build. Native mouse/Space shots, with prescribed precision-frame timing, verified concrete obstruction, a subsequent exposed-suspect hit, a stationary fallen body (hip height ~0.19 m), one assembled 0.24 m pistol and 10 saved credits after reload. Resuming wall time and moving the native pointer 100 pixels changed yaw by 0.104618 rad, matching the expected gain. No runtime errors; inspected the live scope/cover screenshot. Harbor City's script remains `games/harbor-city-BGUVoJZ-.js`, identical to its independently verified release. Only after this public proof were the reactive milestone and precision-test investigation checked off. This completion update changes documentation only.


## 2026-12-04 · Adaptive escape alleys and coherent plaza

A nearby impact before a suspect reaches cover arms one alternate escape alley. The existing four-second cover pause still completes; the suspect then takes a continuously joined route into Foundry Lane or East Wharf. Repeated shots cannot extend cover or repeatedly reroute the actor. Restart and pooled Endless arrivals clear the transient plan. Existing weapon, mission, economy and profile-v1 rules remain unchanged.

The same rooftop gains two functional alley routes and original street plates. Tower cloning now reuses Harbor City's centred, grounded, handedness-preserving placement helper. Facades sit outside both traffic lanes and all original/alternate foot routes; a rearranged, still eleven-model backdrop fills the right-hand skyline. Vehicles use Harbor City's fitted physical dimensions, rather than uncentred source meshes on the plaza. Low-quality distance culling stays in place; no new assets or license changes.

Fixed a confirmed invisible-target bug: waiting, disabled pooled suspects were previously projected at their unspawned origin and could grant a hit. Only enabled active suspects are now pickable. Reproduced with a native scoped shot on unchanged code before fixing.

Nine new pure cases and three native-input browser regressions pass, covering finite routes, continuity, cover/reset semantics, clear facade footprints, ghost-hit rejection, real hit/fall, credits, grounded model centres and actual vehicle dimensions. Inspected the new plaza and alternate-route screenshots. Full combined validation and public verification passed; see the release proof below. This session grows functional world content within the existing scene; no new levels, purchases or progression.

Full combined `CI=1 npm run check` passed: typecheck, 358 unit cases, production build and 61 browser cases (19.2 minutes, no retries). Public verification remains pending.


## 2026-12-04 · Single Endless Play mode (user direction)

The later user request supersedes the finite-length selector. The menu has one Play button; every run uses the bounded, replenishing four-slot Endless pool. One civilian death or three escaped suspects ends the run. HUD counters show both limits; the result names the cause and shows score, saved best and credits. Existing high-score/profile keys and owned equipment remain compatible. Finite mission/equipment rule helpers remain tested for compatibility but are not exposed.

Terminal processing is latched once per run, including simultaneous escapes; the third escape stops the actor loop, so later exits cannot increment the count or award credits twice. Restart resets counters/plans; later lower scores retain the saved best. Update prior finite-menu tests intentionally while retaining real shots, four-hit continuation, falls/pool reuse, restart, credits, scope and touch assertions. Two new pure boundary cases failed on unchanged rules before implementation; focused tests, the full suite and public verification have now passed. Game descriptions and landing instructions are updated to match.

Final one-button Endless validation: `CI=1 npm run check` completed with exit 0, 360 unit tests and 61 browser tests, no retries. The two native game-over flows passed again within the full run. Publication and public verification subsequently passed; see proof below.


### Public verification · 2026-12-04

Release `45a41378e6e089ad37838532b40a22744f3e68b0` merged to main and deployed through successful Pages run 47316749414. The complete local suite passed 360 unit and 61 browser tests; public HTML module hashes matched the tested build. Live native scoped shots rejected the invisible waiting target, triggered an alternate alley after cover, and hit a moving suspect whose body settled in place. One-button Endless stopped on one civilian death and three escapes, retained the best after lower runs, and banked results only once. Restart cleared plans; saved credits and best survived reload, and actual model centres/vehicle dimensions matched the layout. No runtime errors. Module `last-sightline-MLubNvpI.js`.


## 2026-12-06 · Keyboard aim timing and run-boundary repair (under validation)

Played the current single Endless mode in Chromium with native mouse hold/Z/Space, repeated restart/end, keyboard arrows and portrait touch scope/fire. Legacy missions/armory remain hidden under current user direction; their pure compatibility rules are retained. Found that the pursuit consumed up to one elapsed second per frame while keyboard aiming discarded everything above 100ms. A half-second hold therefore turned 0.05624 radians in one slow frame versus 0.28121 over five frames. Also reproduced 0.042 normalized aim drift behind the menu after ending with an arrow held. No runtime errors in the assessment.

Keyboard deltas now use the same bounded elapsed clock, with pure finite/direction guards; scoped gain, aspect ratio, pitch bounds and unscoped clamping remain. Input only advances during active play; start/finish clear held directions. Pointer, touch, firing, actors, scores, saves and assets are unchanged. Six rule cases plus two native browser regressions were added. Both new browser cases failed against the original published module last-sightline-MLubNvpI.js. All 13 focused keyboard/mouse rule cases and all five focused browser cases pass without retries; this includes the original mouse response/coalescing/current-crosshair-shot/save flows. Inspected the portrait touch scope screenshot. Full suite and public verification remain required.

Animation transitions/grips, crowd separation, more open-ended gameplay coverage and general software frame-rate work remain queued. This fixes aiming fairness at slow frame rates; it does not claim a rendering speedup. No new feature, asset or progression was added.


Final combined `CI=1 npm run check` passed typecheck, 384 unit tests, production build and all 69 browser cases (23.6 minutes), with no retries or failures. Original mouse/touch aiming, discrimination, hits/falls, cover/reactions, Endless thresholds, credits/best/save/restart and the longer arcade free-roam checks remain passing. Tested module: `last-sightline-BO5F5vd-.js`. `git diff --check` is clean. Merge/deployment and exact public-module/native-input verification remain pending.
