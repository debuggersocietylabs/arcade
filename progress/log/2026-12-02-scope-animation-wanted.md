# 2026-12-02 · Scope, authored action animations and wanted persistence

**Type:** fix · **Games touched:** harbor-city, last-sightline

## What was done
- Prevent peaceful search time and new crimes from causing wanted status to cool immediately. Give dispatch/search 18 unseen seconds and test threshold-level crime plus renewed crime.
- Import seven CC0 Quaternius action clips onto both existing adult Rocketbox rigs in arcade-assets, preserving source licences and credits. Add finite/normalised-motion and collapse asset tests.
- Centre scope entry on the cursor's world direction, pan by mouse movement, and draw fixed scope crosshairs. Remove laser dot and long shot beams, add short muzzle bloom, recoil and impact debris.
- Replace rigid tipping with authored skeletal collapse, keep bodies stationary, match movement/animation speeds, use pistol and driving clips in Harbor City.

## State left behind
- Local `CI=1 npm run check` passes: typecheck, 265 unit tests, production build and all 36 browser scenarios (no retries). Two standalone action-asset tests and catalog/license validation also pass.
- Asset library published at commit `3e774f7cf82ebbc4b7f0d6df86d5d3ba873cea99`; both action files verified on the public Pages site.
- Browser screenshots reviewed for the scoped view and authored collapse. Game deployment is verified after merging.
- Remaining work: animation blending, dedicated motorcycle pose, finger grips/two-handed weapons, more robust police navigation.
