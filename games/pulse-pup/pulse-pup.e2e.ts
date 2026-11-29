import { expect, test } from '@playwright/test';

type S = { phase: string; score: number; level: number; timeLeft: number; energy: number; puffs: number; pup: { x: number; y: number }; mode: string; delivered: number };
const state = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as S);

test('pulse-pup: starts, moves, pulses, clears a level, and times out', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/games/pulse-pup/?seed=3');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  expect((await state(page)).phase).toBe('ready');

  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');

  const x0 = (await state(page)).pup.x;
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => Math.abs((await state(page)).pup.x - x0)).toBeGreaterThan(0.5);
  await page.keyboard.up('ArrowRight');

  await page.keyboard.down('KeyZ');
  await expect.poll(async () => (await state(page)).mode).toBe('pull');
  await expect.poll(async () => (await state(page)).energy).toBeLessThan(0.95);
  await page.keyboard.up('KeyZ');

  await page.evaluate(() => window.__arcade!.game!.command!('win-level'));
  await expect.poll(async () => (await state(page)).level, { timeout: 10_000 }).toBe(2);
  expect((await state(page)).score).toBeGreaterThan(0);

  await page.evaluate(() => window.__arcade!.game!.command!('timeout'));
  await expect.poll(async () => (await state(page)).phase, { timeout: 10_000 }).toBe('over');
  await expect(page.locator('.hud-overlay')).toContainText("TIME'S UP");
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});
