import {FREIGHT_PROPS} from './freight';
import {polygonBodyContact,circlePolygonContact} from './solid-geometry';
import {vehicleHealth,type Damageable} from './vehicle-damage';
import {planScenery,sceneryColliders,type SceneryItem} from './scenery';
import {STORES} from './stores';
import { TRAINING_COVER } from './training';
import { bodyOf, bodyContact, circleBodyContact } from './collision';
import { Rng } from '@shared/rng';
import { MAX_ARMOR, MAX_HEALTH, addArmor, giveWeapon, heal, type WeaponId } from './law';
import type { WorldExtras } from './world';
import { createExtras, stepWorld } from './world';
import { brakeFor, gripFor } from './weather';
import { harborColliders, harborLayout } from './harbor';
import { accelMult, noUpgrades, speedMult, turnMult, wetGrip, type Upgrades } from './garage';

/**
 * Pure rules for Harbor City, an open-world sandbox. No Babylon, no DOM.
 * World: X right, Z forward (north), Y up (rendering only). Heading 0 faces +Z; positive heading turns toward +X.
 * Forward vector = (sin h, cos h); right vector = (cos h, -sin h).
 */

// ---- city layout ----
export { BLOCKS, BLOCK, ROAD, PITCH, HALF, WORLD_LIMIT, HARBOR_DEPTH, Z_MIN } from './layout';
import { planDowntown, type Tower } from './downtown';
import { BLOCKS, PITCH, HALF, WORLD_LIMIT, Z_MIN } from './layout';

/** X (or Z) coordinate of road centre line j, j = 0..BLOCKS. */
export const roadLine = (j: number) => (j - BLOCKS / 2) * PITCH;
/** Centre coordinate of block i, i = 0..BLOCKS-1. */
export const blockCenter = (i: number) => (i - (BLOCKS - 1) / 2) * PITCH;

// ---- tuning ----
export const WALK_SPEED = 2;
export const RUN_SPEED = 10;
export const FOOT_TURN = 2.8;
export const PLAYER_RADIUS = 0.5;
export const CAR_RADIUS = 1.8;
export const ENTER_RANGE = 3.8;
export const MAX_SPEED = 32;
export const MAX_REVERSE = 9;
export const ACCEL = 16;
export const REVERSE_ACCEL = 9;
export const BRAKE = 34;
export const HANDBRAKE = 45;
export const TURN_RATE = 1.9;
export const MAX_EXIT_SPEED = 10;
export const PICKUP_RADIUS = 2.4;

export interface Building { footprint?:{x:number;z:number}[];radius?:number; x: number; z: number; y?: number; w: number; d: number; h: number; tint: number; /** Collision-only or separately rendered (containers): not part of the merged facade mesh. */ prop?: boolean }
export type VehicleKind = 'sedan' | 'hatch' | 'wagon' | 'taxi' | 'truck' | 'bike';
export interface VehicleSpec { maxSpeed: number; accel: number; turn: number; radius: number; label: string }
/** Per-vehicle handling: the sports-ish hatch is quick, the truck heavy and slow to turn, the bike nimble. */
export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  sedan: { maxSpeed: 32, accel: 16, turn: 1.9, radius: 1.8, label: 'Sedan' },
  hatch: { maxSpeed: 36, accel: 20, turn: 2.1, radius: 1.7, label: 'Hot hatch' },
  wagon: { maxSpeed: 29, accel: 14, turn: 1.8, radius: 1.9, label: 'Wagon' },
  taxi: { maxSpeed: 31, accel: 16, turn: 1.9, radius: 1.8, label: 'Taxi' },
  truck: { maxSpeed: 24, accel: 10, turn: 1.4, radius: 2.4, label: 'Truck' },
  bike: { maxSpeed: 38, accel: 24, turn: 2.8, radius: 1.0, label: 'Motorcycle' },
};
export const VEHICLE_KINDS = Object.keys(VEHICLE_SPECS) as VehicleKind[];
export interface Vehicle extends Damageable { id: number; x: number; z: number; heading: number; speed: number; color: string; occupied: boolean; kind: VehicleKind }
export interface Pickup { id: number; x: number; z: number; value: number; taken: boolean }
export interface WeaponPickup { id: number; x: number; z: number; weapon: WeaponId; taken: boolean; respawn: number }
export interface SupplyPickup { id: number; x: number; z: number; kind: 'health' | 'armor'; taken: boolean; respawn: number }
export interface Mover { x: number; z: number; heading: number }

export type Mode = 'foot' | 'driving';

