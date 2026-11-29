/**
 * Pulse Pup rules. Pure: no Babylon, no DOM.
 * World: meadow is W x H units centred on (0,0). +X right, +Y up.
 */
import { Rng } from '@shared/rng';

export type Phase = 'ready' | 'playing' | 'over';

export const W = 18;
export const H = 11;
export const HALF_W = W / 2;
export const HALF_H = H / 2;
export const PUP_SPEED = 6.5;
export const PULL_RADIUS = 5.5;
export const PUSH_RADIUS = 4;
export const POND_R = 1;
export const MAX_LEVEL_PUFFS = 14;
export const DELIVERY_BONUS_TIME = 1.2;
export const SPLASH_PENALTY = 2.5;

export interface Puff { x: number; y: number; vx: number; vy: number; gold: boolean }
export interface Pond { x: number; y: number; r: number; vx: number; vy: number }
export type GameEvent =
  | { type: 'deliver'; x: number; y: number; gold: boolean; combo: number }
  | { type: 'splash'; x: number; y: number }
  | { type: 'clear'; level: number; bonus: number }
  | { type: 'over' };

export interface State {
  phase: Phase;
  seed: number;
  rng: Rng;
  time: number;
  level: number;
  timeLeft: number;
  pup: { x: number; y: number };
  energy: number;
  exhausted: boolean;
  mode: 'none' | 'pull' | 'push';
  puffs: Puff[];
  ponds: Pond[];
  pen: { x: number; y: number; r: number };
  score: number;
  delivered: number;
  totalPuffs: number;
  combo: number;
  comboTimer: number;
  bestCombo: number;
  events: GameEvent[];
}

export function levelParams(level: number) {
  const puffs = Math.min(MAX_LEVEL_PUFFS, 5 + level);
  return {
    puffs,
    ponds: Math.min(5, 1 + level),
    penR: Math.max(1.3, 2.1 - 0.12 * (level - 1)),
    time: Math.max(28, 18 + puffs * 3.2 - level * 0.8),
    driftSpeed: level >= 3 ? Math.min(1.1, 0.3 + 0.1 * level) : 0,
  };
}

export function createState(seed = 1): State {
  const s: State = {
    phase: 'ready', seed, rng: new Rng(seed), time: 0, level: 1, timeLeft: 0,
    pup: { x: 0, y: 0 }, energy: 1, exhausted: false, mode: 'none', puffs: [], ponds: [],
    pen: { x: 0, y: 0, r: 2 }, score: 0, delivered: 0, totalPuffs: 0, combo: 0, comboTimer: 0, bestCombo: 0, events: [],
  };
  buildLevel(s);
  return s;
}

export function start(s: State): void {
  s.phase = 'playing';
}

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

/** Lays out a fresh level. Pen sits on a side, ponds are kept clear of the pen, pup start and each other. */
export function buildLevel(s: State): void {
  const p = levelParams(s.level);
  const r = s.rng;
  const side = r.int(0, 1) === 0 ? -1 : 1;
  s.pen = { x: side * (HALF_W - p.penR - 0.5), y: r.next() * 4 - 2, r: p.penR };
  s.pup = { x: -side * (HALF_W - 3), y: 0 };
  s.ponds = [];
  for (let tries = 0; s.ponds.length < p.ponds && tries < 2000; tries++) {
    const x = (r.next() * 2 - 1) * (HALF_W - 2);
    const y = (r.next() * 2 - 1) * (HALF_H - 1.6);
    if (dist(x, y, s.pen.x, s.pen.y) < s.pen.r + POND_R + 1.6) continue;
    if (dist(x, y, s.pup.x, s.pup.y) < 3) continue;
    if (s.ponds.some((q) => dist(x, y, q.x, q.y) < POND_R * 2 + 0.9)) continue;
    const a = r.next() * Math.PI * 2;
    s.ponds.push({ x, y, r: POND_R, vx: Math.cos(a) * p.driftSpeed, vy: Math.sin(a) * p.driftSpeed });
  }
  s.puffs = [];
  for (let tries = 0; s.puffs.length < p.puffs && tries < 800; tries++) {
    const x = (r.next() * 2 - 1) * (HALF_W - 1.2);
    const y = (r.next() * 2 - 1) * (HALF_H - 1.2);
    if (dist(x, y, s.pen.x, s.pen.y) < s.pen.r + 1.5) continue;
    if (s.ponds.some((q) => dist(x, y, q.x, q.y) < q.r + 1.2)) continue;
    if (dist(x, y, s.pup.x, s.pup.y) < 2) continue;
    s.puffs.push({ x, y, vx: 0, vy: 0, gold: s.puffs.length % 5 === 4 });
  }
  s.totalPuffs = s.puffs.length;
  s.delivered = 0;
  s.timeLeft = p.time;
  s.energy = 1;
  s.exhausted = false;
}

export interface Control { x: number; y: number; pull: boolean; push: boolean }

function respawn(s: State, f: Puff): void {
  for (let i = 0; i < 60; i++) {
    const x = -Math.sign(s.pen.x || 1) * (HALF_W - 1.5 - s.rng.next() * 3);
    const y = (s.rng.next() * 2 - 1) * (HALF_H - 1.2);
    if (s.ponds.some((q) => dist(x, y, q.x, q.y) < q.r + 1)) continue;
    f.x = x; f.y = y; f.vx = 0; f.vy = 0;
    return;
  }
  f.x = -Math.sign(s.pen.x || 1) * (HALF_W - 1.5); f.y = HALF_H - 1.2; f.vx = f.vy = 0;
}

