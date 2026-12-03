# 2026-12-03 · Desktop controls, damage-based defeat and configurable rooftop pursuits

**Type:** continue-game / fix · **Games touched:** harbor-city, last-sightline

## What was done

- Harbor City: restore plain drag look; Shift hold / V toggle aims; double-W toggles fast view-directed autorun with S, blur and vehicle/death cancellation. Show original upper-right health/armour bars, cash, wanted stars and weapon/speed.
- Remove police proximity arrests. Actual officer gunfire depletes health; zero health triggers a persistent authored fall and WASTED for 3.5 seconds before one hospital recovery. No early Enter/Space skip; save format unchanged.
- Last Sightline: setup selects 2/4/6/10 suspects or Endless in the existing scene. A four-slot pool staggers arrivals and replenishes after visible falls/escapes. Preserve civilians, rewards, profile saves, scope and hit rules.
- Add HTML-first animated loading through first render, staged status, reduced-motion support and failure cleanup.
- Review also found that a driver fell at the stale vehicle entry point. Snapshot the current vehicle focus and add a native-input enter/relocate/defeat position regression.
- No new external assets or deployment/workflow changes. Read the published shared asset catalog/guide; existing adult rigs and authored clips suffice.

## State left behind

- Full local browser run: 51/52 passed; all Harbor City/Last Sightline tests passed. Untouched Hue Hush timed out waiting for hearts to drop from two (trace retained). Its game/shared sources match unchanged main; three isolated repetitions on main ddf864e passed, so this run did not reproduce that intermittent failure on main. Rerunning the full check using the repository’s normal CI retry configuration; no test assertion/configuration changes.
- Initial full check caught the old exact 5.5 m/s sprint expectation; updated it to the requested 10 m/s, retaining the exact-distance assertion. Final local `CI=1 npm run check` exited 0: 314 unit tests and 52 browser tests passed (16.8 minutes), without retries. Type checking and production build passed. Publication/live proof pending. Focused controls/law/encounter/logic unit cases passed; actual-input Harbor City controls/police-gunfire defeat flow and finite-four completion passed. Loading success/failure and existing aiming/touch/cover regressions passed during targeted validation.
- The first full browser run exposed two legacy clock/rain locators targeting the replaced HUD boxes. Updated them to assert the visible status clock/weather; retained all timing, rain, paint, cash, mute and reload checks. Stopped that failing run before restarting the full gate.
- A new four-suspect test initially moved the pointer outside the viewport between distant targets. Preserved its trace and corrected the test to use segmented native drag/recentering; hit rules and assertions were unchanged.
- Software-rendering performance remains a known limitation; Harbor City still caps physics dt per rendered frame. Crowd separation, dedicated aim grips and blended transitions remain queued.

## Suggested next session

- Read each game's authoritative backlog. Continue scene-animation/performance fixes; keep new controls, police damage/defeat, bounded endless spawns and loading error handling covered.
