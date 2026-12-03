import { expect, test } from '@playwright/test';
import {installReplay,pauseReady,startReplay,step} from './replay-test';
import { AIM_RADIANS_PER_WIDTH } from './scope-aim';

type View = { frameSeconds:number;crowd:{id:number;kind:string;world:{x:number;z:number};reaction:{distance:number}}[]; sightDirection: number[]; camera: { yaw: number; pitch: number; position: number[] }; aim: { x: number; y: number }; credits: number; shotCount: number; fallen: unknown[]; run: { hits: number; cooldown: number }; actors: {kind: string; world: {x: number; z: number}}[] };
const view = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as View);
const angle = (a: number[], b: number[]) => Math.acos(Math.max(-1, Math.min(1, a.reduce((sum, v, i) => sum + v * b[i]!, 0))));

test('scoped mouse movement retains angular response and has no settling delay', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/games/last-sightline/?quality=low&seed=1');
  await page.getByRole('combobox',{name:'Pursuit length'}).selectOption('2');
  await page.getByRole('button', {name: /Start pursuit/}).click();
  const width = page.viewportSize()!.width, height = page.viewportSize()!.height;
  await page.mouse.move(width / 2, height / 2);
  const centre = await view(page);
  await page.mouse.move(width / 2 + 100, height / 2);
  const unscoped = await view(page);
  await page.mouse.move(width / 2, height / 2);
  await page.keyboard.press('KeyZ');
  const start = await view(page);
  const crosshair = await page.locator('.ow-scope').boundingBox();
  await page.mouse.move(width / 2 + 100, height / 2);
  const moved = await view(page);
  const response = angle(start.sightDirection, moved.sightDirection) / angle(centre.sightDirection, unscoped.sightDirection);
  expect(response).toBeGreaterThan(0.85);
  expect(response).toBeLessThan(1.15);
  expect(moved.aim).toEqual({x: 0.5, y: 0.5});
  const frame = await page.evaluate(() => window.__arcade!.frames);
  await page.waitForFunction(f => window.__arcade!.frames > f + 2, frame);
  expect((await view(page)).camera.yaw).toBeCloseTo(moved.camera.yaw, 10);
  expect(await page.locator('.ow-scope').boundingBox()).toEqual(crosshair);
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});

test('coalesced and fine pointer movements produce the same scoped direction', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/games/last-sightline/?quality=low&seed=2');
  const turn = async (steps: number) => {
    await page.getByRole('combobox',{name:'Pursuit length'}).selectOption('2');
  await page.getByRole('button', {name: /Start pursuit/}).click();
    await page.mouse.move(640, 360);
    await page.keyboard.press('KeyZ');
    await page.mouse.move(800, 420, {steps});
    const result = await view(page);
    await page.getByRole('button', {name: 'End run', exact: true}).click();
    return result;
  };
  const coarse = await turn(1), fine = await turn(20);
  expect(fine.camera.yaw).toBeCloseTo(coarse.camera.yaw, 8);
  expect(fine.camera.pitch).toBeCloseTo(coarse.camera.pitch, 8);
  for (let i = 0; i < 3; i++) expect(fine.sightDirection[i]).toBeCloseTo(coarse.sightDirection[i]!, 8);
});


test('scoped panning shoots through the current crosshairs and preserves rewards across restart and reload', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({width: 960, height: 600});
  await installReplay(page);
  await page.goto('/games/last-sightline/?quality=low&seed=3');await pauseReady(page);
  await startReplay(page);
  await page.mouse.move(480, 300);
  await page.mouse.down();
  let pointer={x:480,y:300};
  // Track the current world pose with real mouse/Space inputs at a deterministic simulation instant.
  for(let track=0;track<3;track++){
    const current=await view(page),actor=current.crowd.find(actor=>actor.kind==='hostile')!,target=actor.world;
    const [x,y,z]=current.camera.position,dx=target.x-x!,dz=target.z-z!;
    const yaw=Math.atan2(dx,dz),pitch=Math.atan2(y!-.925,Math.hypot(dx,dz));
    pointer={x:pointer.x+(yaw-current.camera.yaw)/AIM_RADIANS_PER_WIDTH*960,y:pointer.y+(pitch-current.camera.pitch)/AIM_RADIANS_PER_WIDTH*960};
    expect(pointer.x).toBeGreaterThan(0);expect(pointer.x).toBeLessThan(960);
    expect(pointer.y).toBeGreaterThan(0);expect(pointer.y).toBeLessThan(600);
    if(track===2){await page.mouse.move(pointer.x,pointer.y);await page.keyboard.press('Space');}
    else await page.mouse.move(pointer.x,pointer.y);
  }
  await expect.poll(async () => (await view(page)).run.hits).toBe(1);
  expect((await view(page)).shotCount).toBe(1);
  expect((await view(page)).fallen).toHaveLength(1);
  const fired = await view(page);
  // Recoil can change the optical FOV, but must not change mouse sensitivity.
  await page.mouse.move(pointer.x + 24, pointer.y);
  expect((await view(page)).camera.yaw - fired.camera.yaw).toBeCloseTo(24 / 960 * AIM_RADIANS_PER_WIDTH, 8);
  await step(page,20);
  await page.screenshot({path: test.info().outputPath('scoped-shot.png')});
  await page.mouse.up();
  await page.keyboard.press('KeyZ');
  await page.keyboard.press('KeyZ');
  await page.getByRole('button', {name: 'End run', exact: true}).click({force:true});
  const credits = (await view(page)).credits;
  expect(credits).toBeGreaterThan(0);
  await page.clock.resume();await page.reload();await pauseReady(page);
  await startReplay(page);
  expect((await view(page)).credits).toBe(credits);
  expect((await view(page)).run.hits).toBe(0);
  const before = await view(page);
  await page.keyboard.press('KeyZ');
  await page.keyboard.down('ArrowRight');await step(page,100);
  await expect.poll(async () => (await view(page)).camera.yaw).toBeGreaterThan(before.camera.yaw);
  await page.keyboard.up('ArrowRight');
  for (const value of (await view(page)).sightDirection) expect(Number.isFinite(value)).toBe(true);
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});
