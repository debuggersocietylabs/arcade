# Harbor City backlog

## Recovery checkpoint — 2026-12-08

The fixes run is blocked by an unavailable Cloud executor; no gameplay change or new validation occurred. Read [SESSION_CHECKPOINT.md](SESSION_CHECKPOINT.md) before selecting work. Preserve local edits; the known freight release is already complete. This checkpoint is not a completed fixing session.

## Release follow-up — 2026-12-05

- [ ] **[fix] Trace intermittent scene startup stalls:** Pages 47476180079 needed one retry of unchanged aim-feedback.e2e.ts while waiting for window.__arcade.ready (120 seconds); the same-source retry passed in 7.8 seconds. Keep ready/aim assertions and time limits. Capture per-asset requests and startup-stage/error details before attributing a cause. Local and merge gates passed without retries.

## Harbor freight additions — 2026-12-05 (deployed and verified)

- [x] **[add] Working quay freight yards:** West Quay Dispatch and East Quay Receiving, reserved city approaches and a clear cross-quay route, stopped-car loading/unloading, assigned-vehicle cargo condition, timeout and one-off payment through compatible cash/job saves. Verified on public release `726b25ef11fe6f5944a55e9019c1344705909d6d`; 378 unit / 67 browser checks and both live cargo cases passed.
- [x] **[realism] Grounded licensed yard equipment:** CC0 wooden crates and hand trucks with explicit matching colliders, low-quality LODs, painted bays, route markings, readable signs and animated loading signals. Shared credits preserved; normal/low public screenshots and exact live module `harbor-city-DReZyKqm.js` verified.
- [ ] **[follow-up] Richer freight work:** cargo physically attached to appropriate vehicles, adult dock workers with matched handling animations, multiple district destinations and more realistic shipping-container/warehouse models. Current cargo is tracked logically, not shown travelling on a vehicle. Show the dispatch cooldown near the loading bay so a return visit during the 30-second pause has explicit feedback.

## Police clearance fixes — 2026-12-05

- [x] **[fix] Cruiser and crew clearance:** replace responding cruisers’ circular wall/peer boundary with its oriented model-sized footprint, keep parked civilian cars solid, stop deployed cruisers rotating in place, and validate the whole officer exit path against nearby vehicles and street geometry. Wait/retry an obstructed exit, retire distant officers after a search ends, and preserve visible, damage-based police response. Verified on deployed `6f4e4698717850c6f6fce0aa0693727704a3cada`: 370 units / 65 browser cases; public desktop/touch clearance and saved-ammunition flows pass.
- [x] **[fix] Immediate aiming feedback:** V, double-click hold/release and touch AIM must update the stance reticle/button directly from input, even when no WebGL frame is delivered. Reproduced on unchanged public main; paused-frame keyboard/mouse/touch regressions pass on the deployed module `harbor-city-BtoQGtb3.js`.
- [ ] **[follow-up] Crowded police navigation:** this repair prevents interpenetration and blocked-door exits; complex detours around dense vehicle queues, narrow walls and harbor geometry still need broader route planning. Preserve legitimate cover and visible officer-only damage. Dedicated authored door/seat transitions remain queued.
- [ ] **[fix, lower priority] Portrait HUD overlap:** at 390×844 the job banner overlaps the wanted toast. Touch controls remain usable; preserve desktop priority and avoid a mobile redesign. The 844×390 normal-quality freight capture also shows the bottom-left map beneath the touch stick and crowded toast/status text; include landscape HUD clearance in this follow-up. Screenshot retained in the 2026-12-05 clearance session.


## Latest user request — 2026-12-04

- [x] **[fix] Running over police:** apply pedestrian-equivalent physical vehicle impacts to both patrol and pursuing officers; verify authored stationary falls, wanted response, reverse/slow/near-miss handling and no repeated rewards. Verified on the public release recorded below.

## Civilian reactions — 2026-12-04 (deployed and verified)

