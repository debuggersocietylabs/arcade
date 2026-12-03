import {expect,test,type Page} from '@playwright/test';
import {installReplay,pauseReady,startReplay,step} from './replay-test';
import {AIM_RADIANS_PER_WIDTH} from './scope-aim';

type Crowd={id:number;kind:string;down:boolean;covered:boolean;animation:string;world:{x:number;z:number};reaction:{distance:number;panic:number;coverTime:number;coverUsed:boolean};weapon?:{length:number;scale:number;parts:string[]}};
type View={frameSeconds:number;crowd:Crowd[];lastShot?:{blocked:boolean;point:number[]};camera:{yaw:number;pitch:number;position:number[]};run:{hits:number;casualties:number;cooldown:number;time:number};phase:string;credits:number;zoomed:boolean;fallen:{x:number;z:number;hipHeight:number}[];actors:{kind:string;x:number;y:number}[]};
const view=(p:Page)=>p.evaluate(()=>window.__arcade!.game!.getState!() as View);
const frame=async(p:Page)=>{await p.clock.runFor(50);};
// Use actual mouse input, with current world positions for the software-rendered moving scene.
async function aimAt(p:Page,id:number,height:number,fire=false){
 await p.mouse.move(640,360);if(!(await view(p)).zoomed)await p.mouse.down();
 let pointer={x:640,y:360};
 const iterations=(await view(p)).crowd.find(a=>a.id===id)!.reaction.coverTime>0?1:3;
 for(let i=0;i<iterations;i++){
  const s=await view(p),a=s.crowd.find(a=>a.id===id)!,[x,y,z]=s.camera.position;
  const target=a.world;
  const dx=target.x-x!,dz=target.z-z!,yaw=Math.atan2(dx,dz),pitch=Math.atan2(y!-height,Math.hypot(dx,dz));
  pointer={x:pointer.x+(yaw-s.camera.yaw)/AIM_RADIANS_PER_WIDTH*1280,y:pointer.y+(pitch-s.camera.pitch)/AIM_RADIANS_PER_WIDTH*1280};
  if(fire&&i===iterations-1){await p.mouse.move(pointer.x,pointer.y);await p.keyboard.press('Space');}
  else await p.mouse.move(pointer.x,pointer.y);
 }
}

test('rifle report scatters civilians, suspects use real cover, then emerge; restart clears reactions',async({page})=>{
 test.setTimeout(180_000);
 await page.setViewportSize({width:1280,height:720});
 await installReplay(page);
 await page.goto('/games/last-sightline/?quality=low&seed=17');await pauseReady(page);
 await startReplay(page);await frame(page);
 // A shot into paving starts reactions, without relying on a debug mutation or hit shortcut.
 await page.mouse.move(550,390);await page.mouse.down();await page.keyboard.press('Space');await page.mouse.up();
 expect((await view(page)).lastShot!.point[2]).toBeGreaterThan(10);
 await expect.poll(async()=>(await view(page)).crowd.some(a=>a.kind==='civilian'&&a.reaction.panic>0)).toBe(true);
 await step(page,20);
 expect((await view(page)).crowd.some(a=>a.kind==='civilian'&&a.animation==='run')).toBe(true);
 for(let ticks=0;ticks<24&&!(await view(page)).crowd.some(a=>a.kind==='hostile'&&a.reaction.coverTime>2.5);ticks++)await step(page,500);
 expect((await view(page)).crowd.some(a=>a.kind==='hostile'&&a.reaction.coverTime>2.5)).toBe(true);
 const shelter=(await view(page)).crowd.find(a=>a.kind==='hostile'&&a.reaction.coverTime>2.5)!;
 expect(shelter.animation).toBe('crouch_idle');expect(shelter.covered).toBe(true);
 const position=shelter.world;
 expect(shelter.weapon!.length).toBeCloseTo(.24,4);expect(shelter.weapon!.scale).toBeGreaterThan(1);
 expect(shelter.weapon!.parts.length).toBeGreaterThan(0);
 expect(shelter.weapon!.parts.every(n=>/service_pistol_(pistol|slide|hammer|trigger)_a/.test(n))).toBe(true);
 const hits=(await view(page)).run.hits;
 await aimAt(page,shelter.id,.65,true);
 expect((await view(page)).lastShot!.blocked).toBe(true);expect((await view(page)).run.hits).toBe(hits);
 const held=(await view(page)).crowd.find(a=>a.id===shelter.id)!;
 expect(held.world).toEqual(position);
 for(let ticks=0;ticks<10&&(await view(page)).crowd[shelter.id]!.reaction.coverTime>0;ticks++)await step(page,500);
 expect((await view(page)).crowd[shelter.id]!.reaction.coverTime).toBe(0);await step(page,100);
 expect((await view(page)).crowd[shelter.id]!.world.x).not.toBe(position.x);
 await expect.poll(async()=>(await view(page)).run.cooldown).toBe(0);
 await aimAt(page,shelter.id,1.75,true);await page.mouse.up();
 await expect.poll(async()=>(await view(page)).run.hits).toBe(hits+1);
 await step(page,1000);
 expect((await view(page)).fallen[0]!.hipHeight).toBeLessThan(.5);
 const body=(await view(page)).fallen[0]!;await frame(page);expect((await view(page)).fallen[0]!.x).toBe(body.x);expect((await view(page)).fallen[0]!.z).toBe(body.z);
 await page.screenshot({path:test.info().outputPath('cover-pursuit-result.png')});
 for(const a of (await view(page)).crowd){expect(Number.isFinite(a.world.x)&&Number.isFinite(a.world.z)&&Number.isFinite(a.reaction.distance)).toBe(true);}
 if((await view(page)).phase==='active')await page.getByRole('button',{name:'End run',exact:true}).click({force:true});const credits=(await view(page)).credits;
 await startReplay(page);await frame(page);
 expect((await view(page)).crowd.every(a=>!a.down&&!a.reaction.coverUsed&&a.reaction.coverTime===0&&a.reaction.panic===0)).toBe(true);
 expect((await view(page)).fallen).toHaveLength(0);
 await page.clock.resume();await page.reload();await page.getByRole('combobox',{name:'Pursuit length'}).selectOption('2');
  await page.getByRole('button',{name:/Start pursuit/}).click();expect((await view(page)).credits).toBe(credits);
 // An unattended suspect must still reach an exit: cover cannot remove the failure condition.
 await expect.poll(async()=>(await view(page)).phase,{timeout:85_000}).toBe('failed');
 expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});
