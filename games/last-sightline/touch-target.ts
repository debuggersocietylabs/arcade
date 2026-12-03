export interface MarkerStamp {x:number;y:number;frame:number;time:number}
/** The touch icon is 56 CSS pixels. Retain at most two painted frames / 1.5 seconds, never a persistent target lock. */
export const TOUCH_MARKER_SIZE=56;
export function pickMarkerMemory<T extends {active:boolean;trail:readonly MarkerStamp[]}>(
 actors:readonly T[],aim:{x:number;y:number},width:number,height:number,frame:number,now:number,
):T|undefined {
 if(width<=0||height<=0)return;
 let best:T|undefined,distance=Infinity;
 for(const a of actors)if(a.active)for(const p of a.trail){
  if(p.frame<frame-2||p.frame>frame||now-p.time>1500||now<p.time)continue;
  const dx=(p.x-aim.x)*width,dy=(p.y-aim.y)*height,d=Math.hypot(dx,dy);
  if(Math.abs(dx)<=TOUCH_MARKER_SIZE/2&&Math.abs(dy)<=TOUCH_MARKER_SIZE/2&&d<distance){best=a;distance=d;}
 }
 return best;
}
