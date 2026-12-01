import { expect, test } from '@playwright/test';

type S = { phase: string; score: number; plates: number; shots: number; open: boolean; flare: string | null; total: number; time: number };
const state = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as S);
const cmd = (page: import('@playwright/test').Page, c: string) => page.evaluate((x) => window.__arcade!.game!.command!(x), c);

test('long-exposure: catch a meteor, get ruined by headlights, run out of night', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/games/long-exposure/?seed=4');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  expect((await state(page)).phase).toBe('ready');

  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');
  await page.keyboard.up('Space');
  await expect.poll(async () => (await state(page)).time, { timeout: 20_000 }).toBeGreaterThan(0.3);

  // open the shutter and put a meteor through the frame
  await page.keyboard.down('Space');
  await expect.poll(async () => (await state(page)).open).toBe(true);
  await cmd(page, 'meteor');
  await expect.poll(async () => (await state(page)).total, { timeout: 8000 }).toBeGreaterThan(0);
  await page.keyboard.up('Space');
  await expect.poll(async () => (await state(page)).score, { timeout: 5000 }).toBeGreaterThan(0);

  // a headlight flash while the shutter is open ruins the plate
  await cmd(page, 'flare');
  await expect.poll(async () => (await state(page)).flare, { timeout: 20_000 }).toBe('warn');
  const before = (await state(page)).plates;
  await page.keyboard.down('Space');
  await expect.poll(async () => (await state(page)).plates, { timeout: 40_000 }).toBe(before - 1);
  await page.keyboard.up('Space');

  await cmd(page, 'dawn');
  await expect.poll(async () => (await state(page)).phase, { timeout: 8000 }).toBe('over');
  await expect(page.locator('.hud-overlay')).toContainText('Dawn');
  await page.waitForTimeout(800);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});
