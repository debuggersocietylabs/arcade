# 2026-11-29 · New game: Snowdrift Shift (3D snowplough, merge-by-mass drifts)

**Type:** new-game · **Games touched:** snowdrift-shift

## What was done
- Researched (newengen.com winter social trends, brandwatch December calendar with the solstice, Discord trending indie chart); spec in `progress/ideas/2026-11-29-snowdrift-shift.md`.
- Built logic with 10 unit tests (merge, clear/score, slowdown, bot fairness over 8 seeds, determinism), Babylon 3D rendering, WebAudio, keyboard + touch, e2e test. No third-party assets.
- Screenshots checked at 1280x720 and 390x844; fixed a too-dark scene (fog mode).
- The sandbox's Playwright browser version was mismatched; installed it with `npx playwright install chromium`.

## State left behind
- Checks: `npm run check` passes. Game status: playable.

## Suggested next session
- Power-ups, ice patches, daily seed for Snowdrift Shift; or build Wrap Relay / Cocoa Stand from the backlog.
