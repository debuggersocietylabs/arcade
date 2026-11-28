# 2026-11-28 · 3 new games a day; routine pushes were failing

**Type:** infra · **Games touched:** none

## What was done
- Schedule: Harbor City 00:00 Cairo; new game 06:00, 12:00, 18:00 Cairo.
- All four runs on 27-28 Nov built their work but `git push` returned 403 (no GitHub access), so none of it was published.
- Skills now check push access first, and the new-game skill requires an original mechanic.

## State left behind
- Needs a human to give the routines GitHub push access.
- Unpublished, possibly still in their cloud sessions: Harbor City updates (27, 28 Nov), Planet Pop, Onsen Orbs.

## Suggested next session
- After access is fixed, confirm a `claude/…` branch merges.
