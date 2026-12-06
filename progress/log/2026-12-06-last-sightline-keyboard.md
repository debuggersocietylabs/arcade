# 2026-12-06 · Last Sightline keyboard aiming fairness

**Type:** fix · **Games touched:** last-sightline

## Setup and assessment
Fresh isolated checkout of main ae259c8; sibling arcade-assets at ebde049, catalog 744/guide reviewed and untracked audits preserved. No AGENTS.md found. CLAUDE, fix-bugs/session-wrapup, game queues/notes/global queue and recent PR reviewed. No open PR or bug-labelled issue to recover. npm ci, Chromium and status completed. Cloud execution has recovered since the preceding blocked Harbor City run; no Harbor gameplay work resumed here.

Played the current single Endless rooftop mode before choosing work, using native mouse hold/pan/Z/Space, arrows, end/restart and portrait touch scope/fire, with screenshots and error/state capture. Legacy finite missions/purchases remain hidden per user direction, with pure compatibility coverage retained. The half-second scoped-arrow sample measured 0.0562427 rad in one slow frame versus 0.2812134 across five 100ms frames (20%). End while holding an arrow also moved menu aim by 0.042. No runtime errors in assessment.

## Fix and regressions
The actor/deadline clock already allowed up to one elapsed second, but keyboard input had a separate 100ms cap. Pure keyboard deltas now share the elapsed budget and retain finite-input/direction guards and the one-second ceiling. Keep original scoped sensitivity/aspect/pitch and unscoped reticle limits. Gate movement to active play and clear held arrows on start/finish; preserve release/blur behaviour, pointer/touch, shots, score/reward/profile and existing assets. No features or other-game source changes.

Six pure regressions added: cadence equivalence, scoped endpoint, inactive play, finite guards, catch-up/direction bounds and zero/released input. Five failed with the old calculation. Two actual-input browser cases failed on the unchanged published game bundle last-sightline-MLubNvpI.js. A first browser launch was blocked by TypeScript flagging an unused parameter in the isolated legacy test helper; corrected that fixture-only compile issue before the canonical baseline run. Failure traces preserved.

All 13 focused keyboard/mouse rules and five native browser cases passed without retries (1.3 min). New cases compare scoped/unscoped coarse/fine holds, diagonal axes, release, finite state, menu/restart, credits and native touch scope/fire; original mouse lag, event coalescing, actual crosshair hit/restart/save cases remain unchanged and pass. Portrait scope screenshot inspected. The larger animation/locomotion/grip and rendering-performance queue remains open. No rendering-FPS improvement is claimed.

## Completion gate
Full npm run check, merge, Pages and exact live-script/native-input verification remain pending.


Final combined `CI=1 npm run check` passed typecheck, 384 unit tests, production build and all 69 browser cases (23.6 minutes), with no retries or failures. Original mouse/touch aiming, discrimination, hits/falls, cover/reactions, Endless thresholds, credits/best/save/restart and the longer arcade free-roam checks remain passing. Tested module: `last-sightline-BO5F5vd-.js`. `git diff --check` is clean. Merge/deployment and exact public-module/native-input verification remain pending.
