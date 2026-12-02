# Plaza Rinse: pressure-wash a snowy plaza clean before the lamps come on, without soaking a passer-by
**Date:** 2026-12-02 · **Type:** 3D · **Slug:** plaza-rinse · **Session length:** ~100 s per run

## Research
- 2026-12-02 | https://www.pcgamer.com/games/life-sim/are-we-in-the-cozy-gaming-gold-rush-era-cozy-has-grown-over-250-percent-on-steam-and-200-percent-in-my-inbox-since-2024/ | "Cozy" Steam tag grew 389 (2024) to 650 (2025) to 1,341 (2026 so far); low-pressure, satisfying-task loops dominate.
- 2026-12-02 | https://respawn.outlookindia.com/gaming/gaming-news/steam-vibe-shift-why-cozy-is-the-most-dominant-keyword-of-2026 | Cozy is described as the most dominant Steam keyword of 2026, with restorative, satisfying mechanics.
- 2026-12-02 | https://discord.com/trending-games/category/indie/2026-10-15 | Discord's indie trending chart: short co-op / party games and small hits get the attention.
- 2026-12-02 | https://www.twinkl.com/event/winter-solstice-2026 | Winter solstice falls on 21 December 2026: a lamp-lighting, winter-evening setting is seasonal for the next weeks.

## Why now (cultural hook)
The cozy, "satisfying task" trend (power-washing, restoring) meets the dark-evening winter season. The twist: the plaza is
constantly re-dirtied by living traffic, so cleaning becomes a pressure game rather than a chill one.

## Core loop
Aim a pressure-washer at mud and slush on a plaza and scrub it away. Commuters cross and leave footprints, wet snow drops in
patches. Keep the share of clean ground above 50% until dusk (100 s) while never spraying a passer-by (3 soakings and you
are fired). The water tank drains while spraying and must refill once empty. Lose by mess or by complaints; win when the lamps light.

## Controls (keyboard + touch)
Mouse: move to aim, hold click to spray. Keyboard: arrows/WASD aim, hold Space. Touch: drag a finger (spray follows slightly above the finger). M mutes.

## Systems & content
Grime grid 96x64; brush radius 1.15 m; tank 100 (drains 14/s, regens 20/s, locks until 30 after running dry).
Rush ramps: up to 3 to 8 walkers, shorter spawn gaps, more muddy walkers, faster slush. Score from grime removed, time spent
clean, minus 15 per soaking, plus dusk bonus. Seeded (`?seed=N`).

## Look & feel
Library: sidewalk-paving, concrete and brick-red PBR textures, sunset HDRI, street-lamp-01, bench, trash can, hydrant, fir
sapling, gardener-male-01 as operator, four adult walkers with retargeted walk animation. Dusk lighting progression, window and
lamp glow, falling snow, water stream and droplets, WebAudio water hiss.

## MVP scope (one session)
The above. Single plaza, no upgrades.

## Stretch goals
Ice patches that freeze wet cells, a salt-spreader, delivery vans, daily seed, ambient carols.

## Risks / open questions
Software-GL speed (low-quality mode uses LODs); phone camera pans with the nozzle.

## Originality check
Closest: power-washing sims (single static clean-up) and Detour Duty / Snowdrift Shift in this arcade (road crews). Here the
dirt is produced by moving pedestrians you must not hit, a tank-rhythm and a time-to-dusk goal.

## Runner-ups
- Crane Catch: swing a crane to catch falling cargo onto a barge (already in backlog).
- Lamp Lighter: light lamps ahead of a walking crowd (already in backlog).
