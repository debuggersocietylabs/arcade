# 2026-12-03 · Preserve attacks against a pursued driver

**Type:** fix · **Games touched:** harbor-city

## What was done
- Final review found the vehicle-cover check included the controlled target car, suppressing all officer gunfire against a driver. A focused regression failed with no police shot events.
- Exclude only the controlled target vehicle from this sight test; keep it solid for walking and preserve all intervening vehicle cover. Separate regressions prove driver damage and cover protection.
- Extend the native cruiser/health browser flow with E to enter a vehicle and actual officer gunfire reducing driver health.
- Combat/world source f8b42e1 passed local 331 unit / 55 browser tests and GitHub's 55 browser tests without retries, then merged. Cancelled its still-running Pages publication (47201379889) so this regression is corrected before the live release.

## State left behind
- Follow-up `CI=1 npm run check` passed: typecheck, 333 unit tests, build and all 55 Chromium tests (16.8 minutes, no retries). Publication remains pending; keep the game backlog milestones unchecked until the corrected live release is verified.
- Use the user’s standing authorization for a tested direct push to main; the existing Pages workflow re-verifies the complete suite before publication.

## Suggested next session
- Review authored exit/door transitions and preserve real cover when refining vehicle-window hit geometry.
