/** Pure rules for Long Exposure: no Babylon, no DOM. Angles are in degrees. */
import { Rng } from '@shared/rng';

export type Phase = 'ready' | 'playing' | 'over';

export const YAW_MIN = -75;
export const YAW_MAX = 75;
export const PITCH_MIN = 2;
export const PITCH_MAX = 72;
export const FRAME_W = 15; // viewfinder half-width
export const FRAME_H = 10; // viewfinder half-height
export const START_PLATES = 8;
export const NIGHT_LEN = 150; // seconds until dawn
export const MAX_EXPOSURE = 7;
export const KEEPER_SCORE = 600;
export const AIM_SPEED = 42; // deg/s with the keyboard
export const SMEAR_RATE = 14; // deg/s of camera motion that smears a catch
export const SMEAR_FACTOR = 0.4;
export const FLARE_WARN = 1.6;
export const FLARE_ON = 1.1;

export interface Meteor {
  id: number;
  yaw: number; pitch: number; // head
  vy: number; vp: number; // deg/s
  age: number; life: number;
  bright: number; // 1 faint, 2 bright, 4 fireball
  caught: boolean;
}
export type Flare = { stage: 'warn' | 'on'; t: number; dir: 1 | -1 } | null;

export type Ev =
  | { type: 'meteor'; fire: boolean }
  | { type: 'catch'; points: number; smeared: boolean }
  | { type: 'open' }
  | { type: 'plate'; score: number; n: number; bonus: boolean }
  | { type: 'blank' }
  | { type: 'ruined' }
  | { type: 'warn' }
  | { type: 'over'; reason: 'dawn' | 'film' };

export interface State {
  phase: Phase;
  rng: Rng;
  time: number;
  yaw: number; pitch: number;
  meteors: Meteor[];
  nextId: number;
  nextMeteor: number;
  nextFlare: number;
  flare: Flare;
  plates: number;
  shots: number;
  open: boolean;
  /** After a plate closes the shutter must be released before it can open again. */
  latched: boolean;
  exposure: number;
  plateCatches: number;
  platePoints: number;
  score: number;
  best: number; // best single plate
  total: number; // meteors caught overall
  events: Ev[];
}

export const createState = (seed: number): State => ({
  phase: 'ready', rng: new Rng(seed), time: 0, yaw: 0, pitch: 16, meteors: [], nextId: 1, nextMeteor: 1.2,
  nextFlare: 16, flare: null, plates: START_PLATES, shots: 0, open: false, latched: false, exposure: 0, plateCatches: 0, platePoints: 0,
  score: 0, best: 0, total: 0, events: [],
});

/** 0..1 progress towards the peak of the shower. */
export const peak = (s: State): number => Math.min(1, s.time / NIGHT_LEN);
export const meteorRate = (s: State): number => 0.8 + 1.8 * peak(s); // per second
export const flareGap = (s: State): number => 16 - 8 * peak(s);
export const multiplier = (n: number): number => 1 + 0.5 * Math.max(0, n - 1);
export const inFrame = (s: State, m: { yaw: number; pitch: number }): boolean =>
  Math.abs(m.yaw - s.yaw) <= FRAME_W && Math.abs(m.pitch - s.pitch) <= FRAME_H;
export const flareLit = (s: State): boolean => s.flare?.stage === 'on';

const RADIANT = { yaw: -25, pitch: 62 };

function spawnMeteor(s: State): void {
  const r = s.rng;
  const fire = r.next() < 0.05 + 0.07 * peak(s);
  // half of the meteors appear near where the camera points, so the frame is rarely empty.
  const near = r.next() < 0.55;
  let yaw = near ? s.yaw + (r.next() * 2 - 1) * 32 : YAW_MIN + r.next() * (YAW_MAX - YAW_MIN);
  let pitch = near ? s.pitch + (r.next() * 2 - 1) * 22 : PITCH_MIN + r.next() * (PITCH_MAX - PITCH_MIN);
  yaw = Math.max(YAW_MIN, Math.min(YAW_MAX, yaw));
  pitch = Math.max(PITCH_MIN + 4, Math.min(PITCH_MAX, pitch));
  // fly away from the radiant
  let dx = yaw - RADIANT.yaw + (r.next() - 0.5) * 20;
  let dy = pitch - RADIANT.pitch + (r.next() - 0.5) * 20;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  const speed = fire ? 20 + r.next() * 10 : 38 + r.next() * 40;
  const life = fire ? 1.5 + r.next() * 0.6 : 0.5 + r.next() * 0.6;
  const bright = fire ? 4 : r.next() < 0.3 ? 2 : 1;
  s.meteors.push({ id: s.nextId++, yaw, pitch, vy: dx * speed, vp: dy * speed, age: 0, life, bright, caught: false });
  s.events.push({ type: 'meteor', fire });
}

