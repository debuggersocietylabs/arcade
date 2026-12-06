# Harbor City

## 2026-12-04 · Civilian reactions (deployed and verified)

Deployed `45a41378e6e089ad37838532b40a22744f3e68b0` through Pages run 47316749414 (successful). Full local and release validation passed 360 unit and 61 browser tests; live module `harbor-city-irtDjED_.js` matched the tested build. A real nearby shot verified flight with authored gait, 2.76 m of travel in 0.6 seconds, recovery, saved ammunition and no runtime errors.

Civilian survivors within 32 metres flee firearm reports (including police), within 18 metres flee a nearby death, and within 45 metres flee a vehicle explosion. Fear lasts 8/10/12 seconds and refreshes within that bound. They choose an away-facing direction on their existing sidewalk loop, check physical solids and vehicles, try the opposite route if blocked and wait for passing cars. No witness/heat rule or save-format change.

Actual travel speed selects the existing authored adult walk/jog or idle: panic runs at 4.6 m/s with cadence matched to the same 2.9 m/s jog calibration used in Last Sightline. A fallen person's position remains frozen, and fear is cleared for the victim. No new models or animation downloads are needed; the existing MIT adult rigs/actions and visible library credits remain.

Ten new pure regressions and two native-input desktop/touch cases cover alarms, non-events, police reports, death/blast propagation, bounds/recovery, route blocking, moving leg bones, visible travel and saved ammo. The longer mixed driving/shopping/combat/restart flow now also asserts finite crowd state and bounded fear/gait. Full local `CI=1 npm run check` passed typecheck, 345 unit tests, production build and all 57 browser cases (17.5 minutes, no retries). Full-suite and public verification passed; only the two delivered milestones were checked off. Broader navigation, social behavior and animation follow-ups remain open.

Next additions: world/map content growth is due. Crowd separation, transition blends, district navigation and civilian witness calls remain open.

## Verified combat and world corrections — 2026-12-03

Verified on the public deployment at `93cb901e5f3aad6dc4cdf13708df27c5683a113c`; Pages run 47248842459 succeeded. Full validation passed 335 unit tests and 55 Chromium cases. Live HTML module hashes matched the tested build, and native-input flows passed without runtime errors.

- [x] **[fix] Hold gestures:** double-W sprints only while W remains down; release stops sprint. Double-click and hold the second press aims; release exits. Shift has no aim binding. Keep V/touch AIM, plain view dragging and camera-directed movement. Default armed third-person crosshair and shots share camera sight geometry.
- [x] **[fix] Visible police response and damage:** cruisers stop and deploy adult crew before shooting. Render every simulated officer and cruiser (including wrecks beyond the former seven-car pool), block gunfire through intervening vehicles while allowing shots through the pursued driver’s windows, show a fading red screen-edge pulse on damage, preserve health/WASTED/restart.
- [x] **[fix] Match visible world boundaries:** preserve glTF handedness, model-centering offsets and every root; fit vehicles to physical dimensions. Use actual convex tower base hulls for walking, driving, sight lines and low-quality facades. Generate visible street furniture and tight trunk/base/rotated furniture colliders from one table. Verify high/low scenes and mixed driving.
- [x] **[add] Shootable vehicles:** material hit flash, smoke below 45 HP, one pooled explosion and an immobile/non-enterable wreck. Keep smoke and blast cores above the opaque bodywork, verify them against the actual rendered roof, and reset pooled spark scale before every shot. Preserve pickup/save/inventory behavior and police rewards.
- [x] **[fix] Impact and tree quality:** published CC0 Kenney muzzle/dust/spark/scorch/flame/smoke masks; bounded effects and persistent fading surface marks, no bullet lines. Replace tree-kit tiles with individually grounded Poly Haven trees; full geometry in normal quality, light LODs in low quality.

Remaining visual limitations: low-detail foliage remains sparse; preserve low-quality software-rendering viability rather than marking performance complete. Convex building footprints approximate concave courtyards; dedicated collision meshes and authored door-opening/exit transitions remain follow-up work. Dedicated motorcycle/hostage clips are still missing.

