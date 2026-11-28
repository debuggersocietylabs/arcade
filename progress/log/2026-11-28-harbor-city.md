# 2026-11-28 · Harbor City v1

## Assessment (before → after)
| Dimension | Before | After | Evidence |
| --- | --- | --- | --- |
| Feel | 3 | 4 | Driving fine; camera used to clip into walls (now pushed out of buildings). On-foot tank controls still stiff. |
| Visuals | 2 | 4 | Before: flat dark grey boxes, box cars, capsule player. After: window facades, CC0 cars/robot/trees/props, textures, zebra crossings, sunset/night with lit windows. |
| World | 2 | 4 | Before: empty streets. After: 26 AI cars, 44 pedestrians, parks with trees/fountains, rooftop water towers, props. |
| Gameplay | 1 | 3 | Before: collect cash only. After: 6 job boards (courier/express/city tour), timers, crash penalty, ranks. |
| Interactions | 2 | 3 | 6 vehicle types with distinct handling; jobs; still no shops/doors. |
| Polish | 1 | 3 | Minimap, mission panel, toasts, clock, touch overlay, headlights. No sound yet. |
| Stability | 4 | 4 | 0 console errors; boots in ~6 s on SwiftShader; 9/9 e2e tests, 24 unit tests. |

## Shipped
- Depth: delivery jobs (`missions.ts`), AI traffic + pedestrians (`traffic.ts`), vehicle kinds with handling specs, minimap + job HUD (`ui.ts`).
- Graphics: merged facade mesh with procedural windows, day/night cycle (`daynight.ts`), street lamps, GlowLayer (high quality only), textures, models: ALL from the existing CC0 starter pack (no new assets added, no downloads).
- Quality: touch overlay (stick/ENTER/BRAKE), camera collision, `getState`/`command` hooks (`tp:`, `hour:`).
- `game.ts` was split into `art.ts` / `ui.ts` / `world.ts`; logic modules have unit tests (`world.test.ts`).

## Notes
- Playwright Chromium was available; SwiftShader auto-selects low quality (no glow layer). `?quality=high` forces glow for screenshots.
- Parked cars moved to the kerb lane (offset 4.4) so traffic lanes (2.1) are free; the spawn car is unchanged.

## Suggested next session
Sound (WebAudio), garage/paint/economy with persistence, traffic lights, taxi/race jobs, harbor/water district, walk animation for peds. See NOTES.md roadmap.
