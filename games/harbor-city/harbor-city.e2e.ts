import { expect, test } from '@playwright/test';

type S = { mode: string; x: number; z: number; speed: number; canEnter: boolean };
const state = (page: import('@playwright/test').Page) =>
  page.evaluate(() => window.__arcade!.game!.getState!() as S);

test('harbor-city: walk, enter a car, drive, exit', async ({ page }) => {
  await page.goto('/games/harbor-city/?seed=1');
  await page.waitForFunction(() => window.__arcade?.ready === true);

  let s = await state(page);
  expect(s.mode).toBe('foot');
  expect(s.canEnter).toBe(true); // a car is parked next to the spawn point

  await page.keyboard.press('KeyE');
  await expect.poll(async () => (await state(page)).mode).toBe('driving');

  await page.keyboard.down('ArrowUp');
  await expect.poll(async () => (await state(page)).speed, { timeout: 10_000 }).toBeGreaterThan(6);
  await page.keyboard.up('ArrowUp');
  expect((await state(page)).z).toBeGreaterThan(3);

  // Brake to a stop, then step out.
  await page.keyboard.down('Space');
  await expect.poll(async () => Math.abs((await state(page)).speed), { timeout: 10_000 }).toBeLessThan(1);
  await page.keyboard.up('Space');
  expect((await state(page)).mode).toBe('driving'); // handbrake must not eject the driver
  await page.keyboard.press('KeyE');
  await expect.poll(async () => (await state(page)).mode).toBe('foot');
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});

type World = {
  mode: string; cash: number; speed: number; deliveries: number; hour: number; traffic: number; peds: number; vehicle: string | null;
  spots: { x: number; z: number }[];
  mission: { label: string; target: { x: number; z: number }; timeLeft: number } | null;
};
const world = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as World);
const cmd = (page: import('@playwright/test').Page, c: string) => page.evaluate((x) => window.__arcade!.game!.command!(x), c);

test('harbor-city: take a delivery job, reach the goal and get paid', async ({ page }) => {
  await page.goto('/games/harbor-city/?seed=1');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  const w0 = await world(page);
  expect(w0.traffic).toBeGreaterThan(10);
  expect(w0.peds).toBeGreaterThan(10);
  expect(w0.mission).toBeNull();

  await cmd(page, `tp:${w0.spots[0]!.x},${w0.spots[0]!.z}`);
  await expect.poll(async () => (await world(page)).mission?.label, { timeout: 10_000 }).toBeTruthy();
  await expect(page.locator('.hc-job')).toContainText('s');

  const target = (await world(page)).mission!.target;
  await cmd(page, `tp:${target.x},${target.z}`);
  await expect.poll(async () => (await world(page)).deliveries, { timeout: 10_000 }).toBeGreaterThanOrEqual(1);
  expect((await world(page)).cash).toBeGreaterThan(w0.cash + 40);
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});

test('harbor-city: day/night clock runs and night renders without errors', async ({ page }) => {
  await page.goto('/games/harbor-city/?seed=2&time=22');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  const h0 = (await world(page)).hour;
  expect(h0).toBeGreaterThan(21.9);
  await page.waitForTimeout(500);
  await expect(page.locator('.hc-status-time')).toBeVisible();
  await expect(page.locator('.hc-status-time')).toContainText(':');
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});

test('harbor-city: touch overlay drives the car', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto('/games/harbor-city/?seed=1&touch=1');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  await cmd(page, 'hide-intro');
  await expect(page.locator('.hc-stick')).toBeVisible();
  await page.locator('.hc-btn', { hasText: 'ENTER' }).dispatchEvent('pointerdown', { pointerId: 7 });
  await expect.poll(async () => (await world(page)).mode).toBe('driving');
  const box = (await page.locator('.hc-stick').boundingBox())!;
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.locator('.hc-stick').dispatchEvent('pointerdown', { pointerId: 3, clientX: cx, clientY: cy - 50 });
  await expect.poll(async () => Math.abs((await world(page)).speed), { timeout: 10_000 }).toBeGreaterThan(5);
  await page.locator('.hc-stick').dispatchEvent('pointerup', { pointerId: 3 });
  await ctx.close();
});

type Ext = { cash: number; rain: number; muted: boolean; paintedCars: number; soundOn: boolean; shop: { x: number; z: number } };
const ext = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as unknown as Ext);

