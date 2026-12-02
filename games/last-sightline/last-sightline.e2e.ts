import { expect, test } from '@playwright/test';

test('rooftop pursuit animates the crowd and lets the player stop both suspects', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/games/last-sightline/');
  await page.getByRole('button', { name: /Start pursuit/ }).click();
  const snapshot = () => page.evaluate(() => window.__arcade!.game!.getState!() as {
    phase: string; run: { hits: number }; actors: { kind: string; x: number; y: number; animation: string; world: {x:number;z:number} }[];
  });
  const first = await snapshot();
  expect(first.actors.filter(a => a.kind === 'civilian').length).toBeGreaterThan(10);
  expect(first.actors.filter(a => a.kind === 'hostile').every(a => a.animation === 'run')).toBe(true);
  await expect.poll(async () => (await snapshot()).actors[0]?.world.x).not.toBe(first.actors[0]!.world.x);
  for (let hits = 1; hits <= 2; hits++) {
    await expect.poll(async () => page.evaluate(() => (window.__arcade!.game!.getState!() as {run:{cooldown:number}}).run.cooldown)).toBe(0);
    await expect.poll(async () => (await snapshot()).actors.some(a => a.kind === 'hostile')).toBe(true);
    const target = (await snapshot()).actors.find(a => a.kind === 'hostile')!;
    const viewport = page.viewportSize()!;
    await page.mouse.click(target.x * viewport.width, target.y * viewport.height);
    await expect.poll(async () => (await snapshot()).run.hits).toBe(hits);
  }
  await expect(page.getByText(/Mission cleared/)).toBeVisible();
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});

test('touch player can stop suspects using visible markers', async ({ browser }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const page = await context.newPage();
  await page.goto('/games/last-sightline/');
  await page.getByRole('button',{name:/Start pursuit/}).tap();
  await page.getByRole('button',{name:/Zoom/}).tap();
  const frame = await page.evaluate(()=>window.__arcade!.frames);
  await page.waitForFunction(f=>window.__arcade!.frames>f+2,frame);
  await page.getByRole('button',{name:'Hostile target'}).first().tap({force:true});
  await expect.poll(()=>page.evaluate(()=>(window.__arcade!.game!.getState!() as {run:{hits:number}}).run.hits)).toBe(1);
  await context.close();
});
