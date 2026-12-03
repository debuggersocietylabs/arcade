import {describe,it,expect} from 'vitest';
import {createState} from './logic';
import {aimFromCamera,directionTo,rayBox3,traceAim} from './aim';
import {fire,giveWeapon} from './law';
import {harborLayout} from './harbor';
import {TRAINING_COVER,TRAINING_TARGETS,overlapsTrainingYard} from './training';
const fresh=()=>{const s=createState(1);s.buildings=[];s.vehicles=[];s.world.traffic=[];s.world.patrol.cars=[];s.world.patrol.officers=[];s.world.peds=[];s.player={x:0,z:0,heading:0};return s;};
describe('3D aimed shots',()=>{
 it('keeps the nearest cover and respects height, parallel rays and origins inside a wall',()=>{
  const box={x:0,z:5,w:3,d:1,h:2};
  expect(rayBox3({x:0,y:1,z:0},{x:0,y:0,z:1},box)).toBe(4.5);
  expect(rayBox3({x:0,y:3,z:0},{x:0,y:0,z:1},box)).toBeNull();
  expect(rayBox3({x:4,y:1,z:0},{x:0,y:0,z:1},box)).toBeNull();
  expect(rayBox3({x:0,y:1,z:5},{x:0,y:0,z:1},box)).toBe(0);
 });
 it('uses the actual oriented footprint of a vehicle for cover',()=>{
  const s=fresh();s.vehicles=[{id:200,x:0,z:6,heading:Math.PI/2,kind:'sedan',speed:0,color:'#333',occupied:false}];
  expect(traceAim(s,{x:0,y:1,z:0},{x:0,y:0,z:1},30).kind).toBe('vehicle');
  expect(traceAim(s,{x:0,y:3,z:0},{x:0,y:0,z:1},30).kind).toBe('miss');
 });
 it('does not auto-aim an explicitly aimed miss toward a nearby pedestrian',()=>{
  const s=fresh();s.world.peds=[{id:700,x:1.5,z:10,heading:0,blockX:0,blockZ:0,side:0,t:0,speed:0} as never];
  const shot=fire(s,0,{x:0,y:1.4,z:25});
  expect(shot?.t).toBe('shot');expect(s.world.law.kills).toBe(0);expect(s.world.law.ammo).toBe(11);
 });
 it('cannot hit people above or below the actual bullet path',()=>{
  const s=fresh();s.world.peds=[{id:700,x:0,z:10} as never];
  fire(s,0,{x:0,y:15,z:20});expect(s.world.law.kills).toBe(0);
 });
 it('checks muzzle cover even when an elevated camera can see the target',()=>{
  const s=fresh();s.world.peds=[{id:700,x:0,z:10} as never];s.buildings=[{x:0,z:2,w:4,d:0.5,h:1.8,tint:0}];
  expect(traceAim(s,{x:0,y:3,z:0},directionTo({x:0,y:3,z:0},{x:0,y:1.4,z:10})!,20).kind).toBe('ped');
  fire(s,0,{x:0,y:1.4,z:10});expect(s.world.law.kills).toBe(0);
 });
 it('hits the selected pedestrian without redirecting toward other nearby people',()=>{
  const s=fresh();s.world.peds=[{id:700,x:0,z:10} as never,{id:701,x:1,z:8} as never];
  fire(s,0,{x:0,y:1.4,z:10});expect(s.world.law.dead[700]).toBeDefined();expect(s.world.law.dead[701]).toBeUndefined();
 });
 it('marks a camera obstructed behind the player so input cannot fire backwards',()=>{
  const s=fresh();s.buildings=[{x:0,z:-1,w:3,d:0.4,h:5,tint:0}];
  const aim=aimFromCamera(s,{x:0,y:1.9,z:-3},{x:0,y:0,z:1},55);expect(aim.cameraBlocked).toBe(true);expect(aim.blocked).toBe(true);
 });
 it('lets the camera see over the high training barrier while correctly blocking the muzzle',()=>{
  const s=fresh();s.buildings=[...TRAINING_COVER];s.player={x:5,z:-266,heading:Math.PI};const target=TRAINING_TARGETS[2]!;
  const eye={x:5,y:1.9,z:-263};const aim=aimFromCamera(s,eye,directionTo(eye,target)!,55);
  expect(aim.cameraBlocked).toBe(false);expect(aim.blocked).toBe(true);
  fire(s,Math.PI,aim.point);expect(s.targetHits[2]).toBe(0);expect(s.world.law.events.find(e=>e.t==='shot')).toMatchObject({hit:'wall'});
 });
 it('scores a practice plate without crime heat, but still consumes ammunition and enforces cooldown',()=>{
  const s=fresh(),target=TRAINING_TARGETS[1]!;s.player={x:target.x,z:-264,heading:Math.PI};
  fire(s,Math.PI,target);expect(s.targetHits[target.id]).toBe(1);expect(s.world.law.ammo).toBe(11);expect(s.world.law.heat).toBe(0);
  fire(s,Math.PI,target);expect(s.targetHits[target.id]).toBe(1);
 });
 it('does not consume ammunition for a non-finite aim point',()=>{
  const s=fresh();fire(s,0,{x:NaN,y:0,z:1});expect(s.world.law.ammo).toBe(12);
 });
 it('uses one muzzle and one cartridge for all seven shotgun pellets',()=>{
  const s=fresh();giveWeapon(s.world.law,'shotgun');s.world.law.cooldown=0;
  fire(s,0,{x:0,y:1.4,z:20});const shots=s.world.law.events.filter(e=>e.t==='shot');
  expect(shots).toHaveLength(7);expect(new Set(shots.map(e=>`${e.ox},${e.oz}`)).size).toBe(1);expect(s.world.law.ammo).toBe(5);
 });
 it('places ground impacts on the raised quay and the city street',()=>{
  const s=fresh(),dir=directionTo({x:0,y:1.4,z:0},{x:0,y:0,z:2})!;
  expect(traceAim(s,{x:0,y:1.4,z:0},dir,55).point.y).toBeCloseTo(0);
  expect(traceAim(s,{x:0,y:1.4,z:-264},dir,55).point.y).toBeCloseTo(0.2);
 });
 it('includes the adult officer head in the same bounds used for civilians',()=>{
  const s=fresh();s.world.law.officers=[{id:7,x:0,z:10,hp:100} as never];
  expect(traceAim(s,{x:0,y:1.95,z:0},{x:0,y:0,z:1},30).kind).toBe('cop');
 });
 it('preserves the driving handbrake by refusing to fire while driving',()=>{
  const s=fresh();s.mode='driving';expect(fire(s,0,{x:0,y:1,z:10})).toBeNull();expect(s.world.law.ammo).toBe(12);
 });
 it('keeps the data-driven practice footprint clear across seeds, with real collision cover',()=>{
  for(let seed=1;seed<=12;seed++){
   const harbor=harborLayout(seed);expect(harbor.warehouses.some(overlapsTrainingYard)).toBe(false);
   expect(harbor.containers.some(overlapsTrainingYard)).toBe(false);
   const s=createState(seed);expect(s.buildings).toEqual(expect.arrayContaining(TRAINING_COVER));
  }
 });
});
