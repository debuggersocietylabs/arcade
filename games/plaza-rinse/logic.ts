/**
 * Plaza Rinse rules: pure state, no Babylon, no DOM.
 * A pressure-washer keeps a snowy plaza clean until the evening lamp-lighting while commuters tramp slush across it.
 */
import { Rng } from '@shared/rng';

export type Phase = 'ready' | 'playing' | 'over';

export const HALF_W = 12; // plaza spans x in [-12, 12]
export const HALF_D = 8; // and z in [-8, 8]
export const CELL = 0.25;
export const GW = (HALF_W * 2) / CELL; // 96
export const GH = (HALF_D * 2) / CELL; // 64
export const DURATION = 100; // seconds until the lamps are lit
export const BRUSH = 1.15; // spray radius, metres
export const TANK_MAX = 100;
export const DRAIN = 14; // water per second while spraying
export const REGEN = 20; // water per second while resting
export const DRY_RESUME = 30; // after running dry, wait for this much water
export const GRIME_CLEAN = 0.22; // a cell below this counts as clean
export const FAIL_CLEAN = 0.5; // below this share of clean cells the "mess" timer runs
export const MESS_LIMIT = 6; // seconds of mess before the plaza is declared ruined
export const MAX_COMPLAINTS = 3;
export const SPLASH_RADIUS = 0.8;

export interface Walker {
  id: number;
  x: number;
  z: number;
  tx: number;
  tz: number;
  speed: number;
  muddy: boolean;
  phase: number;
  dist: number; // metres since the last footprint
  soaked: boolean;
}

export type GameEvent =
  | { type: 'start' }
  | { type: 'complaint'; n: number }
  | { type: 'dry' }
  | { type: 'wet' }
  | { type: 'print'; x: number; z: number }
  | { type: 'mess' }
  | { type: 'over'; reason: 'win' | 'mess' | 'complaints' };

export interface State {
  phase: Phase;
  seed: number;
  rng: Rng;
  time: number;
  grid: Float32Array;
  aimX: number;
  aimZ: number;
  spraying: boolean;
  nozzleOn: boolean; // actually delivering water this frame
  water: number;
  dry: boolean;
  walkers: Walker[];
  nextWalker: number;
  nextSlush: number;
  nextId: number;
  complaints: number;
  clean: number; // share of clean cells, 0..1
  mess: number; // seconds spent below FAIL_CLEAN (decays when ok)
  score: number;
  washed: number; // total grime removed (cell units)
  reason: 'win' | 'mess' | 'complaints' | null;
  events: GameEvent[];
}

export const createState = (seed = 1): State => {
  const s: State = {
    phase: 'ready', seed, rng: new Rng(seed), time: 0, grid: new Float32Array(GW * GH),
    aimX: 0, aimZ: 0, spraying: false, nozzleOn: false, water: TANK_MAX, dry: false,
    walkers: [], nextWalker: 1.2, nextSlush: 1, nextId: 1, complaints: 0, clean: 1, mess: 0,
    score: 0, washed: 0, reason: null, events: [],
  };
  const blobs = 22;
  for (let i = 0; i < blobs; i++) {
    addGrime(s, (s.rng.next() * 2 - 1) * (HALF_W - 1), (s.rng.next() * 2 - 1) * (HALF_D - 1), 0.5 + s.rng.next() * 0.7, 0.55 + s.rng.next() * 0.45);
  }
  s.clean = cleanShare(s);
  return s;
};

const inPlaza = (x: number, z: number) => Math.abs(x) <= HALF_W && Math.abs(z) <= HALF_D;
export const cellX = (x: number) => Math.floor((x + HALF_W) / CELL);
export const cellZ = (z: number) => Math.floor((z + HALF_D) / CELL);

/** Add a soft blob of grime. */
export function addGrime(s: State, x: number, z: number, radius: number, amount: number): void {
  const r = Math.ceil(radius / CELL);
  const cx = cellX(x), cz = cellZ(z);
  for (let j = cz - r; j <= cz + r; j++) {
    if (j < 0 || j >= GH) continue;
    for (let i = cx - r; i <= cx + r; i++) {
      if (i < 0 || i >= GW) continue;
      const d = Math.hypot((i + 0.5) * CELL - HALF_W - x, (j + 0.5) * CELL - HALF_D - z) / radius;
      if (d >= 1) continue;
      const k = j * GW + i;
      s.grid[k] = Math.min(1, s.grid[k]! + amount * (1 - d * d));
    }
  }
}

/** Remove grime around a point. Returns how much was removed (in cell units). */
export function washAt(s: State, x: number, z: number, radius: number, power: number): number {
  const r = Math.ceil(radius / CELL);
  const cx = cellX(x), cz = cellZ(z);
  let removed = 0;
  for (let j = cz - r; j <= cz + r; j++) {
    if (j < 0 || j >= GH) continue;
    for (let i = cx - r; i <= cx + r; i++) {
      if (i < 0 || i >= GW) continue;
      const d = Math.hypot((i + 0.5) * CELL - HALF_W - x, (j + 0.5) * CELL - HALF_D - z) / radius;
      if (d >= 1) continue;
      const k = j * GW + i;
      const g = s.grid[k]!;
      if (g <= 0) continue;
      const take = Math.min(g, power * (1 - d * d * 0.6));
      s.grid[k] = g - take;
      removed += take;
    }
  }
  return removed;
}

export function cleanShare(s: State): number {
  let c = 0;
  for (let k = 0; k < s.grid.length; k++) if (s.grid[k]! < GRIME_CLEAN) c++;
  return c / s.grid.length;
}

/** 0 at the start, 1 when the lamps come on. */
export const progress = (s: State) => Math.min(1, s.time / DURATION);

