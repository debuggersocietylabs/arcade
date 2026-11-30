#!/usr/bin/env node
// After pushing a claude/** branch: wait until auto-merge has merged it, or CI has failed.
//   npm run wait-merge            (current branch)   ·   npm run wait-merge -- claude/<branch>
// Exit 0 = merged into main · 1 = CI failed or nothing was pushed · 2 = still running (run it again).
import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const branch = process.argv[2] ?? git('rev-parse', '--abbrev-ref', 'HEAD');
const minutes = Number(process.env.WAIT_MINUTES ?? 9); // below the 10-minute command limit
const slug = git('remote', 'get-url', 'origin').replace(/\.git$/, '').split(/[/:]/).slice(-2).join('/');
const remoteSha = () => git('ls-remote', '--heads', 'origin', `refs/heads/${branch}`).split(/\s+/)[0];
const finish = (code, message) => { console.log(message); process.exit(code); };

/** Latest CI run for a commit, or null if the GitHub API cannot be reached from here. */
async function ciRun(sha) {
  try {
    const res = await fetch(`https://api.github.com/repos/${slug}/actions/runs?head_sha=${sha}`, { headers: { 'User-Agent': 'arcade-ci' } });
    if (!res.ok) return null;
    return (await res.json()).workflow_runs?.find((r) => r.name.startsWith('Auto-merge')) ?? null;
  } catch {
    return null;
  }
}

if (!branch.startsWith('claude/')) finish(1, `"${branch}" is not a claude/ branch; auto-merge only handles claude/**.`);
let sha = remoteSha();
if (!sha) {
  // Already gone: merged and deleted, or never pushed. The rebased commit keeps its subject line.
  git('fetch', '-q', 'origin', 'main');
  let subject;
  try {
    subject = git('log', '-1', '--format=%s', `refs/heads/${branch}`, '--');
  } catch {
    finish(1, `${branch} is neither on origin nor a local branch. Check the name.`);
  }
  const merged = git('log', '-50', '--format=%s', 'origin/main').split('\n').includes(subject);
  finish(merged ? 0 : 1, merged ? `MERGED: "${subject}" is on main.` : `${branch} is not on origin. Push it first.`);
}

console.log(`Waiting up to ${minutes} min for ${branch} to be merged…`);
const deadline = Date.now() + minutes * 60_000;
while (Date.now() < deadline) {
  await new Promise((r) => setTimeout(r, 30_000));
  const current = remoteSha();
  if (!current) finish(0, `MERGED: ${branch} was merged into main and deleted. The deploy has started.`);
  sha = current;
  const run = await ciRun(sha);
  if (run?.status === 'completed' && run.conclusion !== 'success') {
    finish(1, `FAILED (${run.conclusion}): ${run.html_url}\nNothing was merged. Read the failing step, fix it, push again and re-run this command.`);
  }
}
finish(2, `STILL RUNNING: ${branch} is not merged yet. Run this command again; if it keeps timing out, check the Actions runs for the branch.`);
