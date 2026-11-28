---
name: ideate-game
description: Think up one original browser-game concept with a pop-culture or trending hook and write it up as a buildable spec, without building it. Used by daily-new-game as its first phase, or on its own when asked only to brainstorm.
---

# Game ideation session

Output of this session = **one excellent, well-specified idea** committed to the repo (a spec file + backlog entry). **When used on its own, do not write game code.** When used as part of `daily-new-game`, do steps 1-5 only, then go straight on to building.

## 1. Orient
`npm run status`; skim `games/*/game.json`, `progress/BACKLOG.md` (all `[idea]` items, done or open) and `progress/ideas/` so you never repeat or near-duplicate an idea. Note the genres/2D-3D mix already covered; the new idea should add variety.

## 2. Find the zeitgeist
**Required. Do this before choosing any idea or writing any code.** Use WebSearch and WebFetch (if they are listed as deferred tools, load them with ToolSearch first) to see what is trending *right now* (give yourself ~10 minutes): viral game formats and mods, top free games/indie charts, memes and internet challenges, upcoming/just-released films, shows, music, sports events and seasons, tech/AI/space/science news, holidays and seasonal moments in the next 2 months. Never substitute your own background knowledge, and limited time is not a reason to skip: build a smaller game instead. If the web tools are genuinely unavailable or every search fails, **stop**: do not write a spec or a game; send a notification and report the exact error.
Record 3-5 concrete signals in the spec's `## Research` section, one per line, exactly as `- YYYY-MM-DD | https://… | what it shows` (the date you read it). Cite only pages you actually opened or saw in search results this session; never invent or guess a URL. At least 3 sources from 2 or more websites (checked by `tests/unit/research.test.ts`).

## 3. Diverge, then converge
Write at least **8 raw concepts** (one line each), deliberately mixing a *mechanic* from one place with a *theme/format* from another. Then score the best 3 on: originality (is it a fresh twist, not a clone?), cultural relevance, **fun in a 2-5 minute session**, "explainable in one sentence", feasibility with procedural or CC0 art and Babylon.js in ONE build session, mobile/touch friendly, variety vs existing games. Pick the winner.

## 4. Hard rules
- **Original, not derivative.** Take inspiration from trends, genres and themes; never use trademarked names, characters, logos, song lyrics or copyrighted worlds, and don't make a recognisable clone of one specific game. Parody/homage must be generic enough to be clearly its own thing. Invent an original title.
- No violence/gore/hate, nothing that targets real people. Family-friendly.
- Must be buildable from procedural art and/or CC0 models and textures (CLAUDE.md "Assets"), with WebAudio-synthesised sound. Don't depend on a specific asset you have not confirmed you can download.

## 5. Write the spec
Create `progress/ideas/YYYY-MM-DD-<slug>.md`:
```markdown
# <Title>: <one-line pitch>
**Date:** … · **Type:** 2D|3D · **Slug:** <slug> · **Session length:** …
## Research
- YYYY-MM-DD | https://… | <what this source shows>
(3 to 5 lines in exactly this form)
## Why now (cultural hook)
<which signals above the game builds on, and how it connects without copying>
## Core loop
<what the player does every few seconds, the goal, the fail/win state>
## Controls (keyboard + touch)
## Systems & content
<the rules that matter, difficulty ramp, what makes runs differ, scoring>
## Look & feel (procedural)
<palette, camera, shapes, juice, audio ideas>
## MVP scope (one session)
<the smallest version that is fun and complete>
## Stretch goals
## Risks / open questions
## Originality check
<closest existing games/IP and how this differs>
## Runner-ups
<the other 2 shortlisted ideas in 2 lines each>
```

## 6. Register it
Add a line at the TOP of "Ideas for new games" in `progress/BACKLOG.md`:
`- [ ] [idea] **<Title>** (<2D|3D>): <pitch>. Spec: progress/ideas/<file>.md` (tag it `★ trending` if cultural timing matters). Add the runner-ups as plain `[idea]` lines. Create `progress/log/YYYY-MM-DD-ideas.md`, then run the `session-wrapup` skill (commit message prefixed `[idea] <Title>`; `npm run check` must still pass even though only docs changed).