Deployed `45a41378e6e089ad37838532b40a22744f3e68b0` through Pages run 47316749414 (successful). Full local and release validation passed 360 unit and 61 browser tests; live module `harbor-city-irtDjED_.js` matched the tested build. A real nearby shot verified flight with authored gait, 2.76 m of travel in 0.6 seconds, recovery, saved ammunition and no runtime errors.

- [x] **[add] Reactive civilian crowd.** Nearby survivors flee player/police gunfire, deaths and vehicle blasts, stay on their existing sidewalk routes, try the opposite direction around solids, wait for cars and recover after 8–12 seconds. Fear is transient and never changes saved progress or invents crime heat. Verify rule, desktop/touch and mixed-play regressions, then publish.
- [x] **[realism] Match authored gait to actual movement.** Use the existing licensed adult jog while fleeing, walking at ordinary speed and idle when blocked. Verify changing leg pose, visible displacement, recovery and stable bodies.
- [ ] **[follow-up] Broader pedestrian navigation.** Reactions use bounded sidewalk loops, not district navigation or personal-space avoidance. Add crowd separation, richer turns/transition blends and alternate routes around larger obstacles. Witness reports and calm phone/conversation activities remain unimplemented. Live follow-up: a fleeing civilian at the street-corner pole near (96.5, -162.8) reverses abruptly on the bounded loop; add smoother turns and a route around street furniture, preserving physical clearance.

The civilian-reaction additions session required the next addition to grow the world. The verified 2026-12-05 freight yards, city approaches and marked cross-quay route satisfy that requirement. **The next additions session may focus on another substantial feature; grow map/world content again no later than the following additions session.**

## Verified combat and world corrections — 2026-12-03

Verified on the public deployment at `93cb901e5f3aad6dc4cdf13708df27c5683a113c`; Pages run 47248842459 succeeded. Full validation passed 335 unit tests and 55 Chromium cases. Live HTML module hashes matched the tested build, and native-input flows passed without runtime errors.

- [x] **[fix] Hold gestures:** double-W sprints only while W remains down; release stops sprint. Double-click and hold the second press aims; release exits. Shift has no aim binding. Keep V/touch AIM, plain view dragging and camera-directed movement. Default armed third-person crosshair and shots share camera sight geometry.
- [x] **[fix] Visible police response and damage:** cruisers stop and deploy adult crew before shooting. Render every simulated officer and cruiser (including wrecks beyond the former seven-car pool), block gunfire through intervening vehicles while allowing shots through the pursued driver’s windows, show a fading red screen-edge pulse on damage, preserve health/WASTED/restart.
- [x] **[fix] Match visible world boundaries:** preserve glTF handedness, model-centering offsets and every root; fit vehicles to physical dimensions. Use actual convex tower base hulls for walking, driving, sight lines and low-quality facades. Generate visible street furniture and tight trunk/base/rotated furniture colliders from one table. Verify high/low scenes and mixed driving.
- [x] **[add] Shootable vehicles:** material hit flash, smoke below 45 HP, one pooled explosion and an immobile/non-enterable wreck. Keep smoke and blast cores above the opaque bodywork, verify them against the actual rendered roof, and reset pooled spark scale before every shot. Preserve pickup/save/inventory behavior and police rewards.
- [x] **[fix] Impact and tree quality:** published CC0 Kenney muzzle/dust/spark/scorch/flame/smoke masks; bounded effects and persistent fading surface marks, no bullet lines. Replace tree-kit tiles with individually grounded Poly Haven trees; full geometry in normal quality, light LODs in low quality.

Remaining visual limitations: low-detail foliage remains sparse; preserve low-quality software-rendering viability rather than marking performance complete. Convex building footprints approximate concave courtyards; dedicated collision meshes and authored door-opening/exit transitions remain follow-up work. Dedicated motorcycle/hostage clips are still missing.

**The goal:** make Harbor City a realistic, GTA-style open-world game that keeps growing in size and complexity.
The closer it gets to that, the better.