export interface State {
  rng: Rng;
  /** Downtown landmark towers (library models in high quality, plain facades in low). Their footprints are also in `buildings` (prop). */
  towers: Tower[];
  time: number;
  mode: Mode;
  player: Mover;
  vehicleId: number | null;
  vehicles: Vehicle[];
  targetHits: number[];
  ownedVehicles: VehicleKind[];
  buildings: Building[];
  /** Block centres that are parks (no buildings). */
  parks: { x: number; z: number }[];
  scenery:SceneryItem[];
  pickups: Pickup[];
  weaponPickups: WeaponPickup[];
  supplies: SupplyPickup[];
  cash: number;
  upgrades: Upgrades;
  crashes: number;
  nextId: number;
  /** Mission/traffic/pedestrian state lives in sibling modules but is stored here so one State holds the world. */
  world: WorldExtras;
}

export interface Controls {
  throttle: number; // -1..1 (forward / back)
  steer: number; // -1..1 (left / right)
  handbrake: boolean;
  run: boolean;
  /** Touch: fire button held. */
  fire?: boolean;
  /** If set, on-foot movement is camera-relative (stick direction = world direction seen on screen). */
  camHeading?: number;
}
export const NO_CONTROLS: Controls = { throttle: 0, steer: 0, handbrake: false, run: false };

const CAR_COLORS = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#f1c40f', '#9b5de5', '#ecf0f1', '#ff6b9d'];

