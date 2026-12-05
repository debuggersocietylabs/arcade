import{policeExitClear,type PoliceSolid}from'./police-clearance';
import {circleBodyContact} from './collision';
// Police officers on foot (pure): spawn near a wanted player at 1+ stars, run at them, stop at range and shoot.
import type { Rng } from '@shared/rng';
import { resolveBuildings, type Building } from './logic';

export interface Officer { id: number; x: number; z: number; heading: number; hp: number; cooldown: number; moving: boolean; female: boolean; downAt: number; vehicleId?:number;exitTime?:number;exitX?:number;exitZ?:number }
export const OFFICER_HP = 60;
export const OFFICER_SPEED = 5.4;
export const OFFICER_RANGE = 15;
export const OFFICER_DAMAGE = 7;
export const OFFICER_RADIUS = 0.5;
export const OFFICER_LINGER = 10; // seconds a fallen officer stays

export const officerTarget = (stars: number) => [0, 2, 4, 6, 10, 12][Math.min(5, stars)]!;

export interface OfficerCtx {
  buildings: Building[];
  solids?:PoliceSolid[];
  time: number;
  rng: Rng;
  /** Player (or their car) position; `inCar` softens the damage. */
  tx: number; tz: number; inCar: boolean;
  stars: number;
  clear: (ox: number, oz: number, tx: number, tz: number) => boolean;
  hurt: (dmg: number) => void;
  onShot: (ox: number, oz: number, hx: number, hz: number) => void;
  limit: { x: number; zMin: number; zMax: number };
}

const blocked = (b: Building[], x: number, z: number) => resolveBuildings(b, { x, z }, OFFICER_RADIUS + 0.6);

export function spawnOfficer(list: Officer[], nextId: number, c: OfficerCtx): boolean {
  for (let i = 0; i < 16; i++) {
    const a = c.rng.next() * Math.PI * 2, d = 22 + c.rng.next() * 15;
    const x = c.tx + Math.sin(a) * d, z = c.tz + Math.cos(a) * d;
    if (Math.abs(x) > c.limit.x || z < c.limit.zMin || z > c.limit.zMax || blocked(c.buildings, x, z)) continue;
    if (list.some((o) => o.hp > 0 && Math.hypot(o.x - x, o.z - z) < 6)) continue;
    list.push({ id: nextId, x, z, heading: Math.atan2(c.tx - x, c.tz - z), hp: OFFICER_HP, cooldown: 1 + c.rng.next(), moving: true, female: c.rng.next() < 0.35, downAt: 0 });
    return true;
  }
  return false;
}

/** Advance all officers; returns the ids of officers that should be removed. */
export function stepOfficers(list: Officer[], dt: number, c: OfficerCtx): void {
  for (let i = list.length - 1; i >= 0; i--) {
    const o = list[i]!;
    if (o.hp <= 0) { if (c.time - o.downAt > OFFICER_LINGER) list.splice(i, 1); continue; }
    if(c.stars<1&&Math.hypot(c.tx-o.x,c.tz-o.z)>40){list.splice(i,1);continue;}
    if((o.exitTime??0)>0){if(!policeExitClear(o,{x:o.exitX!,z:o.exitZ!},c.buildings,c.solids??[],o.vehicleId,OFFICER_RADIUS)){o.moving=false;continue;}const left=o.exitTime!;const k=Math.min(1,dt/left);o.x+=(o.exitX!-o.x)*k;o.z+=(o.exitZ!-o.z)*k;o.exitTime=Math.max(0,left-dt);o.moving=true;continue;}
    const dx = c.tx - o.x, dz = c.tz - o.z, d = Math.hypot(dx, dz);
    if(c.stars<1){o.moving=false;if(d>40)list.splice(i,1);continue;}
    o.heading = Math.atan2(dx, dz);
    const sees = d < OFFICER_RANGE + 6 && c.clear(o.x, o.z, c.tx, c.tz);
    o.moving = !(sees && d < OFFICER_RANGE) && d > 1.6;
    if (o.moving) {
      const px = o.x, pz = o.z;
      let mx=dx,mz=dz;
      if(!sees)for(const b of c.solids??[]){const co=Math.cos(b.heading),si=Math.sin(b.heading),lx=(o.x-b.x)*co-(o.z-b.z)*si,lz=(o.x-b.x)*si+(o.z-b.z)*co;if(Math.abs(lx)<b.halfWidth+1&&Math.abs(lz)<b.halfLength+.8){const end=(lz===0?(o.id%2?1:-1):Math.sign(lz))*(b.halfLength+1.2),side=(Math.sign(lx)||1)*(b.halfWidth+.8);mx=b.x+co*side+si*end-o.x;mz=b.z-si*side+co*end-o.z;break;}}
      const distance=Math.hypot(mx,mz)||1;o.x+=(mx/distance)*OFFICER_SPEED*dt;o.z+=(mz/distance)*OFFICER_SPEED*dt;
      for(const body of c.solids??[]){const hit=circleBodyContact(o,OFFICER_RADIUS,body);if(hit){o.x+=hit.x*hit.depth;o.z+=hit.z*hit.depth;}}
      if (resolveBuildings(c.buildings, o, OFFICER_RADIUS)) { // slide along walls: try the axes separately
        const nx = o.x, nz = o.z; o.x = nx; o.z = pz;
        if (resolveBuildings(c.buildings, o, OFFICER_RADIUS)) { o.x = px; o.z = nz; if (resolveBuildings(c.buildings, o, OFFICER_RADIUS)) { o.x = px; o.z = pz; } }
      }
    }
    o.cooldown -= dt;
    if (sees && d < OFFICER_RANGE + 3 && o.cooldown <= 0) {
      o.cooldown = 0.9 + c.rng.next() * 0.7;
      const hit = c.rng.next() < (c.inCar ? 0.3 : 0.45);
      const miss = hit ? 0 : (c.rng.next() - 0.5) * 3;
      c.onShot(o.x, o.z, c.tx + miss, c.tz + miss * 0.5);
      if (hit) c.hurt(c.inCar ? OFFICER_DAMAGE * 0.6 : OFFICER_DAMAGE);
    }
  }
}
