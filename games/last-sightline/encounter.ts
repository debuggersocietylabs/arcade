/** Bounded actor pool: reserve suspects reuse a slot only after its authored fall has remained visible. */
export const HOSTILE_SLOTS=4;
export interface Slot{phase:'waiting'|'active'|'fallen'|'retired';availableAt:number;generation:number}
export interface Encounter{goal:number|null;time:number;spawned:number;escaped:number;slots:Slot[]}
export function createEncounter(goal:number|null):Encounter{return{goal:goal===null?null:Math.max(2,Math.min(20,Math.floor(goal)||4)),time:0,spawned:0,escaped:0,slots:Array.from({length:HOSTILE_SLOTS},(_,i)=>({phase:'waiting',availableAt:i<2?0:3,generation:0}))};}
export function advanceEncounter(s:Encounter,seconds:number):number[]{
 s.time+=Math.max(0,Number.isFinite(seconds)?seconds:0);const spawned:number[]=[];
 for(const [id,slot]of s.slots.entries()){
  if(slot.phase==='fallen'&&s.time>=slot.availableAt)slot.phase=s.goal===null||s.spawned<s.goal?'waiting':'retired';
  if(slot.phase==='waiting'&&s.time>=slot.availableAt&&(s.goal===null||s.spawned<s.goal)){slot.phase='active';slot.generation++;s.spawned++;spawned.push(id);}
 }
 return spawned;
}
export function downSuspect(s:Encounter,id:number){const slot=s.slots[id];if(slot?.phase==='active'){slot.phase='fallen';slot.availableAt=s.time+4;}}
/** Returns whether this escape ends a finite pursuit. Endless refills after one second; the third escape ends the run. */
export function escapeSuspect(s:Encounter,id:number):boolean{const slot=s.slots[id];if(!slot||slot.phase!=='active')return false;s.escaped++;slot.phase='waiting';slot.availableAt=s.time+1;return s.goal!==null||s.escaped>=3;}