export function createState(seed = 1): State {
  const rng = new Rng(seed);
  const s: State = {
    rng, scenery:[], towers: [], time: 0, mode: 'foot', player: { x: 0, z: 0, heading: 0 }, vehicleId: null,
    vehicles: [], targetHits: [0, 0, 0], ownedVehicles: [], buildings: [], parks: [], pickups: [], weaponPickups: [], supplies: [], cash: 0, upgrades: noUpgrades(), crashes: 0, nextId: 1,
    world: undefined as unknown as WorldExtras,
  };

  // Buildings: 2x2 lots per block, taller toward the city centre; ~12% of blocks are parks.
  for (let i = 0; i < BLOCKS; i++) {
    for (let k = 0; k < BLOCKS; k++) {
      const cx = blockCenter(i), cz = blockCenter(k);
      if (rng.next() < 0.12) {
        s.parks.push({ x: cx, z: cz });
        continue;
      }
      const centrality = 1 - Math.hypot(cx, cz) / (HALF * 1.2);
      for (const ox of [-10, 10]) {
        for (const oz of [-10, 10]) {
          if (rng.next() < 0.1) continue; // empty lot
          const w = rng.int(12, 16), d = rng.int(12, 16);
          const h = Math.round(8 + rng.next() * (10 + 40 * Math.max(0, centrality)));
          s.buildings.push({ x: cx + ox + (rng.next() - 0.5), z: cz + oz + (rng.next() - 0.5), w, d, h, tint: rng.int(0, 4) });
        }
      }
    }
  }

  // Downtown: the centre blocks get real towers instead of the generic lots (generated after the loop, so the RNG stream is unchanged).
  s.towers = planDowntown();
  for (const t of s.towers) {
    const inBlock = (o: { x: number; z: number }) => Math.abs(o.x - t.x) < 20 && Math.abs(o.z - t.z) < 20;
    s.buildings = s.buildings.filter((b) => !inBlock(b));
    s.parks = s.parks.filter((p) => !inBlock(p));
    s.buildings.push({ x: t.x, z: t.z, w: t.w, d: t.d, h: t.h, footprint:t.footprint,tint: 0, prop: true });
  }

  // Parked cars along the right-hand side of road segments; the first is right next to the spawn.
  const addCar = (x: number, z: number, heading: number) => {
    s.vehicles.push({ id: s.nextId++, x, z, heading, speed: 0, color: rng.pick(CAR_COLORS), occupied: false, kind: 'sedan' });
  };
  addCar(2.5, 2.5, 0);
  for (let n = 0; n < 22; n++) {
    const line = roadLine(rng.int(0, BLOCKS));
    const t = (rng.next() * 2 - 1) * (HALF - 10);
    if (rng.next() < 0.5) addCar(line + 4.4, t, 0); // road runs along Z
    else addCar(t, line - 4.4, Math.PI / 2); // road runs along X
  }
  // Cars must not start inside intersections or each other.
  s.vehicles = s.vehicles.filter((v, idx, all) => all.findIndex((o) => Math.hypot(o.x - v.x, o.z - v.z) < 6) === idx);

  // Vehicle kinds use their own RNG so the layout above stays stable. The spawn car is always a sedan.
  const kindRng = new Rng(seed * 7919 + 13);
  const spread: VehicleKind[] = ['sedan', 'hatch', 'wagon', 'taxi', 'truck', 'bike', 'hatch', 'sedan', 'bike', 'truck'];
  s.vehicles.forEach((v, i) => { if (i > 0) v.kind = kindRng.pick(spread); });

  // Cash on the roads.
  for (let n = 0; n < 60; n++) {
    const line = roadLine(rng.int(0, BLOCKS));
    const t = (rng.next() * 2 - 1) * HALF;
    const alongZ = rng.next() < 0.5;
    s.pickups.push({ id: s.nextId++, x: alongZ ? line : t, z: alongZ ? t : line, value: rng.int(5, 15) * 10, taken: false });
  }
  // Harbor district (separate RNG, so the street grid above is unchanged).
  const harbor = harborLayout(seed);
  s.buildings.push(...harborColliders(harbor), ...TRAINING_COVER.slice(0,3),...FREIGHT_PROPS);
  for (const c of harbor.cash) s.pickups.push({ id: s.nextId++, x: c.x, z: c.z, value: c.value, taken: false });
  // Weapons lying on the pavement (they reappear after a while).
  const wp = (weapon: WeaponId, x: number, z: number) => s.weaponPickups.push({ id: s.nextId++, x, z, weapon, taken: false, respawn: 0 });
  wp('smg', 7, 7); wp('shotgun', roadLine(2) + 6.5, roadLine(5) + 6.5); wp('smg', roadLine(6) + 6.5, roadLine(1) + 6.5);
  wp('shotgun', roadLine(7) - 6.5, roadLine(6) - 6.5); wp('shotgun', 12, Z_MIN + 26); wp('smg', -14, Z_MIN + 40);
  // First-aid kits and body armour (respawn after 120 s).
  const sp = (kind: 'health' | 'armor', x: number, z: number) => s.supplies.push({ id: s.nextId++, x, z, kind, taken: false, respawn: 0 });
  sp('health', -7, 7); sp('armor', 7, -7);
  sp('health', roadLine(3) + 6.5, roadLine(3) - 6.5); sp('armor', roadLine(1) - 6.5, roadLine(6) + 6.5);
  sp('health', roadLine(6) - 6.5, roadLine(2) + 6.5); sp('armor', roadLine(7) + 6.5, roadLine(4) - 6.5);
  sp('health', -10, Z_MIN + 30); sp('armor', 16, Z_MIN + 50);
  s.scenery=planScenery(seed,s.parks,Object.values(STORES));
  // Do not spawn a solid prop inside a parked vehicle or its immediate exit clearance.
  s.scenery=s.scenery.filter(item=>{const b=sceneryColliders([item])[0];return !b||!s.vehicles.some(v=>resolveBuildings([b],{x:v.x,z:v.z},1.7)||bodyContact(bodyOf(v),{...b,heading:0,halfWidth:b.w/2,halfLength:b.d/2}));});
  s.buildings.push(...sceneryColliders(s.scenery));
  s.world = createExtras(seed, s);
  return s;
}

// ---- helpers ----
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Push a circle out of any building it overlaps. Returns true if it moved. */
export function resolveBuildings(buildings: Building[], p: { x: number; z: number }, r: number): boolean {
  let hit = false;
  for (const b of buildings) {
    if(b.footprint){if(Math.abs(p.x-b.x)>b.w/2+r||Math.abs(p.z-b.z)>b.d/2+r)continue;const c=circlePolygonContact(p,r,b.footprint);if(c){p.x+=c.x*c.depth;p.z+=c.z*c.depth;hit=true;}continue;}
    if(b.radius){const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz),limit=b.radius+r;if(d<limit){const k=(limit-d)/(d||1);p.x+=d?dx*k:limit;p.z+=d?dz*k:0;hit=true;}continue;}
    const hw = b.w / 2, hd = b.d / 2;
    const nx = clamp(p.x, b.x - hw, b.x + hw), nz = clamp(p.z, b.z - hd, b.z + hd);
    const dx = p.x - nx, dz = p.z - nz;
    const dist = Math.hypot(dx, dz);
    if (dist >= r) continue;
    hit = true;
    if (dist > 1e-6) {
      p.x = nx + (dx / dist) * r;
      p.z = nz + (dz / dist) * r;
    } else {
      // centre is inside the box: leave through the nearest face
      const pens = [p.x - (b.x - hw), b.x + hw - p.x, p.z - (b.z - hd), b.z + hd - p.z];
      const m = Math.min(...pens);
      if (m === pens[0]) p.x = b.x - hw - r;
      else if (m === pens[1]) p.x = b.x + hw + r;
      else if (m === pens[2]) p.z = b.z - hd - r;
      else p.z = b.z + hd + r;
    }
  }
  return hit;
}

