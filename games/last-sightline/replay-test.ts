import {expect,type Page} from '@playwright/test';
/** Deterministic simulation time, real browser inputs. Precision tests must not depend on host GPU latency. */
export async function installReplay(page:Page){await page.clock.install({time:new Date('2026-12-03T12:00:00Z')});}
export async function pauseReady(page:Page){
 await page.waitForFunction(()=>window.__arcade?.ready);
 // pauseAt runs pending timers once; do this in the menu, before starting the mission.
 await page.clock.pauseAt(await page.evaluate(()=>Date.now()+15000));
}
export const step=(page:Page,ms:number)=>page.clock.fastForward(ms);
export async function startReplay(page:Page,goal='2'){
 await page.getByRole('combobox',{name:'Pursuit length'}).selectOption(goal);
 const start=page.getByRole('button',{name:/Start pursuit/});await expect(start).toBeVisible();await expect(start).toBeEnabled();
 // A paused RAF cannot satisfy Playwright's stability wait. This is a real click on the visible static menu.
 await start.click({force:true});await step(page,20);
}
