import {rayPrism} from './solid-geometry';
import { QUAY_START } from './harbor';
import { Z_MIN, WORLD_LIMIT } from './layout';
import type { State } from './logic';
import { bodyOf } from './collision';
import { TRAINING_TARGETS } from './training';
export interface Point3 {x:number;y:number;z:number}
export const MUZZLE_HEIGHT = 1.4;

/** Entry distance into a 3D box, including rays starting inside cover. Direction must be normalized. */
export function rayBox3(origin:Point3, direction:Point3, box:{x:number;z:number;w:number;d:number;h:number;y?:number;heading?:number}):number|null {
  const c=Math.cos(box.heading??0),s=Math.sin(box.heading??0),rx=origin.x-box.x,rz=origin.z-box.z;
  const local={x:rx*c-rz*s,y:origin.y,z:rx*s+rz*c};
  const dir={x:direction.x*c-direction.z*s,y:direction.y,z:direction.x*s+direction.z*c};
  let entry=0,exit=Infinity;
  for (const [o,d,lo,hi] of [[local.x,dir.x,-box.w/2,box.w/2],[local.y,dir.y,box.y??0,(box.y??0)+box.h],[local.z,dir.z,-box.d/2,box.d/2]]) {
    if(Math.abs(d!)<1e-9){if(o!<lo!||o!>hi!)return null;continue;}
    let a=(lo!-o!)/d!,b=(hi!-o!)/d!;if(a>b)[a,b]=[b,a];entry=Math.max(entry,a);exit=Math.min(exit,b);if(entry>exit)return null;
  }
  return entry;
}

export interface AimTrace{bestT:number;kind:'miss'|'wall'|'ped'|'cop'|'target'|'vehicle';ped:State['world']['peds'][number]|null;cop:State['world']['law']['cops'][number]|null;off:State['world']['law']['officers'][number]|null;target:number|null;vehicle:State['vehicles'][number]|State['world']['traffic'][number]|null;point:Point3}
/** Pure hit geometry shared by camera aiming and muzzle fire: nearest solid object wins. */
export function traceAim(s:State,origin:Point3,direction:Point3,range:number):AimTrace {
  let bestT=range,kind:'miss'|'wall'|'ped'|'cop'|'target'|'vehicle'='miss';
  let vehicle:State['vehicles'][number]|State['world']['traffic'][number]|null=null;
  let ped:State['world']['peds'][number]|null=null,cop:State['world']['law']['cops'][number]|null=null,off:State['world']['law']['officers'][number]|null=null,target:number|null=null;
  const take=(t:number|null,k:typeof kind,p:typeof ped=null,c:typeof cop=null,o:typeof off=null,id:number|null=null,v:typeof vehicle=null)=>{if(t!==null&&t>=0&&t<bestT){bestT=t;kind=k;ped=p;cop=c;off=o;target=id;vehicle=v;}};
  for(const b of s.buildings)take(b.footprint?rayPrism(origin,direction,b.footprint,b.y??0,(b.y??0)+b.h):rayBox3(origin,direction,b),'wall');
  if(direction.y< -1e-9)for(const height of [0,0.2,0.05]){
    const distance=(height-origin.y)/direction.y,x=origin.x+direction.x*distance,z=origin.z+direction.z*distance;
    const surface=z<Z_MIN?0.05:z<=QUAY_START&&Math.abs(x)<WORLD_LIMIT+12?0.2:0;
    if(surface===height)take(distance,'wall');
  }
  for(const v of [...s.vehicles,...s.world.traffic]){const b=bodyOf(v);take(rayBox3(origin,direction,{...v,w:b.halfWidth*2,d:b.halfLength*2,h:v.kind==='truck'?2.8:v.kind==='bike'?1.4:1.7}),'vehicle',null,null,null,null,v);}
  for(const c of [...s.world.law.cops,...s.world.patrol.cars]){
    const b=bodyOf({...c,kind:'sedan'});take(rayBox3(origin,direction,{...c,w:b.halfWidth*2,d:b.halfLength*2,h:1.7}),c.hp>0?'cop':'wall',null,c.hp>0?c:null);
  }
  for(const o of [...s.world.law.officers,...s.world.patrol.officers])if(o.hp>0)take(rayBox3(origin,direction,{...o,w:0.8,d:0.8,h:1.9,y:0.15}),'cop',null,null,o);
  for(const p of s.world.peds)if(s.world.law.dead[p.id]===undefined)take(rayBox3(origin,direction,{...p,w:0.8,d:0.8,h:1.9,y:0.15}),'ped',p);
  for(const t of TRAINING_TARGETS){
    if(Math.abs(direction.z)<1e-9)continue;
    const d=(t.z-origin.z)/direction.z;
    if(d>=0&&Math.hypot(origin.x+direction.x*d-t.x,origin.y+direction.y*d-t.y)<=t.radius)take(d,'target',null,null,null,t.id);
  }
  return {bestT,kind:kind as 'miss'|'wall'|'ped'|'cop'|'target'|'vehicle',ped,cop,off,target,vehicle,point:{x:origin.x+direction.x*bestT,y:origin.y+direction.y*bestT,z:origin.z+direction.z*bestT}};
}

export function directionTo(origin:Point3,point:Point3):Point3|null {
  const dx=point.x-origin.x,dy=point.y-origin.y,dz=point.z-origin.z,length=Math.hypot(dx,dy,dz);
  return Number.isFinite(length)&&length>1e-6?{x:dx/length,y:dy/length,z:dz/length}:null;
}

export function aimFromCamera(s:State,origin:Point3,direction:Point3,range:number) {
  const sight=traceAim(s,origin,direction,range+Math.hypot(origin.x-s.player.x,origin.z-s.player.z));
  const along=(s.player.x-origin.x)*direction.x+(MUZZLE_HEIGHT-origin.y)*direction.y+(s.player.z-origin.z)*direction.z;
  const cameraBlocked=sight.bestT<along-0.3;
  const heading=Math.atan2(sight.point.x-s.player.x,sight.point.z-s.player.z);
  const muzzle={x:s.player.x+Math.sin(heading)*0.25,y:MUZZLE_HEIGHT,z:s.player.z+Math.cos(heading)*0.25};
  const dir=directionTo(muzzle,sight.point)??direction;
  const impact=traceAim(s,muzzle,dir,range);
  const blocked=cameraBlocked||((impact.kind==='wall'||impact.kind==='vehicle'||impact.cop!==null)&&Math.hypot(impact.point.x-sight.point.x,impact.point.y-sight.point.y,impact.point.z-sight.point.z)>0.5);
  return {point:sight.point,impact:impact.point,hit:impact.kind,blocked,cameraBlocked};
}
