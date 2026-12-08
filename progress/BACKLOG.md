# Backlog

## Harbor City execution blocker — 2026-12-08
- [ ] [infra] Restore/reselect the Cloud executor before Harbor City gameplay work. Actual execution reports unavailable despite running status metadata; diagnostic history is empty. No gameplay fix or deployment occurred in this run. Resume from [the game checkpoint](../games/harbor-city/SESSION_CHECKPOINT.md), audit local edits first and preserve earlier completed releases. See [the dated blocked record](log/2026-12-08-harbor-city-blocked.md).

The persistent work queue for autonomous Claude sessions (and humans). Read it at the start of every
session, update it before you finish. Keep items small enough to finish in one session.

Format: `- [ ] [tag] description` → mark done with `- [x]` and move to **Done** (keep the last ~20 there).
Tags: `[idea]` new game idea · `[game:<slug>]` work on an existing game · `[bug]` defect · `[infra]` shell/tooling/CI.

- [ ] [bug] [game:snowdrift-shift] Duplicate CI 47241731979 observed the unchanged startup-position assertion at -2.23783344 versus > -2. Reproduce with deterministic input timing before altering rules or expectations.

## Last Sightline fixes — 2026-12-06
- [ ] [game:last-sightline] Publish elapsed-time keyboard aim and clean run-boundary input after focused/full validation and real public input checks. Preserve mouse/touch, shots, saves and the Endless-only quality gate.

## Harbor City fixes blocked — 2026-12-06
- [x] [infra] Cloud execution recovered at the start of the later 2026-12-06 Last Sightline session (fresh checkout/npm/Chromium and actual inputs worked); the earlier Harbor City fixes run remains blocked/failed in its dated record. Original blocker: restore the selected Cloud executor before resuming Harbor City fixes. The execution tool reports the environment unavailable despite status metadata reporting running; diagnostics contains no retained record. No new gameplay fix was implemented or tested in this run. See the dated blocked-run log.
- [ ] [game:harbor-city] Investigate the Pages 47476180079 scene-ready startup timeout; the same-source retry passed. Preserve assertions/time limits and capture asset/stage errors.

## Harbor City freight additions — 2026-12-05
- [x] [game:harbor-city] Published freight yards, cargo handling/condition/reward rules and licensed yard details in `726b25e`; Pages 47476180079 succeeded and both public native checks passed against the tested script. This satisfies the current world-growth requirement.

## Harbor City fixing session — 2026-12-05
- [x] [game:harbor-city] Published physical cruiser/parked-car/wall clearance, stable deployed headings, blocked-door crew paths and immediate aim feedback in `6f4e469`. Full 370-unit/65-browser gates and four public desktop/touch cases passed; Pages 47468133221 succeeded. Broader navigation and authored exit transitions remain open.

## Active follow-ups — 2026-12-04
- [x] [game:harbor-city] Published the user-requested pedestrian-equivalent officer run-over fix with stationary authored falls.
- [x] [game:last-sightline] Published adaptive escape alleys, coherent plaza/model placement, invisible waiting-target rejection and the latest one-button Endless rules (one civilian / three escapes, persisted best); preserve the single-scene quality gate.
- [ ] [infra] Pages 47302993739 attempt 1 exceeded the unchanged five-second Echo Bat traversability test budget; source was unchanged. Failed-job retry succeeded (345 units; 56 first-try browser cases plus one existing rain/paint/save retry). Deployment succeeded; retain timing-flake investigation without weakening another game’s test.

## Harbor City additions — 2026-12-04
- [x] [game:harbor-city] Validated and published civilian gunfire/death/blast reactions and authored fleeing/blocked-idle gaits; retain navigation and transition follow-ups. Next additions must grow world content.