/** Walkers on screen at once and the gap between arrivals, as the evening rush builds. */
export const maxWalkers = (p: number) => 3 + Math.floor(p * 5);
export const spawnGap = (p: number) => 3.4 - 2.2 * p;

function spawnWalker(s: State): void {
  const rng = s.rng;
  const edge = rng.int(0, 3); // 0 west, 1 east, 2 south, 3 north
  const m = 2.5;
  const lat = (a: number) => (rng.next() * 2 - 1) * a;
  let x = 0, z = 0, tx = 0, tz = 0;
  if (edge === 0 || edge === 1) {
    const sgn = edge === 0 ? -1 : 1;
    x = sgn * (HALF_W + m); tx = -sgn * (HALF_W + m);
    z = lat(HALF_D - 1); tz = lat(HALF_D - 1);
  } else {
    const sgn = edge === 2 ? -1 : 1;
    z = sgn * (HALF_D + m); tz = -sgn * (HALF_D + m);
    x = lat(HALF_W - 2); tx = lat(HALF_W - 2);
  }
  const p = progress(s);
  s.walkers.push({
    id: s.nextId++, x, z, tx, tz, speed: 1.5 + rng.next() * 0.7, muddy: rng.next() < 0.2 + 0.3 * p,
    phase: rng.next() * 6.28, dist: 0, soaked: false,
  });
}

/** Advance the game. `aim` is the nozzle target in plaza metres; `spray` whether the trigger is held. */
export function step(s: State, dt: number, aim: { x: number; z: number }, spray: boolean): void {
  if (s.phase !== 'playing') return;
  dt = Math.min(dt, 0.05);
  s.time += dt;
  s.aimX = Math.max(-HALF_W, Math.min(HALF_W, aim.x));
  s.aimZ = Math.max(-HALF_D, Math.min(HALF_D, aim.z));
  s.spraying = spray;
  const p = progress(s);

  // water tank
  const wasDry = s.dry;
  s.nozzleOn = spray && !s.dry && s.water > 0;
  if (s.nozzleOn) {
    s.water = Math.max(0, s.water - DRAIN * dt);
    if (s.water <= 0) s.dry = true;
  } else {
    s.water = Math.min(TANK_MAX, s.water + REGEN * dt * (spray ? 0.35 : 1));
    if (s.dry && s.water >= DRY_RESUME) s.dry = false;
  }
  if (s.dry && !wasDry) s.events.push({ type: 'dry' });
  if (!s.dry && wasDry) s.events.push({ type: 'wet' });

  // washing
  if (s.nozzleOn) {
    const removed = washAt(s, s.aimX, s.aimZ, BRUSH, 4 * dt);
    s.washed += removed;
    s.score += removed * 0.6;
  }

  // walkers
  s.nextWalker -= dt;
  if (s.nextWalker <= 0 && s.walkers.length < maxWalkers(p)) {
    spawnWalker(s);
    s.nextWalker = spawnGap(p) * (0.7 + s.rng.next() * 0.6);
  } else if (s.nextWalker <= 0) s.nextWalker = 0.5;
  for (const w of s.walkers) {
    const dx = w.tx - w.x, dz = w.tz - w.z;
    const d = Math.hypot(dx, dz);
    const v = w.speed * dt;
    w.x += (dx / d) * Math.min(v, d);
    w.z += (dz / d) * Math.min(v, d);
    w.dist += Math.min(v, d);
    if (w.dist >= 0.8 && inPlaza(w.x, w.z)) {
      w.dist = 0;
      addGrime(s, w.x, w.z, w.muddy ? 0.62 : 0.42, w.muddy ? 0.95 : 0.7);
      s.events.push({ type: 'print', x: w.x, z: w.z });
    }
    if (s.nozzleOn && !w.soaked && Math.hypot(w.x - s.aimX, w.z - s.aimZ) < SPLASH_RADIUS) {
      w.soaked = true;
      s.complaints++;
      s.score = Math.max(0, s.score - 15);
      s.events.push({ type: 'complaint', n: s.complaints });
    }
  }
  s.walkers = s.walkers.filter((w) => Math.hypot(w.tx - w.x, w.tz - w.z) > 0.05);

  // slush: wet snow drops from the roofs at random spots
  s.nextSlush -= dt;
  if (s.nextSlush <= 0) {
    addGrime(s, (s.rng.next() * 2 - 1) * (HALF_W - 0.5), (s.rng.next() * 2 - 1) * (HALF_D - 0.5), 0.6 + s.rng.next() * 0.5, 0.8);
    s.nextSlush = 1.8 - 1.0 * p;
  }

  // cleanliness, score, fail checks
  s.clean = cleanShare(s);
  s.score += dt * 12 * Math.max(0, (s.clean - 0.5) * 2);
  const wasMess = s.mess > 0.01 && s.clean < FAIL_CLEAN;
  if (s.clean < FAIL_CLEAN) {
    s.mess += dt;
    if (!wasMess) s.events.push({ type: 'mess' });
  } else s.mess = Math.max(0, s.mess - dt * 1.5);

  const end = (reason: 'win' | 'mess' | 'complaints') => {
    s.phase = 'over';
    s.reason = reason;
    if (reason === 'win') s.score += 150 + Math.round(s.clean * 150);
    s.events.push({ type: 'over', reason });
  };
  if (s.mess >= MESS_LIMIT) end('mess');
  else if (s.complaints >= MAX_COMPLAINTS) end('complaints');
  else if (s.time >= DURATION) end('win');
}

export function start(s: State): void {
  if (s.phase === 'playing') return;
  const fresh = createState(s.seed === 0 ? 1 : (s.seed + (s.phase === 'over' ? 1 : 0)));
  Object.assign(s, fresh);
  s.phase = 'playing';
  s.events.push({ type: 'start' });
}
