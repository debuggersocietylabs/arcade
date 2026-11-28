# 2026-11-28 · Web research is now required for new games

**Type:** infra · **Games touched:** none

## What was done
- Skills and CLAUDE.md require cited, dated web research before a new game; no web access means no game.
- `tests/unit/research.test.ts` fails the merge for games added after 2026-11-28 without it.

## State left behind
- The test checks the form of citations, not that the pages were really read.

## Suggested next session
- Check the first new-game run after this actually searched the web.
