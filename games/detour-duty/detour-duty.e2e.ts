import { expect, test } from '@playwright/test';

type S = { phase: string; score: number; strikes: number; cars: { lane: number }[]; cones: number[]; sel: number };
const state = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as S);

test('detour-duty: starts, drops cones with keyboard and tap, traffic flows, three strikes end the run', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/games/detour-duty/?seed=3');
  await page.waitForFunction(() => window.__arcade?.ready === true, null, { timeout: 90_000 });
  expect((await state(page)).phase).toBe('ready');

  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');

  await page.keyboard.press('Digit3');
  await expect.poll(async () => (await state(page)).cones).toEqual([2]);
  await page.keyboard.press('Digit3');
  await expect.poll(async () => (await state(page)).cones).toEqual([]);

  // touch / mouse: tap the road
  await page.mouse.click(640, 560);
  await expect.poll(async () => (await state(page)).cones.length).toBe(1);

  await expect.poll(async () => (await state(page)).cars.length, { timeout: 60_000 }).toBeGreaterThan(0);

  await page.evaluate(() => window.__arcade!.game!.command!('crash'));
  await expect.poll(async () => (await state(page)).phase, { timeout: 20_000 }).toBe('over');
  await expect(page.locator('.hud-overlay')).toContainText('Shift over');
  await page.waitForTimeout(900);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});
