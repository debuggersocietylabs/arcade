import {expect,test,type Page} from '@playwright/test';
type Snapshot={x:number;z:number;time:number;mode:string;aim:{active:boolean;heading:number;pitch:number;point:{x:number;y:number;z:number};blocked:boolean;camera:number[];direction:number[]};training:{lineZ:number;targets:{id:number;x:number;y:number;z:number;hits:number}[]};lastShot:{hit:string;point:number[]}|null;law:{ammo:number;weapon:string;heat:number;cooldown:number;kills:number};heldWeapon:{parts:string[];direction:number[];length:number};rider:{animation:string;calf:number[]};deathScreen:boolean;peds3:{id:number;x:number;z:number}[];fallenPeds:{id:number}[]};
const current=(p:Page)=>p.evaluate(()=>window.__arcade!.game!.getState!() as Snapshot);
const cmd=(p:Page,c:string)=>p.evaluate(c=>window.__arcade!.game!.command!(c),c);
async function boot(p:Page,url='?seed=1&quality=low'){await p.goto('/games/harbor-city/'+url);await p.waitForFunction(()=>window.__arcade?.ready);await cmd(p,'hide-intro');}
async function pointAt(p:Page,target:{x:number;y:number;z:number}|(()=>Promise<{x:number;y:number;z:number}>)) {
  const {width,height}=p.viewportSize()!;const cx=width/2,cy=height/2,segment=Math.min(width/3,250);
  if(!(await current(p)).aim.active)await p.keyboard.press('KeyV');await p.mouse.move(cx,cy);await p.mouse.down();
  for(let i=0;i<4;i++){
    const a=(await current(p)).aim,cam=a.camera,t=typeof target==='function'?await target():target;
    const yaw=Math.atan2(t.x-cam[0]!,t.z-cam[2]!);
    const pitch=Math.atan2(cam[1]!-t.y,Math.hypot(t.x-cam[0]!,t.z-cam[2]!));
    let dx=Math.atan2(Math.sin(yaw-a.heading),Math.cos(yaw-a.heading))/.0035;
    const dy=(pitch-a.pitch)/.0035;
    while(Math.abs(dx)>segment){const step=Math.sign(dx)*segment;await p.mouse.move(cx+step,cy);await p.mouse.up();await p.mouse.move(cx,cy);await p.mouse.down();dx-=step;}
    await p.mouse.move(cx+dx,Math.max(8,Math.min(height-8,cy+dy)));await p.mouse.up();await p.mouse.move(cx,cy);await p.mouse.down();
  }
}

