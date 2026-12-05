import{test,expect,type Page}from'@playwright/test';
type S={mode:string;x:number;z:number;speed:number;cash:number;deliveries:number;ownedVehicles:string[];freight:{phase:string;progress:number;condition:number;cooldown:number;props:number};law:{health:number};};
const state=(p:Page)=>p.evaluate(()=>window.__arcade!.game!.getState!()as S);
const cmd=(p:Page,c:string)=>p.evaluate(c=>window.__arcade!.game!.command!(c),c);
async function tick(p:Page,ms:number){for(let left=ms;left>0;left-=500)await p.clock.fastForward(Math.min(500,left));}
async function boot(p:Page,quality='low'){
 await p.clock.install();await p.goto((process.env.HARBOR_TEST_BASE??'')+`/games/harbor-city/?seed=7&quality=${quality}&release=${process.env.HARBOR_RELEASE??'freight'}`);await p.waitForFunction(()=>window.__arcade?.ready);
 if(process.env.HARBOR_EXPECT_SCRIPT)expect((await p.locator('script[type=module][src]').getAttribute('src'))?.split('/').at(-1)).toBe(process.env.HARBOR_EXPECT_SCRIPT);
 await p.clock.pauseAt(await p.evaluate(()=>Date.now()+15000));await cmd(p,'hide-intro');
}
test('harbor cargo: real driving and braking load, interrupted handling resets, delivery pays once and survives reload',async({page})=>{
 test.setTimeout(180000);await boot(page);await page.keyboard.press('KeyE');expect((await state(page)).mode).toBe('driving');await cmd(page,'tp:-78,-273');
 const initial=await state(page);await page.keyboard.down('KeyW');await tick(page,600);await page.keyboard.up('KeyW');expect((await state(page)).z).toBeGreaterThan(initial.z);
 await page.keyboard.down('Space');await tick(page,1000);expect(Math.abs((await state(page)).speed)).toBeLessThan(.5);await tick(page,1200);expect((await state(page)).freight.phase).toBe('loading');await expect(page.getByRole('progressbar',{name:'Cargo handling'})).toBeVisible();
 // Walking away interrupts handling; it cannot quietly complete with an absent driver.
 await page.keyboard.press('KeyE');await tick(page,100);expect((await state(page)).freight.progress).toBe(0);await page.keyboard.press('KeyE');await tick(page,3100);expect((await state(page)).freight.phase).toBe('carrying');await page.keyboard.up('Space');
 await cmd(page,'dcam:-58,17,-245,-78,0,-270');await tick(page,50);await page.screenshot({path:test.info().outputPath('west-quay-cargo.png')});
 // Relocate only between legs; native inputs exercise the actual approach/brake/handling rules.
 await cmd(page,'tp:78,-274');await page.keyboard.down('KeyW');await tick(page,650);await page.keyboard.up('KeyW');await page.keyboard.down('Space');await tick(page,1000);
 const before=await state(page);expect(before.freight.phase).toBe('unloading');await tick(page,3100);const paid=await state(page);expect(paid.freight.phase).toBe('idle');expect(paid.cash-before.cash).toBe(180);expect(paid.deliveries).toBe(initial.deliveries+1);expect(paid.freight.cooldown).toBeGreaterThan(0);expect(paid.ownedVehicles).toEqual(initial.ownedVehicles);expect(Number.isFinite(paid.x+paid.z+paid.speed)).toBe(true);
 await tick(page,4000);expect((await state(page)).cash).toBe(paid.cash);await page.keyboard.up('Space');await page.clock.resume();await page.reload();await page.waitForFunction(()=>window.__arcade?.ready);expect((await state(page)).cash).toBe(paid.cash);expect((await state(page)).deliveries).toBe(paid.deliveries);expect((await state(page)).freight.phase).toBe('idle');expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});
test('touch cargo loads the same real yard in normal quality and cancels on defeat',async({browser})=>{
 test.setTimeout(150000);const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});try{const page=await context.newPage();await boot(page,'high');await page.locator('.hc-btn',{hasText:'ENTER'}).tap();await cmd(page,'tp:-78,-270');await tick(page,3200);expect((await state(page)).freight.phase).toBe('carrying');expect((await state(page)).freight.props).toBe(10);await tick(page,250);await expect(page.locator('.hc-job')).toContainText('East Quay Receiving');await cmd(page,'dcam:-60,13,-250,-78,1,-275');await tick(page,50);await page.screenshot({path:test.info().outputPath('freight-normal-quality.png')});await page.locator('.hc-btn',{hasText:'ENTER'}).tap();expect((await state(page)).mode).toBe('foot');await cmd(page,'hp:0');await tick(page,100);expect((await state(page)).freight.phase).toBe('idle');expect((await state(page)).law.health).toBe(0);expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);}finally{await context.close();}
});
