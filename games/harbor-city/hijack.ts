import {vehicleHealth} from './vehicle-damage';
import type { State, Vehicle } from './logic';
import { addHeat } from './law';
import { spawnTraffic, type TrafficCar } from './traffic';

/** How close (m) the player must stand to a moving traffic car to yank its driver out. */
export const HIJACK_RANGE = 3.4;
/** Cars faster than this cannot be boarded on foot. */
export const HIJACK_MAX_SPEED = 13;
/** Heat gained by a carjacking (a witnessed crime). */
export const HIJACK_HEAT = 1.1;

/** Nearest AI traffic car the player could hijack right now (on foot, in range, slow enough). */
export function hijackTarget(s: State): TrafficCar | undefined {
  if (s.mode !== 'foot' || s.world.law.health <= 0) return undefined;
  let best: TrafficCar | undefined, bestD = HIJACK_RANGE;
  for (const c of s.world.traffic) {
    if(vehicleHealth(c)<=0)continue;
    if (Math.abs(c.speed) > HIJACK_MAX_SPEED) continue;
    const d = Math.hypot(c.x - s.player.x, c.z - s.player.z);
    if (d < bestD) { best = c; bestD = d; }
  }
  return best;
}

/**
 * Take over a traffic car: the driver is thrown out, the car becomes a normal player vehicle (keeping its speed and
 * heading), the traffic slot respawns a replacement of the same kind elsewhere, and the crime adds heat.
 * Returns the new vehicle, or undefined if nothing was in reach.
 */
export function hijack(s: State): Vehicle | undefined {
  const c = hijackTarget(s);
  if (!c) return undefined;
  const v: Vehicle = {
    hp:vehicleHealth(c),hitAt:c.hitAt,id: s.nextId++, x: c.x, z: c.z, heading: c.heading, speed: c.speed, color: '#8a8f98', occupied: true, kind: c.kind,
  };
  s.vehicles.push(v);
  s.vehicleId = v.id;
  s.mode = 'driving';
  s.player.x = v.x; s.player.z = v.z; s.player.heading = v.heading;
  s.world.hijacks = (s.world.hijacks ?? 0) + 1;
  addHeat(s.world.law, HIJACK_HEAT);
  // Replace the stolen car with a fresh one of the same kind, far from the player.
  const fresh = spawnTraffic(s.world.rng, 1, c.id, { x: s.player.x, z: s.player.z })[0];
  if (fresh) Object.assign(c, { ...fresh, id: c.id, kind: c.kind });
  else { c.x = 9999; c.z = 9999; }
  c.speed = 0;
  s.world.missions.toast = { text: 'Carjacked! The driver bails out.', ok: true, at: s.time };
  return v;
}
