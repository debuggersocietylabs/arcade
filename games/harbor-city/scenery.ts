import {TRAINING_COVER} from './training';
import{Rng}from'@shared/rng';import{BLOCKS,BLOCK,PITCH}from'./layout';import type{Building}from'./logic';
export type SceneryKind='lamp'|'tree'|'treeSmall'|'fountain'|'bench'|'hydrant'|'bush'|'trash'|'dumpster'|'box'|'barrier';
export interface SceneryItem{x:number;z:number;yaw:number;kind:SceneryKind;w:number;d:number;h:number;radius?:number}
const dimensions:Record<SceneryKind,[number,number,number,number?]>={lamp:[1.21,.68,6.7,.16],tree:[6.32,6.57,5.5,.23],treeSmall:[4.1,5.84,6.5,.21],fountain:[3.6,3.6,1.2,1.8],bench:[1.8,.65,.9],hydrant:[.4,.4,.8,.2],bush:[1.1,1.1,.9],trash:[.55,.55,.95],dumpster:[1.6,1.1,1.2],box:[.65,.45,1.1],barrier:[1.58,.66,.85]};
/** One placement table feeds visible models, low-quality proxies and physical footprints. */
export function planScenery(seed:number,parks:{x:number;z:number}[],doors:{x:number;z:number}[]=[]):SceneryItem[]{
 const out:SceneryItem[]=[],rng=new Rng(seed+555),parkKeys=new Set(parks.map(p=>`${p.x},${p.z}`));
 const add=(kind:SceneryKind,x:number,z:number,yaw=0)=>{if(doors.some(p=>Math.hypot(x-p.x,z-p.z)<3))return;const[w,d,h,radius]=dimensions[kind];out.push({kind,x,z,yaw,w,d,h,...(radius?{radius}:{})});};
 for(const p of parks){for(const [i,[x,z]]of [[-11,-11],[11,-11],[-11,11],[11,11]].entries())add(i%2?'treeSmall':'tree',p.x+x!,p.z+z!,rng.next()*Math.PI*2);add('fountain',p.x,p.z);}
 for(let i=0;i<BLOCKS;i++)for(let k=0;k<BLOCKS;k++){
  const cx=(i-(BLOCKS-1)/2)*PITCH,cz=(k-(BLOCKS-1)/2)*PITCH,edge=BLOCK/2-.9;
  for(const sign of [1,-1])add('lamp',cx+sign*edge,cz+sign*edge,Math.atan2(-sign,-sign)+Math.PI*.5);
  if(!parkKeys.has(`${cx},${cz}`))for(const [x,z,yaw]of [[19.8,8,Math.PI/2],[-8,19.8,0],[-19.8,-9,-Math.PI/2],[10,-19.8,Math.PI]]){const n=rng.next(),kind=n<.25?'bench':n<.4?'bush':n<.5?'dumpster':n<.65?'trash':n<.78?'box':n<.84?'barrier':null;if(kind)add(kind,cx+x!,cz+z!,yaw);}
  add('hydrant',cx+edge-1.5,cz-edge);
 }
 for(const b of TRAINING_COVER.slice(3))out.push({kind:'barrier',x:b.x,z:b.z,yaw:0,w:b.w,d:b.d,h:b.h});
 return out;
}
export function sceneryColliders(items:SceneryItem[]):Building[]{return items.filter(p=>p.kind!=='bush').map(p=>{
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw),footprint=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>({x:p.x+x!*p.w/2*c+z!*p.d/2*s,z:p.z-x!*p.w/2*s+z!*p.d/2*c}));
 return{x:p.x,z:p.z,w:p.radius?p.radius*2:Math.abs(c)*p.w+Math.abs(s)*p.d,d:p.radius?p.radius*2:Math.abs(s)*p.w+Math.abs(c)*p.d,h:p.h,y:.2,tint:0,prop:true,...(p.radius?{radius:p.radius}:p.yaw?{footprint}:{})};
 });}