This file is the work queue for every Harbor City session. Read it first, tick what you finish, add what you discover.

- [ ] **[fix] Harden long mixed-action replay timing.** Pages 47205247233 attempt 1 had free-roam ammo/death waits fail under concurrent software rendering; the unchanged source passed all tests on a fresh runner. Retain purchase, inventory, ammo, health, save/reload and actual-input assertions. Investigate deterministic frame-clock timing and genuine in-play deaths; also instrument focus, aim state and rendered frames for the V-toggle visibility failure in aim.e2e.ts:47 seen in duplicate CI 47242018393. Keep that visibility assertion; never loosen expectations to hide failures. The 2026-12-05 immediate-feedback milestone above isolates and repairs the V/model-versus-DOM mismatch; broader mixed-action timing work remains open.

- [ ] **[fix] Audit low-quality cruiser front bodywork.** The live driver-damage screenshot has a dark/coarse front silhouette. Compare the normal model, LOD geometry and material alpha from several angles before attributing it to missing geometry; retain the corrected glTF roots and physical footprint.

## How to use it
- Work from **Priority now** until it is empty, then pick from the feature list, lowest-coverage areas first.
- Fixing/optimization sessions add no features: reproduce and fix defects, rough edges and performance problems.
- Adding sessions ship at least one substantial gameplay feature and a visible step towards realism, with map/world growth at least every other adding session (see *Map expansion*).
- Tick `[x]` only when it works in the game, is tested and is deployed on the live site. Partly done stays `[ ]`; note what is missing.
- Big items: split into sub-items here before starting.
- You may reorder and add items. Do not delete unticked items.

## Previous desktop controls and defeat — 2026-12-03

The aim and sprint bindings below are historical; the verified combat corrections above supersede them.

Shipped in 5b9374d; full local check passed 317 unit / 52 browser tests without retries. Pages run 47148738701 succeeded. Both public game script hashes matched the intended release and native-input live flows passed without runtime errors.

- [ ] **[fix] Reliable Playwright clock handoff.** Branch CI 47146443805 needed one retry of `aim.e2e.ts` because the busy browser received `pauseAt(Date.now()+5000)` after that time had passed. Fix the handoff/headroom while retaining native inputs and exact aim, hit, fall and save assertions; review the same pattern in this game’s other precision fixtures. Gameplay assertions passed on retry.
- [ ] **[fix] Garage regression timing.** Pages 47148738701 needed a retry of the unchanged garage/traffic/orbit case (32 seconds against its 30-second budget; retry passed in 25 seconds). Investigate setup/render latency and deterministic waits without weakening upgrade, signal or orbit checks.

- [x] **[fix] Slow-render simulation timing.** Discarding elapsed time made running, cooldowns and police gunfire slow down under software rendering. Added bounded safe physics substeps and rule/native-input clock regressions. Focused controls, police defeat, mixed free roam, weapon switching and sustained-wanted flows pass; verified after deployment. Rendering FPS remains a separate issue.

- [x] **[fix] Restore plain drag look; hold Shift or toggle V for shoulder aiming.** Space fires on foot; driving handbrake and touch AIM remain. Verified in the release below.
- [x] **[fix] Fast double-W autorun directed by the view.** Double-tap W/Up within 280 ms toggles forward running at 10 m/s (walking 2 m/s); release W to keep running, S/Down or another double-tap stops. Reset on blur, vehicle entry and death. This supersedes the old Shift-to-run request. Native-input tests cover view-directed travel and aimed drag sensitivity; verified after deployment.
- [x] **[fix] Damage-based police defeat and health-bar HUD.** Remove proximity arrests. Officer shots deplete health; zero health holds the authored fall and WASTED overlay for 3.5 seconds before hospital recovery. Show health/armour bars, wanted stars, cash and weapon/speed in an original upper-right status panel. Focused unit and native-input police-gunfire regressions pass; verified after deployment.

