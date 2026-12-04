# 2026-12-04 · Recover scoped impact feedback

**Type:** fix · **Game:** last-sightline

## Work selected
- Started a fresh isolated checkout of main 0fcd225 with the sibling arcade-assets library, installed locked dependencies/Chromium and ran status. Read conventions, both authoritative game notes/backlog, asset guide/catalog and recent PRs.
- Recover the unfinished shared impact fix in PR #4 before adding duplicate work: the renderer used by this game did not reset a pooled metal spark's scale when reactivating it. Idle growth could turn the first reused spark into an oversized streak. Reset scale at emission; the focused red/green regression covers both idle and six-slot pool reuse. The related vehicle emitter fix belongs to Harbor City.
- Preserve the user's scope-required shooting and licensed ground dust/scar milestone. No new missions, weapons, progression or assets. Free Play and the armory remain hidden by the existing rooftop-quality direction; their retained rules/save compatibility stay tested.

## Validation and publication
- Prior complete validation of the exact shared gameplay source passed 335 unit tests and 55 production-browser cases, without retries, locally and in manual CI 47240875706. A fresh `CI=1 npm run check` from this checkout also passed: typecheck, 335 unit tests, production build and all 55 browser cases in 17.4 minutes without retries. This includes native scope/crosshair, touch, Endless, crowd/cover, fall, ground-impact decay, restart, rewards and save/reload cases. Rebased onto the serial-CI recovery after the check; gameplay source is unchanged.
- Initial Pages publication was blocked by the existing 15-minute verification limit and concurrent software-renderer timing failures. Preserve failures and assertions. The separate test-infrastructure recovery limits CI to one browser worker; workflow gates and test budgets are unchanged.
- Public verification completed on release 93cb901e5f3aad6dc4cdf13708df27c5683a113c after Pages 47248842459 succeeded. The published module is `last-sightline-E_Ony_Ta.js`, matching the tested build. Native mouse/Space inputs rejected unscoped fire, emitted scoped ground dust and a surface mark, and verified their elapsed-time expiry. A separate two-suspect pursuit cleared with no civilian hits; a fallen body stayed at its impact coordinates, its pelvis fell below 0.5 m, and the 80-credit reward survived reload. No runtime errors; inspected scope/ground and mission-cleared screenshots. Only then were the scope/impact milestones checked off.

## Remaining work
- Keep animation blending, grips, crowd separation, background tower source-offset audit and software-rendering performance open in the game backlog. Recovering this release does not close the broader animation/optimization roadmap.

## Publication recovery result

Shared gameplay fix 1d94d21 merged through PR #4 as 0fcd225; serial-CI recovery 93cb901 then passed the complete Pages gate (335 unit / 55 browser cases, no retries, 11.4-minute browser stage), build and deployment. Earlier timing failures remain documented; serial execution is a mitigation, not closure of every replay/performance issue. No review handoff or unmerged gameplay work remains.
