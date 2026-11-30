/**
 * Detour Duty rules. Pure: no Babylon, no DOM.
 * Cars drive down -Z toward the camera in 5 lanes. Sinkholes open in lanes; the player drops cones at a fixed
 * row upstream. Cars that see a cone (or a wreck) ahead swerve to a free neighbouring lane or queue behind it.
 */
import { Rng } from '@shared/rng';

export type Phase = 'ready' | 'playing' | 'over';
export type CarKind = 'sedan' | 'taxi' | 'van' | 'pickup' | 'ambulance';

export const LANES = 5;
export const LANE_W = 3.4;
export const SPAWN_Z = 66;
export const EXIT_Z = -12;
export const CONE_Z = 42;
export const HAZARD_Z = 20;
export const HAZARD_HALF = 3.2;
export const SEE_DIST = 15;
export const MAX_CONES = 3;
export const CONE_LIFE = 6;
export const MAX_STRIKES = 3;
export const WRECK_TIME = 3;
export const AMB_PATIENCE = 3;
export const HAZARD_WARN = 1.8;

export const laneX = (lane: number): number => (lane - (LANES - 1) / 2) * LANE_W;

export interface Car {
  id: number; kind: CarKind; x: number; z: number; lane: number; speed: number; base: number;
  wreck: number; // >0: crashed, seconds left as an obstacle
  gone: boolean; // remove at the end of the step
  wait: number; // seconds spent (nearly) stopped
  swerved: boolean; // dodged a cone this trip
}
export interface Cone { id: number; lane: number; life: number }
export interface Hazard { id: number; lane: number; z: number; age: number; life: number }

export type Ev =
  | { type: 'pass'; x: number; z: number; points: number; kind: CarKind }
  | { type: 'save'; x: number; z: number; points: number }
  | { type: 'crash'; x: number; z: number; kind: CarKind }
  | { type: 'delayed'; x: number; z: number }
  | { type: 'cone'; lane: number; placed: boolean }
  | { type: 'hazard'; lane: number }
  | { type: 'over' };

export interface State {
  phase: Phase;
  time: number;
  score: number;
  strikes: number;
  streak: number;
  passed: number;
  saves: number;
  cars: Car[];
  cones: Cone[];
  hazards: Hazard[];
  nextId: number;
  spawnT: number;
  hazardT: number;
  rng: Rng;
  events: Ev[];
}

export const createState = (seed = 1): State => ({
  phase: 'ready', time: 0, score: 0, strikes: 0, streak: 0, passed: 0, saves: 0,
  cars: [], cones: [], hazards: [], nextId: 1, spawnT: 1, hazardT: 4, rng: new Rng(seed), events: [],
});

export const multiplier = (streak: number): number => Math.min(5, 1 + Math.floor(streak / 8));
export const spawnInterval = (t: number): number => Math.max(0.55, 1.7 - t / 45);
export const hazardInterval = (t: number): number => Math.max(2.4, 6.5 - t / 20);
export const maxHazards = (t: number): number => Math.min(3, 1 + Math.floor(t / 35));
export const baseSpeed = (t: number): number => Math.min(17, 10 + t / 20);
export const hazardActive = (h: Hazard): boolean => h.age >= HAZARD_WARN;

/** Pick up (when present) or place a cone in the lane. Returns true when something changed. */
export function toggleCone(s: State, lane: number): boolean {
  if (s.phase !== 'playing' || lane < 0 || lane >= LANES) return false;
  const i = s.cones.findIndex((c) => c.lane === lane);
  if (i >= 0) { s.cones.splice(i, 1); s.events.push({ type: 'cone', lane, placed: false }); return true; }
  if (s.cones.length >= MAX_CONES) s.cones.shift(); // oldest cone is recycled so a tap always does something
  s.cones.push({ id: s.nextId++, lane, life: CONE_LIFE });
  s.events.push({ type: 'cone', lane, placed: true });
  return true;
}

const laneBlockedAhead = (s: State, lane: number, z: number, self: Car): boolean =>
  s.cones.some((c) => c.lane === lane && z > CONE_Z - 1 && z - CONE_Z < SEE_DIST + 6) ||
  s.cars.some((o) => o !== self && o.wreck > 0 && o.lane === lane && o.z < z + 4 && z - o.z < SEE_DIST + 6);

function spawnCar(s: State): void {
  const lane = s.rng.int(0, LANES - 1);
  if (s.cars.some((c) => c.lane === lane && c.z > SPAWN_Z - 14)) return;
  const amb = s.time > 20 && s.rng.next() < 0.1;
  const kind: CarKind = amb ? 'ambulance' : s.rng.pick(['sedan', 'taxi', 'van', 'pickup'] as const);
  const base = baseSpeed(s.time) * (amb ? 1.25 : 0.9 + s.rng.next() * 0.2);
  s.cars.push({ id: s.nextId++, kind, x: laneX(lane), z: SPAWN_Z, lane, speed: base, base, wreck: 0, gone: false, wait: 0, swerved: false });
}

