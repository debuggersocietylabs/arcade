# 2026-12-03 · Desktop controls, damage-based defeat and configurable rooftop pursuits

**Type:** continue-game / fix · **Games touched:** harbor-city, last-sightline

## What was done

- Harbor City: restore plain drag look; Shift hold / V toggle aims; double-W toggles fast view-directed autorun with S, blur and vehicle/death cancellation. Show original upper-right health/armour bars, cash, wanted stars and weapon/speed.
- Remove police proximity arrests. Actual officer gunfire depletes health; zero health triggers a persistent authored fall and WASTED for 3.5 seconds before one hospital recovery. No early Enter/Space skip; save format unchanged.
- Last Sightline: setup selects 2/4/6/10 suspects or Endless in the existing scene. A four-slot pool staggers arrivals and replenishes after visible falls/escapes. Preserve civilians, rewards, profile saves, scope and hit rules.
- Add HTML-first animated loading through first render, staged status, reduced-motion support and failure cleanup.
- Review also found that a driver fell at the stale vehicle entry point. Snapshot the current vehicle focus after defeat and add a native-input enter/relocate/drive/defeat position regression, so substeps cannot leave the fall behind the actual impact.
- No new external assets or deployment/workflow changes. Read the published shared asset catalog/guide; existing adult rigs and authored clips suffice.

## State left behind

- Full local browser run: 51/52 passed; all Harbor City/Last Sightline tests passed. Untouched Hue Hush timed out waiting for hearts to drop from two (trace retained). Its game/shared sources match unchanged main; three isolated repetitions on main ddf864e passed, so this run did not reproduce that intermittent failure on main. The subsequent full check using the repository’s normal CI retry configuration passed all cases without retries; no test assertion/configuration changes.
- Initial full check caught the old exact 5.5 m/s sprint expectation; updated it to the requested 10 m/s, retaining the exact-distance assertion. Final local `CI=1 npm run check` exited 0: 314 unit tests and 52 browser tests passed (16.8 minutes), without retries. Type checking and production build passed. Gameplay published and verified; see delivery proof below. Focused controls/law/encounter/logic unit cases passed; actual-input Harbor City controls/police-gunfire defeat flow and finite-four completion passed. Loading success/failure and existing aiming/touch/cover regressions passed during targeted validation.
- The first full browser run exposed two legacy clock/rain locators targeting the replaced HUD boxes. Updated them to assert the visible status clock/weather; retained all timing, rain, paint, cash, mute and reload checks. Stopped that failing run before restarting the full gate.
- A new four-suspect test initially moved the pointer outside the viewport between distant targets. Preserved its trace and corrected the test to use segmented native drag/recentering; hit rules and assertions were unchanged.
- GitHub branch run 47136297186 did not merge: the police-flow case exceeded 120 seconds twice and the existing weapon cooldown case failed twice; the job reached its 15-minute limit (50 browser cases passed). Logs identified discarded render-frame time as the shared simulation timing problem. Added `frame.ts` bounded substeps without changing the workflow or weakening assertions. All five focused controls, police/fall/recovery, mixed free-roam, weapon and wanted browser cases now pass; the police case takes 19 seconds locally. Three pure frame regressions pass. Corrected a precision-shot test fixture after retained traces showed a wall hit: its old fixed backward teleport placed the player inside a building and a live target moved during native pointer delivery. The player now stands on the nearest road centre; only the precision shot uses a controlled clock, retaining all hit, fall, wanted and save assertions. Earlier aiming/walking phases still run in real time. All three aiming/cover/touch cases pass. Final `CI=1 npm run check` after the clock/fixture fixes exited 0: 317 unit tests and all 52 browser tests passed in 16.2 minutes, without retries. Live verification succeeded; see delivery proof.
- Rendering performance remains a known limitation. Simulation timing is corrected with bounded substeps; crowd separation, dedicated aim grips and blended transitions remain queued.

## Suggested next session

- Read each game's authoritative backlog. Continue scene-animation/performance fixes; keep new controls, police damage/defeat, bounded endless spawns and loading error handling covered.

## Delivery proof

- Branch CI 47146443805: 317 unit tests passed; all 52 browser cases passed, with one retry for Playwright `pauseAt` receiving a timestamp in the past. Tracked in Harbor City’s backlog.
- Pages 47148738701: verification, build and deployment succeeded; 317 unit tests passed and all 52 browser cases passed, with retries for the unchanged garage and Long Exposure timeout cases. Both remain documented rather than represented as first-pass clean.

Shipped in 5b9374d; full local check passed 317 unit / 52 browser tests without retries. Pages run 47148738701 succeeded. Both public game script hashes matched the intended release and native-input live flows passed without runtime errors.

- harbor-city: `../../assets/games/harbor-city-Dom9RsII.js`; plain drag, Shift/V aim, double-W autorun and S stop, health bar, police gunfire/fall/WASTED/delayed recovery.
- last-sightline: `../../assets/games/last-sightline-CjVnXZ1H.js`; HTML loader, default-four setup, endless escapes/refill with bounded actors, scope/fire input, finite-six restart.

The earlier unrelated Hue Hush timeout remains recorded in the shared backlog; no Hue Hush or shared source was modified.
