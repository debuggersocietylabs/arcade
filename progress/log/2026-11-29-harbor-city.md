# 2026-11-29 · Harbor City v3: garage upgrades, checkpoint races, traffic lights, sky + lightning, orbit camera

## Assessment (v2 → v3)
| Dimension | v2 | v3 | Evidence |
| --- | --- | --- | --- |
| Feel | 4 | 4.5 | Drag-to-orbit camera (mouse/touch) added; upgrades change how cars handle. |
| Visuals | 4.5 | 5 | Before screenshots showed a flat-colour sky strip; now clouds, night stars, lightning bolts, traffic-light lamps at 81 junctions (screens `after/`). |
| World | 4 | 4.5 | Garage landmark with CC0 building and glowing pad; signals give streets rhythm. Still one flat district. |
| Gameplay | 3.5 | 4 | Cash now has a second sink with lasting effect (upgrades); checkpoint races (5 legs, time refunds) = 9 job boards. |
| Interactions | 3.5 | 4 | Garage panel (keys 1/2 or tap), drag camera. |
| Polish | 4 | 4.5 | Thunder, upgrade jingle, minimap garage marker. |
| Stability | 4 | 4 | 13 Harbor City e2e + 39 unit tests pass, 0 console errors. Hue Hush e2e is flaky under full-suite load (passes alone, unrelated). |

## Shipped
- Depth: `garage.ts` (upgrades, persisted), race job kind, `lights.ts` + AI traffic obeying signals (unit tested).
- Graphics: clouds, stars, lightning, traffic-light poles/lamps, garage building.
- Quality: camera orbit (was the top known issue: no mouse look).
- Assets: none added (reused the already-committed CC0 `buildings/garage.glb`). No hosts contacted.

## Suggested next session
Harbor/water district with a bridge and boats, sky gradient dome, stunt ramps job, vehicle shop, puddle splashes + wipers, pedestrians using the walk animation, red-light awareness for the player.