export function step(s: State, dt: number, c: Control): void {
  if (s.phase !== 'playing') return;
  dt = Math.min(dt, 0.05);
  s.time += dt;
  s.timeLeft -= dt;
  s.comboTimer = Math.max(0, s.comboTimer - dt);
  if (s.comboTimer === 0) s.combo = 0;

  // pup
  let mx = c.x, my = c.y;
  const m = Math.hypot(mx, my);
  if (m > 1) { mx /= m; my /= m; }
  s.pup.x = Math.max(-HALF_W + 0.5, Math.min(HALF_W - 0.5, s.pup.x + mx * PUP_SPEED * dt));
  s.pup.y = Math.max(-HALF_H + 0.5, Math.min(HALF_H - 0.5, s.pup.y + my * PUP_SPEED * dt));

  // pulse energy
  let mode: State['mode'] = c.pull ? 'pull' : c.push ? 'push' : 'none';
  if (s.exhausted && s.energy > 0.25) s.exhausted = false;
  if (s.exhausted) mode = 'none';
  s.mode = mode;
  if (mode === 'none') s.energy = Math.min(1, s.energy + 0.4 * dt);
  else {
    s.energy -= 0.45 * dt;
    if (s.energy <= 0) { s.energy = 0; s.exhausted = true; s.mode = 'none'; mode = 'none'; }
  }

  // ponds drift and bounce
  for (const q of s.ponds) {
    q.x += q.vx * dt; q.y += q.vy * dt;
    if (Math.abs(q.x) > HALF_W - q.r - 0.4) { q.vx = -q.vx; q.x = Math.sign(q.x) * (HALF_W - q.r - 0.4); }
    if (Math.abs(q.y) > HALF_H - q.r - 0.4) { q.vy = -q.vy; q.y = Math.sign(q.y) * (HALF_H - q.r - 0.4); }
  }

  // puffs
  const delivered: Puff[] = [];
  for (const f of s.puffs) {
    // idle wander
    f.vx += (s.rng.next() - 0.5) * 3 * dt * 6;
    f.vy += (s.rng.next() - 0.5) * 3 * dt * 6;
    const dx = s.pup.x - f.x, dy = s.pup.y - f.y;
    const d = Math.hypot(dx, dy) || 0.001;
    if (mode === 'pull' && d < PULL_RADIUS) {
      const k = 16 * (1 - d / PULL_RADIUS) + 3;
      f.vx += (dx / d) * k * dt;
      f.vy += (dy / d) * k * dt;
    } else if (mode === 'push' && d < PUSH_RADIUS) {
      const k = 28 * (1 - d / PUSH_RADIUS) + 4;
      f.vx -= (dx / d) * k * dt;
      f.vy -= (dy / d) * k * dt;
    } else if (d < 1.2) {
      // walking into a puff nudges it away (so you can also herd by body)
      f.vx -= (dx / d) * 10 * dt;
      f.vy -= (dy / d) * 10 * dt;
    }
    const damp = Math.exp(-2.2 * dt);
    f.vx *= damp; f.vy *= damp;
    const sp = Math.hypot(f.vx, f.vy);
    if (sp > 9) { f.vx *= 9 / sp; f.vy *= 9 / sp; }
    f.x += f.vx * dt; f.y += f.vy * dt;
    // fence
    if (Math.abs(f.x) > HALF_W - 0.4) { f.x = Math.sign(f.x) * (HALF_W - 0.4); f.vx *= -0.4; }
    if (Math.abs(f.y) > HALF_H - 0.4) { f.y = Math.sign(f.y) * (HALF_H - 0.4); f.vy *= -0.4; }
    // pond
    if (s.ponds.some((q) => dist(f.x, f.y, q.x, q.y) < q.r - 0.05)) {
      s.events.push({ type: 'splash', x: f.x, y: f.y });
      s.timeLeft -= SPLASH_PENALTY;
      respawn(s, f);
      continue;
    }
    // pen
    if (dist(f.x, f.y, s.pen.x, s.pen.y) < s.pen.r - 0.2) delivered.push(f);
  }
  for (const f of delivered) {
    s.puffs.splice(s.puffs.indexOf(f), 1);
    s.delivered++;
    s.combo++;
    s.comboTimer = 2.5;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    s.score += (f.gold ? 300 : 100) + (s.combo - 1) * 25;
    s.timeLeft += DELIVERY_BONUS_TIME;
    s.events.push({ type: 'deliver', x: f.x, y: f.y, gold: f.gold, combo: s.combo });
  }

  if (s.puffs.length === 0) {
    const bonus = Math.round(Math.max(0, s.timeLeft) * 10);
    s.score += bonus;
    s.events.push({ type: 'clear', level: s.level, bonus });
    s.level++;
    buildLevel(s);
    return;
  }
  if (s.timeLeft <= 0) {
    s.timeLeft = 0;
    s.phase = 'over';
    s.events.push({ type: 'over' });
  }
}