- [x] **[fix] Vehicle defeat fall position.** Found during review: the fall used the stored entry point instead of the vehicle focus. Updated the snapshot and added a driving/relocation/defeat regression; verified after deployment.

## User-requested queue — 2026-12-02

These requests are queued for scheduled sessions, not implemented by this backlog update. Prioritize desktop/laptop mouse, trackpad and keyboard. Play first; choose the highest-priority feasible unchecked item matching the session type. Preserve requests until verified; split large items into milestones and record dependencies/blockers. New user ideas belong here and are eligible for future runs, without promising a particular run or completion date.

- [x] **[fix] Animated loading feedback.** Replace static loading text with visible motion through model loading and scene preparation. Show a percentage only when backed by measurable progress; use an indeterminate indicator otherwise. Test slow asset responses and completion/error cleanup. 2026-12-03: shipped HTML-first animated feedback, stage text, reduced-motion support and startup error cleanup. All 265 unit/39 browser tests passed locally; Pages run 47011209561 succeeded. Live script hash matched commit 73f038e, and real keyboard driving/exit plus animated loading were verified without runtime errors.
- [x] **[add] Third-person aiming.** Hold the primary mouse/trackpad button to aim with basic third-person crosshairs; Space fires toward the crosshairs. Keep camera response immediate, respect cover, align weapon/pose, and preserve Space as the driving handbrake. Add rule tests and real mouse/keyboard browser coverage. 2026-12-03: implemented shoulder camera, 3D crosshair/muzzle traces, mouse hold, V/touch toggle, torso pitch and aimed locomotion. Shipped 39b8deb; all 287 unit/45 browser tests passed locally and branch CI. Pages 47074981907 succeeded (one unrelated Hue Hush retry). Live script hash, real mouse/Space plate hit, cover obstruction, reticle release and saved ammo verified without runtime errors.
- [ ] **[fix] Verify walking and running.** The 2026-12-03 release verifies 10 m/s versus 2 m/s, camera-directed double-W movement, instructions and stop/blur behavior. Remaining: visually tune authored sprint cadence, transitions, turns and foot planting; keep this animation review open.
- [x] **[add] Vehicle damage, smoke and explosions.** Repeated shots damage civilian, owned and police vehicles; smoke appears before destruction, followed by a visible explosion and an immobile wreck. Prevent repeated explosions and entering destroyed vehicles. Unit-test damage thresholds/state transitions and browser-test shooting a vehicle through smoke to destruction; preserve old saves and low-quality performance.
- [ ] **[fix] Animation and firing quality.** Visually review running, falling, muzzle/impact effects and weapon handling; improve blends, grips and motorcycle riding using compatible authored clips. Do not restore long bullet lines or artificial laser dots. Test moving/fallen actors and actual firing behavior.
- [ ] **[fix] Open-ended gameplay regressions.** Extend deterministic mixed-input sessions across walking/running, aiming/shooting, collisions, stores, patrols, sustained wanted pursuits, vehicle destruction, death/restart and save/reload. Assert finite state, collision clearance, stable fallen bodies, ownership and absence of runtime errors. Retain the immediate-wanted-clear regression.

### Shared assets already delivered

The asset expansion is committed in `debuggersocietylabs/arcade-assets` at `1f5a66b01a4f631f9428620b35256a8160901817`: 541 additional catalog entries (738 total), including adult skins, scenery/props and LODs, materials, skies and animation packs. Consult that repository's `ASSET_GUIDE.md`, catalog and credits; verify live URLs before using a newly published file. Integrating assets into gameplay remains separate work: load only what the scene needs, use matching adult rigs, retarget raw KayKit motions, and retain source credits. Dedicated motorcycle and paired hostage clips remain asset gaps.

