# Detour Duty: drop traffic cones to steer cars around sudden sinkholes
**Date:** 2026-11-30 · **Type:** 3D · **Slug:** detour-duty · **Session length:** 2-5 min

## Research
- 2026-11-30 | https://sushiparty.pages.dev/blog/5-browser-games-went-viral-2026-why-they-stuck | 2026 viral browser games win with zero-friction, one-touch controls and a steep-but-learnable difficulty curve; minimalist arcade and physics-comedy formats dominate.
- 2026-11-30 | https://discord.com/trending-games/category/indie | Discord's indie chart for 20-26 Nov 2026 is led by chaos-management and "keep the thing alive under pressure" games (No Asteroids, Here Comes the Horde, No Body No Problem!).
- 2026-11-30 | https://frvr.com/blog/guides/best-browser-games/ | Guide to the best browser games of 2026: instant-play, short-session games with simple controls are what the browser audience wants.

## Why now (cultural hook)
Players are flocking to short, frantic crisis-management games where a few well-timed actions keep a system alive. Detour Duty is a one-tap version: you are a road-crew worker and the road keeps collapsing; your only tool is traffic cones.

## Core loop
Five lanes of traffic drive toward the camera. Sinkholes open in random lanes (flashing warning, then deadly). Tap a lane to drop a cone upstream: cars that see a cone swerve into a free neighbouring lane, or queue behind it. Keep cars out of the holes. Ambulances are fast and must not be held up. Goal: highest score; fail at 3 strikes (crashes or delayed ambulances).

## Controls (keyboard + touch)
Keyboard: 1-5 or ←/→ + Space/↓ to drop a cone in a lane. Touch/mouse: tap a lane. Tap an existing cone to pick it up. M mutes.

## Systems & content
- Max 3 cones on the road, each expires after ~6 s (cars start to move again).
- Cars never avoid sinkholes themselves, only cones and wrecks; they only change lane when the gap is safe, otherwise they brake.
- Crash = wreck blocks the lane for 3 s. Streak multiplier for consecutive safe cars. Ambulance worth 50 and must not wait more than 3 s.
- Ramp: spawn rate, speed, simultaneous sinkholes (1 to 3) all grow over time.

## Look & feel
Library: vehicles (ambulance, sedan, taxi, vans, pickup), traffic-cones, concrete-road-barrier, street-lamp-01, modular-urban-apartments-facade, construction-male-01 with animations, asphalt + sidewalk textures, sunset HDRI. WebAudio: horns, siren, crash, cone thud.

## MVP scope (one session)
As above, no stretch.

## Stretch goals
Rain, night mode, tow-truck power-up, daily seed.

## Risks / open questions
Swerve logic fairness; many instanced models on software GL.

## Originality check
Closest: traffic-light management games (you toggle signals) and lane-runner games (you drive). Here the player never controls a vehicle or lights; they shape AI behaviour with placed obstacles around hazards.

## Runner-ups
- Crane Catch (3D): swing a crane to catch falling cargo onto a moving barge.
- Lamp Lighter (3D): light street lamps ahead of a walking crowd in the dark.