/** Spawn a meteor passing straight through the frame (tests / debugging). */
export function spawnThroughFrame(s: State, bright = 1): void {
  s.meteors.push({ id: s.nextId++, yaw: s.yaw - 8, pitch: s.pitch, vy: 16, vp: 0, age: 0, life: 1.2, bright, caught: false });
}

function closePlate(s: State, ruined: boolean): void {
  s.open = false;
  s.latched = true;
  s.shots++;
  s.plates--;
  const n = s.plateCatches;
  if (ruined) {
    s.events.push({ type: 'ruined' });
  } else if (n === 0) {
    s.events.push({ type: 'blank' });
  } else {
    const score = Math.round(s.platePoints * multiplier(n));
    s.score += score;
    s.best = Math.max(s.best, score);
    const bonus = score >= KEEPER_SCORE;
    if (bonus) s.plates++;
    s.events.push({ type: 'plate', score, n, bonus });
  }
  s.exposure = 0; s.plateCatches = 0; s.platePoints = 0;
  if (s.plates <= 0) { s.phase = 'over'; s.events.push({ type: 'over', reason: 'film' }); }
}

export interface Aim { dyaw: number; dpitch: number } // deg/s

export function step(s: State, dt: number, aim: Aim, shutter: boolean): void {
  if (s.phase !== 'playing') return;
  dt = Math.min(dt, 0.05);
  s.time += dt;

  const oy = s.yaw, op = s.pitch;
  s.yaw = Math.max(YAW_MIN, Math.min(YAW_MAX, s.yaw + aim.dyaw * dt));
  s.pitch = Math.max(PITCH_MIN, Math.min(PITCH_MAX, s.pitch + aim.dpitch * dt));
  const rate = Math.hypot(s.yaw - oy, s.pitch - op) / Math.max(dt, 1e-6);
  const smeared = rate > SMEAR_RATE;

  // flares
  if (s.flare) {
    s.flare.t += dt;
    if (s.flare.stage === 'warn' && s.flare.t >= FLARE_WARN) { s.flare.stage = 'on'; s.flare.t = 0; }
    else if (s.flare.stage === 'on' && s.flare.t >= FLARE_ON) s.flare = null;
  } else {
    s.nextFlare -= dt;
    if (s.nextFlare <= 0) {
      s.flare = { stage: 'warn', t: 0, dir: s.rng.next() < 0.5 ? 1 : -1 };
      s.nextFlare = flareGap(s) + s.rng.next() * 4;
      s.events.push({ type: 'warn' });
    }
  }

  // meteors
  s.nextMeteor -= dt;
  while (s.nextMeteor <= 0) {
    spawnMeteor(s);
    s.nextMeteor += (0.5 + s.rng.next()) / meteorRate(s);
  }
  for (const m of s.meteors) {
    m.age += dt;
    m.yaw += m.vy * dt;
    m.pitch += m.vp * dt;
    if (s.open && !m.caught && inFrame(s, m)) {
      m.caught = true;
      const points = Math.round(100 * m.bright * (smeared ? SMEAR_FACTOR : 1));
      s.plateCatches++; s.total++; s.platePoints += points;
      s.events.push({ type: 'catch', points, smeared });
    }
  }
  s.meteors = s.meteors.filter((m) => m.age < m.life);

  // shutter
  if (!shutter) s.latched = false;
  if (shutter && !s.open && !s.latched) {
    s.open = true;
    s.events.push({ type: 'open' });
  }
  if (s.open) {
    s.exposure += dt;
    if (flareLit(s)) closePlate(s, true);
    else if (!shutter || s.exposure >= MAX_EXPOSURE) closePlate(s, false);
  }

  if (s.phase === 'playing' && s.time >= NIGHT_LEN) {
    if (s.open) closePlate(s, false);
    if (s.phase === 'playing') { s.phase = 'over'; s.events.push({ type: 'over', reason: 'dawn' }); }
  }
}
