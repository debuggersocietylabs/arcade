import {vehicleHealth,type Damageable} from './vehicle-damage';
import { Rng } from '@shared/rng';
import { BLOCK, BLOCKS, HALF, PITCH, blockCenter, roadLine } from './logic';
import { signalFor } from './lights';

/**
 * AI traffic on the road grid + pedestrians on the sidewalks. Pure, deterministic given a seed.
 * Right-hand traffic: heading 0 (+Z) drives on x = line + LANE, heading PI/2 (+X) on z = line - LANE, etc.
 */
export const LANE = 2.1;
export const TRAFFIC_KINDS = ['sedan', 'hatch', 'wagon', 'taxi', 'truck'] as const;
export type TrafficKind = (typeof TRAFFIC_KINDS)[number];

export interface TrafficCar extends Damageable {
  id: number; x: number; z: number; heading: number; speed: number; cruise: number; kind: TrafficKind;
  /** Travel axis: 'z' = along a north/south road, 'x' = along an east/west road. */
  axis: 'x' | 'z'; dir: 1 | -1;
  /** Index of the next intersection centre this car will cross, along its axis. */
  nextIdx: number;
  /** Lane coordinate (the perpendicular coordinate we steer toward). */
  laneCoord: number;
  /** Seconds spent blocked; used to give up and creep through. */
  blocked: number;
}

export interface Ped {
  id: number; x: number; z: number; heading: number;
  bi: number; bk: number; /** block indices */
  u: number; /** distance along the perimeter loop */
  dir: 1 | -1; speed: number; hue: number;
  /** Transient fear and actual gait speed; never part of the save format. */
  panic?: number; moving?: number;
}

export const SIDEWALK_R = 19.2; // pedestrians walk on a square of this half-size around a block centre

const headingOf = (axis: 'x' | 'z', dir: 1 | -1) => (axis === 'z' ? (dir === 1 ? 0 : Math.PI) : dir === 1 ? Math.PI / 2 : -Math.PI / 2);
/** Perpendicular lane coordinate for travelling along `axis` in `dir` on road line index j. */
export const laneFor = (axis: 'x' | 'z', dir: 1 | -1, j: number) => roadLine(j) + (axis === 'z' ? dir * LANE : -dir * LANE);
const idxOf = (coord: number) => Math.round((coord + HALF) / PITCH);

export function spawnTraffic(rng: Rng, count: number, startId: number, avoid: { x: number; z: number } = { x: 0, z: 0 }): TrafficCar[] {
  const cars: TrafficCar[] = [];
  let id = startId;
  for (let tries = 0; cars.length < count && tries < count * 20; tries++) {
    const j = rng.int(0, BLOCKS);
    const axis = rng.next() < 0.5 ? 'z' : 'x';
    const dir: 1 | -1 = rng.next() < 0.5 ? 1 : -1;
    const along = (rng.next() * 2 - 1) * (HALF - 8);
    const lane = laneFor(axis, dir, j);
    const x = axis === 'z' ? lane : along, z = axis === 'z' ? along : lane;
    if (Math.hypot(x - avoid.x, z - avoid.z) < 25) continue;
    if (cars.some((c) => Math.hypot(c.x - x, c.z - z) < 9)) continue;
    // Next intersection ahead along the axis.
    let nextIdx = dir === 1 ? Math.ceil((along + HALF) / PITCH) : Math.floor((along + HALF) / PITCH);
    nextIdx = Math.max(0, Math.min(BLOCKS, nextIdx));
    cars.push({
      hp:100,hitAt:undefined,explodedAt:undefined,id: id++, x, z, heading: headingOf(axis, dir), speed: 0, cruise: 8 + rng.next() * 6, kind: rng.pick([...TRAFFIC_KINDS]),
      axis, dir, nextIdx, laneCoord: lane, blocked: 0,
    });
  }
  return cars;
}

/** Something a traffic car should not drive into. */
export interface Obstacle { x: number; z: number; r: number }

