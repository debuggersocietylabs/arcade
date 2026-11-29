import { expect, test } from '@playwright/test';

type S = { phase: string; score: number; px: number; pz: number; snow: number; piles: { mass: number }[] };
const state = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as S);

test('snowdrift-shift: starts, drives, and a flooded road ends the run', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/games/snowdrift-shift/?seed=3');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  expect((await state(page)).phase).toBe('ready');

  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');

  const z0 = (await state(page)).pz;
  await page.keyboard.down('ArrowUp');
  await expect.poll(async () => (await state(page)).pz).toBeGreaterThan(z0 + 1);
  await page.keyboard.up('ArrowUp');

  await expect.poll(async () => (await state(page)).piles.length, { timeout: 15_000 }).toBeGreaterThan(0);

  await page.evaluate(() => window.__arcade!.game!.command!('flood'));
  await expect.poll(async () => (await state(page)).phase, { timeout: 20_000 }).toBe('over');
  await expect(page.locator('.hud-overlay')).toContainText('Snowed in');
  await page.waitForTimeout(800);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});
