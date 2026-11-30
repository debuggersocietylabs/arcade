---
name: daily-new-game
description: Invent AND build AND publish one brand-new original 3D game with real assets in a single session, with a trending or pop-culture hook. Use for the daily "new game" scheduled task.
---

# Daily new game: idea → build → publish

**The deliverable is a new, complete, playable 3D game, built with real models and textures, live on the site by the end of this session.** An idea or spec alone is a failed session.

## 0. Preflight: can you deliver?
Before any other work run `git push --dry-run origin HEAD:refs/heads/claude/preflight`. If it is refused for lack of access (HTTP 403 / "doesn't have GitHub access"), **stop now**: do not build anything (unpushed work is lost with the container). Send a notification and finish by stating the exact error.

## 0b. Recover unmerged work
`npm run status` lists claude/ branches that never reached `main`. For each `claude/new-game-*` one: `git fetch origin <branch> && git checkout <branch>`, run the check, find out why CI rejected it and fix it, then push the same branch (no force-push) and run `npm run wait-merge`. If it no longer merges cleanly, move its commits onto a new branch from `main` instead, and delete the old branch only after the new one has merged. Do this first, then still build today's game.

## 1. Research, then ideate (about 20% of the session; research is mandatory)
Follow `ideate-game` steps 1-5 (check what exists, research what is trending now, brainstorm at least 8 concepts, pick one original winner, write the spec to `progress/ideas/`). Pick for **buildability today**: one core mechanic that is fun within 10 seconds, explainable in one sentence. It **must be 3D** (`--type 3d`) and **must use models/textures from the shared asset library** (check `catalog.json` for what exists, CLAUDE.md "Assets"). Then continue immediately; do not stop after the spec.

**Originality is a requirement.** Web research is a required step with cited sources in the spec (`ideate-game` step 2); without it, nothing gets built or published. The core mechanic must be your own twist or combination: a re-themed copy of a well-known game or viral format (drop-and-merge, flappy, 2048, falling blocks, snake…) does not count. Never repeat or lightly reskin an existing game. Vary genre, setting and mechanic compared with the last 5 games.

## 2. Build
Start from the 3D template. Dress the world with library assets (`assetUrl` from `@shared/library`), realistic lighting/HDRI and PBR textures, not just coloured primitives; load only what you use and show a loading screen. `tests/unit/research.test.ts` checks that new games are 3D and use the library.
Follow `new-game` steps 3-9 and `game-dev-guide`, using your spec's MVP scope. Required for publishing:
- start screen with instructions, clear goal, fail/win state, restart, score, persisted high score, difficulty ramp;
- **keyboard AND touch** controls that are both enough to play the whole game; fits desktop and a 390×844 phone;
- logic unit tests and a `<slug>.e2e.ts` that plays it;
- juice: particles or screen shake, WebAudio sound effects (start audio only after a user input), a distinct visual identity.

## 3. Playtest honestly
Screenshot the start screen, mid-game and game-over at 1280×720 and 390×844, and Read the images. Drive scripted inputs over several seeds. Ask: is it obvious what to do, is it fun, is it fair? Fix what is not before publishing.

## 4. If time or difficulty runs short
Cut features, not quality: ship a smaller game that is complete. Use `status: "wip"` only if it is playable but clearly unfinished, and list what is missing in its NOTES.md. **Never publish a game that is broken or cannot be played**; and never weaken or delete tests to get through CI. If nothing publishable is possible, deliver just the spec and say so clearly in the log.

## 5. Publish and record
`npm run check` must pass. Mark the idea done in `progress/BACKLOG.md`, put worthwhile runner-ups there as `[idea]` lines, add the game to the table in `README.md`, then run `session-wrapup` (branch `claude/new-game-<slug>-<date>`, commit prefix `[new-game] <Title>`). Pushing the branch publishes the game once CI passes.

## Limits
Only add your own `games/<slug>/` folder plus progress/README updates. Avoid changing `src/shared/`; if you must, make it additive and keep every existing game working. Do not work on Harbor City (it has its own daily session).
