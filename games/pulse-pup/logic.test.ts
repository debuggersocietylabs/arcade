import { describe, expect, it } from 'vitest';
import { HALF_H, HALF_W, POND_R, PULL_RADIUS, buildLevel, createState, levelParams, start, step, type Control, type State } from './logic';

const idle: Control = { x: 0, y: 0, pull: false, push: false };
const playing = (seed = 1): State => { const s = createState(seed); start(s); return s; };

describe('level generation', () => {
  it('is deterministic per seed', () => {
    const a = createState(5), b = createState(5);
    expect(a.puffs).toEqual(b.puffs);
    expect(a.ponds).toEqual(b.ponds);
  });
  it('puffs and ponds are in bounds, ponds never overlap pen/puffs, over many seeds and levels', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (let level = 1; level <= 12; level++) {
        const s = createState(seed);
        s.level = level;
        buildLevel(s);
        const p = levelParams(level);
        expect(s.puffs.length).toBe(p.puffs);
        expect(s.ponds.length).toBe(p.ponds);
        for (const f of s.puffs) {
          expect(Math.abs(f.x)).toBeLessThan(HALF_W);
          expect(Math.abs(f.y)).toBeLessThan(HALF_H);
          for (const q of s.ponds) expect(Math.hypot(f.x - q.x, f.y - q.y)).toBeGreaterThan(POND_R);
        }
        for (const q of s.ponds) expect(Math.hypot(q.x - s.pen.x, q.y - s.pen.y)).toBeGreaterThan(s.pen.r + POND_R);
      }
    }
  });
  it('difficulty ramps and caps', () => {
    expect(levelParams(3).puffs).toBeGreaterThan(levelParams(1).puffs);
    expect(levelParams(30).puffs).toBe(14);
    expect(levelParams(30).ponds).toBe(5);
    expect(levelParams(30).time).toBeGreaterThanOrEqual(28);
  });
});

describe('step', () => {
  it('does nothing before start', () => {
    const s = createState(1);
    const t = s.timeLeft;
    step(s, 0.1, idle);
    expect(s.timeLeft).toBe(t);
  });
  it('moves and clamps the pup', () => {
    const s = playing();
    for (let i = 0; i < 200; i++) step(s, 0.05, { ...idle, x: 1 });
    expect(s.pup.x).toBeLessThanOrEqual(HALF_W);
  });
  it('pull draws puffs in, push drives them away', () => {
    const s = playing(2);
    s.ponds = [];
    s.pup = { x: 0, y: 0 };
    s.puffs = [{ x: 3, y: 0, vx: 0, vy: 0, gold: false }, { x: 20, y: 20, vx: 0, vy: 0, gold: false }];
    for (let i = 0; i < 10; i++) step(s, 0.05, { ...idle, pull: true });
    expect(s.puffs[0]!.x).toBeLessThan(3);
    s.puffs[0] = { x: 2, y: 0, vx: 0, vy: 0, gold: false };
    for (let i = 0; i < 10; i++) step(s, 0.05, { ...idle, push: true });
    expect(s.puffs[0]!.x).toBeGreaterThan(2);
    expect(PULL_RADIUS).toBeGreaterThan(3);
  });
  it('pulse drains energy, exhausts, and recharges', () => {
    const s = playing();
    for (let i = 0; i < 80 && !s.exhausted; i++) step(s, 0.05, { ...idle, pull: true });
    expect(s.exhausted).toBe(true);
    expect(s.mode).toBe('none');
    for (let i = 0; i < 80; i++) step(s, 0.05, idle);
    expect(s.exhausted).toBe(false);
    expect(s.energy).toBeGreaterThan(0.25);
  });
  it('delivers a puff into the pen: score, combo, time bonus', () => {
    const s = playing(3);
    s.ponds = [];
    s.puffs = [{ x: s.pen.x, y: s.pen.y, vx: 0, vy: 0, gold: true }, { x: -HALF_W + 1, y: HALF_H - 1, vx: 0, vy: 0, gold: false }];
    const t = s.timeLeft;
    step(s, 0.016, idle);
    expect(s.delivered).toBe(1);
    expect(s.score).toBe(300);
    expect(s.combo).toBe(1);
    expect(s.timeLeft).toBeGreaterThan(t);
    expect(s.events.some((e) => e.type === 'deliver')).toBe(true);
  });
  it('a puff in a pond splashes, costs time and respawns outside ponds', () => {
    const s = playing(4);
    const pond = s.ponds[0]!;
    s.puffs = [{ x: pond.x, y: pond.y, vx: 0, vy: 0, gold: false }, { x: 0, y: 4, vx: 0, vy: 0, gold: false }];
    const t = s.timeLeft;
    step(s, 0.016, idle);
    expect(s.timeLeft).toBeLessThan(t - 2);
    expect(s.events.some((e) => e.type === 'splash')).toBe(true);
    const f = s.puffs[0]!;
    for (const q of s.ponds) expect(Math.hypot(f.x - q.x, f.y - q.y)).toBeGreaterThan(q.r);
  });
  it('clearing the field advances the level and adds a time bonus', () => {
    const s = playing(5);
    s.ponds = [];
    s.puffs = [{ x: s.pen.x, y: s.pen.y, vx: 0, vy: 0, gold: false }];
    step(s, 0.016, idle);
    expect(s.level).toBe(2);
    expect(s.puffs.length).toBe(levelParams(2).puffs);
    expect(s.score).toBeGreaterThan(100);
  });
  it('the game ends when time runs out', () => {
    const s = playing(6);
    s.timeLeft = 0.05;
    s.ponds = [];
    step(s, 0.1, idle);
    expect(s.phase).toBe('over');
  });
  it('a bot that pulls toward the pen can clear level 1 on many seeds (fairness)', () => {
    let cleared = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = playing(seed);
      for (let i = 0; i < 20 * 60 && s.phase === 'playing' && s.level === 1; i++) {
        // stand on the far side of the farthest puff from the pen, push it toward the pen
        const f = [...s.puffs].sort((a, b) => Math.hypot(b.x - s.pen.x, b.y - s.pen.y) - Math.hypot(a.x - s.pen.x, a.y - s.pen.y))[0]!;
        const dx = f.x - s.pen.x, dy = f.y - s.pen.y, d = Math.hypot(dx, dy) || 1;
        // pup waits beyond the puff, then pulls toward the pen by standing between pen and puff
        const tx = s.pen.x + (dx / d) * (d - 2.5), ty = s.pen.y + (dy / d) * (d - 2.5);
        const ax = tx - s.pup.x, ay = ty - s.pup.y;
        const near = Math.hypot(ax, ay) < 0.5;
        step(s, 1 / 60, { x: ax, y: ay, pull: near, push: false });
      }
      if (s.level > 1) cleared++;
    }
    expect(cleared).toBeGreaterThanOrEqual(8);
  });
});