## Delivered combat/world release — 2026-12-04
- [x] [game:harbor-city] Verify and publish gesture, vehicle damage, visible cruiser crew, world collision/model placement and particle/tree corrections. Detailed milestones and remaining limitations are in the game backlog.
- [x] [game:last-sightline] Verify and publish scope-required firing and licensed ground-impact effects. Audit inherited background tower source offsets separately before moving rooftop scene geometry.

## Ideas for new games
- [x] [idea] **Plaza Rinse** (3D): pressure-wash a snowy plaza before the lamps come on, never soaking passers-by. Built 2026-12-02 → games/plaza-rinse. Spec: progress/ideas/2026-12-02-plaza-rinse.md
- [ ] [game:plaza-rinse] Ice patches, salt-spreader, daily seed, reactive soaked pedestrians, carols.
- [x] [idea] **Detour Duty** (3D): drop traffic cones to steer cars around sudden sinkholes. Built 2026-11-30. Spec: progress/ideas/2026-11-30-detour-duty.md
- [ ] [bug] [game:detour-duty] On a 390px-wide phone the four score boxes overlap the "← Arcade" link (found 2026-11-30).
- [ ] [game:detour-duty] Buildings are plain textured boxes; use the library's building sets.
- [x] [idea] **Long Exposure** (3D): hold the shutter to stack Geminid meteors, avoid headlight flashes. Built 2026-12-01 → games/long-exposure. Spec: progress/ideas/2026-12-01-long-exposure.md
- [ ] [game:long-exposure] Cloud banks, upgrades between nights, daily seed.
- [ ] [idea] **Crane Catch** (3D): swing a crane to catch falling cargo onto a moving barge.
- [ ] [idea] **Lamp Lighter** (3D): light street lamps ahead of a walking crowd in the dark.
- [ ] [game:detour-duty] Rain/night mode, tow-truck power-up, daily seed, ambient music, wheel spin.
- [x] [idea] **Snowdrift Shift** (3D): plough drifts off a village road, merging them by mass. Built 2026-11-29. Spec: progress/ideas/2026-11-29-snowdrift-shift.md
- [x] [idea] **Hue Hush** (2D): gecko camouflage vs sweeping lanterns. Built 2026-11-29. Spec: progress/ideas/2026-11-29-hue-hush.md
- [x] [idea] **Pulse Pup** (2D): gravity-pulse sheepdog herding puffs. Built 2026-11-29. Spec: progress/ideas/2026-11-29-pulse-pup.md
- [ ] [game:pulse-pup] Wind gusts, puff flocking, daily seed.
- [ ] [idea] **Solstice Relay** (2D): carry a flame between lanterns before the dark closes in.
- [ ] [idea] **Flashlight Tag** (2D): steer a beam to reveal sneaking shapes.
- [ ] [game:snowdrift-shift] Salt-spreader power-up, ice patches, daily seed, more vehicles, ambient music.
- [ ] [idea] **Wrap Relay** (2D): draw ribbon loops around gifts on a conveyor belt.
- [ ] [idea] **Cocoa Stand** (2D): stack-and-serve rush with a temperature mechanic.
- [ ] [game:hue-hush] Decoy lanterns, patterned carpets / colour-blind mode, daily seed.
<!-- Pick the one that adds the most variety to the arcade (genre, 2D vs 3D, session length). -->
- [ ] [idea] **Orbit Defender** (2D): rotate a turret around a planet, shoot waves of incoming asteroids. Arcade shooter, score + waves.
- [ ] [idea] **Block Drop** (2D): original falling-blocks puzzle with a twist (e.g. blocks of 3 colours that clear in matching lines).
- [ ] [idea] **Gravity Golf** (3D): put a ball in the hole across short procedurally generated courses with ramps; stroke counter.
- [ ] [idea] **Snake 3D** (3D): classic snake on a cube/torus surface with a chase camera.
- [ ] [idea] **Lantern Tide** (2D): relay light between lighthouses as the tide rises; route beams with mirrors.
- [ ] [game:echo-bat] Hazards revealed by pings (sleeping bats, stalactites), bonus crystals, ambient audio.
- [ ] [idea] **Memory Grid** (2D): Simon-style pattern memory game with growing sequences and streak score.
- [ ] [idea] **Tower Stack** (3D): time the drop of sliding slabs to build the tallest tower; overhangs get trimmed.
- [ ] [idea] **Asteroid Mine** (2D): inertia-based ship, mine rocks for ore, avoid collisions, upgrade between rounds.

