/**
 * Hue Hush rules: pure state + step(). No Babylon, no DOM.
 * A gecko crawls along a row of floor bands whose hues drift. Lantern beams are announced, then flash;
 * a gecko inside the beam whose hue does not match the floor beneath it is spotted and loses a heart.
 * Colours are hues on a circle in [0, 1).
 */
import { Rng } from '@shared/rng';

export type Phase = 'ready' | 'playing' | 'over';

export const BANDS = 9;
export const BAND_W = 1;
export const HALF_W = (BANDS * BAND_W) / 2; // 4.5
export const MOVE_SPEED = 4.2;
export const HUE_SPEED = 0.45;
export const BEAM_W = 1.9;
export const FLASH_TIME = 0.4;
export const CRUMB_R = 0.5;
export const START_HEARTS = 3;
export const MAX_CRUMBS = 3;
export const CRUMB_LIFE = 7;

export interface Beam { x: number; vx: number; age: number; warn: number; flashed: boolean }
export interface Crumb { x: number; life: number }
export type GameEvent =
  | { type: 'crumb'; x: number; points: number; combo: number }
  | { type: 'spotted'; x: number }
  | { type: 'safe'; x: number; perfect: boolean; points: number }
  | { type: 'flash'; x: number }
  | { type: 'over' };

export interface State {
  phase: Phase;
  rng: Rng;
  time: number;
  x: number;
  hue: number;
  hearts: number;
  score: number;
  combo: number;
  bestCombo: number;
  invuln: number;
  bandHue: number[];
  bandDrift: number[];
  beams: Beam[];
  crumbs: Crumb[];
  beamTimer: number;
  crumbTimer: number;
  events: GameEvent[];
}

export const wrap = (h: number) => ((h % 1) + 1) % 1;
/** Shortest distance between two hues on the circle: 0..0.5. */
export const hueDiff = (a: number, b: number) => {
  const d = Math.abs(wrap(a) - wrap(b));
  return Math.min(d, 1 - d);
};

export const tolerance = (time: number) => Math.max(0.05, 0.085 - 0.0003 * time);
export const beamInterval = (time: number) => Math.max(1.7, 4.2 - 0.03 * time);
export const warnTime = (time: number) => Math.max(0.8, 1.6 - 0.008 * time);
export const beamCount = (time: number) => (time > 110 ? 3 : time > 50 ? 2 : 1);
export const driftScale = (time: number) => 1 + Math.min(1.5, time / 80);

export function createState(seed = 1): State {
  const rng = new Rng(seed);
  const bandHue: number[] = [];
  const bandDrift: number[] = [];
  const base = rng.next();
  for (let i = 0; i < BANDS; i++) {
    // Spread hues around the circle with jitter so neighbouring bands usually differ.
    bandHue.push(wrap(base + (i * 0.37) + (rng.next() - 0.5) * 0.12));
    bandDrift.push((rng.next() < 0.5 ? -1 : 1) * (0.006 + rng.next() * 0.02));
  }
  const s: State = {
    phase: 'ready', rng, time: 0, x: 0, hue: 0, hearts: START_HEARTS, score: 0, combo: 1, bestCombo: 1, invuln: 0,
    bandHue, bandDrift, beams: [], crumbs: [], beamTimer: 3.2, crumbTimer: 0.4, events: [],
  };
  s.hue = bandHue[bandAt(0)]!; // start camouflaged
  return s;
}

export const bandAt = (x: number) => Math.max(0, Math.min(BANDS - 1, Math.floor((x + HALF_W) / BAND_W)));
export const floorHue = (s: State, x = s.x) => s.bandHue[bandAt(x)]!;
export const matchDiff = (s: State) => hueDiff(s.hue, floorHue(s));
export const isCamouflaged = (s: State) => matchDiff(s) <= tolerance(s.time);

export function start(s: State): void {
  if (s.phase === 'ready') s.phase = 'playing';
}

export interface Controls { move: number; hue: number } // each -1..1

