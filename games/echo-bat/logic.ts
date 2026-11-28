/**
 * Echo Bat: pure rules (no Babylon, no DOM).
 * World: +X is the flight direction (the bat's world x is `dist`), y is vertical, view height ~12.
 * The cave is a list of waypoints every SPACING units, interpolated with smoothstep.
 * Pings are anchored in world space: their rings stay where they were emitted.
 */
import { Rng } from '@shared/rng';

export type Phase = 'ready' | 'playing' | 'over';

export const HEIGHT = 12;
export const SPACING = 3.5;
export const BAT_RADIUS = 0.42;
export const MAX_VY = 11;
export const PING_SPEED = 15;
export const PING_MAX_R = 11;
export const PING_LIFE = 1.7; // seconds a wall stays lit after the ring passes it
export const PING_COST = 0.25;
export const ENERGY_REGEN = 0.07;
export const MOTH_ENERGY = 0.25;
export const MOTH_SCORE = 25;
export const START_LIVES = 3;
export const INVULN = 1.3;
export const GLOW_RADIUS = 2.4;

export interface Waypoint { x: number; c: number; g: number }
export interface Moth { x: number; y: number; taken: boolean }
export interface Ping { x: number; y: number; age: number }
export type GameEvent = 'ping' | 'moth' | 'hit' | 'over' | 'start';

export interface State {
  phase: Phase;
  rng: Rng;
  time: number;
  dist: number; // bat world x
  y: number;
  vy: number;
  speed: number;
  lives: number;
  energy: number;
  moths: number;
  score: number;
  invuln: number;
  overTime: number;
  waypoints: Waypoint[];
  mothList: Moth[];
  pings: Ping[];
  events: GameEvent[];
}

export function speedAt(dist: number): number {
  return Math.min(8, 4.5 + dist * 0.0075);
}
export function gapAt(dist: number): number {
  return Math.max(3.5, 6.6 - dist * 0.0045);
}
function maxStep(dist: number): number {
  return Math.min(2.0, 1.1 + dist * 0.0018);
}

export function createState(seed = 1): State {
  const s: State = {
    phase: 'ready', rng: new Rng(seed), time: 0, dist: 0, y: 0, vy: 0, speed: speedAt(0), lives: START_LIVES,
    energy: 1, moths: 0, score: 0, invuln: 0, overTime: 0,
    waypoints: [], mothList: [], pings: [], events: [],
  };
  for (let i = -2; i < 4; i++) s.waypoints.push({ x: i * SPACING, c: 0, g: 7 });
  ensureCave(s, 40);
  return s;
}

/** Generate waypoints (and moths) until the cave covers world x. */
export function ensureCave(s: State, x: number): void {
  for (;;) {
    const last = s.waypoints[s.waypoints.length - 1]!;
    if (last.x >= x) return;
    const nx = last.x + SPACING;
    const g = Math.max(3.5, gapAt(nx) + (s.rng.next() - 0.5) * 0.9);
    const lim = HEIGHT / 2 - g / 2 - 0.25;
    const step = maxStep(nx);
    const c = Math.max(-lim, Math.min(lim, last.c + (s.rng.next() * 2 - 1) * step));
    s.waypoints.push({ x: nx, c, g });
    if (nx > 14 && s.rng.next() < 0.55) {
      const off = (s.rng.next() * 2 - 1) * (g / 2 - 0.9);
      s.mothList.push({ x: nx + (s.rng.next() - 0.5) * 1.5, y: c + off, taken: false });
    }
  }
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Floor (lo) and ceiling (hi) heights at world x. */
export function caveAt(s: State, x: number): { lo: number; hi: number } {
  ensureCave(s, x + SPACING * 2);
  const first = s.waypoints[0]!;
  const idx = Math.max(0, Math.min(s.waypoints.length - 2, Math.floor((x - first.x) / SPACING)));
  const a = s.waypoints[idx]!;
  const b = s.waypoints[idx + 1]!;
  const t = smooth(Math.max(0, Math.min(1, (x - a.x) / SPACING)));
  const c = a.c + (b.c - a.c) * t;
  const g = a.g + (b.g - a.g) * t;
  return { lo: c - g / 2, hi: c + g / 2 };
}

/** 0..1 how brightly the point (x, y) is lit by pings and the bat's own faint glow. */
export function brightness(s: State, x: number, y: number): number {
  let b = 0;
  const d0 = Math.hypot(x - s.dist, y - s.y);
  if (d0 < GLOW_RADIUS) b = 0.55 * (1 - d0 / GLOW_RADIUS) ** 1.5;
  for (const p of s.pings) {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d > PING_MAX_R) continue;
    const since = p.age - d / PING_SPEED;
    if (since < 0 || since > PING_LIFE) continue;
    const v = (1 - since / PING_LIFE) ** 1.2 * (1 - 0.35 * (d / PING_MAX_R));
    if (v > b) b = v;
  }
  return Math.min(1, b);
}