**Type:** 3D · **Status:** playable · **Created:** 2026-11-26

## Previous desktop update — 2026-12-03 (superseded controls)

- Plain primary drag looks around; hold **Shift** or toggle **V** to aim. **Space** fires on foot and remains the vehicle handbrake. Touch AIM is preserved.
- Double-tap **W / Up** within 280 ms toggles **autorun**; it continues after release and follows the dragged view. **S / Down**, another double-tap, blur, entering a vehicle or defeat stops it. Run speed is 10 m/s versus walking 2 m/s; Shift now exclusively controls aiming. Rules live in `desktop-controls.ts` with unit and actual-input browser tests.
- Police proximity never arrests. Actual damage depletes health; `Law.defeated` holds health at zero and prevents repeated defeat events. The view shows the authored fall and **WASTED** for 3.5 seconds, then `restartAfterDeath` applies the existing hospital fee/recovery once. Enter/Space cannot skip it. Persistent save schema and legacy bust statistics are unchanged.
- `status-view.ts` / `status.css` replace only this game's stat boxes with accessible health/armour bars, cash, wanted stars, clock/weather and weapon/speed. New native-input tests exercise police gunfire through defeat/recovery and camera-directed autorun.
- `frame.ts` now consumes elapsed time with bounded <=50 ms physics substeps (at most one second of catch-up), so slow rendering does not slow travel, weapon cooldowns or police response. Event queues survive substeps and defeat stops remaining steps. Three pure regressions compare full state with ordinary small steps, check 10 m/s travel/walls, cooldowns, invalid time and bounded defeat. Browser input coverage asserts a one-second frame advances one simulation second. Rendering FPS itself remains a separate performance backlog item.

Public release: Shipped in 5b9374d; full local check passed 317 unit / 52 browser tests without retries. Pages run 47148738701 succeeded. Both public game script hashes matched the intended release and native-input live flows passed without runtime errors.

CI reliability follow-up: the branch check needed one Playwright clock-handoff retry; the Pages check needed one garage-timeout retry. These are recorded in BACKLOG.md.

## Vision
A realistic, GTA-style open-world game that keeps growing in complexity and map size. Original names and no real
brands; no child characters. Realistic assets come from the shared library (CLAUDE.md "Assets"). See BACKLOG.md.

## Current state (v10, 2026-12-02): carjacking
- **Hijacking** (`hijack.ts`, pure): on foot, **E** (or tap/ENTER) beside a parked car enters it as before; otherwise beside a moving AI car (<=3.4 m, <=13 m/s) steals it: a new player `Vehicle` of the same kind keeps its speed/heading, +1.1 heat, toast, and the traffic slot respawns elsewhere (`world.hijacks`). Views are created lazily in `game.ts` for vehicles added at runtime. Hooks: `command('jack')`, `getState().hijacks`. No visible driver yet.

## Previous state (v9, 2026-12-01 22:10): downtown skyline from library towers
- **Downtown** (`downtown.ts`, pure): the centre 4x4 blocks hold 16 landmark towers (`State.towers`, plan table `PLAN`), tallest (102 m glass office) in the middle, scaled to fit 36 m. They replace the generic lots/parks of those blocks *after* the RNG loop (street layout per seed unchanged); each adds a `prop` collider. Hook: `getState().towers`.
- **Rendering**: high quality loads library `buildings/downtown-towers.glb` (9 towers carved from the CC-BY downtown set by `arcade-assets/tools/towers.mjs`, 3.7 MB; origin = footprint centre on ground), clones the named `tower-*` roots, PBR windows get a night emissive. Low quality (software GL) draws the same footprints as procedural facade slabs so the skyline and collisions match.

