/** Two original working yards. Reserve their city approaches before placing harbor scenery. */
export const FREIGHT_YARDS=[{name:'West Quay Dispatch',x:-78,z:-270},{name:'East Quay Receiving',x:78,z:-270}] as const;
export const FREIGHT_DWELL=3, FREIGHT_RADIUS=3, FREIGHT_PAY=180;
export function overlapsFreightAccess(b:{x:number;z:number;w:number;d:number}){
 return FREIGHT_YARDS.some(y=>Math.abs(b.x-y.x)<b.w/2+14&&Math.abs(b.z+246)<b.d/2+36);
}
export const FREIGHT_PROPS=FREIGHT_YARDS.flatMap(y=>[...[-1,1].map(side=>({kind:'crates' as const,x:y.x+side*9,z:y.z-5,w:2.4,d:.8,h:1,y:.2,tint:0,prop:true})),{kind:'cart' as const,x:y.x+9,z:y.z+5,w:.59,d:.69,h:1.4,y:.2,tint:0,prop:true},...[-5,5].map(dx=>({kind:'post' as const,x:y.x+dx,z:y.z-11,w:.12,d:.12,h:5,y:.2,tint:0,prop:true}))]);
export interface Freight {phase:'idle'|'loading'|'carrying'|'unloading';vehicleId:number|null;progress:number;condition:number;remaining:number;cooldown:number;lastHp:number;lastCrashes:number}
export const createFreight=():Freight=>({phase:'idle',vehicleId:null,progress:0,condition:100,remaining:180,cooldown:0,lastHp:100,lastCrashes:0});
export interface FreightContext {vehicle?:{id:number;x:number;z:number;speed:number;hp:number;kind:string};health:number;wanted:number;otherJob:boolean;crashes:number;vehicleExists:boolean;assignedHp:number}
export interface FreightResult {cash:number;message?:string;ok?:boolean}
/** Session-only cargo; only earned money/job totals use the existing version-one save. */
export function stepFreight(f:Freight,dt:number,c:FreightContext):FreightResult{
 const out:FreightResult={cash:0};if(!Number.isFinite(dt)||dt<=0)return out;
 f.cooldown=Math.max(0,f.cooldown-dt);
 const reset=(message:string,ok:boolean,cooldown=30)=>{Object.assign(f,createFreight(),{cooldown});out.message=message;out.ok=ok;};
 const v=c.vehicle;
 const stopped=(index:number)=>!!v&&Math.abs(v.speed)<.5&&Math.hypot(v.x-FREIGHT_YARDS[index]!.x,v.z-FREIGHT_YARDS[index]!.z)<FREIGHT_RADIUS;
 if(f.phase==='idle'){
  if(f.cooldown||c.otherJob||c.wanted||c.health<=0||!v||v.hp<=0||v.kind==='bike'||!stopped(0))return out;
  Object.assign(f,{phase:'loading',vehicleId:v.id,lastHp:v.hp,lastCrashes:c.crashes});out.message='Cargo job started — hold still to load';out.ok=true;
 }
 if(c.health<=0||!c.vehicleExists||c.assignedHp<=0){reset('Cargo job cancelled — vehicle or driver lost',false);return out;}
 f.remaining=Math.max(0,f.remaining-dt);
 if(!f.remaining){reset('Cargo delivery timed out',false);return out;}
 if(f.phase==='carrying'||f.phase==='unloading'){
  f.condition=Math.max(0,f.condition-Math.max(0,f.lastHp-c.assignedHp)-Math.max(0,c.crashes-f.lastCrashes)*12);
  f.lastHp=c.assignedHp;f.lastCrashes=c.crashes;
  if(!f.condition){reset('Cargo destroyed — drive more carefully',false);return out;}
 }
 const atBay=!!v&&v.id===f.vehicleId&&stopped(f.phase==='loading'?0:1);
 if(f.phase==='loading'){
  f.progress=atBay?Math.min(FREIGHT_DWELL,f.progress+dt):0;
  if(f.progress>=FREIGHT_DWELL){f.phase='carrying';f.progress=0;f.lastHp=c.assignedHp;f.lastCrashes=c.crashes;out.message='Cargo loaded — deliver to East Quay Receiving';out.ok=true;}
 }else if(f.phase==='carrying'||f.phase==='unloading'){
  f.phase=atBay?'unloading':'carrying';f.progress=atBay?Math.min(FREIGHT_DWELL,f.progress+dt):0;
  if(f.progress>=FREIGHT_DWELL){const cash=Math.round(FREIGHT_PAY*f.condition/100);reset(`Delivered harbor cargo! +$${cash}`,true);out.cash=cash;}
 }
 return out;
}
