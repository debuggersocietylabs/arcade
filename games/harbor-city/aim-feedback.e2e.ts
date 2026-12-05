import{expect,test,type Page}from'@playwright/test';
async function boot(page:Page){
 await page.clock.install();
 await page.goto((process.env.HARBOR_TEST_BASE??'')+'/games/harbor-city/?seed=7&quality=low'+(process.env.HARBOR_RELEASE?'&release='+process.env.HARBOR_RELEASE:''));
 await page.waitForFunction(()=>window.__arcade?.ready);
 if(process.env.HARBOR_EXPECT_SCRIPT)expect((await page.locator('script[type=module][src]').getAttribute('src'))?.split('/').at(-1)).toBe(process.env.HARBOR_EXPECT_SCRIPT);
 await page.clock.pauseAt(await page.evaluate(()=>Date.now()+15000));
 await page.evaluate(()=>window.__arcade!.game!.command!('hide-intro'));
 await page.clock.fastForward(50);
}
const aiming=(p:Page)=>p.evaluate(()=>(window.__arcade!.game!.getState!()as{aim:{active:boolean}}).aim.active);
async function feedback(page:Page,active:boolean){expect(await aiming(page)).toBe(active);expect(await page.locator('.hc-reticle').getAttribute('data-aim')).toBe(String(active));expect(await page.getByRole('button',{name:'Toggle aiming'}).getAttribute('aria-pressed')).toBe(String(active));}
test('keyboard and double-click hold update aim feedback without waiting for a rendered frame',async({page})=>{
 test.setTimeout(120000);await boot(page);await feedback(page,false);
 await page.keyboard.press('KeyV');await feedback(page,true);
 await page.keyboard.press('KeyV');await feedback(page,false);
 await page.mouse.click(640,360);await page.mouse.down();await feedback(page,true);
 await page.mouse.up();await feedback(page,false);
 await expect(page.locator('.hc-reticle')).toBeVisible();
 expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});
test('touch aiming feedback updates while the scene clock is paused',async({browser})=>{
 test.setTimeout(120000);const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});try{const page=await c.newPage();await boot(page);await feedback(page,false);await page.getByRole('button',{name:'Toggle aiming'}).tap();await feedback(page,true);await page.getByRole('button',{name:'Toggle aiming'}).tap();await feedback(page,false);expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);}finally{await c.close();}
});
