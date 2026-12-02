import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { Run, Target } from './logic';

interface Snapshot {
  phase: string;
  run?: Run;
  actors: { kind: Target; x: number; y: number }[];
}
const state = (page: Page) => page.evaluate(() => window.__arcade!.game!.getState!() as Snapshot);

async function shoot(page: Page, kind: Target, input: 'mouse' | 'keyboard' = 'mouse') {
  await expect.poll(async () => {
    const snapshot = await state(page);
    return snapshot.run?.cooldown === 0 && snapshot.actors.some(actor => actor.kind === kind);
  }, { timeout: 15_000 }).toBe(true);
  const { actors } = await state(page);
  const target = actors.find(actor => actor.kind === kind)!;
  const viewport = page.viewportSize()!;
  const x = target.x * viewport.width;
  const y = target.y * viewport.height;
  if (input === 'keyboard') {
    await page.mouse.move(x, y);
    await page.keyboard.press('Space');
  } else await page.mouse.click(x, y);
}

test('clear a mission with keyboard and mouse shots, buy a weapon and resume with it after reload', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/games/signal-overwatch/');
  await page.getByRole('button', { name: /^Shift Change/ }).click();
  for (let hits = 1; hits <= 5; hits++) {
    await shoot(page, 'hostile', hits === 1 ? 'keyboard' : 'mouse');
    await expect.poll(async () => (await state(page)).run?.hits).toBe(hits);
  }
  await expect(page.getByText(/Mission cleared.*Score 200/)).toBeVisible();
  await page.getByRole('button', { name: /^Relay/ }).click();
  await expect(page.locator('.ow-wallet')).toHaveText('10 credits');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Relay Equipped' })).toBeDisabled();
  await page.getByRole('button', { name: /^Free Play/ }).click();
  expect((await state(page)).run?.weapon).toBe('relay');
});

test('touch free play distinguishes civilians and lets players bank their score', async ({ browser }) => {
  test.setTimeout(75_000);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    await page.goto('/games/signal-overwatch/');
    await page.getByRole('button', { name: /^Free Play/ }).tap();
    await page.getByRole('button', { name: /^Zoom/ }).tap();
    await expect(page.getByRole('button', { name: /^Zoom/ })).toHaveAttribute('aria-pressed', 'true');
    const frame = await page.evaluate(() => window.__arcade!.frames);
    await page.waitForFunction(after => window.__arcade!.frames >= after + 2, frame);
    await page.getByRole('button', { name: 'Civilian target' }).first().tap({ force: true });
    await expect.poll(async () => (await state(page)).run?.casualties).toBe(1);
    await expect.poll(async () => (await state(page)).run?.cooldown).toBe(0);
    await page.getByRole('button', { name: 'Hostile target' }).first().tap({ force: true });
    await expect.poll(async () => (await state(page)).run?.score).toBe(40);
    await page.getByRole('button', { name: 'End run' }).tap();
    await expect(page.getByText(/Run ended.*Score 40/)).toBeVisible();
    await expect(page.locator('.ow-wallet')).toHaveText('10 credits');
  } finally {
    await context.close();
  }
});
