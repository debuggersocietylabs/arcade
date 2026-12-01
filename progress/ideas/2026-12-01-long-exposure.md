# Long Exposure: hold the shutter open to catch Geminid meteors, but don't let headlights ruin the plate
**Date:** 2026-12-01 · **Type:** 3D · **Slug:** long-exposure · **Session length:** 2-3 minutes per night

## Research
- 2026-12-01 | https://earthsky.org/astronomy-essentials/everything-you-need-to-know-geminid-meteor-shower/embed/ | EarthSky: the Geminid meteor shower peaks the night of December 13-14, one of the year's best showers.
- 2026-12-01 | https://starwalk.space/en/news/66D7B9E5-6774-F3A1-8478-732832D52E24 | Star Walk guide "Geminids 2026: where to see December's best meteor shower", up to ~150 meteors/hour under dark skies.
- 2026-12-01 | https://discord.com/trending-games/category/indie/2026-10-15 | Discord indie trending chart: small cooperative / chill games with one clear hook keep spiking (e.g. the climbing game Peak).
- 2026-12-01 | https://sushiparty.pages.dev/blog/5-browser-games-went-viral-2026-why-they-stuck | Blog on viral 2026 browser games: a single tiny human behaviour turned into a mechanic is what makes them stick.
## Why now (cultural hook)
The Geminids peak in two weeks and night-sky photography is a seasonal social-media staple. The game turns one tiny real behaviour, holding a camera shutter open and waiting, into a risk/reward loop.
## Core loop
You are a photographer in a dark field with a limited roll of plates. Aim the camera (viewfinder frame in the centre), HOLD the shutter: every meteor whose head crosses the frame while open is added to the plate. Release to develop it: score = sum of meteors x a combo multiplier for how many are on one plate. Risks: (1) a car on the nearby road sweeps headlights across the lens: if the shutter is open during the flash the plate is ruined and lost (a warning glow and engine sound come first); (2) moving the camera while exposing smears the catches (40% value); (3) max 7 s exposure, and the night ends at dawn (150 s) or when the roll runs out. Great plates (>= 600) earn a bonus plate.
## Controls (keyboard + touch)
Arrows/WASD aim, Space hold = shutter, M mute. Touch/mouse: drag the sky to aim, hold the on-screen shutter button.
## Systems & content
Meteor rate and fireball chance ramp up toward the shower's peak, cars get more frequent. Fireballs are rare, slow and worth 4x. Seeded with `?seed=N`.
## Look & feel
Night HDRI sky, grass/dirt/asphalt PBR textures, fir saplings, picnic table with a seated stargazer, a road with passing cars, viewfinder overlay, WebAudio shutter clicks, whooshes, car engine and warning beeps.
## MVP scope (one session)
All of the above; no upgrades.
## Stretch goals
Moon phases, cloud banks, tripod upgrades, daily seed.
## Risks / open questions
Meteor streak rendering (thin emissive boxes on a sky dome); fairness of the flare warning time.
## Originality check
Not a clone of a known game: the shutter-hold risk/reward with a hazard clock is original. Closest genre: photo/camera games, which are about framing a subject, not timing an exposure.
## Runner-ups
- Lamp Lighter (3D): light lamps ahead of a walking crowd in the dark.
- Crane Catch (3D): swing a crane to catch falling cargo onto a barge.