## Priority now: realism overhaul
- [x] Replace the robot player and pedestrians with realistic humans (`characters/*.glb` + `animations/*.glb` from the asset library) (2026-11-30: police officer + Rocketbox animations idle/walk/run)
- [ ] Pedestrian variety: 18 skins in use (30 walkers high / 10 low quality); still to do: `.lod.glb` for distant ones, remaining 44 ped slots, phone/talk idles
- [x] Human animations: idle, walk, run, talk, phone, wave (use `retarget` from `@shared/library`) (idle/walk/run wired; talk/phone/wave not yet used in-game)
- [ ] Realistic sky and lighting from the library HDRIs (day, sunset, overcast, night) — 2026-11-30 late: procedural gradient sky dome (zenith/horizon/sun glow, time-of-day + overcast) shipped; still: HDRI image-based lighting/reflections, stars, clouds
- [ ] Realistic road, sidewalk, brick, plaster and roof surfaces (PBR: colour, normal, roughness) — road, paving, grass now library colour+normal (StandardMaterial); buildings still procedural facade
- [ ] Realistic building facades (library facade textures and models) instead of flat window boxes (2026-12-01: downtown centre uses real library towers; outer lots still procedural. Next: brownstone-set / midcity-set / modular facades for outer blocks, `buildings/brownstone-set` low-rise nodes are 20-30 m footprints)
- [ ] Realistic street furniture: lamps, hydrants, barriers, benches, bins, utility boxes, power poles, fences (2026-12-01: hydrants, benches, bins, utility boxes, road barriers now library models; still: street lamps shipped 2026-12-01 PM (library lantern post, high quality only); still: power poles, fences, signs)
- [x] Realistic vehicles from `vehicles/` (sedan, police, taxi, ambulance, vans, pickups, sports) once they are in the catalog
- [ ] Realistic buildings from `buildings/` (downtown towers done 2026-12-01; brownstone, industrial, rural, midcity sets still to carve with a tools/towers.mjs-style script) (downtown, brownstone, industrial, rural, midcity sets) once they are in the catalog
- [x] Remove the old low-poly assets in `games/harbor-city/assets/` once nothing uses them (characters, vehicles, road/paving/grass textures removed; buildings, props, trees remain)
- [ ] Streaming and performance: load by district, instancing, LOD, quality settings; stay playable on a laptop

## Map expansion (ongoing, never finished)
- [ ] Make the world data-driven (districts defined as data), not one fixed 8x8 grid
- [x] Downtown with tall towers (2026-12-01 22:10: 16 library towers in the centre 4x4 blocks; still: more variety/streets-level detail, plaza, rooftop helipads, enterable lobbies)
- [ ] Residential brownstone district
- [ ] Industrial district and rail yard
- [ ] Harbor and docks with water, piers and bridges (quay, water, warehouses, containers, cranes, piers shipped 2026-11-30 PM; still: boats, walkable piers, bridge, harbor traffic/peds/missions, minimap)
- [ ] Beach and coastline
- [ ] Suburbs and rural outskirts
- [ ] Highway ring, overpasses, ramps and tunnels
- [ ] Hills and elevation changes
- [ ] Parks and plazas worth visiting
- [ ] Airport with runway
- [ ] Island or second city reachable by bridge, boat or air
- [ ] Landmarks that help the player navigate

## Feature list

### Open-world city exploration
- [ ] Open-world city exploration (basic grid city exists; needs size, variety and things to discover)

### Player movement
- [x] Walking
- [x] Running
- [ ] Jumping
- [ ] Climbing
- [ ] Swimming

### Vehicles
- [x] Driving vehicles
- [x] Hijacking vehicles (2026-12-02: E on foot next to a slow AI car takes it, +1.1 heat, traffic slot respawns; still: visible driver ejected/fleeing, victims fighting back, faster boarding animation)
- [x] Vehicle variety: cars
- [ ] Vehicle variety: motorcycles (only a scooter so far)
- [ ] Vehicle variety: boats
- [ ] Vehicle variety: aircraft (planes, helicopters)
- [ ] Vehicle physics: suspension, weight, drifting (simple arcade model exists)
- [ ] Vehicle damage and destruction

