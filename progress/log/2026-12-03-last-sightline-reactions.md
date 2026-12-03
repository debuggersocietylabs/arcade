# 2026-12-03 · Last Sightline reactive rooftop pursuit

**Type:** continue-game · **Games touched:** last-sightline

## What was done
- Used a fresh isolated latest-main checkout with sibling asset library; installed dependencies/Chromium, ran status, read conventions, game queue/notes and shared asset guide/catalog. Reviewed recent merged PRs; no unfinished Last Sightline work to recover. Rebased onto Harbor City's independently verified aiming release before final checks.
- Played the current scene with real mouse/keyboard scope and firing, inspecting before/after screenshots. Civilians ignored shots and suspects followed uninterrupted routes. The highest adding request, an authored hostage scenario, remains blocked by absent paired adult clips; selected a coherent single-scene reaction milestone instead.
- Added continuous civilian panic/run reactions and one finite suspect cover pause before escape. Integrated distance, rather than speed × global time, prevents teleporting on transitions. Repeated fire cannot stall suspects indefinitely. Reused compatible native crouch and run animation; no raw rig clips or extra weapons/levels/progression.
- Grew scene content with two instanced licensed concrete shelters. Verified the existing 425,380-byte CC0 Poly Haven asset URL returns HTTP 200 before use; matching physical dimensions block shots and hide covered target markers, with exposed head shots retained. Shifted a civilian path to clear cover; pure sampling verifies all paths clear the footprints.
- Corrected miss impact picking against hidden source meshes and pistol kit selection/mirrored rig scaling. Kept dedicated grip and transition work open.
- The longer browser test initially failed its unchanged exact escape assertion: only about nine game seconds elapsed during 85 real seconds. Preserved trace, then corrected elapsed-time pursuit/reaction clocks rather than extending the timeout or weakening the assertion. Hidden tabs remain paused; a single long stall is capped at one second.

- Input regressions now track current moving targets and lead by one measured render frame before sequential real mouse/Space commands, retaining exact hit, casualty, reward and save assertions. Earlier snapshots aged by one rendered frame under software WebGL. Touch uses a native tap at the current visible icon, with explicit visibility and zero-casualty assertions; physical cover selects the exposed upper-body point for a marker shot. Reproduced a real touch race: the orange marker moved before the native tap reached it, so the canvas received the event. Measured two rendered frames between icon coordinates and native event delivery under software rendering. Added bounded two-frame / 1.5-second, 56-pixel marker memory with pure tests and current cover checks, never a persistent target lock; browser coverage now also asserts marker intent was recognised.
- Moved the shelters farther along the route after play showed early cover was passed before ordinary first-shot timing. The new mixed flow checks blocked fire before waiting for emergence. A ten-second software-rendered screenshot capture initially let a correctly fleeing suspect leave its cover; moved capture after gameplay assertions instead of extending its four-second gameplay pause. Failure traces retained locally.

## State left behind
- Focused checks passed: 16 new pure unit cases and real mouse/Space/touch gameplay, blocked shots and emergence, falls, restart, escape and saved rewards. Full npm run check, merge, Pages and live verification pending. No backlog milestone is checked before live verification.
- Adds functional world content in the existing rooftop scene; no separate district/mission is added. Next additions may focus on scene behavior/quality; record the next world-growth requirement in that log. The rooftop quality gate remains active.

## Suggested next session
- Fix animated loading, crowd separation, authored crouch/stand and walk/run transitions, finger grips and measured software-rendered performance. Obtain suitable paired hostage clips before implementing that scenario.

## Software rendering and deterministic replay follow-up
- The first full check passed all 303 unit cases and 43/46 browser scenarios; three precision-shot flows failed under variable GPU/input latency. Traces showed a 0.29 s sampled frame followed by 0.85 s before one shot, and the inverse (0.95 s to 0.24 s) in another. A one-frame lead estimate was not reliable; recorded the failures rather than treating retries as correctness.
- Profiled identical 1280×720 low-quality SwiftShader sessions before/after: warm ~1.03 → 1.78 FPS, median frame ~817 → 500 ms, ~315k → 191k triangles, ~273 → 274 draws/frame. Short sequential observations; software performance remains poor and queued, with no guaranteed speedup claimed. Baseline/optimized JSON and traces retained in the task workspace.
- Low mode now selects the existing licensed Island Tree 02 LOD (verified live URL HTTP 200), normalizes it to the original 5.02 m height, reduces internal resolution, freezes static building matrices and skips distant scenery. High-quality assets/resolution remain intact. No library publication needed; all existing credits remain linked.
- Precision flows now replay prescribed simulation frames with Playwright's clock and real mouse/keyboard actions, retaining exact per-shot hit/casualty and save/reward assertions. Actor movement, finite cover duration, route progress and authored collapse are explicitly stepped and checked. Actual-clock angular response/coalescing, touch-marker delivery and unattended escape remain separate required checks. No production clock override or test-only game command was added.
- The three formerly unstable flows passed together after this change, including the final actual-clock escape. Inspected the optimized plaza and scoped-shot screenshots. Final full check, merge and live proof remain required before completion.

- The second full check passed 303 unit cases and 45/46 browser cases; one older hold-zoom/falling-body test still sampled a live moving target and failed its exact shot assertion. Applied the same deterministic precision timeline to that case while retaining its visible bone-motion, scope hold/toggle, shot count, authored fall and stable-body assertions. Its focused rerun passed. Third full check remains required; no partial run is represented as green.
- Kept software performance, sparse distant skyline and animation-entry/exit/finger-grip work explicitly open in the backlog. No actor/projectile hitbox or scoring rule was widened to satisfy a browser test.


## Final local gate
- Full `npm run check` exited 0: typecheck, 303 unit tests, production build and all 46 browser tests (13.6 minutes), with no retries. `git diff --check` passed. This complete passing run supersedes the two explicitly recorded failed runs; their traces/logs remain preserved.
- Merge, Pages and live hash/input verification remain pending. The reactive-pursuit milestone is still unchecked.
