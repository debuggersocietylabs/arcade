# 2026-11-30 · Unblocked the first two library-asset runs and made sessions confirm delivery

**Type:** infra, fix · **Games touched:** harbor-city, detour-duty

## What was done
- The asset site had never published: its Pages source was "GitHub Actions" with no workflow. Added one in arcade-assets.
- Re-ran the rejected branches: Detour Duty passed and merged. Harbor City still failed on speed (about 1 fps without a
  GPU), so added low-detail vehicles to the library and made Harbor City's low quality use them, low-detail people and
  half resolution. It then passed and merged.
- New `npm run wait-merge`; sessions must not finish before knowing the result. `npm run status` lists unmerged
  claude/ branches and the session skills say to recover them first.
- `addCreditsLink()` for CC-BY assets, enforced by a unit test; added to both games.
- Detour Duty: camera framed on the action (cars and cones were tiny).

## State left behind
- Asset library live. Both games playable.
- Locally the e2e suite can time out when Playwright runs many tests at once on a busy machine; `--workers=1` passes.

## Suggested next session
- Detour Duty: phone HUD overlap and better buildings (see BACKLOG).
- Harbor City: buildings and traffic lights are the least realistic things left.
