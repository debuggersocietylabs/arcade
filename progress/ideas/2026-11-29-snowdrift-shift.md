# Snowdrift Shift: plough the town's roads, merge drifts into giant snowballs, push them off the edge
**Date:** 2026-11-29 · **Type:** 3D · **Slug:** snowdrift-shift · **Session length:** 2-5 min

## Research
- 2026-11-29 | https://newengen.com/insights/christmas-tiktok-instagram-trends/ | Updated 19 Nov 2026: Christmas content on TikTok/Instagram now starts on 1 November; cosy, nostalgic winter themes dominate the feed.
- 2026-11-29 | https://www.brandwatch.com/blog/social-media-holidays-december/ | December social calendar lists the Winter Solstice (first day of winter) on 21 December: winter is the seasonal moment for the next month.
- 2026-11-29 | https://discord.com/trending-games/category/indie/2026-10-15 | Discord's trending indie chart for 9-15 Oct 2026: short co-op, driving and physics-flavoured games (e.g. RV There Yet?, Core Keeper) are what players are spiking on.

## Why now (cultural hook)
Winter content is starting early and the solstice is three weeks away; people are in a cosy-seasonal mood, and "drive a silly vehicle through a physical sandbox" games are trending. Snowdrift Shift is a cosy, non-violent arcade take: a small snowplough keeping a village road open during an endless snowfall.

## Core loop
Snow keeps falling and lands as small drifts on the road. Drive the plough and shove drifts off the edges of the road. Drifts that touch **merge** into bigger ones, which are worth much more but are heavy and slow the plough down: choose between many quick small shoves and gathering a big drift for one heavy push. Goal: survive and clear as much as possible. Fail: the snow on the road exceeds the limit (snowed in).

## Controls (keyboard + touch)
Keyboard: ←/→ steer, ↑ drive, ↓ reverse (WASD too). Touch: hold a finger anywhere and the plough drives towards it. M mutes, Space/tap starts and restarts.

## Systems & content
- Piles are circles with a mass; radius grows with the square root of mass. Overlapping piles merge.
- Plough speed drops with the mass currently pushed. A pile pushed off the road is cleared: score = mass cleared, with bonuses for big drifts.
- Snowfall rate ramps up over time, with occasional gust bursts.
- Snow-on-road gauge is the fail meter.

## Look & feel (procedural)
Top-down tilted camera, dark blue dusk, warm lit cottages and pine trees at the verge, orange plough with a beacon, falling snow particles, spray when a drift is cleared, WebAudio engine hum / whoosh / chimes.

## MVP scope (one session)
One arena, endless ramp, merge mechanic, score, high score, restart, keyboard+touch.

## Stretch goals
Salt-spreader power-up, gritty ice patches, daily seed, more vehicles.

## Risks / open questions
Tuning the balance of merging vs. slowdown (verified with a scripted bot test).

## Originality check
Closest: snowplough / bulldozer sims and Sokoban-style pushing. The merge-by-mass trade-off with a live fail gauge is the twist. No third-party IP.

## Runner-ups
- Wrap Relay: draw ribbon loops around gifts on a conveyor.
- Cocoa Stand: stack-and-serve rush with temperature mechanic.