## Previous state (v8, 2026-12-01 PM): officers on foot, library street lamps
- **Officers on foot** (`officers.ts` pure; `Law.officers`): from 2 stars up to 2/3/4/6 officers (police-male/female library skins) spawn 38-68 m away, run at you (5.4 m/s, slide along walls), stop at 15 m with line of sight and shoot (45% hit on foot, 30% in a car; 7 dmg, softened in cars; `copShot` events draw tracers). Shooting them: 60 HP, +$60, +1 heat; they lie 10 s then vanish. One within 2.6 m of a still player counts toward BUSTED. They leave when heat is gone and they are >40 m away. Hook: `getState().law.officers`. Animations only idle/run (no aim pose).
- **Street lamps**: library `props/street-lamp-01` (7.2 m, lantern on top, glow sphere at the head) replaces the old CC0 lamp in high quality; low quality keeps `assets/props/streetlight.glb`.

## Previous state (v7, 2026-12-01): armour, supplies, library street furniture
- **Armour + supplies**: `law.armor` (0-100) soaks 70% of each hit (`applyArmor`); first-aid kits (+60 HP) and body-armour pickups (+60) lie around the city and quay (`State.supplies`, respawn 120 s, on foot, kits ignored at full health). HUD shows Armour when >0. Hooks: `command('hp:N')`, `getState().supplies`, `law.armor`.
- Hydrants, benches, bins, utility boxes and concrete barriers are library models (`libPlace` in game.ts scales by bounds); old KayKit bench/hydrant/trash removed.

## Previous state (v6, 2026-11-30 night): arsenal and sky
- **Weapons** (`law.ts` `WEAPONS` table, pure): pistol, SMG (full-auto, spread), shotgun (7 pellets, slow), bat (melee, 2.6 m). **1-4** or **Q** switch owned weapons (digits 1/2 buy upgrades only while driving), touch GUN button cycles; **X/F** fire. Each weapon keeps its own magazine/reserve (`law.stash`). Weapon pickups (`State.weaponPickups`, orange ring + floating model, respawn after 90 s) lie on pavements and the quay: first pickup auto-equips with a full mag, later ones add ammo. Models are normalised to real length in `lawview.ts` (longest axis -> hand z). Hook: `command('give:smg|shotgun|bat')`, `getState().law.weapon/owned`. Owned weapons are NOT saved yet.
- **Sky dome** (`skydome.ts`, pure colours in `skycolor.ts`): vertex-coloured dome following the camera: horizon = fog colour, deeper zenith, sun glow, overcast greying. Use emissive (not diffuse) white with vertex colours on `disableLighting` materials.

## Previous state (v5, 2026-11-30 evening): law, guns and the harbor
- **Wanted level + police** (`law.ts` pure, `lawview.ts` view): heat -> 0-5 stars (HUD stars). Crimes add heat: killing/running over pedestrians, shooting, crashing, wrecking cruisers. Police cruisers (library `fairheaven-police`, red/blue sirens) spawn 80-110 m away and chase along the road grid (`steerTarget`), ram you, run you over on foot; stopped/on-foot next to a cruiser for 2.4 s = **BUSTED** (fine, back at start); health 0 = **WASTED**. Heat fades after ~4 s out of sight.
- **Pistol** (library `service-pistol`, on the right hand): **X** (hold) fires with auto-aim cone and hit-scan (walls block, tracer + muzzle flash + synth shot), **R** reload, 12/mag + reserve ammo; kills drop cash and ammo. Touch: FIRE button. Dead pedestrians lie flat for 25 s. On foot only.
- **Harbor district** (`harbor.ts`, `layout.ts`): quay south of the street grid (z down to `Z_MIN`): warehouses, stacked containers, 2 gantry cranes, wooden piers, buoys, water plane, 14 cash pickups. Layout constants live in `layout.ts` (no imports) to avoid import cycles.
- Test hooks: `command('heat:N' | 'fire' | 'reload' | 'copnear' | 'face:rad' | 'cam:rad' | 'dcam:x,y,z,tx,ty,tz')`; `getState().law`.
- Fixed: thin-instanced sets created late (harbor props) did not draw until `thinInstanceBufferUpdated('matrix')` was called; both helpers now call it.

