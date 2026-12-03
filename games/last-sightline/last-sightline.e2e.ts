import { expect, test } from '@playwright/test';
import {installReplay,pauseReady,startReplay,step} from './replay-test';

test('rooftop pursuit animates the crowd and lets the player stop both suspects', async ({ page }) => {
  test.setTimeout(120_000);
  await installReplay(page);
  await page.goto('/games/last-sightline/');
  await pauseReady(page);
  await startReplay(page);
  const snapshot = () => page.evaluate(() => window.__arcade!.game!.getState!() as {
    phase: string; run: { hits: number }; actors: { kind: string; x: number; y: number; top:number;bottom:number;covered:boolean;animation: string; world: {x:number;z:number} }[];
  });
  const first = await snapshot();
  expect(first.actors.filter(a => a.kind === 'civilian').length).toBeGreaterThan(10);
  expect(first.actors.filter(a => a.kind === 'hostile').every(a => a.animation === 'run')).toBe(true);
  await step(page,500);
  expect((await snapshot()).actors[0]?.world.x).not.toBe(first.actors[0]!.world.x);
  for (let hits = 1; hits <= 2; hits++) {
    await step(page,1000);
    await expect.poll(async () => page.evaluate(() => (window.__arcade!.game!.getState!() as {run:{cooldown:number}}).run.cooldown)).toBe(0);
    await expect.poll(async () => (await snapshot()).actors.some(a => a.kind === 'hostile')).toBe(true);
    // Follow current rendered positions; aim at exposed upper body rather than concrete-covered torso.
    const viewport = page.viewportSize()!;
    for(let track=0;track<3;track++){
      const target=(await snapshot()).actors.find(a=>a.kind==='hostile'&&!a.covered)!;
      expect(target).toBeDefined();
      await page.mouse.move(target.x*viewport.width,(target.top+(target.bottom-target.top)*.15)*viewport.height);
    }
    const target=(await snapshot()).actors.find(a=>a.kind==='hostile'&&!a.covered)!;
    await page.mouse.move(target.x*viewport.width,(target.top+(target.bottom-target.top)*.15)*viewport.height);await page.mouse.down();await page.keyboard.press('Space');await page.mouse.up();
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
  await page.getByRole('combobox',{name:'Pursuit length'}).selectOption('2');
  await page.getByRole('button',{name:/Start pursuit/}).tap();
  await page.getByRole('button',{name:/Zoom/}).tap();
  const frame = await page.evaluate(()=>window.__arcade!.frames);
  await page.waitForFunction(f=>window.__arcade!.frames>f+2,frame);
  const marker=page.getByRole('button',{name:'Hostile target'}).first();
  await expect(marker).toBeVisible();
  // Native tap at the current moving icon; do not wait for a moving target to become stationary.
  const bounds=await marker.boundingBox();expect(bounds).not.toBeNull();
  await page.touchscreen.tap(bounds!.x+bounds!.width/2,bounds!.y+bounds!.height/2);
  await expect.poll(()=>page.evaluate(()=>(window.__arcade!.game!.getState!() as {run:{hits:number}}).run.hits)).toBe(1);
  expect(await page.evaluate(()=>(window.__arcade!.game!.getState!() as {lastShot:{marked:boolean};run:{casualties:number}}).lastShot.marked)).toBe(true);
  expect(await page.evaluate(()=>(window.__arcade!.game!.getState!() as {run:{casualties:number}}).run.casualties)).toBe(0);
  await context.close();
});

test('desktop hold zoom, Z toggle, Space shot feedback and persistent falling body', async ({ page }) => {
  test.setTimeout(120_000);
  await installReplay(page);await page.goto('/games/last-sightline/');await pauseReady(page);
  await startReplay(page);
  const current = () => page.evaluate(()=>window.__arcade!.game!.getState!() as {
    zoomed:boolean; shotCount:number; fallen:{x:number;z:number;hipHeight:number}[];
    actors:{kind:string;x:number;y:number;pose:number[]|undefined}[];
  });
  await expect.poll(async()=>(await current()).actors.filter(a=>a.kind==='hostile').length).toBe(2);
  const pose = (await current()).actors.find(a=>a.kind==='hostile')!.pose;
  expect(pose).toBeDefined();
  await step(page,200);
  expect(JSON.stringify((await current()).actors.find(a=>a.kind==='hostile')?.pose)).not.toBe(JSON.stringify(pose));
  await page.mouse.move(600,400);await page.keyboard.press('Space');expect((await current()).shotCount).toBe(0);expect((await current()).fallen).toHaveLength(0);
  await page.mouse.down();
  expect((await current()).zoomed).toBe(true);
  expect((await current()).shotCount).toBe(0);
  await page.mouse.up();
  expect((await current()).zoomed).toBe(false);
  await page.keyboard.press('KeyZ');
  expect((await current()).zoomed).toBe(true);
  await page.keyboard.press('KeyZ');
  await page.clock.runFor(50);
  const target = (await current()).actors.find(a=>a.kind==='hostile')!;
  const viewport = page.viewportSize()!;
  await page.mouse.move(target.x*viewport.width,target.y*viewport.height);
  await page.mouse.down();
  await page.keyboard.press('Space');
  await page.mouse.up();
  await expect.poll(async()=>(await current()).fallen.length).toBe(1);
  expect((await current()).shotCount).toBe(1);
  const body = (await current()).fallen[0]!;
  await step(page,1000);
  expect((await current()).fallen[0]!.hipHeight).toBeLessThan(0.5);
  expect((await current()).fallen[0]!.x).toBe(body.x);
  expect((await current()).fallen[0]!.z).toBe(body.z);
});

test('scope centres the off-centre cursor direction, follows mouse motion and keeps crosshairs fixed', async ({page}) => {
  test.setTimeout(120_000);
  await page.goto('/games/last-sightline/');
  await page.getByRole('combobox',{name:'Pursuit length'}).selectOption('2');
  await page.getByRole('button',{name:/Start pursuit/}).click();
  const snapshot=()=>page.evaluate(()=>window.__arcade!.game!.getState!() as {sightDirection:number[];zoomed:boolean;aim:{x:number;y:number};camera:{yaw:number;pitch:number};shotCount:number;effects:{count:number;debris:number}});
  await page.mouse.move(850,380);
  const before=await snapshot();
  await page.keyboard.press('KeyZ');
  const scoped=await snapshot();
  expect(scoped.zoomed).toBe(true);
  expect(scoped.aim).toEqual({x:0.5,y:0.5});
  expect(scoped.camera.yaw).toBeGreaterThan(before.camera.yaw);
  for (let i=0;i<3;i++) expect(scoped.sightDirection[i]).toBeCloseTo(before.sightDirection[i]!,4);
  await expect(page.locator('.ow-scope')).toBeVisible();
  const bounds=await page.locator('.ow-scope').boundingBox();
  await page.mouse.move(900,400);
  expect((await snapshot()).camera.yaw).toBeGreaterThan(scoped.camera.yaw);
  expect((await snapshot()).aim).toEqual({x:0.5,y:0.5});
  expect(await page.locator('.ow-scope').boundingBox()).toEqual(bounds);
  await page.keyboard.press('Space');
  expect((await snapshot()).effects.count).toBe(1);
  expect((await snapshot()).effects.debris).toBeGreaterThan(0);
  expect((await snapshot()).shotCount).toBe(1);
  await expect.poll(async()=>(await snapshot()).effects.debris,{timeout:20000}).toBe(0);
  expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});

test('unscoped Space is ignored; a scoped paving shot leaves fading dust and a bounded surface scar',async({page})=>{
 test.setTimeout(150000);await installReplay(page);await page.goto('/games/last-sightline/?quality=low&seed=17');await pauseReady(page);await startReplay(page);
 const s=()=>page.evaluate(()=>window.__arcade!.game!.getState!()as {shotCount:number;run:{cooldown:number;hits:number;casualties:number};effects:{dust:number;scars:number;lastImpact:{kind:string;point:number[];normal:number[]}}});
 await page.mouse.move(550,390);const before=await s();await page.keyboard.press('Space');expect(await s()).toEqual(before);await page.mouse.down();await page.keyboard.press('Space');const hit=await s();expect(hit.shotCount).toBe(1);expect(hit.effects.lastImpact.kind).toBe('ground');expect(hit.effects.lastImpact.normal).toEqual([0,1,0]);expect(hit.effects.dust).toBeGreaterThan(0);expect(hit.effects.scars).toBe(1);await step(page,20);await page.screenshot({path:test.info().outputPath('paving-impact.png')});await step(page,1000);expect((await s()).effects.dust).toBe(0);expect((await s()).effects.scars).toBe(1);for(let i=0;i<6;i++)await step(page,1000);expect((await s()).effects.scars).toBe(0);await page.mouse.up();expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});
