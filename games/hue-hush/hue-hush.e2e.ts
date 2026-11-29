import { expect, test } from '@playwright/test';

type S = { phase: string; score: number; hearts: number; combo: number; x: number; hue: number; camouflaged: boolean; beams: number };
const state = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as S);

test('hue-hush: starts, moves, turns the colour dial, and getting spotted ends the run', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/games/hue-hush/?seed=3');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  expect((await state(page)).phase).toBe('ready');

  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');
  expect((await state(page)).camouflaged).toBe(true);

  const x0 = (await state(page)).x;
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await state(page)).x).toBeGreaterThan(x0 + 0.3);
  await page.keyboard.up('ArrowRight');

  const h0 = (await state(page)).hue;
  await page.keyboard.down('ArrowUp');
  await expect.poll(async () => Math.abs((await state(page)).hue - h0)).toBeGreaterThan(0.05);
  await page.keyboard.up('ArrowUp');

  // matched inside a beam: safe; mismatched inside a beam: spotted until the run ends
  await page.evaluate(() => window.__arcade!.game!.command!('match'));
  await page.evaluate(() => window.__arcade!.game!.command!('beam'));
  await expect.poll(async () => (await state(page)).score, { timeout: 20_000 }).toBeGreaterThan(0);
  expect((await state(page)).hearts).toBe(3);
  for (let i = 0; i < 6 && (await state(page)).phase === 'playing'; i++) {
    const before = (await state(page)).hearts;
    await page.evaluate(() => window.__arcade!.game!.command!('mismatch'));
    await page.evaluate(() => window.__arcade!.game!.command!('beam'));
    await expect.poll(async () => (await state(page)).hearts, { timeout: 20_000 }).toBeLessThan(before);
    await page.waitForTimeout(1400); // invulnerability window
  }
  await expect.poll(async () => (await state(page)).phase, { timeout: 20_000 }).toBe('over');
  await expect(page.locator('.hud-overlay')).toContainText('SPOTTED');
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});
