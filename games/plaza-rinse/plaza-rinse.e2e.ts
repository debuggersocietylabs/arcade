import { expect, test } from '@playwright/test';

type S = { phase: string; score: number; time: number; clean: number; water: number; complaints: number; reason: string | null; nozzleOn: boolean };
const state = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as S);
const cmd = (page: import('@playwright/test').Page, c: string) => page.evaluate((x) => window.__arcade!.game!.command!(x), c);

test('plaza-rinse: wash mud, soak a passer-by, reach dusk, restart', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/games/plaza-rinse/?seed=3');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  expect((await state(page)).phase).toBe('ready');

  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');
  await page.keyboard.up('Space');

  // scrubbing with the keyboard nozzle spends water and earns points
  await page.keyboard.down('Space');
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await state(page)).water, { timeout: 20_000 }).toBeLessThan(90);
  await page.keyboard.up('ArrowRight');
  await expect.poll(async () => (await state(page)).score, { timeout: 10_000 }).toBeGreaterThan(0);

  // spraying a passer-by costs a complaint
  await cmd(page, 'walker');
  await expect.poll(async () => {
    await cmd(page, 'soak');
    return (await state(page)).complaints;
  }, { timeout: 60_000, intervals: [150] }).toBeGreaterThan(0);
  await page.keyboard.up('Space');

  // the lamps come on at dusk
  await cmd(page, 'dusk');
  await expect.poll(async () => (await state(page)).phase, { timeout: 10_000 }).toBe('over');
  expect((await state(page)).reason).toBe('win');
  await expect(page.locator('.hud-overlay')).toContainText('lamps');
  await page.waitForTimeout(800);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await state(page)).phase).toBe('playing');
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});
