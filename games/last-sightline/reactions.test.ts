import {describe,expect,it} from 'vitest';
import {advanceReaction,alertReaction,newReaction,coverIntersection,PURSUIT_COVER} from './reactions';
import {along,escapeRoutes,escapeSpeed,sidewalkRoutes} from './street';

describe('continuous pursuit reactions',()=>{
 it('does not teleport when a walking civilian starts or stops fleeing',()=>{
  const s=newReaction(12);alertReaction(s,'civilian',3);
  expect(s.distance).toBe(12);
  advanceReaction(s,1,1);expect(s.distance).toBeCloseTo(15);
  advanceReaction(s,5,1);expect(s.distance).toBeCloseTo(28);expect(s.panic).toBe(0);
 });
 it('alerts only nearby civilians, but both armed suspects hear the rifle',()=>{
  const far=newReaction(0);alertReaction(far,'civilian',19);expect(far.panic).toBe(0);
  alertReaction(far,'hostile',100);expect(far.alerted).toBe(true);
 });
 it('stops once at the next shelter and spends the remaining step crouching',()=>{
  const s=newReaction(8);alertReaction(s,'hostile',0);advanceReaction(s,1,escapeSpeed,9);
  expect(s.distance).toBe(9);expect(s.coverUsed).toBe(true);expect(s.coverTime).toBeCloseTo(4-(1-1/escapeSpeed));
  const held=s.distance;advanceReaction(s,1,escapeSpeed,9);expect(s.distance).toBe(held);
 });
 it('resumes after cover without resetting the route or stalling forever under repeated shots',()=>{
  const s=newReaction(9);alertReaction(s,'hostile',0);advanceReaction(s,5,escapeSpeed,9);
  expect(s.distance).toBeCloseTo(9+escapeSpeed);expect(s.coverTime).toBe(0);
  alertReaction(s,'hostile',0);advanceReaction(s,1,escapeSpeed,9);expect(s.distance).toBeCloseTo(9+2*escapeSpeed);
 });
 it('never runs backwards to cover that has already been passed',()=>{
  const s=newReaction(12);alertReaction(s,'hostile',0);advanceReaction(s,1,escapeSpeed,9);
  expect(s.distance).toBeCloseTo(12+escapeSpeed);expect(s.coverTime).toBe(0);
 });
 it('is independent of frame partitioning across arrival, cover and departure',()=>{
  const a=newReaction(0),b=newReaction(0);alertReaction(a,'hostile',0);alertReaction(b,'hostile',0);
  advanceReaction(a,10,escapeSpeed,9);for(let i=0;i<100;i++)advanceReaction(b,.1,escapeSpeed,9);
  expect(b.distance).toBeCloseTo(a.distance);expect(b.coverTime).toBeCloseTo(a.coverTime);
 });
 it('resets all transient state for a new run',()=>{
  const s=newReaction(8);alertReaction(s,'hostile',0);advanceReaction(s,1,escapeSpeed,9);
  expect(newReaction()).toEqual({distance:0,panic:0,alerted:false,coverTime:0,coverUsed:false});
 });
 it('authored routes clear the shelter footprints at walking radius',()=>{
  for(const p of [...escapeRoutes,...sidewalkRoutes])for(let d=0;d<p.distance;d+=.1){
   const q=along(p,d);for(const c of PURSUIT_COVER)expect(Math.abs(q.x-c.x)>c.w/2+.22||Math.abs(q.z-c.z)>c.d/2+.22).toBe(true);
  }
 });
});
describe('physical cover',()=>{
 const origin={x:-3.1,y:14.5,z:-16.5};
 it('stops a shot at concrete before it reaches a crouched suspect',()=>{
  const c=PURSUIT_COVER[0]!;const hit=coverIntersection(origin,{x:c.x,y:1,z:c.z+.9});expect(hit).toBeDefined();expect(hit!.z).toBeLessThan(c.z+.9);
 });
 it('allows exposed heads and clear side shots',()=>{
  const c=PURSUIT_COVER[0]!;expect(coverIntersection(origin,{x:c.x,y:2,z:c.z+.9})).toBeUndefined();
  expect(coverIntersection(origin,{x:c.x+4,y:1,z:c.z+.9})).toBeUndefined();
 });
 it('does not block concrete beyond the target or parallel rays outside it',()=>{
  expect(coverIntersection(origin,{x:-9,y:2,z:13})).toBeUndefined();
  expect(coverIntersection({x:20,y:1,z:10},{x:20,y:1,z:30})).toBeUndefined();
 });
});
