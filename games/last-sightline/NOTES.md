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
