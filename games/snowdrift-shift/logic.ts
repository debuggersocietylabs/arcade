/**
 * Snowdrift Shift rules: pure logic, no Babylon, no DOM.
 * A plough pushes drifts around a snowy road. Drifts that touch merge into heavier ones; a drift pushed past the
 * road's edge is cleared for points. If the snow left on the road exceeds LIMIT the town is snowed in.
 */
import { Rng } from '@shared/rng';

export type Phase = 'ready' | 'playing' | 'over';

export interface Pile { id: number; x: number; z: number; mass: number }

export interface State {
  phase: Phase;
  time: number;
  score: number;
  cleared: number;       // total snow mass shoved off the road
  biggest: number;       // biggest single drift cleared
  px: number; pz: number; // plough position
  heading: number;       // radians; 0 = +z, positive turns towards +x
  speed: number;         // signed speed along the heading
  pushed: number;        // snow mass currently being pushed (slows the plough)
  piles: Pile[];
  nextId: number;
  spawnTimer: number;
  gustTimer: number;
  rng: Rng;
  events: GameEvent[];   // drained by the renderer each frame (sounds, particles)
}

export type GameEvent =
  | { type: 'clear'; x: number; z: number; mass: number; points: number }
  | { type: 'merge'; x: number; z: number; mass: number }
  | { type: 'spawn'; x: number; z: number }
  | { type: 'gust' }
  | { type: 'over' };

export const HX = 13;          // half width of the road area (x)
export const HZ = 8;           // half depth (z)
export const LIMIT = 60;       // snow mass on the road that snows the town in
export const MAX_SPEED = 7.5;
export const BLADE = [-1.1, 0, 1.1]; // sideways offsets of the blade circles
export const BLADE_FWD = 1.35;
export const BLADE_R = 0.75;
export const BODY_R = 0.9;

export const radiusOf = (mass: number) => 0.38 + 0.3 * Math.sqrt(mass);
export const pointsFor = (mass: number) => Math.round(mass * 10 * (1 + 0.25 * Math.floor(mass / 3)));
export const snowOnRoad = (s: State) => s.piles.reduce((a, p) => a + p.mass, 0);
export const snowfallRate = (t: number) => Math.min(2.6, 0.55 + t * 0.011);

export function createState(seed = 1): State {
  return {
    phase: 'ready', time: 0, score: 0, cleared: 0, biggest: 0,
    px: 0, pz: -3, heading: 0, speed: 0, pushed: 0,
    piles: [], nextId: 1, spawnTimer: 0.5, gustTimer: 22, rng: new Rng(seed), events: [],
  };
}

export interface Drive { throttle: number; steer: number } // each -1..1, steer > 0 turns towards +x

/** Convert a touch/aim target on the ground into a drive command. */
export function driveToward(s: State, tx: number, tz: number): Drive {
  const dx = tx - s.px, dz = tz - s.pz;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.6) return { throttle: 0, steer: 0 };
  let diff = Math.atan2(dx, dz) - s.heading;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2));
  const throttle = Math.abs(diff) > 1.9 ? 0.2 : 1;
  return { throttle, steer };
}

function spawn(s: State) {
  for (let tries = 0; tries < 12; tries++) {
    const x = (s.rng.next() * 2 - 1) * (HX - 1.2);
    const z = (s.rng.next() * 2 - 1) * (HZ - 1.0);
    if (Math.hypot(x - s.px, z - s.pz) < 3) continue;
    s.piles.push({ id: s.nextId++, x, z, mass: 1 });
    s.events.push({ type: 'spawn', x, z });
    return;
  }
}

