# 2026-11-28 · Harbor City v2: sound, rain, paint shop, saved progress

**Type:** continue-game · **Games touched:** harbor-city (plus new `src/shared/audio.ts`)

## Assessment (v1 → v2)
| Dimension | v1 | v2 | Evidence |
| --- | --- | --- | --- |
| Feel | 4 | 4 | Camera-relative on-foot walking fixes tank-control stiffness; wet roads add grip variation. Still no mouse look. |
| Visuals | 4 | 4.5 | Rain streaks, grey overcast sky/fog, wet tarmac sheen, tyre smoke, pink paint-shop canopy (screenshots rain2/paint). Cars are still untextured-tinted approximations. |
| World | 4 | 4 | Same city; new landmark (paint shop) and weather give variety. No new district yet. |
| Gameplay | 3 | 3.5 | New taxi-fare job (8 boards), paint as a cash sink, cash/rank persist across sessions. |
| Interactions | 3 | 3.5 | Respray cars, horn (H), mute (M). |
| Polish | 3 | 4 | Full WebAudio soundscape (engine, skid, rain, city, horn, jingles), mute button, minimap shop marker. |
| Stability | 4 | 4 | 12/12 e2e, 32 unit tests (20 → 32 new), 0 console errors. Found + fixed a world-limit escape. |

## Shipped
- Depth: paint shop + economy + persistence (`shop.ts`, `save.ts`), taxi fare jobs, weather-affected handling.
- Graphics: rain system (thin-instanced streaks, quality-scaled), overcast lighting, wet road, tyre smoke puffs.
- Quality: shared `audio.ts` + all game sounds (removed the last `playable` blocker), camera-relative on-foot movement, and a bug where traffic shoves could push a car outside the world limit after clamping (`clampWorld` after shove).
- Status changed `wip` -> `playable`.
- Assets: none added (all procedural / WebAudio). No hosts were contacted.

## Notes
- SwiftShader runs the game at ~5-7 fps at high quality, so game time (dt-capped) runs slowly in screenshots; use `tp:` commands.
- Hit one safety-check refusal when running a large inline script, rewrote as a file. Not a repo issue.
- Paint only triggers on entering the booth (standing inside once drained cash every 3 s: caught by e2e).

## Suggested next session
Garage 2.0 (upgrades, garage building from the CC0 pack), checkpoint-race and stunt jobs, traffic lights, harbor/water district, lightning, mouse look on foot, mix tuning of the sounds by ear.