function spawnHazard(s: State): boolean {
  if (s.hazards.length >= maxHazards(s.time)) return true;
  const z = HAZARD_Z + s.rng.next() * 8;
  // fairness: never open a hole under cars that are already past the cone row (the player could not save them)
  const free = [...Array(LANES).keys()].filter((l) =>
    !s.hazards.some((h) => h.lane === l) && !s.cars.some((c) => c.lane === l && c.z < CONE_Z + 2 && c.z > z - 4 - HAZARD_HALF));
  if (!free.length) return false;
  const lane = s.rng.pick(free);
  s.hazards.push({ id: s.nextId++, lane, z, age: 0, life: HAZARD_WARN + 5 + s.rng.next() * 4 });
  s.events.push({ type: 'hazard', lane });
  return true;
}

function strike(s: State): void {
  s.strikes++;
  s.streak = 0;
  if (s.strikes >= MAX_STRIKES && s.phase === 'playing') { s.phase = 'over'; s.events.push({ type: 'over' }); }
}

export function step(s: State, dt: number): void {
  if (s.phase !== 'playing') return;
  dt = Math.min(dt, 0.05);
  s.time += dt;

  s.spawnT -= dt;
  if (s.spawnT <= 0) { spawnCar(s); s.spawnT = spawnInterval(s.time) * (0.7 + s.rng.next() * 0.6); }
  s.hazardT -= dt;
  if (s.hazardT <= 0) s.hazardT = spawnHazard(s) ? hazardInterval(s.time) * (0.7 + s.rng.next() * 0.6) : 0.25;

  for (const c of s.cones) c.life -= dt;
  s.cones = s.cones.filter((c) => c.life > 0);
  for (const h of s.hazards) h.age += dt;
  s.hazards = s.hazards.filter((h) => h.age < h.life);

  // front-most cars first so followers react to the already-updated leader
  const order = [...s.cars].sort((a, b) => a.z - b.z);
  for (const car of order) {
    if (car.wreck > 0) { car.wreck -= dt; car.speed = 0; if (car.wreck <= 0) car.gone = true; continue; }

    // see a cone or wreck ahead in my lane? swerve if a neighbour lane is safe
    const seen = s.cones.some((c) => c.lane === car.lane && car.z > CONE_Z && car.z - CONE_Z < SEE_DIST) ||
      s.cars.some((o) => o.wreck > 0 && o.lane === car.lane && o.z < car.z && car.z - o.z < SEE_DIST);
    if (seen && Math.abs(car.x - laneX(car.lane)) < 0.3) {
      const opts = [car.lane - 1, car.lane + 1].filter((l) =>
        l >= 0 && l < LANES && !laneBlockedAhead(s, l, car.z, car) &&
        !s.cars.some((o) => (o !== car && (o.lane === l || Math.abs(o.x - laneX(l)) < 1.8)) && o.z < car.z + 7 && car.z - o.z < (o.speed < 2 ? 18 : 11)));
      const safe = opts.filter((l) => !s.hazards.some((h) => h.lane === l));
      const pool = safe.length ? safe : opts;
      if (pool.length) { car.lane = pool.length === 1 ? pool[0]! : s.rng.pick(pool); car.swerved = true; }
    }

    // speed: obey the leader / blocking cone
    let target = car.base;
    let gapLimit = Infinity; let leaderSpeed = 0;
    for (const o of s.cars) {
      if (o === car || o.z >= car.z || Math.abs(o.x - car.x) > 1.8) continue;
      const gap = car.z - o.z - 5;
      if (gap < gapLimit) { gapLimit = gap; leaderSpeed = o.wreck > 0 ? 0 : o.speed; }
    }
    for (const c of s.cones) {
      if (c.lane !== car.lane || car.z <= CONE_Z) continue;
      const gap = car.z - CONE_Z - 3;
      if (gap < gapLimit) { gapLimit = gap; leaderSpeed = 0; }
    }
    if (gapLimit < 4) target = 0;
    else if (gapLimit < 14) target = Math.min(target, leaderSpeed, gapLimit * 1.2);
    const rate = target < car.speed ? 40 : 12;
    car.speed += Math.sign(target - car.speed) * Math.min(Math.abs(target - car.speed), rate * dt);
    car.z -= car.speed * dt;
    const dx = laneX(car.lane) - car.x;
    car.x += Math.sign(dx) * Math.min(Math.abs(dx), 7 * dt);
    car.wait = car.speed < 0.3 * car.base ? car.wait + dt : 0;

    // sinkholes
    const hit = s.hazards.find((h) => hazardActive(h) && Math.abs(car.x - laneX(h.lane)) < 1.6 && Math.abs(car.z - h.z) < HAZARD_HALF);
    if (hit) {
      car.wreck = WRECK_TIME; car.speed = 0;
      s.events.push({ type: 'crash', x: car.x, z: car.z, kind: car.kind });
      strike(s);
      continue;
    }

    if (car.kind === 'ambulance' && car.wait > AMB_PATIENCE) {
      s.events.push({ type: 'delayed', x: car.x, z: car.z });
      car.gone = true; // leaves angrily
      strike(s);
      continue;
    }

    if (car.z <= EXIT_Z) {
      car.gone = true;
      s.passed++;
      s.streak++;
      const base = car.kind === 'ambulance' ? 50 : 10;
      const points = (base + (car.swerved ? 5 : 0)) * multiplier(s.streak);
      s.score += points;
      if (car.swerved) { s.saves++; s.events.push({ type: 'save', x: car.x, z: EXIT_Z, points }); }
      else s.events.push({ type: 'pass', x: car.x, z: EXIT_Z, points, kind: car.kind });
    }
  }
  s.cars = s.cars.filter((c) => !c.gone);
}