## v4 state (2026-11-30): realism pass
- Player and pedestrians are realistic library characters (`people.ts`, Rocketbox animations retargeted). Vehicles are library models (`CAR_MODEL` in `game.ts`, yaw -90 deg), paint changes only `*Bodymat` materials. Road/sidewalk/grass use library textures. Old KayKit cars, robot and 3 textures removed.
- Pedestrians: skinned actors (30 high / 10 low quality), not thin instances; others simulate invisibly.

## v3 state (2026-11-29)
- **Garage** (`garage.ts`): blue pad + CC0 garage building on the avenue west of the centre. Roll in slowly: keys **1/2** (or tap the panel) buy Engine (+8% top speed, +10% accel per level) and Tyres (+9% steering grip, softer wet-road penalty), 3 levels each ($150/320/600, $100/240/480). Applies to any car you drive; persisted in the save (`upgrades`).
- **Checkpoint races** (`missions.ts` kind `race`): 5 short legs, +3 s per checkpoint, high pay. 9 job boards now.
- **Traffic lights** (`lights.ts`): shared 2-phase signal (9 s green, 1.6 amber, 1.2 all-red). AI cars stop at the line on red/late amber; poles + lamps at every junction. The player is not forced to obey. `getState().signal`.
- **Sky**: drifting clouds (lit by the time of day, thicker in rain) and a night star field. **Lightning** during heavy rain: flash, jagged bolt, delayed thunder (`command('strike')`).
- **Orbit camera**: drag (mouse or finger) to orbit and tilt; persists on foot, eases back behind the car when driving. Fixes the "no mouse look" issue.

## v2 state (2026-11-28)
- **Sound** (`src/shared/audio.ts`, WebAudio synth, starts on first key/tap): per-vehicle engine pitch, tyre squeal, rain bed, city hum, horn (hold H), crash thud, coin/job/checkpoint/paint jingles. **M** or the speaker button mutes (persisted).
- **Weather** (`weather.ts`): rain fronts on a deterministic schedule (`?rain=0..1` forces it). Rain streaks around the camera, overcast grey sky and fog, wet dark tarmac with specular sheen; wet roads reduce turning grip and braking (`gripFor`/`brakeFor`). HUD shows the sky.
- **Paint shop + economy** (`shop.ts`, `save.ts`): pink booth with a canopy on the avenue east of the centre; roll in with a car to respray it for $60 (cycles 10 colours, once per visit). Cash, jobs done and paint persist in localStorage (`arcade:harbor-city:save`; paint keyed by seed:vehicleId).
- **Taxi fares**: new two-stop job kind. 8 job boards now.
- **Tyre smoke** puffs on handbrake/hard cornering. Camera-relative on-foot movement (camera only swings round when you walk straight ahead).
- Test hooks added: `command('rain:X' | 'cash:N')`, `getState()` has `rain`, `muted`, `shop`, `paintedCars`, `soundOn`.

## v1 state (kept for reference)
- Procedural 8x8-block city (`?seed=N`): textured asphalt/paving/grass, zebra crossings, lane dashes, ~250 buildings merged into ONE mesh
  with procedural window facades (`art.ts`), lit windows + street lamps + lamp pools at night, CC0 trees/fountains in parks,
  benches/bushes/hydrants/bins/dumpsters on sidewalks, rooftop water towers, blob shadows, GlowLayer bloom (high quality only).