### Combat
- [ ] Weapons and shooting mechanics (pistol, SMG, shotgun with pellet spread, bat melee shipped with pickups + switching; still: rifle/carbine, shop, aiming mode, drive-bys, aim/shoot animation)
- [ ] Melee combat (bat swing shipped: kills peds / damages cruisers in 2.6 m; still: machete/hatchet, combos, melee animation, knockback)
- [x] Health, armour and damage systems (health, wasted, body armour soaking 70% of hits, first-aid kits and armour pickups shipped 2026-12-01; hospital still open)

### Law
- [x] Police and wanted level system (heat -> 5 stars, cruisers chase/ram, busted/wasted; tested in law.test.ts + e2e)
- [ ] Police pursuits and escaping arrest (cruisers chase and heat fades when hidden; 2026-12-01 PM: officers on foot at 2+ stars run in, shoot from 15 m, can be shot (`officers.ts`); still: roadblocks, helicopters, spike strips, hiding spots)

### People and traffic
- [ ] Pedestrians and NPC behaviour (walk/flee on bounded sidewalk routes; richer social activities and district navigation remain)
- [ ] Traffic system and AI drivers (lanes, turns and traffic lights exist; needs overtaking, smarter drivers)
- [ ] NPC reactions to crimes and violence (2026-12-04: gunfire/death/blast flight and persistent falls verified; still: witnesses calling police, richer panic communication and faction reactions)
- [ ] Gangs and enemy factions

### Missions and activities
- [ ] Main storyline and missions
- [ ] Side missions and activities (courier, express, tour, taxi and checkpoint races exist; needs much more variety)
- [ ] Robberies and heists
- [ ] Random encounters and world events

### Economy and ownership
- [ ] Money and economy system (cash, paint and garage upgrades exist; needs income variety and more sinks)
- [ ] Shops and purchasable items
- [ ] Properties, garages and safehouses
- [ ] Inventory and weapon selection (keys 1-4 / Q / touch GUN button switch owned weapons; still: weapon wheel UI, persistence in save)

### Customisation
- [ ] Character customization
- [ ] Vehicle customization (paint and performance upgrades so far)
- [ ] Weapon customization

### World
- [ ] Enterable buildings and interiors
- [x] Day/night cycle
- [ ] Dynamic weather (rain and lightning exist; add fog, storms, snow, wet-to-dry)
- [ ] Environmental destruction and explosions
- [ ] Ragdoll physics

### Navigation and progression
- [x] Minimap
- [ ] World map (full-screen)
- [ ] GPS navigation (route drawn on roads)
- [ ] Character progression and unlockables (job rank only so far)

## Ideas added by sessions
- [ ] Pistol hold pose + shoot/aim animation (Rocketbox has no gun clips: build upper-body override), align barrel with facing
- [ ] Show the harbor on the minimap and add harbor jobs (cargo run, boat chase), boats from the library when added
- [ ] More weapons: machete/hatchet melee, assault rifle/carbine (all in `weapons/`), weapon wheel, ammo shop, save owned weapons
- [ ] Roadblocks, helicopter at 5 stars; officer aim/shoot animation and cover use; officers in cruisers stepping out
- [ ] PBR/HDRI sky from the library (`hdri/day|sunset|night|overcast`) instead of flat clear colour
- [ ] Vehicle follow-ups: police/ambulance/pickup/sports/bus models (library has them), per-model yaw table is in `CAR_MODEL`, wheel spin and truck/bike check
<!-- Add new ideas here; move them into the sections above when you plan them. -->
- [ ] Radio stations with original synthesised music while driving
- [ ] Recorded ambience and vehicle sounds (CC0) in the asset library
- [ ] Save slots and a pause menu with settings
- [ ] Armour/health not saved; hospital as a health shop; armour-piercing enemies; supplies on the minimap
- [ ] Show towers/landmarks on the minimap; helicopter or rooftop missions on the 102 m tower; carve more building kits (brownstone, midcity, industrial) into small library files

## Desktop combat fixes — 2026-12-02

