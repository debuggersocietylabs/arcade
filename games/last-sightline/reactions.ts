import {along,escapeRoutes} from './street';

/** Transient, pure scene rules. Travel is integrated rather than recomputed from speed × total time. */
export interface Reaction {
  distance:number; panic:number; alerted:boolean; coverTime:number; coverUsed:boolean;
}
export const PURSUIT_COVER=escapeRoutes.map(path=>{
  const position=along(path,22);
  return {x:position.x,z:position.z-.9,w:2.8,d:.65,h:1.7,y:.12,at:22};
});
export function newReaction(distance=0):Reaction {return {distance,panic:0,alerted:false,coverTime:0,coverUsed:false};}
export function alertReaction(s:Reaction,kind:'civilian'|'hostile',distance:number) {
  if(kind==='hostile')s.alerted=true;
  else if(distance<=16)s.panic=5;
}
export function advanceReaction(s:Reaction,seconds:number,speed:number,coverDistance?:number) {
  if(!Number.isFinite(seconds)||seconds<=0||!Number.isFinite(speed)||speed<=0)return;
  let remaining=seconds;
  if(s.alerted&&!s.coverUsed&&coverDistance!==undefined){
    if(s.distance>coverDistance)s.coverUsed=true;
    else {
      const travel=Math.min(remaining,(coverDistance-s.distance)/speed);
      s.distance+=travel*speed;remaining-=travel;
      if(s.distance>=coverDistance-1e-8){s.distance=coverDistance;s.coverUsed=true;s.coverTime=4;}
    }
  }
  if(s.coverTime>0){const wait=Math.min(remaining,s.coverTime);s.coverTime-=wait;remaining-=wait;}
  const fleeing=Math.min(remaining,s.panic);
  s.distance+=speed*(remaining+fleeing*2);
  s.panic=Math.max(0,s.panic-remaining);
}
export interface Point3 {x:number;y:number;z:number}
/** First segment/AABB impact. The render meshes and rule boxes share these dimensions. */
export function coverIntersection(from:Point3,to:Point3):Point3|undefined {
  let nearest=Infinity;
  for(const c of PURSUIT_COVER){
    let enter=0,exit=1;
    const bounds={x:[c.x-c.w/2,c.x+c.w/2],y:[c.y,c.y+c.h],z:[c.z-c.d/2,c.z+c.d/2]};
    for(const axis of ['x','y','z'] as const){
      const delta=to[axis]-from[axis],lo=bounds[axis][0]!,hi=bounds[axis][1]!;
      if(Math.abs(delta)<1e-9){if(from[axis]<lo||from[axis]>hi){exit=-1;break;}}
      else {const a=(lo-from[axis])/delta,b=(hi-from[axis])/delta;enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));}
    }
    if(enter<=exit&&enter>=0&&enter<1-1e-6)nearest=Math.min(nearest,enter);
  }
  if(nearest===Infinity)return;
  return {x:from.x+(to.x-from.x)*nearest,y:from.y+(to.y-from.y)*nearest,z:from.z+(to.z-from.z)*nearest};
}