/** `time` (world seconds) turns the junction signals on; leave it out for lights-free traffic. */
export function stepTraffic(cars: TrafficCar[], rng: Rng, dt: number, obstacles: Obstacle[], time?: number): void {
  for (const c of cars) {
    if(vehicleHealth(c)<=0){c.speed=0;continue;}
    const fx = Math.sin(c.heading), fz = Math.cos(c.heading);
    // Brake for anything in a narrow cone ahead.
    let gap = Infinity;
    const probe = (ox: number, oz: number, r: number) => {
      const dx = ox - c.x, dz = oz - c.z;
      const ahead = dx * fx + dz * fz;
      if (ahead <= 0 || ahead > 14) return;
      const side = Math.abs(dx * fz - dz * fx);
      if (side < 1.9 + r * 0.5) gap = Math.min(gap, ahead - r);
    };
    for (const o of cars) if (o !== c) probe(o.x, o.z, 1.5);
    for (const o of obstacles) probe(o.x, o.z, o.r);
    let target = c.cruise;
    if (gap < 9) target = gap < 4.5 ? 0 : c.cruise * ((gap - 4.5) / 4.5);
    // Ease into junctions a little.
    const d2n = Math.abs((c.axis === 'z' ? c.z : c.x) - roadLine(c.nextIdx));
    if (d2n < 8) target = Math.min(target, 7);
    // Traffic lights: stop at the line (7 m before the junction centre) unless already committed, or amber is too late to stop for.
    let atRed = false;
    if (time !== undefined && d2n > 6 && d2n < 18) {
      const sig = signalFor(c.axis, time);
      if (sig === 'red' || (sig === 'amber' && d2n > 9.5)) {
        atRed = true;
        target = Math.min(target, Math.max(0, (d2n - 7) * 1.1));
      }
    }
    c.blocked = target === 0 && !atRed ? c.blocked + dt : 0;
    if (c.blocked > 6) target = 3; // deadlock breaker: creep
    c.speed += Math.max(-18 * dt, Math.min(7 * dt, target - c.speed));

    // Steer toward lane (perpendicular position) and heading.
    const want = headingOf(c.axis, c.dir);
    const dh = Math.atan2(Math.sin(want - c.heading), Math.cos(want - c.heading));
    c.heading += dh * Math.min(1, dt * 5);
    if (c.axis === 'z') c.x += (c.laneCoord - c.x) * Math.min(1, dt * 3);
    else c.z += (c.laneCoord - c.z) * Math.min(1, dt * 3);
    c.x += Math.sin(c.heading) * c.speed * dt;
    c.z += Math.cos(c.heading) * c.speed * dt;

    // Crossing the junction centre: choose where to go next.
    const along = c.axis === 'z' ? c.z : c.x;
    const target0 = roadLine(c.nextIdx);
    if ((c.dir === 1 && along >= target0) || (c.dir === -1 && along <= target0)) chooseTurn(c, rng);
  }
}

function chooseTurn(c: TrafficCar, rng: Rng): void {
  const here = c.nextIdx; // index along our travelling axis
  const crossIdx = idxOf(c.axis === 'z' ? c.x : c.z); // which cross-road line we're on (index along the other axis)
  const opts: { axis: 'x' | 'z'; dir: 1 | -1; w: number }[] = [];
  const straightNext = here + c.dir;
  if (straightNext >= 0 && straightNext <= BLOCKS) opts.push({ axis: c.axis, dir: c.dir, w: 6 });
  const other: 'x' | 'z' = c.axis === 'z' ? 'x' : 'z';
  for (const d of [1, -1] as const) {
    const next = crossIdx + d;
    if (next >= 0 && next <= BLOCKS) opts.push({ axis: other, dir: d, w: 2 });
  }
  const total = opts.reduce((a, o) => a + o.w, 0);
  let roll = rng.next() * total;
  let pick = opts[0]!;
  for (const o of opts) { roll -= o.w; if (roll <= 0) { pick = o; break; } }
  if (pick.axis === c.axis) {
    c.nextIdx = straightNext;
  } else {
    // Turn: the new road is the cross road at index `here`'s... no: we are at junction (here on our axis, crossIdx on other).
    // The new axis' road line is the line we are travelling along now (index crossIdx on the other axis maps to our lane line).
    c.axis = pick.axis;
    c.dir = pick.dir;
    c.nextIdx = crossIdx + pick.dir;
    c.laneCoord = laneFor(c.axis, c.dir, here);
    c.blocked = 0;
  }
}

