import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

interface Session {
  cash:number; mode:string; x:number; z:number; speed:number; deathScreen:boolean;
  ownedVehicles:string[];
  stores:{weapons:{x:number;z:number};vehicles:{x:number;z:number}};
  law:{weapon:string;owned:Record<string,boolean>;ammo:number;health:number;stars:number};
  patrol:{cars:{x:number;z:number}[];officers:{x:number;z:number}[]};
  vehicles:{id:number;kind:string;x:number;z:number}[];
  crowd:{x:number;z:number;panic:number;speed:number}[];
}
const state=(p:Page)=>p.evaluate(()=>window.__arcade!.game!.getState!() as Session);
const command=(p:Page,c:string)=>p.evaluate(c=>window.__arcade!.game!.command!(c),c);

test('free roam: patrols, shops, persistent ownership, mixed driving, combat and restart', async ({page})=>{
  test.setTimeout(180_000);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/games/harbor-city/?seed=7');
  await page.waitForFunction(()=>window.__arcade?.ready);
  await command(page,'hide-intro');
  expect((await state(page)).patrol.cars).toHaveLength(2);
  expect((await state(page)).patrol.officers).toHaveLength(2);
  const patrolX=(await state(page)).patrol.officers[0]!.z;
  await expect.poll(async()=>(await state(page)).patrol.officers[0]?.z).not.toBe(patrolX);

  // Seed a shopping budget and arrive at each entrance, then use the actual purchase UI.
  await command(page,'cash:4000');
  const stores=(await state(page)).stores;
  await command(page,`tp:${stores.weapons.x},${stores.weapons.z}`);
  await page.getByRole('button',{name:'Shotgun · $700',exact:true}).click();
  await expect.poll(async()=>(await state(page)).law.owned.shotgun).toBe(true);
  expect((await state(page)).cash).toBe(3300);
  await command(page,`tp:${stores.vehicles.x},${stores.vehicles.z}`);
  await page.getByRole('button',{name:'Motorcycle · $850',exact:true}).click();
  await expect.poll(async()=>(await state(page)).ownedVehicles).toContain('bike');
  expect((await state(page)).cash).toBe(2450);
  await page.reload();
  await page.waitForFunction(()=>window.__arcade?.ready);
  await command(page,'hide-intro');
  expect((await state(page)).law.owned.shotgun).toBe(true);
  expect((await state(page)).ownedVehicles).toContain('bike');

  // Drive with changing acceleration, steering, reverse and handbraking over many rendered frames.
  await page.keyboard.press('KeyE');
  await expect.poll(async()=>(await state(page)).mode).toBe('driving');
  const sequences=[['ArrowUp'],['ArrowUp','ArrowRight'],['ArrowUp'],['Space'],['ArrowDown'],['ArrowUp','ArrowLeft']];
  for(let turn=0;turn<18;turn++){
    const keys=sequences[turn%sequences.length]!;
    for(const key of keys)await page.keyboard.down(key);
    const frame=await page.evaluate(()=>window.__arcade!.frames);
    await page.waitForFunction(f=>window.__arcade!.frames>=f+6,frame);
    for(const key of keys)await page.keyboard.up(key);
    const s=await state(page);
    expect(Number.isFinite(s.x)&&Number.isFinite(s.z)&&Number.isFinite(s.speed)).toBe(true);
    expect(Math.abs(s.x)).toBeLessThan(220);
    expect(s.z).toBeGreaterThan(-320);
    expect(s.law.health).toBeGreaterThanOrEqual(0);
    expect(s.law.health).toBeLessThanOrEqual(100);
    for(const civilian of s.crowd){
      expect(Number.isFinite(civilian.x+civilian.z+civilian.panic+civilian.speed)).toBe(true);
      expect(civilian.panic).toBeGreaterThanOrEqual(0);
      expect(civilian.panic).toBeLessThanOrEqual(12);
      expect(civilian.speed).toBeGreaterThanOrEqual(0);
      expect(civilian.speed).toBeLessThanOrEqual(4.600001);
    }
  }
  await page.keyboard.down('Space');
  await expect.poll(async()=>Math.abs((await state(page)).speed),{timeout:20000}).toBeLessThan(1);
  await page.keyboard.up('Space');
  await page.keyboard.press('KeyE');
  await expect.poll(async()=>(await state(page)).mode).toBe('foot');
  await page.locator('#game-canvas').focus();
  await page.keyboard.press('Digit3');
  await expect.poll(async()=>(await state(page)).law.weapon).toBe('shotgun');
  const ammo=(await state(page)).law.ammo;
  await page.keyboard.down('Space');
  await expect.poll(async()=>(await state(page)).law.ammo,{timeout:15000}).toBeLessThan(ammo);
  await page.keyboard.up('Space');
  await command(page,'heat:3');
  await expect.poll(async()=>(await state(page)).patrol.cars.length).toBe(0);
  await expect.poll(async()=>(await state(page)).law.stars).toBeGreaterThan(0);
  const beforeDeathFrame=await page.evaluate(()=>window.__arcade!.frames);
  await command(page,'hp:0');
  // Simulation changes are applied on the next rendered frame, which can be slow under software WebGL.
  await page.waitForFunction(frame=>window.__arcade!.frames>frame,beforeDeathFrame);
  await expect.poll(async()=>(await state(page)).deathScreen,{timeout:15000}).toBe(true);
  await expect(page.getByRole('progressbar',{name:'Health',exact:true})).toHaveAttribute('aria-valuenow','0');
  await expect.poll(async()=>(await state(page)).deathScreen,{timeout:15000}).toBe(false);
  expect((await state(page)).law.health).toBe(100);
  await page.reload();
  await page.waitForFunction(()=>window.__arcade?.ready);
  expect((await state(page)).law.owned.shotgun).toBe(true);
  expect((await state(page)).ownedVehicles).toContain('bike');
  expect(errors).toEqual([]);
  expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});
