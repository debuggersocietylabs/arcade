import{it,expect}from'vitest';
import{advanceFrame}from'./frame';
import{createState,step,NO_CONTROLS}from'./logic';
it('one slow frame matches twenty safe physics steps, retaining the same world and events',()=>{
 const a=createState(7),b=createState(7),c={...NO_CONTROLS,throttle:1,run:true,camHeading:0};
 a.world.law.heat=b.world.law.heat=2;a.world.law.cooldown=b.world.law.cooldown=.25;
 advanceFrame(a,1,c);for(let i=0;i<20;i++)step(b,.05,c);
 expect(a).toEqual(b);expect(a.time).toBeCloseTo(1);expect(a.world.law.cooldown).toBe(0);
});
it('slow-frame running travels ten metres and still stops at physical walls',()=>{
 const make=()=>{const s=createState(7);s.buildings=[];s.vehicles=[];s.pickups=[];s.world.traffic=[];s.world.peds=[];s.world.patrol.cars=[];s.world.patrol.officers=[];s.world.patrol.refill=9999;return s;};
 const open=make(),wall=make(),c={...NO_CONTROLS,throttle:1,run:true,camHeading:0};
 wall.buildings=[{x:0,z:5,w:10,d:2,h:5,tint:0}];advanceFrame(open,1,c);advanceFrame(wall,1,c);
 expect(open.player.z).toBeCloseTo(10);expect(wall.player.z).toBeLessThan(4);expect(wall.player.z).toBeGreaterThan(3);
});
it('bounds catch-up, ignores invalid time and stops at one defeat without losing events',()=>{
 const s=createState(3);for(const dt of [NaN,Infinity,-1,0])advanceFrame(s,dt);expect(s.time).toBe(0);
 advanceFrame(s,100);expect(s.time).toBeCloseTo(1);s.world.law.health=0;advanceFrame(s,1);
 expect(s.time).toBeCloseTo(1.05);expect(s.world.law.health).toBe(0);expect(s.world.law.wasted).toBe(1);expect(s.world.law.events.filter(e=>e.t==='wasted')).toHaveLength(1);advanceFrame(s,1);expect(s.time).toBeCloseTo(1.05);
});