test('V aims directly, a short Space tap hits the steel plate and toggle exits aim',async({page})=>{
 test.setTimeout(180_000);await page.clock.install();await boot(page);await cmd(page,'tp:0,-264');
 const target=(await current(page)).training.targets[1]!;await pointAt(page,target);
 await expect(page.locator('[data-aim=true]')).toBeVisible();
 await expect.poll(async()=>Math.hypot((await current(page)).aim.point.x-target.x,(await current(page)).aim.point.y-target.y,(await current(page)).aim.point.z-target.z),{timeout:30000}).toBeLessThan(0.1);
 const before=await current(page);const x=page.viewportSize()!.width/2,y=page.viewportSize()!.height/2;
 await page.mouse.move(x+20,y);const moved=await current(page);expect(moved.aim.heading-before.aim.heading).toBeCloseTo(20*.0035,5);
 await page.mouse.move(x,y);
 const ammo=(await current(page)).law.ammo;
 await page.keyboard.press('Space');
 // Tap must be retained even when no software-rendered frame occurs between keydown and keyup.
 expect((await current(page)).law.ammo).toBe(ammo-1);
 expect((await current(page)).training.targets[1]!.hits).toBe(1);
 await expect.poll(async()=>(await current(page)).lastShot?.hit,{timeout:30000}).toBe('target');
 expect((await current(page)).law.heat).toBe(0);
 const parts=(await current(page)).heldWeapon.parts;for(const component of ['pistol','slide','hammer','trigger'])expect(parts.some(n=>n.includes(`service_pistol_${component}_a`))).toBe(true);expect(parts.some(n=>/magazine|bullet|pistol_b/.test(n))).toBe(false);
 const weapon=await current(page);const dot=weapon.heldWeapon.direction.reduce((sum,v,i)=>sum+v*weapon.aim.direction[i]!,0);expect(dot).toBeGreaterThan(0.97);expect(weapon.heldWeapon.length).toBeCloseTo(0.24,2);
 await page.screenshot({path:test.info().outputPath('third-person-training.png')});
 await page.keyboard.down('KeyA');
 const walkStart=await current(page);
 await expect.poll(async()=>(await current(page)).rider.animation,{timeout:30000}).toBe('aim_walk');
 await expect.poll(async()=>Math.hypot((await current(page)).x-walkStart.x,(await current(page)).z-walkStart.z),{timeout:30000}).toBeGreaterThan(0.1);
 const calf=(await current(page)).rider.calf;expect(calf).toBeDefined();
 await expect.poll(async()=>JSON.stringify((await current(page)).rider.calf),{timeout:30000}).not.toBe(JSON.stringify(calf));
 await page.keyboard.up('KeyA');
 expect((await current(page)).aim.active).toBe(true);
 await page.mouse.up();expect((await current(page)).aim.active).toBe(true);await page.keyboard.press('KeyV');await expect(page.locator('[data-aim=true]')).toBeHidden();
 await page.keyboard.press('KeyV');await expect(page.locator('[data-aim=true]')).toBeVisible();
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await expect(page.locator('[data-aim=true]')).toBeHidden();
 // Keep the precision shot independent of software-render input delays. The earlier phases use real time.
 await page.clock.pauseAt(await page.evaluate(()=>Date.now()+15000));
 const pedestrian=(await current(page)).peds3[0]!;
 // Stand on the nearest road centre, rather than eight metres into a building behind the sidewalk.
 const roadX=Math.round(pedestrian.x/52)*52,roadZ=Math.round(pedestrian.z/52)*52;
 const spot=Math.abs(pedestrian.x-roadX)<Math.abs(pedestrian.z-roadZ)?{x:roadX,z:pedestrian.z}:{x:pedestrian.x,z:roadZ};
 await cmd(page,`tp:${spot.x},${spot.z}`);await page.clock.fastForward(50);
 await expect.poll(async()=>(await current(page)).law.cooldown,{timeout:30000}).toBe(0);
 await pointAt(page,async()=>{const p=(await current(page)).peds3.find(p=>p.id===pedestrian.id)!;return {...p,y:1.2};});
 await page.keyboard.press('Space');await page.clock.fastForward(50);
 await expect.poll(async()=>(await current(page)).law.kills,{timeout:30000}).toBe(1);
 expect((await current(page)).law.heat).toBeGreaterThan(0.6);
 await expect.poll(async()=>(await current(page)).fallenPeds.some(p=>p.id===pedestrian.id),{timeout:30000}).toBe(true);
 await page.mouse.up();const savedAmmo=(await current(page)).law.ammo;
 await page.clock.resume();await page.reload();await page.waitForFunction(()=>window.__arcade?.ready);
 expect((await current(page)).law.ammo).toBe(savedAmmo);expect((await current(page)).aim.active).toBe(false);
 expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});

test('high cover blocks the muzzle even when the camera sees the target',async({page})=>{
 test.setTimeout(180_000);await boot(page,'?seed=2&quality=low');await cmd(page,'tp:5,-266');
 const target=(await current(page)).training.targets[2]!;await pointAt(page,target);
 await expect.poll(async()=>(await current(page)).aim.blocked,{timeout:30000}).toBe(true);
 await expect(page.locator('.hc-aim-info')).toContainText('Cover blocks');
 await page.keyboard.press('Space');
 expect((await current(page)).training.targets[2]!.hits).toBe(0);
 await expect.poll(async()=>(await current(page)).lastShot?.hit,{timeout:30000}).toBe('wall');
 await page.mouse.up();expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
});

test('touch aim and short FIRE taps work; Space remains the handbrake while driving',async({browser})=>{
 test.setTimeout(120_000);const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const page=await context.newPage();
 try{await boot(page,'?seed=3&quality=low&touch=1');
  await page.getByRole('button',{name:'Toggle aiming'}).tap();await expect(page.locator('[data-aim=true]')).toBeVisible();
  const ammo=(await current(page)).law.ammo;await page.locator('.hc-btn',{hasText:'FIRE'}).tap();expect((await current(page)).law.ammo).toBe(ammo-1);
  await page.locator('.hc-btn',{hasText:'ENTER'}).dispatchEvent('pointerdown',{pointerId:9});
  await expect.poll(async()=>(await current(page)).mode).toBe('driving');await expect(page.locator('[data-aim=true]')).toBeHidden();
  const drivingAmmo=(await current(page)).law.ammo;await page.keyboard.press('Space');expect((await current(page)).law.ammo).toBe(drivingAmmo);
  expect(await page.evaluate(()=>window.__arcade!.errors)).toEqual([]);
 }finally{await context.close();}
});
