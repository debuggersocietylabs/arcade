import{test,expect,type Page}from'@playwright/test';
import{installReplay,pauseReady,startReplay,step}from'./replay-test';
import{AIM_RADIANS_PER_WIDTH}from'./scope-aim';
type View={zoomed:boolean;phase:string;credits:number;run:{goal:number;hits:number;casualties:number};encounter:{goal:number|null;spawned:number;escaped:number;slots:{phase:string;generation:number}[]};camera:{yaw:number;pitch:number;position:number[]};crowd:{id:number;down:boolean;world:{x:number;z:number};reaction:{coverTime:number}}[];fallen:unknown[]};
const view=(p:Page)=>p.evaluate(()=>window.__arcade!.game!.getState!()as View);
async function shoot(p:Page,id:number){
 await p.mouse.up();await p.mouse.move(640,360);await p.mouse.down();
 for(let i=0;i<3;i++){
  const s=await view(p),a=s.crowd[id]!,[x,y,z]=s.camera.position,dx=a.world.x-x!,dz=a.world.z-z!,yaw=Math.atan2(dx,dz),pitch=Math.atan2(y!-1.75,Math.hypot(dx,dz));
  let px=(yaw-s.camera.yaw)/AIM_RADIANS_PER_WIDTH*1280;const py=(pitch-s.camera.pitch)/AIM_RADIANS_PER_WIDTH*1280;
  while(Math.abs(px)>250){const part=Math.sign(px)*250;await p.mouse.move(640+part,360);await p.mouse.up();await p.mouse.move(640,360);await p.mouse.down();px-=part;}
  await p.mouse.move(640+px,360+py);
  if(i<2){await p.mouse.up();await p.mouse.move(640,360);await p.mouse.down();}
 }
 await p.keyboard.press('Space');await p.mouse.up();
}
test('default four-suspect pursuit exposes settings and clears only after all four, preserving rewards',async({page})=>{
 test.setTimeout(120000);await installReplay(page);await page.goto('/games/last-sightline/?quality=low&seed=11');await pauseReady(page);await expect(page.getByRole('combobox',{name:'Pursuit length'})).toHaveValue('4');await startReplay(page,'4');expect((await view(page)).run.goal).toBe(4);expect((await view(page)).encounter.spawned).toBe(2);
 await shoot(page,0);await step(page,1000);await shoot(page,1);expect((await view(page)).run.hits).toBe(2);expect((await view(page)).phase).toBe('active');await step(page,1000);await step(page,1000);expect((await view(page)).encounter.spawned).toBe(4);await shoot(page,2);await step(page,1000);await shoot(page,3);expect((await view(page)).run.hits).toBe(4);expect((await view(page)).phase).toBe('cleared');expect((await view(page)).run.casualties).toBe(0);const credits=(await view(page)).credits;expect(credits).toBeGreaterThan(0);await page.screenshot({path:test.info().outputPath('four-suspects-cleared.png')});await page.clock.resume();await page.reload();await page.waitForFunction(()=>window.__arcade?.ready);expect((await view(page)).credits).toBe(credits);expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});
test('endless replaces fallen suspects after four seconds and escaped suspects without growing the pool',async({page})=>{
 test.setTimeout(120000);await installReplay(page);await page.goto('/games/last-sightline/?quality=low&seed=12');await pauseReady(page);await startReplay(page,'endless');await shoot(page,0);expect((await view(page)).run.hits).toBe(1);expect((await view(page)).crowd[0]!.down).toBe(true);await step(page,1000);await step(page,1000);await step(page,1000);expect((await view(page)).crowd[0]!.down).toBe(true);await step(page,1000);expect((await view(page)).crowd[0]!.down).toBe(false);expect((await view(page)).encounter.slots[0]!.generation).toBe(2);expect((await view(page)).encounter.spawned).toBe(5);for(let i=0;i<38;i++)await step(page,1000);const s=await view(page);expect(s.phase).toBe('active');expect(s.run.goal).toBe(Infinity);expect(s.encounter.escaped).toBeGreaterThan(0);expect(s.encounter.spawned).toBeGreaterThan(8);expect(s.encounter.slots).toHaveLength(4);expect(s.crowd).toHaveLength(26);await page.screenshot({path:test.info().outputPath('endless-pursuit.png')});await page.getByRole('button',{name:'End run',exact:true}).click({force:true});await startReplay(page,'endless');expect((await view(page)).run.hits).toBe(0);expect((await view(page)).encounter.spawned).toBe(2);expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});
