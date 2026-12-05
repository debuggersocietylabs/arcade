import{bodyContact,bodyOf,circleBodyContact,type Body}from'./collision';
import{polygonBodyContact}from'./solid-geometry';
import{resolveBuildings,type Building}from'./logic';
export type PoliceSolid=Body&{id?:number};
const footprint=(car:{x:number;z:number;heading:number})=>bodyOf({...car,kind:'sedan'});
/** Match police clearance to the same oriented model-sized footprint used by player vehicles. */
export function settleCruiser(car:{x:number;z:number;heading:number},buildings:Building[],solids:readonly Body[]):boolean{
 let touched=false;
 for(let pass=0;pass<4;pass++){
  let changed=false;
  for(const b of buildings){
   if(Math.abs(car.x-b.x)>Math.max(b.w/2,b.radius??0)+3.5||Math.abs(car.z-b.z)>Math.max(b.d/2,b.radius??0)+3.5)continue;
   const shape=footprint(car),circle=b.radius?circleBodyContact(b,b.radius,shape):undefined;
   const contact=b.footprint?polygonBodyContact(shape,b.footprint):b.radius?(circle?{x:-circle.x,z:-circle.z,depth:circle.depth}:undefined):bodyContact(shape,{...b,heading:0,halfWidth:b.w/2,halfLength:b.d/2});
   if(contact){car.x+=contact.x*(contact.depth+1e-6);car.z+=contact.z*(contact.depth+1e-6);changed=touched=true;}
  }
  for(const solid of solids){const contact=bodyContact(footprint(car),solid);if(contact){car.x+=contact.x*(contact.depth+1e-6);car.z+=contact.z*(contact.depth+1e-6);changed=touched=true;}}
  if(!changed)break;
 }
 return touched;
}
/** Check the entire short door path, including narrow furniture between two clear endpoints. */
export function policeExitClear(from:{x:number;z:number},to:{x:number;z:number},buildings:Building[],solids:readonly PoliceSolid[],ownId:number|undefined,radius=.5):boolean{
 if(!Number.isFinite(from.x+from.z+to.x+to.z))return false;
 const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.2));
 for(let i=0;i<=steps;i++){
  const point={x:from.x+(to.x-from.x)*i/steps,z:from.z+(to.z-from.z)*i/steps};
  if(buildings.some(b=>Math.abs(point.x-b.x)<Math.max(b.w/2,b.radius??0)+radius&&Math.abs(point.z-b.z)<Math.max(b.d/2,b.radius??0)+radius&&resolveBuildings([b],{...point},radius)))return false;
  if(solids.some(b=>!(ownId!==undefined&&b.id===ownId)&&circleBodyContact(point,radius,b)))return false;
 }
 return true;
}
