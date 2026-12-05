# 2026-12-05 · Working harbor freight yards

**Type:** continue-game · **Games touched:** harbor-city

## Assessment and scope
Fresh isolated checkout of c6dfab1 on claude/add-harbor-city-2026-12-05; sibling arcade-assets at ebde049, untracked audit scripts preserved. No AGENTS.md found; CLAUDE/continue-game/session-wrapup, queues, notes, recent merged PRs and asset guide/catalog reviewed. No open PR to recover. npm ci, Chromium install and status completed. Played Chromium with native entry/driving/braking/exit, view dragging, aim and Space; inspected the harbor screenshot. Wanted/search remained active and no runtime errors appeared. Quay has scenery/training but no working harbor jobs. World growth is due after the last civilian-reaction addition.

## Addition
Two functional freight yards plus their open city approaches and marked cross-quay lane. Stop a car/van for three seconds to load; deliver in the assigned vehicle, stop to unload within three minutes. Damage/crashes reduce the $180 intact payout; death, wreck, loss, timeout or destroyed cargo cancel. Handling resets on movement/driver exit, payouts occur once, and city missions cannot run concurrently. Reuse version-one cash/job totals; active cargo is deliberately session-only. No new save schema or dependencies.

Use existing CC0 wooden-crate-01 and hand-truck models from the published library, with LODs in software quality; all four normal/LOD URLs returned HTTP200. Ground/fitted props and colliders share the yard table. Original signs, bay/route paint and pulsing loading signals add visible world detail. No asset publication required; shared credits retained. The scene does not depict cargo attached to vehicles or workers handling it; richer freight/animations remain queued.

## Validation
Eight focused rules pass, including real world-step rewards, no duplicate banking, competing jobs, damage/identity/cancellation, four-seed yard access and the cross-quay lane. The initial clearance test failed before world reservations were integrated; the corrected generation passes without weakening old tests. Related harbor/logic tests passed (24 cases before the two extra integration rules). First browser fixtures used a single >1s clock jump, which existing frame catch-up caps; both reached loading but not carrying. Preserve those failed traces; step new fixtures in 100ms intervals, keeping the exact three-second rule and all assertions. Final browser/full gate/live release pending.

## Remaining
Cargo is logical/session-only; broader harbor NPCs, boats, walkable piers, realistic warehouse/container assets and district navigation remain open. Existing collision, wanted, police crew/run-over, stores, mixed free roam, death/restart, save and touch gates remain required. No other game, shared API, workflow or deployment edits.


The first small-step desktop cargo case passed with real inputs and save assertions. The high-quality software-rendered touch fixture reached loading 73% but exceeded its unchanged 150-second budget while rendering many 100ms steps. Retain the failure trace. The final fixture consumes 250ms steps, still below the existing one-second catch-up cap; all three seconds of simulation and handling/damage/reward assertions remain intact. High-quality software performance is not claimed as fixed; low quality remains the supported no-GPU path. Improved loading-bar styling and the return-to-assigned-vehicle prompt are part of the final combined source, which still requires a fresh full check.


Desktop final flow passed (1.1 minutes). The high-quality native touch case then reached carrying but checked the job label on the HUD's intentionally skipped alternate frame; retained its failure and added the next simulated frame, keeping the label assertion. The focused touch case passed (2.4 minutes); normal/low screenshots were inspected. Final fixtures consume at most 500ms per render (below the one-second catch-up cap) to avoid paying for unnecessarily frequent high-quality software frames while preserving physics substeps, all elapsed handling time, actual inputs and every assertion. Raised overhead signs to clear the tallest vehicles and matched the five-metre supports in rule geometry. The forthcoming full check is authoritative for this final combined source (378 units / 67 browser cases expected).


The bounded yard model additions total 449,628 bytes in low-quality LODs, 1,059,556 bytes in normal models, loaded once per scene (catalog receipts retained in the library). No new per-frame model loading or unbounded effects. The inspected 844×390 touch screenshot reveals inherited map/stick and toast/status crowding; queued it with the existing lower-priority HUD-clearance item, preserving desktop priority. No claim that general high-quality software-rendering performance is fixed.


Final combined `CI=1 npm run check` passed: typecheck, 378 unit tests, production build and all 67 browser cases (23.3 minutes), with no retries. Both cargo cases and the longer mixed-action/police/shops/save regressions passed. Final yard screenshots were captured; tested module is `harbor-city-DReZyKqm.js`. Publication and public native verification remain pending.