- **Day/night cycle** (`daynight.ts`, 8 real minutes per day, starts 09:00; `?time=H` to set the hour). Sky/fog/sun/ambient follow the clock, windows light up, headlights on at night.
- **Vehicles with their own handling** (`VEHICLE_SPECS`): sedan, hot hatch, wagon, taxi, truck (heavy), scooter (nimble). CC0 glb models, parked around the city.
- **Traffic** (`traffic.ts`): 26 AI cars drive right-hand lanes, turn at junctions, brake for cars/players ahead. **Pedestrians**: 44 little robots walk sidewalk loops, wait for passing cars (thin-instanced).
- **Jobs** (`missions.ts`): 6 yellow beacons (courier / express / city tour). Drive in to take the job, reach the green beacon(s) before the timer ends; time bonus, crashes cost 2.5 s, rank grows with deliveries (+10% pay per rank).
- **Minimap** (heading-up, shows traffic, parked cars, cash, job spots, goal arrow), mission panel, toasts, clock in the HUD (`ui.ts`).
- **Touch overlay**: virtual stick + ENTER + BRAKE (auto on coarse-pointer devices, `?touch=1` to force).
- Camera is pushed out of buildings (no more clipping through walls).
- On foot: the CC0 robot character with idle/walk animation. Cash coins are the CC0 coin model.
- Pure rules: `logic.ts`, `missions.ts`, `traffic.ts`, `daynight.ts`, `world.ts` (24 unit tests). E2E: drive, take+finish a job, night render, touch overlay.
- Test hooks: `getState()` (mode, vehicle, hour, mission, spots...), `command('tp:x,z' | 'hour:H' | 'interact' | 'hide-intro')`.
- `?quality=low|high`: software WebGL (SwiftShader/llvmpipe) auto-selects low (no GlowLayer). `?quality=high` forces it for screenshots.

## Roadmap
The work queue is **[BACKLOG.md](BACKLOG.md)** (realism overhaul first, then map expansion and the feature list).

## Technical notes
- **Low quality** (`?quality=low`, and automatically without a GPU): half-resolution rendering, `.lod.glb` vehicles and people. CI renders in software, so anything heavy added to the scene needs a cheap low-quality path or the e2e tests time out there (they ran at about 1 fps before this).
- Coordinates: X right, Z forward/north. Heading 0 faces +Z, positive turns toward +X. Forward = (sin h, cos h).
- Modules: `game.ts` (scene/loop), `art.ts` (facade texture, merged city mesh, thin-instance model helper), `ui.ts` (minimap, job panel, touch). Roads are implicit: the city is a grid, road centre lines at `roadLine(j)`, blocks at `blockCenter(i)`. Collision is circle-vs-AABB (`resolveBuildings`).
- Static scenery uses thin instances (sidewalks, lane dashes) and frozen instanced buildings: keep new scenery batched.
- If the world grows, chunk/stream it rather than raising BLOCKS a lot (perf in software-WebGL CI is poor).

## Known issues
- Towers: facade orientation is a guess (quarter-turns in `PLAN`); street-level entrances are not modelled/enterable; tower collision is a plain box; no night window-lighting variety (uniform emissive). Low quality shows generic slabs, not the library models.
- Pistol aiming/firing/reload and officer firing use retargeted Quaternius clips. Finger grips, two-handed SMG/shotgun poses, and barrel alignment still need refinement. Drive-bys are not possible yet.
- Minimap does not draw the harbor (base map covers the street grid only). Piers are decorative (the world clamps at the quay edge). Traffic/pedestrians do not enter the harbor.
- Police chase uses grid routing only: they can lose you on the quay and bunch up behind containers.
- Paint multiplies the CC0 texture so colours are approximate (windows tint too). Cash coins respawn on reload (spawn coin = +$70 each load).
- Traffic lights: cars already past the stop line may block the junction; the player is never forced to stop. Light poles overlap the street-lamp poles at two corners of each junction.
- Clouds/stars are thin-instanced and unfogged; the sky dome is a plain gradient (no HDRI, no star field, no cloud texture).
- Not hearable in CI: audio is verified only by the `soundOn` hook, tune the mix by ear.
- Traffic cars cut through the junction centre when turning; they can get stuck behind a parked player car (deadlock breaker creeps after 6 s).
- Wheel spin disabled on library cars. Truck and motorcycle model scale/orientation unverified visually.
- Stick overlaps the minimap when `?touch=1` is forced on a wide desktop window (phones are fine).
- Status is `playable` (missions, touch, ambient life, sound all exist).

## 2026-12-02 · Wanted persistence and animation quality

New crimes reset the search timer, peaceful time no longer counts as hidden pursuit time, and cooling starts only after 18 unseen seconds. Added exact-threshold regressions and a browser test that verifies dispatch after a single heat increase. Authored CC0 Quaternius death, jogging, sprint, pistol and driving clips now use the existing adult Rocketbox rigs. Walk/run movement is 2/5.5 m/s, with animation rates matched to travel speed. Muzzle bloom and impact debris replace long luminous tracers.