## Current user-requested release — 2026-12-03

- [x] [game:harbor-city] Ship and publicly verify plain drag/Shift-or-V aim, view-directed fast double-W autorun, damage-only police defeat, delayed WASTED recovery and health-bar status panel. Implemented with focused rule and native-input regressions; deployed and verified in 5b9374d.
- [x] [game:last-sightline] Ship and publicly verify configurable finite/endless rooftop pursuits and HTML-first animated loading feedback. Preserve exact legacy two-suspect regressions by explicitly choosing Classic; deployed and verified in 5b9374d.

## Existing games
- [ ] [game:neon-runner] Add WebAudio blips (coin / jump / crash) with a mute toggle.
- [ ] [game:neon-runner] Particle burst on coin pickup and crash.
- [ ] [game:neon-runner] New obstacle types: moving wall, power-up (shield).
- [ ] [game:harbor-city] Garage 3.0: brakes, paint finishes, vehicle shop, persist pickups (engine/tyre upgrades shipped 2026-11-29).
- [ ] [game:harbor-city] More job types: stunt ramps, photo/collect missions, race best-times (checkpoint races shipped).
- [ ] [game:harbor-city] Harbor/water district, sky gradient dome, weather 2.0 (fog, puddle splashes, wipers).

## Bugs
- [ ] [bug] [game:long-exposure] Pages run 47148738701 needed a retry of the unchanged 150-second meteor/headlight flow; retry passed in 24 seconds. Investigate browser/render timing without loosening gameplay assertions. No Long Exposure source was changed in this session.
- [ ] [bug] [game:hue-hush] Investigate intermittent full-suite damage wait: browser test timed out at two hearts on 2026-12-03 after Harbor City checks. Game/shared source unchanged; three isolated repetitions on main ddf864e passed. Recurred in Pages 47205247233 attempt 1; source/test were still identical to pre-session ae4aa10. Preserve this independent issue rather than editing unrelated game code. Preserve exact damage assertions; failure trace retained in session evidence.
<!-- Add `- [ ] [bug] [game:<slug>] what happens / how to reproduce`. -->

## Infra
- [ ] [infra] Check merge-wait CI visibility: on 2026-12-04, npm run wait-merge returned STILL RUNNING after nine minutes although auto-merge 47259777661 had already failed unit validation. Authenticated GitHub status exposed the real result. Preserve the required wait step and use authenticated status when it is inconclusive.
- [ ] [infra] E2e time grows with every daily game: keep per-game tests short and plan isolation/sharding as the suite grows within the current 30-minute whole-job allowance. The 2026-12-04 recovery serializes SwiftShader scenes (335 unit/55 browser cases passed; browser stage 11.4 minutes). Preserve this graphics-resource isolation when adding safe parallelism; timing diagnostics remain open.
- [ ] [infra] Promote Harbor City's touch overlay (`games/harbor-city/ui.ts`) into a shared module.

## Done
- [x] [idea] Echo Bat (2D sonar cave flight). (2026-11-28)
- [x] [infra] Shared `src/shared/audio.ts` WebAudio synth helper (used by Harbor City). (2026-11-28)
- [x] [game:harbor-city] v2: sound, rain weather, paint shop + saved cash, taxi fares, camera-relative walking, world-limit fix; status playable. (2026-11-28)
- [x] [game:harbor-city] v1: day/night, CC0 models, facades, traffic, pedestrians, delivery jobs, minimap, touch overlay, camera collision. (2026-11-28)
- [x] [game:harbor-city] v0 foundation: procedural city, on-foot movement, enterable/drivable cars, cash pickups. (2026-11-26)
- [x] [idea] Neon Runner (3D lane runner), first playable game. (2026-11-20)

