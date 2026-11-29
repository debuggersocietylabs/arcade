import { describe, expect, it } from 'vitest';
import { LIMIT, HX, createState, driveToward, pointsFor, radiusOf, snowOnRoad, step, type State } from './logic';

const play = (seed = 1) => { const s = createState(seed); s.phase = 'playing'; return s; };
const idle = { throttle: 0, steer: 0 };

/** A simple scripted driver: line up behind the nearest drift and shove it to the nearest edge. */
function bot(s: State) {
  let best = s.piles[0];
  let bd = Infinity;
  for (const p of s.piles) { const d = Math.hypot(p.x - s.px, p.z - s.pz); if (d < bd) { bd = d; best = p; } }
  if (!best) return idle;
  const toZ = Math.abs(best.z) > 8 - Math.abs(best.x) * 0.6 ? Math.sign(best.z) : 0;
  const dir = toZ ? { x: 0, z: toZ } : { x: Math.sign(best.x) || 1, z: 0 };
  const r = radiusOf(best.mass);
  const bx = s.px - best.x, bz = s.pz - best.z;
  const behind = bx * dir.x + bz * dir.z; // negative = behind the pile
  const side = Math.abs(bx * dir.z - bz * dir.x);
  if (behind < -1.2 && side < 1) return driveToward(s, best.x + dir.x * 12, best.z + dir.z * 12);
  return driveToward(s, best.x - dir.x * (r + 2.6), best.z - dir.z * (r + 2.6));
}

describe('snowdrift-shift logic', () => {
  it('does nothing before the game starts', () => {
    const s = createState();
    step(s, 1, { throttle: 1, steer: 0 });
    expect(s.pz).toBe(-3);
    expect(s.piles).toHaveLength(0);
  });

  it('drives forward and turns', () => {
    const s = play();
    for (let i = 0; i < 30; i++) step(s, 0.016, { throttle: 1, steer: 0 });
    expect(s.pz).toBeGreaterThan(-3);
    const h = s.heading;
    for (let i = 0; i < 30; i++) step(s, 0.016, { throttle: 1, steer: 1 });
    expect(s.heading).toBeGreaterThan(h);
  });

  it('merges overlapping drifts and conserves mass', () => {
    const s = play();
    s.spawnTimer = 99; s.gustTimer = 99;
    s.piles.push({ id: 1, x: -5, z: 4, mass: 2 }, { id: 2, x: -4.7, z: 4, mass: 3 });
    step(s, 0.016, idle);
    expect(s.piles).toHaveLength(1);
    expect(s.piles[0]!.mass).toBe(5);
  });

  it('pushing a drift off the edge clears it and scores', () => {
    const s = play();
    s.spawnTimer = 99; s.gustTimer = 99;
    s.px = HX - 4; s.pz = 0; s.heading = Math.PI / 2;
    s.piles.push({ id: 1, x: HX - 1.5, z: 0, mass: 3 });
    for (let i = 0; i < 200 && s.piles.length; i++) step(s, 0.016, { throttle: 1, steer: 0 });
    expect(s.piles).toHaveLength(0);
    expect(s.cleared).toBe(3);
    expect(s.score).toBe(pointsFor(3));
  });

  it('bigger drifts are worth more per unit of snow', () => {
    expect(pointsFor(9) / 9).toBeGreaterThan(pointsFor(1) / 1);
  });

  it('heavy loads slow the plough', () => {
    const run = (mass: number) => {
      const s = play();
      s.spawnTimer = 99; s.gustTimer = 99;
      s.pz = -6; s.px = 0;
      s.piles.push({ id: 1, x: 0, z: -3.5, mass });
      for (let i = 0; i < 90; i++) step(s, 0.016, { throttle: 1, steer: 0 });
      return s.speed;
    };
    expect(run(14)).toBeLessThan(run(1));
  });

  it('doing nothing snows the town in, in reasonable time', () => {
    const s = play(5);
    let t = 0;
    while (s.phase === 'playing' && t < 300) { step(s, 0.05, idle); t += 0.05; }
    expect(s.phase).toBe('over');
    expect(t).toBeGreaterThan(50);
    expect(t).toBeLessThan(150);
    expect(snowOnRoad(s)).toBeGreaterThanOrEqual(LIMIT);
  });

  it('a competent driver survives the first minute on every seed (fair opening)', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const s = play(seed);
      for (let i = 0; i < 60 / 0.033 && s.phase === 'playing'; i++) step(s, 0.033, bot(s));
      expect(s.phase, `seed ${seed}`).toBe('playing');
      expect(s.score).toBeGreaterThan(30);
    }
  });

  it('is deterministic per seed', () => {
    const a = play(7), b = play(7);
    for (let i = 0; i < 400; i++) { step(a, 0.033, bot(a)); step(b, 0.033, bot(b)); }
    expect(a.score).toBe(b.score);
    expect(a.piles).toEqual(b.piles);
  });

  it('touch targeting steers towards the point', () => {
    const s = play();
    expect(driveToward(s, 10, -3).steer).toBeGreaterThan(0);
    expect(driveToward(s, -10, -3).steer).toBeLessThan(0);
    expect(driveToward(s, s.px, s.pz).throttle).toBe(0);
  });
});