function mergePiles(s: State) {
  for (let i = 0; i < s.piles.length; i++) {
    for (let j = i + 1; j < s.piles.length; j++) {
      const a = s.piles[i]!, b = s.piles[j]!;
      if (Math.hypot(a.x - b.x, a.z - b.z) < (radiusOf(a.mass) + radiusOf(b.mass)) * 0.85) {
        const m = a.mass + b.mass;
        a.x = (a.x * a.mass + b.x * b.mass) / m;
        a.z = (a.z * a.mass + b.z * b.mass) / m;
        a.mass = m;
        s.piles.splice(j, 1);
        s.events.push({ type: 'merge', x: a.x, z: a.z, mass: m });
        j = i; // restart scan for this pile: its radius changed
      }
    }
  }
}

/** Plough colliders (world circles). */
export function colliders(s: State): { x: number; z: number; r: number }[] {
  const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
  const rx = fz, rz = -fx;
  const out = [{ x: s.px, z: s.pz, r: BODY_R }];
  for (const o of BLADE) out.push({ x: s.px + fx * BLADE_FWD + rx * o, z: s.pz + fz * BLADE_FWD + rz * o, r: BLADE_R });
  return out;
}

export function step(s: State, dt: number, drive: Drive): void {
  if (s.phase !== 'playing') return;
  dt = Math.min(dt, 0.05);
  s.time += dt;

  // plough: heavier loads mean slower driving
  const cap = MAX_SPEED / (1 + 0.16 * s.pushed);
  const target = drive.throttle >= 0 ? drive.throttle * cap : drive.throttle * cap * 0.6;
  const accel = 16;
  if (s.speed < target) s.speed = Math.min(target, s.speed + accel * dt);
  else s.speed = Math.max(target, s.speed - accel * dt);
  if (Math.abs(s.speed) > cap) s.speed = Math.sign(s.speed) * cap;
  const turn = 2.5 * (0.45 + 0.55 * Math.min(1, Math.abs(s.speed) / 3));
  s.heading += drive.steer * turn * dt * (s.speed < -0.2 ? -1 : 1);
  s.px = Math.max(-HX + 0.4, Math.min(HX - 0.4, s.px + Math.sin(s.heading) * s.speed * dt));
  s.pz = Math.max(-HZ + 0.4, Math.min(HZ - 0.4, s.pz + Math.cos(s.heading) * s.speed * dt));

  // push piles out of the plough colliders
  let pushed = 0;
  const cols = colliders(s);
  for (const p of s.piles) {
    const pr = radiusOf(p.mass);
    let touched = false;
    for (const c of cols) {
      const dx = p.x - c.x, dz = p.z - c.z;
      const d = Math.hypot(dx, dz) || 0.0001;
      const min = pr + c.r;
      if (d < min) {
        p.x += (dx / d) * (min - d);
        p.z += (dz / d) * (min - d);
        touched = true;
      }
    }
    if (touched) pushed += p.mass;
  }
  s.pushed += (pushed - s.pushed) * Math.min(1, dt * 10);

  mergePiles(s);

  // clear piles past the edge
  for (let i = s.piles.length - 1; i >= 0; i--) {
    const p = s.piles[i]!;
    if (Math.abs(p.x) > HX || Math.abs(p.z) > HZ) {
      const pts = pointsFor(p.mass);
      s.score += pts;
      s.cleared += p.mass;
      s.biggest = Math.max(s.biggest, p.mass);
      s.events.push({ type: 'clear', x: p.x, z: p.z, mass: p.mass, points: pts });
      s.piles.splice(i, 1);
    }
  }

  // snowfall
  s.spawnTimer -= dt;
  while (s.spawnTimer <= 0) {
    spawn(s);
    s.spawnTimer += 1 / snowfallRate(s.time);
  }
  s.gustTimer -= dt;
  if (s.gustTimer <= 0) {
    s.gustTimer = 22;
    for (let i = 0; i < 4; i++) spawn(s);
    s.events.push({ type: 'gust' });
  }
  mergePiles(s);

  if (snowOnRoad(s) >= LIMIT) {
    s.phase = 'over';
    s.events.push({ type: 'over' });
  }
}
