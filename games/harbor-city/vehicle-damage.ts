/** Optional fields keep old runtime/save-created vehicles valid: their initial health is 100. */
export interface Damageable{hp?:number;hitAt?:number;explodedAt?:number;speed:number}
export function vehicleHealth(v:Damageable){return v.hp??100;}
export function vehicleStage(v:Damageable):'intact'|'smoking'|'wreck'{const hp=vehicleHealth(v);return hp<=0?'wreck':hp<=45?'smoking':'intact';}
export function damageVehicle(v:Damageable,damage:number,time:number):'ignored'|'hit'|'exploded'{if(!Number.isFinite(damage)||damage<=0||vehicleHealth(v)<=0)return'ignored';v.hp=Math.max(0,vehicleHealth(v)-damage);v.hitAt=time;if(v.hp===0){v.speed=0;v.explodedAt=time;return'exploded';}return'hit';}
