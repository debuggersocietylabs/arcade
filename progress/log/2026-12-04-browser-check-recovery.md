# 2026-12-04 · Recover software-rendered release validation

**Type:** infra · **Games touched:** harbor-city, last-sightline (no gameplay changes)

## Findings
- Combat-effects PR #4 merged as 0fcd225 after the exact gameplay head passed a full local check (335 unit / 55 browser cases, 17.4 minutes, no retries) and manual CI 47240875706 (all cases, no retries).
- Pages 47244291174 attempts 1 and 2 both reached the existing 15-minute verification limit. Both used two concurrent SwiftShader browser workers and observed aim UI waits plus unchanged Hue Hush damage waits; attempt 2 also observed the existing garage time budget. No deployment occurred from these attempts.
- The retained duplicate trace shows a healthy on-foot player with zero wanted level before V-toggle input, while the reticle remains stale. Do not attribute that failure to death or weaken its visibility assertions.

## Recovery
- Limit CI browser execution to one worker so software-rendered scenes do not compete. Preserve all 55 cases, assertions, timeouts and retries. No workflow, deployment configuration, game rules, saves or assets changed.
- The completed local full check already used one worker, as does the fresh latest-main recovery check now running in the separate Last Sightline checkout. Loaded the changed CI configuration directly: workers=1, retries=1, timeout=30000, unchanged test discovery. Typecheck passed. The fresh check has passed aim, cover, touch, vehicle smoke/explosion, dismounted police, held controls and WASTED flows so far; do not represent this unfinished run as green.
- Publish using the user's standing authorization for tested direct-main updates; keep the normal Pages verification gate. Public completion remains pending until the gate succeeds and live gameplay/hash checks pass.

## Next session
- Keep deterministic input/frame diagnostics and longer gameplay replay hardening in the backlog. Serial execution is a resource-contention mitigation, not proof that all timing issues are solved.
