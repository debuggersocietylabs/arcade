---
name: session-wrapup
description: Finish an autonomous session correctly: update NOTES.md, BACKLOG.md, write the progress log entry, run checks, commit and push the branch for auto-merge. Run at the end of every session that changed the repo.
---

# Session wrap-up (do not skip: this is how the next session knows what happened)

1. `npm run check` must pass. Judge it by its own exit code, never through a pipe (`| tail` reports success even when the check failed): `npm run check > /tmp/check.log 2>&1; echo "exit $?"`, then read the log. Wait for it to finish before committing or pushing, even if a hook asks you to commit. If something cannot be made to pass, do not hide it: record it under Known issues and in the log, and say so in the PR.
2. Update `games/<slug>/NOTES.md` for every game touched (Current state, Next steps, Known issues).
3. Update `progress/BACKLOG.md`: tick finished items (`- [x]`, move to **Done** with date), add newly discovered items. Keep at least 3 open `[idea]` items so future sessions always have something to build.
4. Create `progress/log/YYYY-MM-DD-<short-slug>.md` (new file, never edit old ones):

   ```markdown
   # YYYY-MM-DD · <one-line summary>

   **Type:** new-game | continue-game | fix | infra · **Games touched:** <slugs>

   ## What was done
   - …

   ## State left behind
   - Checks: pass/fail (details). Game status: playable/wip.

   ## Suggested next session
   - …
   ```
5. **Deliver.** Commit on a branch named `claude/<kind>-<slug>-<YYYY-MM-DD>` (imperative message explaining why) and push it: `git push -u origin <branch>`. Do **not** push to `main` directly and do not open a PR: the `auto-merge.yml` GitHub Action re-runs all checks, rebases onto `main`, merges, deletes the branch and deploys the site. Never force-push, never edit `.github/workflows/`. Only push when `npm run check` passes (if the only blocker is an environment limit such as being unable to install the Playwright browser, push anyway but say so in the log). If your task prompt explicitly asks for a PR instead, open one to `main`.
6. **Confirm it landed (required).** Pushing is not delivery: CI can fail where your local check passed. Run `npm run wait-merge` in the foreground with a 600000 ms timeout.
   - Exit 0: merged and deploying.
   - Exit 1: CI failed. Find out why (the run link, or the GitHub Actions tools if you have them), fix it, push again, run it again.
   - Exit 2: still running. Run it again.
   Do not end the session while the result is unknown. If you cannot get it merged, say so first thing in your final message, with the reason.
7. Finish with a brief final message: merged or not, what changed, the branch name, anything needing a human.
