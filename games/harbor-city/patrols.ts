import { placePed, stepTraffic, type Ped, type TrafficCar } from './traffic';
import type { Cop } from './law';
import type { Officer } from './officers';
import type { State } from './logic';

export interface PatrolCar extends TrafficCar, Cop {}
export interface PatrolOfficer extends Officer { route: Ped }
export interface Patrols { cars: PatrolCar[]; officers: PatrolOfficer[]; refill: number; nextId: number }

function populate(p: Patrols): void {
  for (const direction of [1,-1] as const) {
    const z=direction*18;
    p.cars.push({id:p.nextId++,kind:'sedan',x:direction*2.1,z,heading:direction===1?0:Math.PI,
      speed:3,cruise:7,axis:'z',dir:direction,nextIdx:direction===1?5:3,laneCoord:direction*2.1,blocked:0,
      hp:100,wreck:0,cooldown:0});
    const route:Ped={id:p.nextId++,x:0,z:0,heading:0,bi:direction===1?3:4,bk:3,u:direction===1?57.6:134.4,dir:1,speed:1.15,hue:0};
    placePed(route);
    p.officers.push({id:route.id,x:route.x,z:route.z,heading:route.heading,hp:60,cooldown:1,moving:true,female:direction===-1,downAt:0,route});
  }
}
export function createPatrols(): Patrols {
  const p:Patrols={cars:[],officers:[],refill:0,nextId:80000};
  populate(p);
  return p;
}

/** Normal patrols share the law entities when they respond to a crime. */
export function stepPatrols(s: State, dt: number): void {
  const p=s.world.patrol;
  if (s.world.law.heat>=0.6) {
    s.world.law.cops.push(...p.cars);
    s.world.law.officers.push(...p.officers);
    p.cars=[];p.officers=[];p.refill=30;
    return;
  }
  if (!p.cars.length&&!p.officers.length) {
    p.refill-=dt;
    if (p.refill<=0) populate(p);
  }
  stepTraffic(p.cars,s.world.rng,dt,s.vehicles.map(v=>({x:v.x,z:v.z,r:1.2})),s.time);
  for (const officer of p.officers) {
    if(officer.hp<=0)continue;
    officer.route.u+=officer.route.speed*dt;
    placePed(officer.route);
    officer.x=officer.route.x;officer.z=officer.route.z;officer.heading=officer.route.heading;
  }
}
