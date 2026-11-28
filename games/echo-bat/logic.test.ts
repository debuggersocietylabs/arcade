import { describe, expect, it } from 'vitest';
import {
  BAT_RADIUS, MAX_VY, PING_COST, PING_LIFE, PING_SPEED, SPACING, brightness, caveAt, createState, ensureCave, ping,
  speedAt, start, step,
} from './logic';

const run = (seed: number, seconds: number, steer: (s: ReturnType<typeof createState>) => number) => {
  const s = createState(seed);
  start(s);
  for (let t = 0; t < seconds * 60 && s.phase === 'playing'; t++) {
    step(s, 1 / 60, { targetY: steer(s) });
  }
  return s;
};
const centre = (s: ReturnType<typeof createState>) => {
  const { lo, hi } = caveAt(s, s.dist + 0.6);
  return (lo + hi) / 2;
};

describe('cave generation', () => {
  it('is deterministic per seed and differs across seeds', () => {
    const a = createState(5), b = createState(5), c = createState(6);
    ensureCave(a, 400); ensureCave(b, 400); ensureCave(c, 400);
    expect(a.waypoints.map((w) => w.c)).toEqual(b.waypoints.map((w) => w.c));
    expect(a.waypoints.map((w) => w.c)).not.toEqual(c.waypoints.map((w) => w.c));
  });

  it('is always traversable: gap wide enough and slope below the bat max climb speed', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const s = createState(seed);
      for (let x = 0; x < 1800; x += 0.2) {
        const p = caveAt(s, x), q = caveAt(s, x + 0.2);
        expect(p.hi - p.lo).toBeGreaterThanOrEqual(3.4);
        expect(p.hi).toBeLessThanOrEqual(6.0 + 1e-9);
        expect(p.lo).toBeGreaterThanOrEqual(-6.0 - 1e-9);
        const slope = Math.abs((q.hi + q.lo) / 2 - (p.hi + p.lo) / 2) / 0.2;
        expect(slope * speedAt(x)).toBeLessThan(MAX_VY * 0.85);
      }
    }
  });

  it('keeps the gap bigger than the bat', () => {
    expect(3.4).toBeGreaterThan(BAT_RADIUS * 4);
  });

  it('places moths inside the cave', () => {
    const s = createState(3);
    ensureCave(s, 600);
    expect(s.mothList.length).toBeGreaterThan(10);
    for (const m of s.mothList) {
      const { lo, hi } = caveAt(s, m.x);
      expect(m.y).toBeGreaterThan(lo + 0.3);
      expect(m.y).toBeLessThan(hi - 0.3);
    }
  });
});

describe('play', () => {
  it('does nothing until started', () => {
    const s = createState(1);
    step(s, 1, { targetY: 0 });
    expect(s.dist).toBe(0);
  });

  it('a bat flying the centre line survives a long run with all lives (perfect player)', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const s = run(seed, 150, centre);
      expect(s.lives).toBe(3);
      expect(s.phase).toBe('playing');
      expect(s.dist).toBeGreaterThan(700);
    }
  });

  it('a bat that stays still eventually dies by hitting walls', () => {
    const s = run(2, 120, () => 0);
    expect(s.phase).toBe('over');
    expect(s.lives).toBe(0);
  });

  it('wall hit costs a life, grants invulnerability and recentres', () => {
    const s = createState(1);
    start(s);
    s.y = 5.9;
    step(s, 0.016, { targetY: 5.9 });
    expect(s.lives).toBe(2);
    expect(s.invuln).toBeGreaterThan(1);
    expect(s.events).toContain('hit');
    expect(Math.abs(s.y)).toBeLessThan(1);
  });

  it('speed ramps and caps', () => {
    expect(speedAt(0)).toBeLessThan(speedAt(300));
    expect(speedAt(1e6)).toBe(8);
  });

  it('collecting a moth adds energy and score', () => {
    const s = createState(1);
    start(s);
    s.energy = 0.3;
    s.mothList.push({ x: s.dist + 0.1, y: s.y, taken: false });
    step(s, 0.05, { targetY: 0 });
    expect(s.moths).toBe(1);
    expect(s.energy).toBeGreaterThan(0.5);
    expect(s.score).toBeGreaterThanOrEqual(25);
  });
});

describe('sonar', () => {
  it('ping costs energy and is refused when empty', () => {
    const s = createState(1);
    start(s);
    for (let i = 0; i < 4; i++) expect(ping(s)).toBe(true);
    expect(s.energy).toBeCloseTo(1 - 4 * PING_COST, 5);
    expect(ping(s)).toBe(false);
    expect(s.pings.length).toBe(4);
  });

  it('lights points only after the ring reaches them, then fades', () => {
    const s = createState(1);
    start(s);
    s.dist = 100; s.y = 0;
    ping(s);
    const px = 100 + 6, py = 0;
    expect(brightness(s, px, py)).toBeLessThan(0.1); // ring not there yet (only glow, bat is 6 away)
    s.pings[0]!.age = 6 / PING_SPEED + 0.05;
    expect(brightness(s, px, py)).toBeGreaterThan(0.6);
    s.pings[0]!.age = 6 / PING_SPEED + PING_LIFE + 0.1;
    expect(brightness(s, px, py)).toBe(0);
  });

  it('ring is anchored to the world, not the bat', () => {
    const s = createState(1);
    start(s);
    ping(s);
    const x0 = s.pings[0]!.x;
    for (let i = 0; i < 30; i++) step(s, 1 / 60, { targetY: 0 });
    expect(s.pings[0]!.x).toBe(x0);
  });

  it('pings expire', () => {
    const s = createState(1);
    start(s);
    ping(s);
    for (let i = 0; i < 60 * 5; i++) step(s, 1 / 60, { targetY: centre(s) });
    expect(s.pings.length).toBe(0);
  });

  it('constants are sane', () => {
    expect(SPACING).toBeGreaterThan(2);
    expect(PING_LIFE).toBeGreaterThan(1);
  });
});