export const clampWorld = (p: { x: number; z: number }) => {
  p.x = clamp(p.x, -WORLD_LIMIT, WORLD_LIMIT);
  p.z = clamp(p.z, Z_MIN, WORLD_LIMIT);
};

export const vehicleById = (s: State, id: number | null) => s.vehicles.find((v) => v.id === id);

export const controlledVehicle = (s: State): Vehicle | undefined =>
  s.mode === 'driving' ? vehicleById(s, s.vehicleId) : undefined;

/** The nearest free vehicle within ENTER_RANGE of the player, if any. */
export function nearestEnterable(s: State): Vehicle | undefined {
  if (s.mode !== 'foot') return undefined;
  let best: Vehicle | undefined, bestD = ENTER_RANGE;
  for (const v of s.vehicles) {
    if (v.occupied||vehicleHealth(v)<=0) continue;
    const d = Math.hypot(v.x - s.player.x, v.z - s.player.z);
    if (d < bestD) { best = v; bestD = d; }
  }
  return best;
}

/** Enter the nearest car, or leave the current one. Returns true if the mode changed. */
export function interact(s: State): boolean {
  if (s.mode === 'foot') {
    const v = nearestEnterable(s);
    if (!v) return false;
    v.occupied = true;
    s.vehicleId = v.id;
    s.mode = 'driving';
    s.player.x = v.x; s.player.z = v.z; s.player.heading = v.heading;
    return true;
  }
  const v = controlledVehicle(s);
  if (!v) return false;
  if (Math.abs(v.speed) > MAX_EXIT_SPEED) return false; // too fast to bail out
  const rx = Math.cos(v.heading), rz = -Math.sin(v.heading);
  // Prefer the driver's (left) side, fall back to the right side if a building is in the way.
  for (const side of [-1, 1]) {
    const p = { x: v.x + rx * side * 2.4, z: v.z + rz * side * 2.4 };
    const probe = { ...p };
    if (!resolveBuildings(s.buildings, probe, PLAYER_RADIUS)) {
      s.player = { x: p.x, z: p.z, heading: v.heading };
      break;
    }
    s.player = { x: probe.x, z: probe.z, heading: v.heading };
  }
  v.occupied = false;
  s.vehicleId = null;
  s.mode = 'foot';
  return true;
}

/** Position of whatever the player currently controls (player or car). */
export function focus(s: State): Mover {
  return controlledVehicle(s) ?? s.player;
}

// ---- simulation ----
function stepVehicle(s: State, v: Vehicle, dt: number, c: Controls): void {
  if(vehicleHealth(v)<=0){v.speed=0;return;}
  const spec = VEHICLE_SPECS[v.kind];
  if (v.occupied) {
    const t = c.throttle;
    const braking = brakeFor(s.world?.rain ?? 0);
    const up = s.upgrades ?? noUpgrades();
    if (t > 0) v.speed += (v.speed < 0 ? BRAKE * braking : spec.accel * accelMult(up)) * t * dt;
    else if (t < 0) v.speed -= (v.speed > 0 ? BRAKE * braking : REVERSE_ACCEL) * -t * dt;
    else v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), 4 * dt); // rolling friction
    if (c.handbrake) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), HANDBRAKE * braking * dt);
    const grip = clamp(v.speed / 6, -1, 1);
    const wet = wetGrip(gripFor(s.world?.rain ?? 0), up);
    v.heading += c.steer * spec.turn * turnMult(up) * grip * wet * (1 - 0.35 * Math.abs(v.speed) / spec.maxSpeed) * dt;
  } else {
    v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), 14 * dt); // parked: brakes on
  }
  v.speed = clamp(v.speed - v.speed * 0.12 * dt, -MAX_REVERSE, spec.maxSpeed * (v.occupied ? speedMult(s.upgrades ?? noUpgrades()) : 1));
  v.x += Math.sin(v.heading) * v.speed * dt;
  v.z += Math.cos(v.heading) * v.speed * dt;

  let hitBuilding = false;
  for (const building of s.buildings) {
    if(Math.abs(v.x-building.x)>building.w/2+4||Math.abs(v.z-building.z)>building.d/2+4)continue;
    const circle=building.radius?circleBodyContact(building,building.radius,bodyOf(v)):undefined;
    const contact = building.footprint?polygonBodyContact(bodyOf(v),building.footprint):building.radius?(circle?{x:-circle.x,z:-circle.z,depth:circle.depth}:undefined):bodyContact(bodyOf(v), { ...building, heading: 0, halfWidth: building.w / 2, halfLength: building.d / 2 });
    if (contact) { v.x += contact.x * contact.depth; v.z += contact.z * contact.depth; hitBuilding = true; }
  }
  if (hitBuilding) {
    if (Math.abs(v.speed) > 6 && v.occupied) s.crashes++;
    v.speed *= -0.25;
  }
  for (const o of s.vehicles) {
    if (o === v) continue;
    const contact = bodyContact(bodyOf(v), bodyOf(o));
    if (contact) {
      const push = contact.depth / 2;
      v.x += contact.x * push; v.z += contact.z * push;
      o.x -= contact.x * push; o.z -= contact.z * push;
      v.speed *= 0.6;
    }
  }
  clampWorld(v);
}

