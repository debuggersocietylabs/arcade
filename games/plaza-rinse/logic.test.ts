import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  BRUSH, DURATION, DRAIN, GH, GW, HALF_D, HALF_W, MAX_COMPLAINTS, TANK_MAX, addGrime, cleanShare, createState, maxWalkers,
  progress, start, step, washAt, type State,
} from './logic';

const play = (seed = 1): State => { const s = createState(seed); start(s); return s; };

/** A decent player: scrubs the dirtiest nearby spot, never aims at walkers, rests the tank when low. */
function bot(s: State, skill = 1): { x: number; z: number; spray: boolean } {
  let bx = 0, bz = 0, best = -1;
  for (let j = 0; j < GH; j += 3) for (let i = 0; i < GW; i += 3) {
    const g = s.grid[j * GW + i]!;
    if (g < 0.22) continue;
    const x = (i + 0.5) * 0.25 - HALF_W, z = (j + 0.5) * 0.25 - HALF_D;
    if (s.walkers.some((w) => Math.hypot(w.x - x, w.z - z) < 1.8)) continue;
    const score = g - Math.hypot(x - s.aimX, z - s.aimZ) * 0.05 * (2 - skill);
    if (score > best) { best = score; bx = x; bz = z; }
  }
  if (best < 0) return { x: s.aimX, z: s.aimZ, spray: false };
  const dx = bx - s.aimX, dz = bz - s.aimZ, d = Math.hypot(dx, dz);
  const move = Math.min(d, 0.12 * 9 * skill);
  return { x: s.aimX + (dx / (d || 1)) * move, z: s.aimZ + (dz / (d || 1)) * move, spray: d < 1.2 && s.water > 8 };
}

function run(s: State, skill: number, cap = DURATION + 20) {
  while (s.phase === 'playing' && s.time < cap) {
    const a = skill > 0 ? bot(s, skill) : { x: 0, z: 0, spray: false };
    for (let k = 0; k < 3; k++) step(s, 1 / 60, a, a.spray); // 3 frames per decision
  }
  return s;
}

describe('grime', () => {
  it('starts mostly clean', () => {
    const c = cleanShare(createState(3));
    expect(c).toBeGreaterThan(0.6);
    expect(c).toBeLessThan(0.97);
  });
  it('is deterministic per seed', () => {
    expect(Array.from(createState(5).grid)).toEqual(Array.from(createState(5).grid));
    expect(Array.from(createState(5).grid)).not.toEqual(Array.from(createState(6).grid));
  });
  it('washAt removes grime only inside the brush', () => {
    const s = createState(1);
    s.grid.fill(0);
    addGrime(s, 0, 0, 1, 1);
    addGrime(s, 8, 5, 1, 1);
    const far = s.grid.reduce((a, b) => a + b, 0);
    const removed = washAt(s, 0, 0, BRUSH, 5);
    expect(removed).toBeGreaterThan(0);
    expect(s.grid.reduce((a, b) => a + b, 0)).toBeCloseTo(far - removed, 3);
    expect(cleanShare(s)).toBeLessThan(1); // the far blob remains
  });
});

describe('water tank', () => {
  it('drains while spraying, runs dry, and recovers only after resting', () => {
    const s = play();
    s.complaints = -99; s.mess = -99;
    let t = 0;
    while (!s.dry && t < 20) { step(s, 1 / 60, { x: 11, z: 7 }, true); t += 1 / 60; }
    expect(s.dry).toBe(true);
    expect(t).toBeCloseTo(TANK_MAX / DRAIN, 0);
    step(s, 1 / 60, { x: 11, z: 7 }, true);
    expect(s.nozzleOn).toBe(false);
    for (let k = 0; k < 60 * 3; k++) step(s, 1 / 60, { x: 11, z: 7 }, false);
    expect(s.dry).toBe(false);
  });
  it('does not wash while dry', () => {
    const s = play();
    s.dry = true; s.water = 0;
    const before = s.grid.reduce((a, b) => a + b, 0);
    step(s, 1 / 30, { x: 0, z: 0 }, true);
    expect(s.grid.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(before);
  });
});

describe('walkers', () => {
  it('leave footprints and eventually exit', () => {
    const s = play(2);
    s.mess = -999;
    const before = s.grid.reduce((a, b) => a + b, 0);
    for (let k = 0; k < 60 * 25; k++) step(s, 1 / 60, { x: 0, z: 0 }, false);
    expect(s.grid.reduce((a, b) => a + b, 0)).toBeGreaterThan(before);
    expect(s.walkers.length).toBeLessThanOrEqual(maxWalkers(progress(s)));
  });
  it('spraying a walker costs a complaint, three end the game', () => {
    const s = play(2);
    s.mess = -999;
    for (let n = 1; n <= MAX_COMPLAINTS; n++) {
      s.water = TANK_MAX;
      for (let k = 0; k < 60 * 40 && s.complaints < n && s.phase === 'playing'; k++) {
        const w = s.walkers.find((q) => !q.soaked && Math.abs(q.x) < HALF_W - 1 && Math.abs(q.z) < HALF_D - 1);
        s.water = TANK_MAX;
        step(s, 1 / 60, w ? { x: w.x, z: w.z } : { x: 0, z: 0 }, !!w);
      }
    }
    expect(s.complaints).toBe(MAX_COMPLAINTS);
    expect(s.phase).toBe('over');
    expect(s.reason).toBe('complaints');
  });
});

describe('balance', () => {
  it('doing nothing loses to the mess', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = run(play(seed), 0);
      expect(s.phase, `seed ${seed}`).toBe('over');
      expect(s.reason).toBe('mess');
      expect(s.time).toBeLessThan(DURATION);
    }
  });
  it('a competent washer wins on every seed', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = run(play(seed), 1);
      expect(s.reason, `seed ${seed} clean ${s.clean.toFixed(2)} t ${s.time.toFixed(0)}`).toBe('win');
      expect(s.score).toBeGreaterThan(200);
    }
  });
  it('a sloppy washer finds it hard but possible to survive a while', () => {
    const s = run(play(7), 0.35);
    expect(s.time).toBeGreaterThan(25);
  });
});

describe('restart', () => {
  it('start() resets everything', () => {
    const s = run(play(1), 0);
    expect(s.phase).toBe('over');
    start(s);
    expect(s.phase).toBe('playing');
    expect(s.time).toBe(0);
    expect(s.complaints).toBe(0);
    expect(s.score).toBe(0);
    expect(s.water).toBe(TANK_MAX);
  });
  it('keeps the aim inside the plaza', () => {
    const s = play();
    step(s, 0.02, { x: 99, z: -99 }, false);
    expect(s.aimX).toBe(HALF_W);
    expect(s.aimZ).toBe(-HALF_D);
  });
});

describe('purity', () => {
  it('logic.ts imports no Babylon or DOM and no Math.random', () => {
    const src = readFileSync('games/plaza-rinse/logic.ts', 'utf8');
    expect(src).not.toMatch(/@babylonjs|document\.|window\.|Math\.random/);
  });
});
