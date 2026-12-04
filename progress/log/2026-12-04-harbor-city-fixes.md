# 2026-12-04 · Recover and publish visible combat effects

**Type:** fix · **Game:** harbor-city

## Recovered work
- Resumed the unfinished isolated `claude/fix-visible-vehicle-effects-2026-12-03` checkout before selecting any duplicate work. Its parent is the latest main, 52eaea3; no new features or deployment configuration changes.
- Earlier real-input play and close-up screenshots found smoke/blast cores hidden inside car bodies and pooled metal sparks appearing at scale 201 after idle. Keep emissions above opaque roofs, reset spark size before reuse, and preserve the bounded rendering pools. The shared impact renderer is also consumed by Last Sightline; no mission/progression changes.
- Focused red/green regressions cover normal and taller vehicle bodies, idle and reused spark slots. The browser firing regression compares actual effect world centres with the fitted car roof and captures the burst before it fades.
- Recovered full `CI=1 npm run check` completed successfully: typecheck, 335 unit tests, production build and all 55 Chromium cases (17.4 minutes, no retries). Long mixed-action shopping/driving/combat/save flows and wanted/police/death regressions passed. Reinstalled locked dependencies and checked Chromium availability for recovery.

## Publication
- Pending merge, Pages and fresh live verification. Leave backlog milestones unchecked until that proof exists.
- Earlier source 52eaea3 is already live; Pages 47205247233 passed on a fresh-runner retry (333 unit/55 browser tests, no per-test retries). The initial attempt's free-roam timing and unchanged Hue Hush failures remain known issues, not hidden or weakened assertions.

## Next work
- Harden the long free-roam replay under concurrent software rendering while retaining all purchase, inventory, ammo, health and save assertions. Continue animation transitions and foliage/collision detail from the game backlog.