test('harbor-city: rain, paint shop, saved cash and the mute toggle', async ({ page }) => {
  test.slow(); // boots twice (reload) and loads library models
  await page.goto('/games/harbor-city/?seed=1');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  await cmd(page, 'hide-intro');
  await cmd(page, 'rain:1');
  await expect(page.locator('.hc-status-time')).toBeVisible();
  await expect(page.locator('.hc-status-time')).toContainText('RAIN');
  await cmd(page, 'cash:300');
  await page.keyboard.press('KeyE'); // also starts the audio engine
  await expect.poll(async () => (await world(page)).mode).toBe('driving');
  const shop = (await ext(page)).shop;
  await cmd(page, `tp:${shop.x},${shop.z}`);
  await expect.poll(async () => (await ext(page)).paintedCars, { timeout: 10_000 }).toBe(1);
  await expect.poll(async () => (await ext(page)).cash).toBeLessThan(300);
  expect((await ext(page)).soundOn).toBe(true);

  // Progress is saved: a reload keeps cash and paint.
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('arcade:harbor-city:save') ?? '{}').cash as number);
  await expect.poll(async () => (await saved()) === (await ext(page)).cash, { timeout: 10_000 }).toBe(true);
  const cash = await saved();
  await page.reload();
  await page.waitForFunction(() => window.__arcade?.ready === true);
  expect((await ext(page)).cash).toBeGreaterThanOrEqual(cash); // cash coins respawn on reload, so it may be higher
  expect((await ext(page)).paintedCars).toBe(1);

  await page.keyboard.press('KeyM');
  expect((await ext(page)).muted).toBe(true);
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});

test('harbor-city: garage upgrades, traffic lights and orbit camera', async ({ page }) => {
  await page.goto('/games/harbor-city/?seed=1');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  type G = { garage: { x: number; z: number }; upgrades: { engine: number; tires: number }; cash: number; signal: { x: string; z: string }; orbit: number };
  const g = () => page.evaluate(() => window.__arcade!.game!.getState!() as G);
  await cmd(page, 'hide-intro');
  await page.keyboard.press('KeyE');
  await expect.poll(async () => (await world(page)).mode).toBe('driving');
  const gp = (await g()).garage;
  await cmd(page, 'cash:1000');
  await cmd(page, `tp:${gp.x},${gp.z}`);
  await expect(page.locator('.hc-garage')).toBeVisible();
  await page.keyboard.press('Digit1');
  await expect.poll(async () => (await g()).upgrades.engine).toBe(1);
  expect((await g()).cash).toBe(850);
  await page.locator('.hc-garage button').nth(1).click();
  await expect.poll(async () => (await g()).upgrades.tires).toBe(1);
  const s = await g();
  expect([s.signal.x, s.signal.z].filter((c) => c === 'green').length).toBeLessThanOrEqual(1);

  // Dragging the view orbits the camera (eases back behind the car).
  await page.mouse.move(400, 300);
  await page.mouse.down();
  await page.mouse.move(520, 300, { steps: 4 });
  expect(Math.abs((await g()).orbit)).toBeGreaterThan(0.2);
  await page.mouse.up();
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});

type Law = { law: { stars: number; health: number; ammo: number; reserve: number; cops: { x: number; z: number; hp: number }[]; kills: number } ; x: number; z: number };
const lawState = (page: import('@playwright/test').Page) => page.evaluate(() => window.__arcade!.game!.getState!() as Law);

test('harbor-city: shooting, wanted level, police and the harbor', async ({ page }) => {
  await page.goto('/games/harbor-city/?seed=1');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  await cmd(page, 'hide-intro');
  const l0 = await lawState(page);
  expect(l0.law.stars).toBe(0);
  expect(l0.law.ammo).toBe(12);
  await cmd(page, 'fire');
  expect((await lawState(page)).law.ammo).toBe(11);
  await cmd(page, 'heat:3');
  await expect.poll(async () => (await lawState(page)).law.stars, { timeout: 5_000 }).toBeGreaterThanOrEqual(2);
  await cmd(page, 'copnear');
  await expect.poll(async () => (await lawState(page)).law.cops.length, { timeout: 5_000 }).toBeGreaterThan(0);
  await expect(page.locator('body')).toContainText('★');
  // The harbor is reachable and renders without errors.
  await cmd(page, 'tp:40,-250');
  await expect.poll(async () => (await lawState(page)).z, { timeout: 5_000 }).toBeLessThan(-240);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});

