import {createFreight,stepFreight,type Freight} from './freight';
import {vehicleHealth} from './vehicle-damage';
import { createPatrols, stepPatrols, type Patrols } from './patrols';
import { bodyOf, bodyContact, circleBodyContact } from './collision';
import { Rng } from '@shared/rng';
import { START_HOUR, DAY_SECONDS } from './daynight';
import { createMissions, stepMissions, type MissionState } from './missions';
import { spawnPeds, spawnTraffic, stepPeds, stepTraffic, type Ped, type TrafficCar } from './traffic';
import { rainAt, stepRain } from './weather';
import { createShop, type Shop } from './shop';
import { createGarage, type Garage } from './garage';
import { createLaw, stepLaw, type Law } from './law';
import { VEHICLE_SPECS, clampWorld, focus, resolveBuildings, type State } from './logic';

/** Everything beyond the base sandbox: jobs, traffic, pedestrians and the clock. Stored on State.world. */
export interface WorldExtras {
  rng: Rng;
  missions: MissionState;
  freight: Freight;
  traffic: TrafficCar[];
  peds: Ped[];
  /** Hour of day 0..24. */
  hour: number;
  /** Current rain 0..1 (eased towards the scheduled amount) and the seed that shapes the schedule. */
  rain: number;
  weatherSeed: number;
  /** Test/debug hook: force the rain target (0..1) instead of the schedule. */
  rainOverride: number | null;
  shop: Shop;
  garage: Garage;
  law: Law;
  patrol: Patrols;
  /** Cars taken from AI drivers this session. */
  hijacks?: number;
}

export function createExtras(seed: number, _s: State): WorldExtras {
  const rng = new Rng(seed * 104729 + 7);
  return {
    rng,
    missions: createMissions(rng),
    freight:createFreight(),
    traffic: spawnTraffic(rng, 26, 10_000, { x: 0, z: 0 }),
    peds: spawnPeds(rng, 44, 20_000),
    hour: START_HOUR,
    rain: 0,
    weatherSeed: seed,
    rainOverride: null,
    shop: createShop(),
    garage: createGarage(),
    law: createLaw(),
    patrol: createPatrols(),
  };
}

export function stepWorld(s: State, dt: number): void {
  const w = s.world;
  w.hour = (w.hour + (dt * 24) / DAY_SECONDS) % 24;
  const f = focus(s);
  w.rain = stepRain(w.rain, w.rainOverride ?? rainAt(s.time, w.weatherSeed), dt);
  w.shop.cooldown = Math.max(0, w.shop.cooldown - dt);
  // Traffic avoids all player-drivable vehicles and the player on foot.
  const obstacles = s.vehicles.map((v) => ({ x: v.x, z: v.z, r: VEHICLE_SPECS[v.kind].radius }));
  if (s.mode === 'foot') obstacles.push({ x: s.player.x, z: s.player.z, r: 0.8 });
  stepTraffic(w.traffic, w.rng, dt, obstacles, s.time);
  const livingPeds=w.peds.filter(p=>w.law.dead[p.id]===undefined);
  if(livingPeds.length){
    const streetCars=[...s.vehicles,...w.traffic,...w.patrol.cars,...w.law.cops.map(v=>({...v,kind:'sedan' as const}))];
    // Reuse body geometry for the whole crowd. Reject distant facades before narrow-phase contact.
    const streetBodies=streetCars.map(bodyOf);
    stepPeds(livingPeds,dt,w.rng,streetCars.filter(v=>Math.abs(v.speed)>3).map(v=>({x:v.x,z:v.z,r:5})),point=>
      s.buildings.some(b=>Math.abs(point.x-b.x)<Math.max(b.w/2,b.radius??0)+.28&&Math.abs(point.z-b.z)<Math.max(b.d/2,b.radius??0)+.28&&resolveBuildings([b],{...point},.28))||streetBodies.some(body=>circleBodyContact(point,.28,body)));
  }
  stepPatrols(s,dt);
  shoveByTraffic(s, f);
  stepLaw(s, dt);
  const driver=s.mode==='driving'?s.vehicles.find(v=>v.id===s.vehicleId):undefined;
  const assigned=s.vehicles.find(v=>v.id===(w.freight.vehicleId??driver?.id));
  const cargo=stepFreight(w.freight,dt,{vehicle:driver?{...driver,hp:vehicleHealth(driver)}:undefined,health:w.law.health,wanted:w.law.heat,otherJob:!!w.missions.active,crashes:s.crashes,vehicleExists:!!assigned,assignedHp:assigned?vehicleHealth(assigned):0});
  s.cash+=cargo.cash;
  if(cargo.cash){w.missions.deliveries++;w.missions.earned+=cargo.cash;}
  if(cargo.message)w.missions.toast={text:cargo.message,ok:!!cargo.ok,at:s.time};
  if(w.freight.phase==='idle')s.cash += stepMissions(w.missions, w.rng, dt, f, s.crashes, s.time);
}

/** Player vehicle vs traffic: bump apart; heavy hits count as crashes. */
function shoveByTraffic(s: State, f: { x: number; z: number }): void {
  const v = s.mode === 'driving' ? s.vehicles.find((o) => o.id === s.vehicleId) : undefined;
  for (const t of [...s.world.traffic,...s.world.patrol.cars]) {
    const trafficBody = bodyOf(t);
    const contact = v ? bodyContact(bodyOf(v), trafficBody) : circleBodyContact(f, 0.35, trafficBody);
    if (!contact) continue;
    const push = contact.depth;
    t.x -= contact.x * push * 0.5; t.z -= contact.z * push * 0.5;
    t.speed = Math.max(0, t.speed - 6);
    if (v) {
      v.x += contact.x * push * 0.5;
      v.z += contact.z * push * 0.5;
      if (Math.abs(v.speed) > 8) s.crashes++;
      v.speed *= 0.55;
    } else {
      s.player.x += contact.x * push;
      s.player.z += contact.z * push;
    }
    clampWorld(v ?? s.player);
  }
}
