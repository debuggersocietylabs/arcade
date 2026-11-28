# Echo Bat

**Type:** 2D · **Status:** playable · **Created:** 2026-11-28

## Concept
A bat auto-flies through a pitch-black, winding cave. Walls are invisible except near the bat; pressing ping emits a world-anchored sonar ring that lights up walls it passes for ~1.7 s. Pings cost energy (4 max, slow regen); glow-moths refill it. 3 lives, score = metres + 25/moth, speed 4.5→8 u/s and the cave narrows/winds with distance.

## Current state
- Complete loop: start screen, ping/steer, lives, game over, restart, persisted best, WebAudio sfx (M mutes), shake/flash/particles.
- Keyboard (W/S/arrows + Space) and touch (relative vertical drag + tap) / mouse (drag + click).

## Next steps (highest value first)
1. New hazards: sleeping bats / dripping stalactites that only show when pinged.
2. Echo-colour for moths vs. crystal pickups (bonus score); daily-seed mode.
3. Ambient cave drone + reverb tied to cave width.
4. Better bat sprite (procedural wings instead of emoji).

## Design / technical notes
- `logic.ts`: waypoint cave (SPACING 3.5, smoothstep), `brightness(s,x,y)` is the pure visibility function used by rendering, `step` with `{targetY}` control, events queue drained by `game.ts`.
- Cave traversability is unit-tested over many seeds (slope*speed < 85% of bat max vertical speed; gap ≥ 3.5).
- `game.ts`: walls are two updatable vertex-colour meshes (4 rows/column), colours computed per frame from `brightness`. Portrait phones widen the visible height so ≥11 units of cave are visible.
- Playwright default chromium wasn't installed in the build session; screenshots used `/opt/pw-browsers/chromium`.

## Known issues
- Bat is an emoji texture (looks brownish on some platforms).
- Shared HUD stats row overlaps the "← Arcade" link on 390px wide screens (shared styling, not changed).
- Web research for the idea was skipped.