- [x] Space fires while on foot and remains the handbrake in a vehicle.
- [x] Freeze pedestrian route movement on death and animate the fall.
- [x] Armed officers respond from one wanted star at a visible pursuit distance.
- [x] Show a motorcycle rider and align the motorcycle model to its travel axis.
- [x] Show a death screen and restart at the hospital with Enter or Space.
- [ ] Replace the procedural fall and generic seated rider pose with dedicated rig-compatible animations.


## Stores, patrols and collisions — 2026-12-02

- [x] Rotated metre-scale vehicle footprints for cars, buildings, traffic and pedestrian contact.
- [x] Harbor Arms sells guns and ammunition. Harbor Motors delivers purchased vehicles.
- [x] Preserve gun inventory, ammunition and vehicle ownership across reloads.
- [x] Normal police cars and walking patrols respond to crime.
- [x] Add a longer browser session and multi-seed mixed-input simulations.
- [ ] Add authored store interiors and more vehicle dealer stock.

## 2026-12-02 animation and wanted follow-up
- [x] Fix wanted levels clearing immediately after a long peaceful session; reset crime search grace and test one-shot dispatch.
- [x] Add licensed authored death, jog, sprint, pistol aim/fire/reload and driving clips for both adult rigs.
- [x] Replace full-length weapon shot lines with brief muzzle bloom and impact debris.
- [ ] Dedicated motorcycle handlebar/lean poses and two-handed weapon grips; blend animation transitions.

## CI follow-up — 2026-12-03

- [ ] Reproduce software-WebGL weapon switch/fire timing instability without weakening assertions. Auto-merge run 47010182617 needed one retry at `harbor-city.e2e.ts:184`: shotgun ammunition stayed at six for the five-second wall-clock polling budget after switching. Local full suite passed first try; deployment verification also passed this test. Investigate simulation cooldown timing versus render throughput/input behavior, retain the ammunition-change assertion and actual player-flow coverage, and compare unchanged main under the same worker load.

## 2026-12-03 additions · Harbor Training Yard and aimed combat

- [x] Ship the new 24 × 26 m data-driven Harbor Training Yard at (0, -271): three reactive steel plates, two cover heights, concrete backstop, sign/firing line and minimap/wayfinding. World content growth is due after the previous carjacking-only additions log; verified live in 39b8deb, including reactive hits and physical cover.
- [ ] Dedicated strafe/backward locomotion and long-gun support-hand/finger poses. Aimed walking now keeps the firearm hold above an authored walk cycle, but sideways/backward footwork is approximate. `male-kay-ranged.glb` was tested on the police player and produced spread arms; it is not enabled. Recalibrate/visually validate before integrating that pack.
- [ ] Audit NPC `equipHand` for the same assembled-pistol selection and mirrored-scale issue fixed in the player weapon view. No NPC/shared actor helper was changed in this session.
- [ ] Unify legacy assisted hip-fire's 2D hit geometry with the new 3D aimed cover path, including civilian vehicles and target heights. Keep existing aim assistance and add explicit regression fixtures rather than weakening assertions.
- [ ] Add projectile collision for decorative street furniture beyond the existing solid building/vehicle/training-yard colliders; preserve a cheap rendering/physics path.
- [ ] Broader software-renderer optimization remains needed. A brief 1280 × 720, quality=low, SwiftShader comparison sampled baseline 4.4 FPS / 193 draws per frame / 178 MB JS heap versus new 5.4 FPS / 189 draws / 183 MB. This is a short sequential sample with cache/noise limits, not a guaranteed speedup or GPU-memory measurement.


### Police impact release proof · 2026-12-04

Release `45a41378e6e089ad37838532b40a22744f3e68b0` merged to main and deployed through successful Pages run 47316749414. The complete local suite passed 360 unit and 61 browser tests; public HTML module hashes matched the tested build. Live native vehicle acceleration ran over an officer, raised wanted heat, and left a fixed authored fallen body (hip 0.26 m). No runtime errors. Module `harbor-city-irtDjED_.js`.
