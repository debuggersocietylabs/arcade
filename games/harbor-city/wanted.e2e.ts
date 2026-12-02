import {expect,test} from '@playwright/test';

test('wanted level persists after a peaceful wait and police dispatch without repeated heat injection',async({page})=>{
  test.setTimeout(240_000);
  await page.goto('/games/harbor-city/?seed=1&quality=low');
  await page.waitForFunction(()=>window.__arcade?.ready);
  await page.evaluate(()=>window.__arcade!.game!.command!('hide-intro'));
  type Snapshot={time:number;law:{heat:number;stars:number;cops:unknown[];officers:unknown[];busted:number;wasted:number}};
  const current=()=>page.evaluate(()=>window.__arcade!.game!.getState!() as Snapshot);
  // Reproduce accumulated peaceful search time, followed by exactly one threshold-level crime.
  // Software WebGL may need over a minute for five capped simulation seconds on a busy CI runner.
  await expect.poll(async()=>(await current()).time,{timeout:120000}).toBeGreaterThan(5);
  await page.evaluate(()=>window.__arcade!.game!.command!('heat:0.6'));
  const start=(await current()).time;
  await expect.poll(async()=>(await current()).time,{timeout:90000}).toBeGreaterThan(start+3);
  const after=await current();
  expect(after.law.stars).toBeGreaterThan(0);
  expect(after.law.heat).toBeGreaterThanOrEqual(0.6);
  await expect.poll(async()=>{const s=await current();return s.law.cops.length+s.law.officers.length;},{timeout:30000}).toBeGreaterThan(0);
  expect(after.law.busted).toBe(0);
  expect(after.law.wasted).toBe(0);
  await expect(page.getByText('Wanted level cleared',{exact:true})).not.toBeVisible();
});