## Completed 2026-12-02 · Scope and animation quality
- [x] [bug] [game:harbor-city] Prevent immediate wanted clearing after peaceful play; test sustained dispatch from a single crime.
- [x] [game:harbor-city] [game:last-sightline] Add licensed authored action clips, persistent skeletal collapse, matched locomotion, muzzle bloom and impact debris.
- [x] [game:last-sightline] Cursor-directed scope entry, mouse panning, fixed crosshairs and current-camera shot detection.
- [ ] [game:harbor-city] [game:last-sightline] Blend animation transitions and refine finger grips/two-handed weapons; dedicated motorcycle handlebar and lean pose.

## Flagship scheduled queues — 2026-12-02

Only Harbor City and Last Sightline have game-development schedules; do not use legacy new-game ideas as authorization for recurring new games.

- [ ] [game:harbor-city] Work from [the game backlog](../games/harbor-city/BACKLOG.md): animated loading, third-person aiming, run verification, vehicle smoke/explosions and gameplay/animation regressions.
- [ ] [game:last-sightline] Work from [the game backlog](../games/last-sightline/BACKLOG.md): scoped input lag, animated loading, animation/firing quality and extended gameplay tests, then gated rooftop additions.

## 2026-12-03 · Harbor City startup feedback
- [x] [bug] [game:harbor-city] HTML-first animated loading, first-frame readiness, reduced motion and startup error cleanup shipped at 73f038e; Pages 47011209561 succeeded, live script hash and keyboard driving verified.

## 2026-12-03 · Last Sightline scoped input
- [x] [bug] [game:last-sightline] Direct scoped angular response shipped in d2dee90; Pages 47020823041 succeeded. Live script hash, sensitivity, scoped shot, restart and saved credits verified.
- [x] [bug] [game:last-sightline] Investigate intermittent moving-target pursuit browser-test miss under software WebGL (Pages 47011209561); preserve real inputs and exact hit assertions.

## 2026-12-03 · Harbor City additions
- [x] [game:harbor-city] Third-person aiming and Harbor Training Yard: full-suite and live verification completed in the 2026-12-04 recovery; current bindings are recorded in the game backlog.
- [ ] [game:harbor-city] Dedicated aimed strafe/backward and long-gun grips, NPC pistol-kit/scale audit, unified hip-fire cover geometry, decorative-prop collision and broader low-end profiling remain in the game backlog.

## 2026-12-03 · Harbor City aimed combat and training yard
- [x] [game:harbor-city] Third-person mouse/trackpad/V/touch aiming, immediate trigger taps, physical 3D cover and reactive Harbor Training Yard shipped in 39b8deb. Pages 47074981907 succeeded; live hash, plate/cover inputs and saved ammo verified. Dedicated strafe/backward/long-gun poses and legacy assisted-fire cover remain in the game queue.

## 2026-12-03 · Last Sightline reactive pursuit
- [x] [game:last-sightline] Reactive civilian flight and finite suspect cover, two licensed concrete shelters, physical shot blocking, corrected mirrored pistol kit and low-frame-rate pursuit clocks. Shipped ff0d6aa; Pages 47090914060 and live hash/native input/save verification succeeded. Local and Pages gates passed all 303 unit/46 browser cases without retries. Retain the single-rooftop quality gate and paired-hostage-animation dependency.

- [x] [infra] Reproduced the 15-minute verification cutoff twice in Pages run 47311709552. Extended only the whole CI job allowance to 30 minutes in `45a4137`, retaining all tests, per-test limits and publishing steps. Pages run 47316749414 passed 360 units and 61 browser cases without retries (16.4-minute browser gate) and deployed successfully. Both public game hashes and native gameplay/storage flows verified.