export function start(s: State): void {
  if (s.phase !== 'ready') return;
  s.phase = 'playing';
  s.events.push('start');
}

export function ping(s: State): boolean {
  if (s.phase !== 'playing' || s.energy < PING_COST - 1e-9) return false;
  s.energy = Math.max(0, s.energy - PING_COST);
  s.pings.push({ x: s.dist, y: s.y, age: 0 });
  s.events.push('ping');
  return true;
}

export interface Control { targetY: number }

export function step(s: State, dt: number, ctrl: Control): void {
  if (s.phase === 'over') s.overTime += dt;
  if (s.phase !== 'playing') return;
  dt = Math.min(dt, 0.05);
  s.time += dt;
  s.speed = speedAt(s.dist);
  s.dist += s.speed * dt;
  s.energy = Math.min(1, s.energy + ENERGY_REGEN * dt);
  s.invuln = Math.max(0, s.invuln - dt);

  // steering: follow the target with a speed cap
  const lim = HEIGHT / 2 - 0.3;
  const target = Math.max(-lim, Math.min(lim, ctrl.targetY));
  s.vy = Math.max(-MAX_VY, Math.min(MAX_VY, (target - s.y) * 12));
  s.y += s.vy * dt;

  // pings age; drop dead ones
  for (const p of s.pings) p.age += dt;
  s.pings = s.pings.filter((p) => p.age < PING_MAX_R / PING_SPEED + PING_LIFE);

  // moths
  for (const m of s.mothList) {
    if (!m.taken && Math.hypot(m.x - s.dist, m.y - s.y) < 0.9) {
      m.taken = true;
      s.moths++;
      s.energy = Math.min(1, s.energy + MOTH_ENERGY);
      s.events.push('moth');
    }
  }
  s.mothList = s.mothList.filter((m) => !m.taken && m.x > s.dist - 8);
  s.waypoints = s.waypoints.filter((_w, i) => i >= s.waypoints.length - 1 || s.waypoints[i + 1]!.x > s.dist - 12);

  // walls
  let hit = false;
  for (const dx of [-0.3, 0, 0.3]) {
    const { lo, hi } = caveAt(s, s.dist + dx);
    if (s.y - BAT_RADIUS < lo || s.y + BAT_RADIUS > hi) hit = true;
  }
  if (hit && s.invuln <= 0) {
    s.lives--;
    s.invuln = INVULN;
    s.events.push('hit');
    const { lo, hi } = caveAt(s, s.dist);
    s.y = (lo + hi) / 2;
    s.vy = 0;
    if (s.lives <= 0) {
      s.phase = 'over';
      s.overTime = 0;
      s.events.push('over');
    }
  } else if (hit) {
    // keep the bat inside the cave while invulnerable
    const { lo, hi } = caveAt(s, s.dist);
    s.y = Math.max(lo + BAT_RADIUS, Math.min(hi - BAT_RADIUS, s.y));
  }
  s.score = Math.floor(s.dist) + s.moths * MOTH_SCORE;
}

export function restart(_s: State, seed: number): State {
  return createState(seed);
}