Remaining: dedicated motorcycle lean/handlebar and finger-grip poses, two-handed weapon clips, animation blending, and better police navigation around the harbor. Driving uses an authored car-driving pose as an interim bike pose.

## 2026-12-02 · Deferred user requests

See [BACKLOG.md](BACKLOG.md) for the authoritative scheduled-session queue. The user requested that the remaining loading, aiming, animation and gameplay changes be queued rather than implemented in this session. Existing behavior is unchanged; only previously verified work is checked off.

## 2026-12-03 · Loading feedback repair

The initial HTML now shows an animated ring/activity bar before JavaScript executes. Stage messages cover model loading, high-quality towers and lighting/first-frame preparation. This is deliberately indeterminate: model download bytes cannot measure GPU and scene preparation. Reduced-motion users get static status feedback. The loader clears on successful first render or startup failure; failed initialization disposes the engine and exposes the existing fatal message and Arcade link. No game rules, assets or saves changed.

New browser coverage delays scripts, models and textures independently, checks actual animation, verifies first-frame readiness and keyboard/touch play, and aborts models to check error cleanup. The longer mixed-action and single-crime wanted regressions remain required. Remaining queue: run/animation verification, third-person aiming (adding session), vehicle damage (adding session), and police navigation around the harbor.

Release verified: commit `73f038eab6a640628be2d1c9f406b2d9cbbcecc5`, auto-merge run `47010182617`, Pages run `47011209561` (successful). Live HTML loaded `games/harbor-city-D2VIgw7_.js`, matching the tested production build. Verified animated loading, transition to play and real keyboard vehicle entry/driving/braking/exit with no runtime errors. Local full suite passed 265 unit and 39 browser tests without retries. Remote branch CI needed one weapon-switch/fire retry; Pages verification needed one unrelated Last Sightline pursuit retry. Both finished successfully; no assertions were removed or weakened. Weapon timing follow-up is in the backlog.

## 2026-12-03 · Additions: third-person aiming and Harbor Training Yard

Hold the primary mouse/trackpad button to enter a shoulder view and drag to look; V or the AIM button toggles the stance, including touch. Space/X or FIRE shoots, E still enters/exits vehicles, and Space remains the driving handbrake. Aim uses a walking stance; release aim for Shift sprint. Crosshairs show the current camera ray, while a separate 3D muzzle trace prevents firing through nearby cover. Manual shots do not snap onto another pedestrian. Camera obstruction behind the player prevents backwards shots. Short keyboard and touch fire taps now execute even if they fall between rendered frames.

The harbor gains a reserved 24 × 26 m training yard at x=0, z=-271, reached from the central avenue south through the warehouse gap. A white bullseye on the minimap and distance text lead there. Three steel plates register per-session hits, wobble and ring; hits on the plates do not add crime heat, but ammunition/cooldowns and ordinary crimes still apply. The yard has low/high licensed concrete barriers, real collision back/side walls, a textured backstop and firing-line/sign content. Practice hit counts reset on reload; inventory/ammunition retain their existing saves. Map bounds are unchanged; this is functional world-content growth in the existing quay.

Weapon rendering now selects one assembled pistol from the source kit, excludes spare variants/magazines/ammunition, compensates mirrored rig scale, and aligns the calibrated barrel axis with the aim point after animation. Muzzle effects originate at the held barrel and use real elapsed time. Torso pitch and an authored upper-body hold are layered over walking legs. Dedicated strafe/backward and long-gun grips remain in the backlog; the optional KayKit rifle retarget did not look correct on the police rig and was left unloaded. No shared actor API, asset file or save schema changed. Existing library credits remain visible; source asset URLs for the concrete barrier and tested optional animation pack returned HTTP 200.