export function step(s: State, dt: number, c: Controls = NO_CONTROLS): void {
  if(s.world.law.defeated)return;
  dt = Math.min(dt, 0.05);
  s.time += dt;

  for (const v of s.vehicles) stepVehicle(s, v, dt, v.id === s.vehicleId ? c : NO_CONTROLS);

  const p = s.player;
  if (s.mode === 'foot') {
    const speed = c.run ? RUN_SPEED : WALK_SPEED;
    if (c.camHeading !== undefined) {
      const mag = Math.min(1, Math.hypot(c.throttle, c.steer));
      if (mag > 0.05) {
        const want = c.camHeading + Math.atan2(c.steer, c.throttle);
        const diff = Math.atan2(Math.sin(want - p.heading), Math.cos(want - p.heading));
        p.heading += diff * Math.min(1, 14 * dt);
        const align = Math.max(0.25, 1 - Math.abs(diff) / Math.PI);
        p.x += Math.sin(p.heading) * mag * speed * align * dt;
        p.z += Math.cos(p.heading) * mag * speed * align * dt;
      }
    } else {
      p.heading += c.steer * FOOT_TURN * dt;
      p.x += Math.sin(p.heading) * c.throttle * speed * dt;
      p.z += Math.cos(p.heading) * c.throttle * speed * dt;
    }
    resolveBuildings(s.buildings, p, PLAYER_RADIUS);
    for (const v of s.vehicles) {
      const contact = circleBodyContact(p, PLAYER_RADIUS, bodyOf(v));
      if (contact) { p.x += contact.x * contact.depth; p.z += contact.z * contact.depth; }
    }
    clampWorld(p);
  } else {
    const v = controlledVehicle(s);
    if (v) { p.x = v.x; p.z = v.z; p.heading = v.heading; }
  }

  stepWorld(s, dt);

  // Cash pickups (on foot or by car).
  const f = focus(s);
  for (const k of s.pickups) {
    if (!k.taken && Math.hypot(k.x - f.x, k.z - f.z) < PICKUP_RADIUS) {
      k.taken = true;
      s.cash += k.value;
    }
  }
  // Weapon pickups (on foot only).
  for (const k of s.weaponPickups) {
    if (k.taken) { k.respawn -= dt; if (k.respawn <= 0) k.taken = false; continue; }
    if (s.mode === 'foot' && Math.hypot(k.x - f.x, k.z - f.z) < 1.8) {
      k.taken = true; k.respawn = 90;
      giveWeapon(s.world.law, k.weapon);
      s.world.law.events.push({ t: 'pickup', weapon: k.weapon });
    }
  }
  // Health kits and armour (on foot; a kit is left alone at full health).
  const law = s.world.law;
  for (const k of s.supplies) {
    if (k.taken) { k.respawn -= dt; if (k.respawn <= 0) k.taken = false; continue; }
    if (s.mode !== 'foot' || law.health <= 0 || Math.hypot(k.x - f.x, k.z - f.z) > 1.8) continue;
    if (k.kind === 'health' && law.health >= MAX_HEALTH) continue;
    if (k.kind === 'armor' && law.armor >= MAX_ARMOR) continue;
    k.taken = true; k.respawn = 120;
    if (k.kind === 'health') heal(law, 60); else addArmor(law, 60);
    law.events.push({ t: 'supply', kind: k.kind });
  }
}