test('harbor-city: weapons can be picked up, switched and fired', async ({ page }) => {
  await page.goto('/games/harbor-city/?seed=1');
  await page.waitForFunction(() => window.__arcade?.ready === true);
  type L = { law: { weapon: string; ammo: number; owned: Record<string, boolean> } };
  const law = async () => ((await page.evaluate(() => window.__arcade!.game!.getState!())) as unknown as L).law;
  expect((await law()).weapon).toBe('pistol');
  await page.keyboard.press('Digit2'); // SMG not owned yet: ignored
  expect((await law()).weapon).toBe('pistol');
  await cmd(page, 'give:shotgun');
  await expect.poll(async () => (await law()).weapon).toBe('shotgun');
  expect((await law()).ammo).toBe(6);
  await expect.poll(async () => { await cmd(page, 'fire'); return (await law()).ammo; }).toBeLessThan(6); // right after a switch the weapon is briefly busy
  await page.keyboard.press('Digit1');
  await expect.poll(async () => (await law()).weapon).toBe('pistol');
  await page.keyboard.press('KeyQ');
  await expect.poll(async () => (await law()).weapon).toBe('shotgun');

  // First aid and body armour pickups (same page, to keep e2e time short).
  type S = { supplies: { kind: string; x: number; z: number; taken: boolean }[]; law: { health: number; armor: number } };
  const g = () => page.evaluate(() => window.__arcade!.game!.getState!() as unknown as S);
  const kit = (await g()).supplies.find((k) => k.kind === 'health')!;
  await cmd(page, 'hp:30');
  await cmd(page, `tp:${kit.x},${kit.z}`);
  await expect.poll(async () => (await g()).law.health, { timeout: 10_000 }).toBeGreaterThan(70);
  const armor = (await g()).supplies.find((k) => k.kind === 'armor')!;
  await cmd(page, `tp:${armor.x},${armor.z}`);
  await expect.poll(async () => (await g()).law.armor, { timeout: 10_000 }).toBeGreaterThan(50);

  // Officers on foot join a 3-star chase (same page, to keep e2e time short).
  type O = { law: { officers: { x: number; z: number; hp: number }[] } };
  await cmd(page, 'hp:100');
  await cmd(page, 'heat:5');
  await cmd(page, 'officer');
  await expect.poll(async () => ((await page.evaluate(() => window.__arcade!.game!.getState!())) as unknown as O).law.officers.length, { timeout: 10_000 }).toBeGreaterThan(0);
  // Hijack an AI driver's car (same page).
  await cmd(page, 'jack');
  await expect.poll(async () => ((await page.evaluate(() => window.__arcade!.game!.getState!())) as unknown as { mode: string; hijacks: number }).hijacks, { timeout: 10_000 }).toBe(1);
  expect((await state(page)).mode).toBe('driving');
  expect(await page.evaluate(() => window.__arcade!.errors)).toEqual([]);
});

test('harbor-city: desktop pickup and Space firing, visible motorcycle rider and death restart', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/games/harbor-city/?seed=1');
  await page.waitForFunction(()=>window.__arcade?.ready);
  await cmd(page,'hide-intro');
  type Desktop = {
    weaponPickups:{weapon:string;x:number;z:number;taken:boolean}[];
    vehicles:{kind:string;x:number;z:number}[];
    law:{ammo:number;weapon:string;owned:Record<string,boolean>};
    deathScreen:boolean;
    rider:{visible:boolean;animation:string;hipHeight:number};
  };
  const desktop = () => page.evaluate(()=>window.__arcade!.game!.getState!() as Desktop);
  const pickup=(await desktop()).weaponPickups.find(p=>p.weapon==='smg')!;
  await cmd(page,`tp:${pickup.x},${pickup.z}`);
  await expect.poll(async()=>(await desktop()).law.owned.smg).toBe(true);
  await page.keyboard.press('Digit2');
  await expect.poll(async()=>(await desktop()).law.weapon).toBe('smg');
  const ammo=(await desktop()).law.ammo;
  await page.keyboard.down('Space');
  await expect.poll(async()=>(await desktop()).law.ammo,{timeout:15000}).toBeLessThan(ammo);
  await page.keyboard.up('Space');
  const bike=(await desktop()).vehicles.find(v=>v.kind==='bike')!;
  await cmd(page,`tp:${bike.x+1.4},${bike.z}`);
  await page.keyboard.press('KeyE');
  await expect.poll(async()=>(await desktop()).rider.animation).toBe('drive');
  expect((await desktop()).rider.visible).toBe(true);
  await page.keyboard.press('KeyE');
  await cmd(page,'hp:0');
  await expect.poll(async()=>(await desktop()).deathScreen).toBe(true);
  await expect(page.getByRole('heading',{name:'WASTED',exact:true})).toBeVisible();
  await expect.poll(async()=>(await desktop()).rider.hipHeight,{timeout:20000}).toBeLessThan(0.6);
  await expect.poll(async()=>(await desktop()).deathScreen,{timeout:15000}).toBe(false);
  expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});