Focused coverage: fifteen new pure geometry/combat/world-layout cases and three browser scenarios covering real mouse/keyboard/touch aiming, a short Space/FIRE tap, plate hits, cover obstruction, visible pistol components/physical length/barrel direction, lower-leg animation, a moving pedestrian/wanted response, blur cleanup, driving and ammo preservation across reload. Full local check passed: 287 unit and 45 browser tests, no retries. Auto-merge 47073519732 passed all 45 browser tests and merged 39b8debab8903563fe985c98936c06017c65a5a1. Pages 47074981907 succeeded (44 first-pass browser successes and one unrelated Hue Hush retry). Live HTML script games/harbor-city-BGUVoJZ-.js matched the tested build. Real mouse/Space hit the centre plate, high cover blocked the second shot, mouse release removed the reticle and 10 rounds persisted across reload; runtime errors were empty. Live training/cover screenshots inspected. Remaining animation and performance follow-ups remain unchecked.


## 2026-12-04 · Police vehicle impacts

Officers on foot now use the same moving-vehicle footprint and speed threshold as pedestrians. Forward or reverse impacts above 5 m/s invoke the existing officer damage/death path: authored collapse, fixed body position, wanted heat and a single reward. Dead officers are skipped on later contact; slow or adjacent non-contact vehicles do not down them. Nearby civilians react to an officer casualty just as they do to a pedestrian casualty. No save or control changes.

Four focused rule tests and a real keyboard-driven impact/fall browser regression pass. Full-suite and public verification passed; see the release proof below.

Full combined `CI=1 npm run check` passed: typecheck, 358 unit cases, production build and 61 browser cases (19.2 minutes, no retries). Public verification remains pending.


### Public verification · 2026-12-04

Release `45a41378e6e089ad37838532b40a22744f3e68b0` merged to main and deployed through successful Pages run 47316749414. The complete local suite passed 360 unit and 61 browser tests; public HTML module hashes matched the tested build. Live native vehicle acceleration ran over an officer, raised wanted heat, and left a fixed authored fallen body (hip 0.26 m). No runtime errors. Module `harbor-city-irtDjED_.js`.


## 2026-12-05 · Police clearance repair (under validation)

Responding cruisers now resolve against building/facade/round-prop geometry and other vehicles with the same oriented sedan footprint as their visible models. Parked civilian vehicles retain their position. Deployed cruisers keep their heading instead of rotating under their exiting crew. Driver ramming and existing damage/heat rules are retained. Whole door paths are checked against buildings, street furniture and other vehicles; each officer ignores only their own cruiser while emerging. Obstructed doors wait, and an interrupted exit pauses without firing until clear. No new features, art, controls or save-schema changes.

Seven rule regressions failed on unchanged main; nine focused rules now pass, including physical side/nose clearance, parked cars, frozen headings, one/both blocked doors, obstruction during exit, thin path props and convex/circular geometry. Native desktop and touch cases reproduced the two-officer clipping error on the public baseline; traces were retained. The new desktop flow confirms the car and officer stay outside a parked car, walks the player out of cover, verifies officer gunfire reduces health, and retains ammo across reload. Its first draft incorrectly expected damage behind cover; touch also had a wrong selector. Both fixtures were corrected with their behavior assertions retained. Full suite and public verification pending.

Broader police detours and authored seat/door animations remain incomplete; do not treat clearance as a full navigation overhaul. Low-end render profiling remains open. Existing wanted persistence, cruiser crew gunfire, run-over falls, long mixed free roam, stores, ownership, death/restart and touch regressions remain required.


A first full-check attempt passed all369 units but the pre-existing V-aim visibility case failed twice before police activity, so that attempt was stopped and was not green. A separate native keyboard/touch repro against unchanged public main confirms the underlying presentation gap: while frame delivery is paused, logical aim immediately becomes true but the reticle data attribute and aim button remain false. Keyboard, double-click hold/release and touch toggle now refresh stance feedback synchronously; the normal loop still owns cover/shot geometry. Existing pure input rules and all original V/shot/pose/save assertions are retained. Two additional native browser regressions cover the no-render interval. Final validation remains pending.


