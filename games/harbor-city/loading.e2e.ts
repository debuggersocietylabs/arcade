import { expect, test } from '@playwright/test';

const route = '/games/harbor-city/?seed=1&quality=low';

test('loading feedback appears before JavaScript, animates during assets, and yields to playable controls', async ({ page }) => {
  test.setTimeout(120_000);
  let releaseModule!: () => void;
  let releaseAssets!: () => void;
  let releaseTextures!: () => void;
  const moduleGate = new Promise<void>(resolve => { releaseModule = resolve; });
  const assetGate = new Promise<void>(resolve => { releaseAssets = resolve; });
  const textureGate = new Promise<void>(resolve => { releaseTextures = resolve; });
  await page.route('**/arcade-assets/textures/**', async request => { await textureGate; await request.continue(); });
  await page.route('**/*.js', async request => { await moduleGate; await request.continue(); });
  await page.route('**/arcade-assets/**/*.glb', async request => { await assetGate; await request.continue(); });
  await page.goto(route, { waitUntil: 'commit' });
  const loading = page.locator('#hc-loading');
  try {
    await expect(loading).toBeVisible();
    await expect(page.getByRole('status')).toHaveText('Starting the city…');
    expect(await page.evaluate(() => window.__arcade)).toBeUndefined();
    const ring = loading.locator('.hc-loading-ring');
    const first = await ring.evaluate(el => getComputedStyle(el).transform);
    await expect.poll(() => ring.evaluate(el => getComputedStyle(el).transform)).not.toBe(first);
    await page.screenshot({ path: test.info().outputPath('loading.png') });
    releaseModule();
    await expect(page.getByRole('status')).toContainText('Loading people');
    await expect(page.locator('#app')).toHaveAttribute('aria-busy', 'true');
    await expect(loading).not.toContainText('%');
    releaseAssets();
    await expect(page.getByRole('status')).toHaveText('Preparing lighting and the first frame…', { timeout: 30_000 });
    expect(await page.evaluate(() => window.__arcade!.ready)).toBe(false);
    await expect(loading).toBeVisible();
  } finally {
    releaseModule();
    releaseAssets();
    releaseTextures();
  }
  await page.waitForFunction(() => window.__arcade?.ready);
  await expect(loading).toHaveCount(0);
  await expect(page.locator('#app')).toHaveAttribute('aria-busy', 'false');
  await expect.poll(() => page.evaluate(() => window.__arcade!.frames)).toBeGreaterThan(0);
  await page.keyboard.press('KeyW');
  await page.keyboard.press('KeyE');
  await expect.poll(() => page.evaluate(() => (window.__arcade!.game!.getState!() as { mode: string }).mode)).toBe('driving');
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});

test('failed model loading removes the indicator and exposes the startup error', async ({ page }) => {
  await page.route('**/arcade-assets/**/*.glb', request => request.abort('failed'));
  await page.goto(route);
  await expect(page.locator('.fatal')).toContainText('This game failed to start');
  await expect(page.locator('#hc-loading')).toHaveCount(0);
  await expect(page.locator('#app')).toHaveAttribute('aria-busy', 'false');
  expect(await page.evaluate(() => window.__arcade!.ready)).toBe(false);
  await expect(page.getByRole('link', { name: '← Arcade', exact: true })).toBeVisible();
});

test('touch loading respects reduced motion and leaves the stick usable', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/arcade-assets/**/*.glb', async request => { await gate; await request.continue(); });
  try {
    await page.goto(route + '&touch=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#hc-loading')).toBeVisible();
    expect(await page.locator('.hc-loading-ring').evaluate(el => getComputedStyle(el).animationName)).toBe('none');
    expect(await page.locator('#hc-loading').evaluate(el => el.scrollWidth <= innerWidth)).toBe(true);
    release();
    await page.waitForFunction(() => window.__arcade?.ready);
    await expect(page.locator('#hc-loading')).toHaveCount(0);
    await page.evaluate(() => window.__arcade!.game!.command!('hide-intro'));
    const stick = page.locator('.hc-stick');
    const box = (await stick.boundingBox())!;
    const start = await page.evaluate(() => (window.__arcade!.game!.getState!() as { z: number }).z);
    await stick.dispatchEvent('pointerdown', { pointerId: 5, clientX: box.x + box.width / 2, clientY: box.y + 10 });
    await expect.poll(() => page.evaluate(() => (window.__arcade!.game!.getState!() as { z: number }).z)).not.toBe(start);
    await stick.dispatchEvent('pointerup', { pointerId: 5 });
    expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
  } finally {
    release();
    await context.close();
  }
});
