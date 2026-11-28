# Harbor City

**Type:** 3D · **Status:** wip · **Created:** 2026-11-26

## Vision
An original, family-friendly open-world sandbox in the spirit of the classic "go anywhere, drive anything" city games:
a living procedurally generated city you can explore on foot, with vehicles to drive, things to collect and (eventually)
jobs/missions, traffic, pedestrians, a day/night cycle and a minimap. **No violence/gore, no real brands, no copied
names or assets.** Think courier/taxi/racing gigs, stunt ramps, collectibles, customisation, not crime.

## Current state (v1, 2026-11-28)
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

## Roadmap (the daily session picks from here and keeps extending it; every session adds depth AND a graphics upgrade)
1. **Sound**: WebAudio engine hum per vehicle kind, tyre squeal, horn, ambience, job jingles (needs `src/shared/audio.ts`), mute toggle.
2. **Garage/economy**: spend cash on car paint/upgrades (tint vehicles via material clone), buy/keep a vehicle, save slots, persist rank/cash in localStorage.
3. **More job types**: taxi fares (pick up a waiting robot), checkpoint races vs the clock, stunt ramps + jump distance score, photo/collect missions.
4. **Traffic polish**: traffic lights at junctions, honking, taillight/headlight glow at night, parked cars as obstacles for AI, police-free "road works" hazards.
5. **Pedestrians**: dodge/jump animation, groups, bus stops, robots that wave; use walk animation instead of bobbing.
6. **World**: harbor/water district with bridge and boats, ramps, a hill/overpass, landmarks (CC0 garage as a vehicle shop), CC0 low-rise buildings for variety near the edges.
7. **Weather**: rain (particles, wet roads, wipers), fog mornings; weather-affected grip.
8. **Camera/feel**: mouse look, camera-relative on-foot movement (tank controls still feel stiff), first-person/hood cam, skid marks, dust/smoke particles, damage.
9. **Perf**: chunk/stream, LOD, merge parked-car meshes, cap pixel ratio on phones; measure draw calls.
10. **Progression**: achievements, daily challenge seed, per-district map unlocks, full-screen map (M).

## Technical notes
- Coordinates: X right, Z forward/north. Heading 0 faces +Z, positive turns toward +X. Forward = (sin h, cos h).
- Modules: `game.ts` (scene/loop), `art.ts` (facade texture, merged city mesh, thin-instance model helper), `ui.ts` (minimap, job panel, touch). Roads are implicit: the city is a grid, road centre lines at `roadLine(j)`, blocks at `blockCenter(i)`. Collision is circle-vs-AABB (`resolveBuildings`).
- Static scenery uses thin instances (sidewalks, lane dashes) and frozen instanced buildings: keep new scenery batched.
- If the world grows, chunk/stream it rather than raising BLOCKS a lot (perf in software-WebGL CI is poor).

## Known issues
- No sound yet. Tank-style on-foot controls feel stiff. Vehicle colours are fixed by the CC0 models (no tinting yet).
- Traffic cars cut through the junction centre when turning; they can get stuck behind a parked player car (deadlock breaker creeps after 6 s).
- Wheel spin on the glb cars is approximate (axle assumed X); pedestrians bob instead of using the walk animation.
- Stick overlaps the minimap when `?touch=1` is forced on a wide desktop window (phones are fine).
- `status` stays `wip` until sound exists (missions, touch and ambient life are done).