Final local 2026-12-05 gate passed: typecheck, 370 unit tests, production build and all 65 browser cases (22.0 minutes; zero retries). Both clearance and frame-independent aim-feedback regressions are included. Deployment and live verification remain pending; broader navigation, portrait HUD overlap and visual/performance audits stay open.


## Public release — 2026-12-05

Merged source `6f4e4698717850c6f6fce0aa0693727704a3cada`. Pages run [47468133221](https://github.com/debuggersocietylabs/arcade/actions/runs/47468133221) succeeded, including all 370 unit / 65 browser cases (browser phase 14.5 minutes, no retries). The native public checks used `https://debuggersocietylabs.github.io/arcade/games/harbor-city/` with the release SHA query and asserted live module `harbor-city-BtoQGtb3.js` on each boot. All four passed without retries (1.9 minutes): paused-frame V/double-click/touch feedback, desktop parking/free-door emergence/no overlap/stable heading/visible gunfire damage/save reload, and native-touch entry/exit/aim. Inspected both retained screenshots. No runtime errors were recorded.

Only these two verified milestones are checked off. Crowded route planning, authored seat/door transitions, the portrait job/wanted-banner overlap, low-quality cruiser-front appearance and broader performance work remain open. No new assets, features, deployment changes or other-game edits were made.


## 2026-12-05 · Working harbor freight yards (under validation)

West Quay Dispatch (-78,-270) and East Quay Receiving (78,-270) add functional harbor content. Follow the teal marker: stop a car/van to load, carry it in the assigned vehicle, then stop to unload. Three-second handling resets on movement/exit; three-minute deadline, collision/vehicle-damage cargo condition, one $180 intact payout and cooldown. Cash, earned totals and completed jobs use the existing v1 save; active freight resets on reload. Death/wreck/lost vehicle cancel without pay, and regular city jobs do not compete.

Warehouse/container generation reserves both city approaches; paint marks the clear cross-quay lane north of the training yard. Published CC0 wooden crates and hand trucks use fitted geometry and matching solids, LODs for low quality, retained library credits, original signs and pulsing loading signals. Cargo travelling on vehicles and adult worker handling animations are not implemented. Eight focused rule cases pass; complete browser/full-suite and live proof before checking off. This session grows functional world content, so the next additions session may focus on another substantial feature without mandatory map growth.


Final combined `CI=1 npm run check` passed: typecheck, 378 unit tests, production build and all 67 browser cases (23.3 minutes), with no retries. Both cargo cases and the longer mixed-action/police/shops/save regressions passed. Final yard screenshots were captured; tested module is `harbor-city-DReZyKqm.js`. Publication and public native verification remain pending.


## Freight release completion recorded 2026-12-06

Source [`726b25ef11fe6f5944a55e9019c1344705909d6d`](https://github.com/debuggersocietylabs/arcade/commit/726b25ef11fe6f5944a55e9019c1344705909d6d) was deployed successfully by [Pages 47476180079](https://github.com/debuggersocietylabs/arcade/actions/runs/47476180079). Local and merge gates passed 378 unit and all 67 browser cases without retries. Pages passed 378 units, with 66 browser cases passing first try and one aim-feedback startup retry (waiting for scene readiness; the same-source retry passed in 7.8 seconds). No assertions or time limits were weakened.

Before the Cloud environment became unavailable, both native public cargo checks passed without retries (2.7 minutes), asserting `harbor-city-DReZyKqm.js` on each boot at https://debuggersocietylabs.github.io/arcade/games/harbor-city/. Desktop driving/braking/entry/exit covered interrupted loading, unloading, one exact payment, finite state, ownership and saved cash/job totals. Normal-quality landscape touch covered loading and cancellation on defeat. Both public screenshots were inspected; no runtime errors were recorded.

Cargo remains logical/session-only. Cargo mounted on vehicles, worker handling animations, richer destinations, dispatch cooldown clarity, warehouse/container models, HUD clearance, startup observability and broader performance remain queued. This addition satisfies the world-growth requirement; the next additions session may focus on another feature, with world growth required again no later than the following additions session. See progress/log/2026-12-06-harbor-city-blocked.md for the completion receipt and the separately blocked fixes run.