export function spawnPeds(rng: Rng, count: number, startId: number): Ped[] {
  const peds: Ped[] = [];
  for (let n = 0; n < count; n++) {
    const bi = rng.int(0, BLOCKS - 1), bk = rng.int(0, BLOCKS - 1);
    const p: Ped = { id: startId + n, x: 0, z: 0, heading: 0, bi, bk, u: rng.next() * 8 * SIDEWALK_R, dir: rng.next() < 0.5 ? 1 : -1, speed: 1.1 + rng.next() * 1.1, hue: rng.int(0, 5) };
    placePed(p);
    peds.push(p);
  }
  return peds;
}

/** Position on the square loop (half-size SIDEWALK_R) for distance u. */
export function placePed(p: Ped): void {
  const side = 2 * SIDEWALK_R, per = side * 4;
  const u = ((p.u % per) + per) % per;
  const e = Math.floor(u / side), t = u - e * side - SIDEWALK_R;
  const cx = blockCenter(p.bi), cz = blockCenter(p.bk), r = SIDEWALK_R;
  // Walking order: south edge east, east edge north, north edge west, west edge south (clockwise seen from above).
  const pts: [number, number, number][] = [[t, -r, Math.PI / 2], [r, t, 0], [-t, r, -Math.PI / 2], [-r, -t, Math.PI]];
  const [dx, dz, h] = pts[e]!;
  p.x = cx + dx; p.z = cz + dz;
  p.heading = p.dir === 1 ? h : h + Math.PI;
}

/** Nearby survivors hear violence, choose the safer direction on their sidewalk, and flee.
 * No random draws, teleporting, crime-heat changes or movement of fallen actors. */
export function frightenPeds(peds: Ped[], dead: Record<number,number>, origin: {x:number;z:number}, radius: number, seconds: number): void {
  if(!Number.isFinite(origin.x+origin.z+radius+seconds)||radius<=0||seconds<=0)return;
  for(const p of peds){
    if(dead[p.id]!==undefined||Math.hypot(p.x-origin.x,p.z-origin.z)>radius)continue;
    p.panic=Math.max(p.panic??0,Math.min(12,seconds));
    const toward=(p.x-origin.x)*Math.sin(p.heading)+(p.z-origin.z)*Math.cos(p.heading);
    if(toward<0&&(p.dir===1||p.dir===-1)){p.dir=p.dir===1?-1:1;p.heading+=Math.PI;}
  }
}

export const FLEE_SPEED=4.6;
export function stepPeds(peds: Ped[], dt: number, rng: Rng, threats: Obstacle[], blocked?: (point:{x:number;z:number})=>boolean): void {
  if(!Number.isFinite(dt)||dt<=0)return;
  for (const p of peds) {
    const frightened=Math.min(Math.max(0,p.panic??0),dt);
    p.panic=Math.max(0,(p.panic??0)-dt);
    let sp = p.speed;
    for (const t of threats) if (Math.hypot(t.x - p.x, t.z - p.z) < t.r) { sp = 0; break; } // wait for cars to pass
    // Preserve the old RNG draw schedule; reactions do not consume traffic/police randomness.
    const turn=sp>0&&rng.next()<dt*.01;
    const distance=sp>0?frightened*FLEE_SPEED+(dt-frightened)*sp:0;
    let next={...p,u:p.u+p.dir*distance};placePed(next);
    const moving=sp>0?(frightened>0?distance/dt:sp):0;
    p.moving=moving;
    if(distance>0&&blocked?.(next)){
      // Try the other sidewalk direction; wait if both routes are obstructed.
      next={...p,u:p.u-p.dir*distance};placePed(next);
      if(blocked(next))p.moving=0;else p.dir=p.dir===1?-1:1;
    }
    if(p.moving>0)p.u=next.u;
    // Occasionally turn around (people change their minds).
    if (!frightened&&turn) p.dir = (p.dir === 1 ? -1 : 1);
    placePed(p);
  }
}

export const BLOCK_HALF = BLOCK / 2;
