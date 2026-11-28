import { expect, test } from '@playwright/test';

type S = { phase: string; score: number; lives: number; energy: number; pings: number; dist: number };
const state = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as S);

test('echo-bat: starts, pings spend energy, and idling eventually ends the run', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/games/echo-bat/?seed=3');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  expect((await state(page)).phase).toBe('ready');

  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');
  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).pings).toBeGreaterThan(0);
  expect((await state(page)).energy).toBeLessThan(0.9);

  await page.keyboard.down('ArrowUp'); // steer into the ceiling: lives drop until game over
  await expect.poll(async () => (await state(page)).phase, { timeout: 100_000 }).toBe('over');
  await page.keyboard.up('ArrowUp');
  await expect(page.locator('.hud-overlay')).toContainText('LOST IN THE DARK');

  await page.goto('/');
  expect(await page.evaluate(() => localStorage.getItem('arcade:best:echo-bat'))).not.toBeNull();
});
