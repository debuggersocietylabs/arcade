# Last Sightline

Single-scene rooftop pursuit in Harbor City. Two armed adult suspects run along plaza escape routes while 22 adult civilians walk on the sidewalks. Stop both before either reaches an alley. Existing progression logic is retained for save compatibility, with the armory hidden during this visual prototype.

## Controls

Mouse or arrows aim, hold mouse/trackpad to scope, Z toggles scope, and Space fires. On touch, tap the target or its marker.

## Assets and animation

Reuse Harbor City's tower pack, people library and retargeted walk/run animations, street props, vehicles, sky and surface textures. Shared asset credits are linked in the game. The current asset library was sufficient for this pass.

## Known issues and next work

- [ ] Refine character separation at crowded path crossings.
- [x] Attach suspect weapons to the correct rig bone; verify running leg motion in browser tests.
- [ ] Refine dedicated aiming and weapon-grip poses.
- [ ] Add an authored hostage scenario after an appropriate paired animation is available.
- [ ] Profile performance and touch input on a physical phone.
- [x] Add tracer, impact flash, shot audio and procedural falling motion.
