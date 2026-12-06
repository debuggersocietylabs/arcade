import{expect,test,type Page}from'@playwright/test';
import{installReplay,pauseReady,startReplay,step}from'./replay-test';
type View={phase:string;zoomed:boolean;aim:{x:number;y:number};camera:{yaw:number;pitch:number};run:{time:number;score:number;hits:number;casualties:number};credits:number;shotCount:number;sightDirection:number[]};
const state=(p:Page)=>p.evaluate(()=>window.__arcade!.game!.getState!()as View);
async function boot(page:Page){await installReplay(page);await page.goto((process.env.SIGHTLINE_TEST_BASE??'')+'/games/last-sightline/?seed=7&quality=low&release='+(process.env.SIGHTLINE_RELEASE??'keyboard'));await pauseReady(page);if(process.env.SIGHTLINE_EXPECT_SCRIPT)expect((await page.locator('script[type=module][src]').getAttribute('src'))?.split('/').at(-1)).toBe(process.env.SIGHTLINE_EXPECT_SCRIPT);}
test('keyboard aim travels equally across slow/normal frames, scoped and unscoped, and stops on release',async({page})=>{
 test.setTimeout(120000);await boot(page);
 for(const scoped of[false,true]){
  const samples=[];
  for(const times of[[500],[100,100,100,100,100]]){
   await startReplay(page);if(scoped)await page.keyboard.press('KeyZ');const before=await state(page);
   await page.keyboard.down('ArrowRight');await page.keyboard.down('ArrowDown');for(const ms of times)await step(page,ms);await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowDown');const after=await state(page);
   expect(after.run.time-before.run.time).toBeCloseTo(.5,5);expect(after.shotCount).toBe(before.shotCount);expect(after.run.casualties).toBe(0);expect(after.sightDirection.every(Number.isFinite)).toBe(true);
   samples.push(scoped?{x:after.camera.yaw-before.camera.yaw,y:after.camera.pitch-before.camera.pitch}:{x:after.aim.x-before.aim.x,y:after.aim.y-before.aim.y});
   await step(page,500);const released=await state(page);expect(released.aim).toEqual(after.aim);expect(released.camera).toEqual(after.camera);
   await page.getByRole('button',{name:'End run',exact:true}).click({force:true});
  }
  expect(samples[0]!.x).toBeGreaterThan(.2);expect(samples[0]!.x).toBeCloseTo(samples[1]!.x,9);expect(samples[0]!.y).toBeCloseTo(samples[1]!.y,9);
 }
 expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});
test('ending with a held arrow freezes menu aim, restart has no carried input, touch scope/fire still work',async({browser})=>{
 test.setTimeout(120000);const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});try{const page=await context.newPage();await boot(page);await startReplay(page);await page.keyboard.down('ArrowRight');await page.getByRole('button',{name:'End run',exact:true}).tap({force:true});const ended=await state(page);await step(page,500);expect((await state(page)).aim).toEqual(ended.aim);expect((await state(page)).credits).toBe(ended.credits);
 await startReplay(page);const started=await state(page);await step(page,500);expect((await state(page)).aim).toEqual(started.aim);await page.keyboard.up('ArrowRight');
 await page.touchscreen.tap(160,500);expect((await state(page)).zoomed).toBe(true);const shots=(await state(page)).shotCount;await page.touchscreen.tap(180,550);expect((await state(page)).shotCount).toBe(shots+1);await step(page,20);await page.screenshot({path:test.info().outputPath('touch-scope-after-restart.png')});expect((await state(page)).run.casualties).toBe(0);expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);}finally{await context.close();}
});
