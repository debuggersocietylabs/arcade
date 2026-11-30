import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

/**
 * Research is a required step for new games. Every game added after CUTOFF needs a spec in progress/ideas/
 * with a "## Research" section citing real, recently read sources. This checks the form; it cannot prove the
 * pages were read, so never write a source you did not actually open. Don't weaken this test.
 */
const CUTOFF = '2026-11-28'; // games and specs up to this date predate the rule
const ASSET_CUTOFF = '2026-11-29'; // games added after this must be 3D and use the shared asset library
const LINE = /^- (\d{4}-\d{2}-\d{2}) \| (https:\/\/\S+) \| (.{20,})$/;
const DAY = 86_400_000;

/** Returns what is wrong with a spec's research section (empty array = fine). */
function researchProblems(markdown: string, specDate: string): string[] {
  const section = /^## Research[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(markdown)?.[1];
  if (section === undefined) return ['missing "## Research" section'];
  const entries = section.split('\n').flatMap((l) => {
    const m = LINE.exec(l.trim());
    return m ? [{ date: m[1]!, url: m[2]! }] : [];
  });
  const problems: string[] = [];
  if (new Set(entries.map((e) => e.url)).size < 3) problems.push('needs at least 3 different sources as "- YYYY-MM-DD | https://… | finding"');
  if (new Set(entries.map((e) => new URL(e.url).hostname)).size < 2) problems.push('sources must come from at least 2 websites');
  if (entries.some((e) => /(^|\.)example\.(com|org|net)$|^localhost$/.test(new URL(e.url).hostname))) problems.push('placeholder URL');
  for (const e of entries) {
    const age = (Date.parse(specDate) - Date.parse(e.date)) / DAY;
    if (!(age >= -1 && age <= 7)) problems.push(`access date ${e.date} is not within a week of the spec date ${specDate}`);
  }
  return problems;
}

const specs = readdirSync('progress/ideas').filter((f) => /^\d{4}-\d{2}-\d{2}-.+\.md$/.test(f));

describe('research checker', () => {
  const good = `# T\n## Research\n- 2027-01-02 | https://a.test/x | a finding that is long enough\n- 2027-01-02 | https://b.test/y | a finding that is long enough\n- 2027-01-01 | https://b.test/z | a finding that is long enough\n## Core loop\n`;
  it('accepts three dated sources', () => expect(researchProblems(good, '2027-01-02')).toEqual([]));
  it('accepts the section at the end of the file', () => expect(researchProblems(good.replace('## Core loop\n', ''), '2027-01-02')).toEqual([]));
  it('rejects skipped, thin, stale or placeholder research', () => {
    expect(researchProblems('# T\nWeb research was skipped.\n', '2027-01-02')).not.toEqual([]);
    expect(researchProblems(good.replace(/- 2027-01-01.*\n/, ''), '2027-01-02')).not.toEqual([]);
    expect(researchProblems(good, '2027-03-01')).not.toEqual([]);
    expect(researchProblems(good.replaceAll('a.test', 'example.com'), '2027-01-02')).not.toEqual([]);
  });
});

describe('new games are 3D and use real assets', () => {
  for (const d of readdirSync('games', { withFileTypes: true })) {
    if (!d.isDirectory() || !existsSync(`games/${d.name}/game.json`)) continue;
    const m = JSON.parse(readFileSync(`games/${d.name}/game.json`, 'utf8')) as { added: string; type: string };
    if (m.added <= ASSET_CUTOFF) continue;
    it(`${d.name} is 3D and loads library assets`, () => {
      expect(m.type).toBe('3d');
      const code = readdirSync(`games/${d.name}`).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(`games/${d.name}/${f}`, 'utf8')).join('\n');
      expect(code, 'load models/textures with assetUrl() from @shared/library').toContain('assetUrl(');
    });
  }
  it('checks the games folder', () => expect(existsSync('games')).toBe(true));
});

describe('games using library assets show credits', () => {
  for (const d of readdirSync('games', { withFileTypes: true })) {
    if (!d.isDirectory() || !existsSync(`games/${d.name}/game.json`)) continue;
    const code = readdirSync(`games/${d.name}`).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(`games/${d.name}/${f}`, 'utf8')).join('\n');
    if (!code.includes('assetUrl(')) continue;
    it(`${d.name} adds the credits link`, () => expect(code, 'call addCreditsLink() from @shared/library (CC-BY)').toContain('addCreditsLink('));
  }
  it('checks the games folder', () => expect(existsSync('games')).toBe(true));
});

describe('new games are researched', () => {
  const games = readdirSync('games', { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(`games/${d.name}/game.json`));
  it('finds the games to check', () => expect(games.length).toBeGreaterThan(0));
  for (const { name } of games) {
    const { added } = JSON.parse(readFileSync(`games/${name}/game.json`, 'utf8')) as { added: string };
    if (added <= CUTOFF) continue;
    it(`${name} has a spec in progress/ideas/`, () => {
      expect(specs.some((f) => f.slice(11, -3) === name), `add progress/ideas/${added}-${name}.md with a "## Research" section`).toBe(true);
    });
  }
  for (const file of specs.filter((f) => f.slice(0, 10) > CUTOFF)) {
    it(`${file} cites its research`, () => {
      expect(researchProblems(readFileSync(`progress/ideas/${file}`, 'utf8'), file.slice(0, 10))).toEqual([]);
    });
  }
});