function spawnCrumb(s: State): void {
  // Prefer a place away from other crumbs and from the gecko so you have to travel.
  for (let tries = 0; tries < 8; tries++) {
    const x = (s.rng.next() * 2 - 1) * (HALF_W - 0.6);
    if (Math.abs(x - s.x) < 1.5) continue;
    if (s.crumbs.some((c) => Math.abs(c.x - x) < 1.2)) continue;
    s.crumbs.push({ x, life: CRUMB_LIFE });
    return;
  }
}

function spawnBeam(s: State): void {
  const near = s.rng.next() < 0.65;
  const x = near ? s.x + (s.rng.next() * 2 - 1) * 2.2 : (s.rng.next() * 2 - 1) * (HALF_W - 0.5);
  const cx = Math.max(-HALF_W + BEAM_W / 2, Math.min(HALF_W - BEAM_W / 2, x));
  const vx = (s.rng.next() * 2 - 1) * Math.min(1.4, 0.3 + s.time / 90);
  s.beams.push({ x: cx, vx, age: 0, warn: warnTime(s.time), flashed: false });
}

/** Test/debug helper: announce a beam right now at x. */
export function addBeam(s: State, x: number, warn = 0.6): void {
  s.beams.push({ x, vx: 0, age: 0, warn, flashed: false });
}

function resolveFlash(s: State, b: Beam): void {
  s.events.push({ type: 'flash', x: b.x });
  if (Math.abs(s.x - b.x) > BEAM_W / 2) return; // dodged
  const tol = tolerance(s.time);
  const d = matchDiff(s);
  if (d <= tol) {
    const perfect = d <= tol / 2;
    const points = perfect ? 25 : 10;
    s.score += points;
    s.events.push({ type: 'safe', x: s.x, perfect, points });
  } else if (s.invuln <= 0) {
    s.hearts--;
    s.combo = 1;
    s.invuln = 1.2;
    s.events.push({ type: 'spotted', x: s.x });
    if (s.hearts <= 0) {
      s.phase = 'over';
      s.events.push({ type: 'over' });
    }
  }
}

export function step(s: State, dt: number, c: Controls): void {
  if (s.phase !== 'playing') return;
  dt = Math.min(dt, 0.05);
  s.time += dt;
  s.invuln = Math.max(0, s.invuln - dt);

  s.x = Math.max(-HALF_W + 0.3, Math.min(HALF_W - 0.3, s.x + c.move * MOVE_SPEED * dt));
  s.hue = wrap(s.hue + c.hue * HUE_SPEED * dt);
  const drift = driftScale(s.time);
  for (let i = 0; i < BANDS; i++) s.bandHue[i] = wrap(s.bandHue[i]! + s.bandDrift[i]! * drift * dt);

  // crumbs
  s.crumbTimer -= dt;
  if (s.crumbs.length < MAX_CRUMBS && s.crumbTimer <= 0) {
    spawnCrumb(s);
    s.crumbTimer = 0.9;
  }
  for (const cr of s.crumbs) cr.life -= dt;
  s.crumbs = s.crumbs.filter((cr) => cr.life > 0);
  for (let i = s.crumbs.length - 1; i >= 0; i--) {
    const cr = s.crumbs[i]!;
    if (Math.abs(cr.x - s.x) <= CRUMB_R) {
      const camo = isCamouflaged(s);
      s.combo = camo ? Math.min(9, s.combo + 1) : 1;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      const points = 10 * s.combo;
      s.score += points;
      s.events.push({ type: 'crumb', x: cr.x, points, combo: s.combo });
      s.crumbs.splice(i, 1);
    }
  }

  // beams
  s.beamTimer -= dt;
  if (s.beamTimer <= 0 && s.beams.length < beamCount(s.time)) {
    spawnBeam(s);
    s.beamTimer = beamInterval(s.time);
  }
  for (const b of s.beams) {
    b.age += dt;
    if (b.age < b.warn) {
      b.x += b.vx * dt;
      b.x = Math.max(-HALF_W + BEAM_W / 2, Math.min(HALF_W - BEAM_W / 2, b.x));
    } else if (!b.flashed) {
      b.flashed = true;
      resolveFlash(s, b);
    }
  }
  s.beams = s.beams.filter((b) => b.age < b.warn + FLASH_TIME);
}
