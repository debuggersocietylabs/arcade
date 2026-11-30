---
name: harbor-city-daily
description: Development session for Harbor City, the realistic GTA-style open-world game (games/harbor-city). Assess the game, ship the next features from its BACKLOG.md, push realism and map size, and update the backlog. Use for the scheduled Harbor City task (runs three times a day).
---

# Harbor City: assess, build, grow

Harbor City is the arcade's flagship. **The goal: a realistic, GTA-style open-world game that keeps growing in complexity and size. The closer to that, the better.** Three sessions a day build it, so each must leave clean, working, well-recorded progress for the next.

## 0. Preflight: can you deliver?
Before any other work run `git push --dry-run origin HEAD:refs/heads/claude/preflight`. If it is refused for lack of access (HTTP 403 / "doesn't have GitHub access"), **stop now**: do not build anything (unpushed work is lost with the container). Send a notification and finish by stating the exact error.

## 0b. Recover unmerged work
`npm run status` lists claude/ branches that never reached `main`. For each `claude/harbor-city-*` one: `git fetch origin <branch> && git checkout <branch>`, run the check, find out why CI rejected it and fix it, then push the same branch (no force-push) and run `npm run wait-merge`. If it no longer merges cleanly, move its commits onto a new branch from `main` instead, and delete the old branch only after the new one has merged. Do this **before** any new work: otherwise you will redo it and create conflicts.

## 1. Orient
`npm ci && npm run status`. Read **`games/harbor-city/BACKLOG.md`** (the work queue), `games/harbor-city/NOTES.md` (current state, technical notes), the last 3 `progress/log/*harbor-city*` entries, and any `[bug]` items for harbor-city. Read CLAUDE.md "Assets" and the library's `catalog.json`.

## 2. Assess (required)
Build and serve (`npm run build && npx vite preview --port 4173`), then play it with scripted Playwright input (see `game-dev-guide`). Take at least 4 screenshots at 1280x720 and one at 390x844 and LOOK at them. Score 1-5 with one sentence of evidence each: **Realism** (people, vehicles, buildings, lighting), **World** (size, variety, life), **GTA-likeness** (what can the player do), **Feel**, **Stability/performance**, **Polish**. Fix broken things first.

## 3. Decide
Take the next items from BACKLOG.md ("Priority now" first). Every session ships:
1. at least one substantial **feature** from the backlog (be ambitious: a full session of work);
2. a visible step in **realism** (better assets, lighting, materials, animation);
3. **map or world content** growth, at least every other session (check the last logs).
Quality problems found in the assessment come before new work. Write a short plan first.

## 4. Build
- Rules in `logic.ts`-style pure modules with unit tests; rendering/input in `game.ts` and view modules. Split files over ~700 lines.
- Keep `?seed=N` determinism and `getState()` / `command()` hooks; extend them and `harbor-city.e2e.ts` for new flows.
- Assets: realistic ones from the shared library (CLAUDE.md "Assets"). Need something it lacks? Add it to the library (CC0/MIT/CC-BY) if you can push there; otherwise note it in BACKLOG.md.
- Performance: instancing, LODs, load by distance/district, reuse materials, cap crowd and traffic by quality setting. Software-WebGL tests must still pass: `?quality=low` uses LODs and fewer objects.
- No real brands or assets ripped from other games. **No child characters.** There are no other content limits: combat, weapons, crime and police are wanted features.
- Keep the game working and save data (localStorage keys) compatible.

## 5. Verify
`npm run check` must pass. Re-take the same screenshots and compare before and after: is the new feature usable, and does it visibly look better? If not, iterate.

## 6. Record
- `games/harbor-city/BACKLOG.md`: tick `[x]` only what works and is tested, add sub-items and new ideas.
- `games/harbor-city/NOTES.md`: update *Current state*, *Technical notes* and *Known issues* (the roadmap lives in BACKLOG.md).
- Create `progress/log/YYYY-MM-DD-HHMM-harbor-city.md` (three sessions a day: include the time) with the **assessment table (scores + evidence)**, what you shipped, and "Suggested next session". Previous scores let the next session see the trend.
- Then run the `session-wrapup` skill (backlog, push branch `claude/harbor-city-<date>-<HHMM>` for auto-merge; commit message prefixed `[game:harbor-city] <what you shipped>`).

