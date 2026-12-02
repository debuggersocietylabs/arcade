import { expect, test } from '@playwright/test';
import { readdirSync, existsSync } from 'node:fs';

/** Every game folder is smoke-tested automatically: it must boot, render frames and log no errors. */
const slugs = readdirSync('games', { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('_') && existsSync(`games/${d.name}/index.html`))
  .map((d) => d.name);

test('arcade landing page lists every game', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/');
  await expect(page.locator('a.card')).toHaveCount(slugs.length);
  for (const slug of slugs) await expect(page.locator(`a.card[href="./guide/${slug}/"]`)).toBeVisible();
  expect(errors).toEqual([]);
});

test('the featured game guides and sitemap work without JavaScript', async ({ browser, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto('/');
    const featured = page.locator('#featured a.card');
    await expect(featured).toHaveCount(2);
    await expect(featured.first()).toContainText('Harbor City');
    await expect(featured.last()).toContainText('Signal Overwatch');
    await featured.last().click();
    await expect(page.getByRole('heading', { name: 'Signal Overwatch' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Controls' })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/guide\/signal-overwatch\/$/);
    await expect(page.getByRole('link', { name: 'Play Signal Overwatch' })).toHaveAttribute('href', '../../games/signal-overwatch/');
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    const xml = await sitemap.text();
    for (const slug of slugs) expect(xml).toContain(`/guide/${slug}/</loc>`);
  } finally {
    await context.close();
  }
});

for (const slug of slugs) {
  test(`game "${slug}" boots, renders and has no errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

    await page.goto(`/games/${slug}/`);
    await page.waitForFunction(() => window.__arcade?.ready === true, undefined, { timeout: 15_000 });
    await page.waitForFunction(() => (window.__arcade?.frames ?? 0) > 20, undefined, { timeout: 15_000 });

    // Canvas must have real size and the shell must not have captured errors.
    const box = await page.locator('#game-canvas').boundingBox();
    expect(box?.width).toBeGreaterThan(100);
    expect(await page.evaluate(() => window.__arcade?.errors)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('back link returns to the arcade', async ({ page }) => {
  await page.goto(`/games/${slugs[0]}/`);
  await page.locator('a.back-link').click();
  await expect(page.locator('a.card').first()).toBeVisible();
});
