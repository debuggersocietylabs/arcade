# Last Sightline

Single-scene rooftop pursuit in Harbor City. Two armed adult suspects run along plaza escape routes while 22 adult civilians walk on the sidewalks. Stop both before either reaches an alley. Existing progression logic is retained for save compatibility, with the armory hidden during this visual prototype.

## Controls

Mouse or arrows aim, hold mouse/trackpad to scope, Z toggles scope, and Space fires. On touch, tap the target or its marker.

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
