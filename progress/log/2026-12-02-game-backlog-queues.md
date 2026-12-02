# 2026-12-02 · Queue remaining game requests

**Type:** infra · **Games touched:** harbor-city, last-sightline (documentation only)

## What was done
- Followed the user direction to defer remaining gameplay changes into per-game backlogs.
- Created Last Sightline's authoritative backlog and prioritized scoped input lag, loading, animation and longer gameplay tests.
- Added Harbor City loading, third-person aiming, run verification, vehicle smoke/explosions and regression requirements; corrected fixing/additions queue guidance.
- Linked both queues from notes and the global backlog; corrected stale instructions claiming recurring new-game development.
- Recorded completed shared asset expansion separately from pending game integration.

## State left behind
- No gameplay, save, rendering or input code changed. Unchecked items remain pending.
- Validation: `npm run check` passed: typecheck, 265 unit tests, production build and all 36 browser tests (9.9 minutes, no retries). `git diff --check` and backlog link checks passed. No new tests were added for this documentation-only update.
- Updated all four scheduled prompts to explicitly consume their matching backlog. Readback confirmed all four remain enabled, with unchanged 03:00/04:00/05:00/06:00 Cairo schedules and retained merge/deployment requirements.
- Verified the shared asset Pages deployment succeeded after retrying a transient deploy error; live catalog contains 738 entries, and the guide and a new retargeted animation pack return HTTP 200.

## Suggested next session
- Last Sightline fixing: reproduce scoped mouse lag before choosing a correction.
- Harbor City fixing: verify running and improve loading; additions: third-person aiming, then vehicle damage/destruction.
