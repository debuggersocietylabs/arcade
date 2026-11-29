import { describe, expect, it } from 'vitest';
import {
  BANDS, BEAM_W, HALF_W, bandAt, beamCount, beamInterval, createState, floorHue, hueDiff, isCamouflaged, start, step, tolerance,
  warnTime, wrap, type State,
} from './logic';

const idle = { move: 0, hue: 0 };
const playing = (seed = 1): State => {
  const s = createState(seed);
  start(s);
  s.beamTimer = 999;
  s.crumbTimer = 999;
  return s;
};
const run = (s: State, secs: number, c = idle) => {
  for (let t = 0; t < secs; t += 0.02) step(s, 0.02, c);
};

describe('hue maths', () => {
  it('wraps and measures the short way round', () => {
    expect(wrap(-0.25)).toBeCloseTo(0.75);
    expect(hueDiff(0.95, 0.05)).toBeCloseTo(0.1);
    expect(hueDiff(0.2, 0.7)).toBeCloseTo(0.5);
  });
  it('maps x to bands and clamps', () => {
    expect(bandAt(-HALF_W)).toBe(0);
    expect(bandAt(0)).toBe(4);
    expect(bandAt(99)).toBe(BANDS - 1);
    expect(bandAt(-99)).toBe(0);
  });
});

describe('state', () => {
  it('starts camouflaged and is deterministic per seed', () => {
    const a = createState(7), b = createState(7);
    expect(isCamouflaged(a)).toBe(true);
    expect(a.bandHue).toEqual(b.bandHue);
    expect(createState(8).bandHue).not.toEqual(a.bandHue);
  });
  it('does nothing until started', () => {
    const s = createState(1);
    step(s, 1, { move: 1, hue: 1 });
    expect(s.time).toBe(0);
  });
  it('moves, clamps and turns the hue dial', () => {
    const s = playing();
    run(s, 10, { move: 1, hue: 0 });
    expect(s.x).toBeLessThan(HALF_W);
    expect(s.x).toBeGreaterThan(HALF_W - 0.5);
    const h = s.hue;
    run(s, 0.5, { move: 0, hue: 1 });
    expect(hueDiff(s.hue, h)).toBeGreaterThan(0.1);
  });
  it('bands drift over time', () => {
    const s = playing();
    const before = [...s.bandHue];
    run(s, 5);
    expect(s.bandHue).not.toEqual(before);
  });
});

describe('beams', () => {
  const addBeam = (s: State, x: number) => s.beams.push({ x, vx: 0, age: 0, warn: 0.5, flashed: false });

  it('spots a mismatched gecko inside the beam', () => {
    const s = playing();
    s.hue = wrap(floorHue(s) + 0.3);
    addBeam(s, s.x);
    run(s, 0.7);
    expect(s.hearts).toBe(2);
    expect(s.combo).toBe(1);
  });
  it('does not spot a gecko outside the beam', () => {
    const s = playing();
    s.hue = wrap(floorHue(s) + 0.3);
    addBeam(s, s.x + BEAM_W);
    run(s, 0.7);
    expect(s.hearts).toBe(3);
  });
  it('rewards a matched gecko, perfect pays more', () => {
    const s = playing();
    addBeam(s, s.x);
    run(s, 0.7);
    expect(s.hearts).toBe(3);
    expect(s.score).toBe(25);
    const t = playing();
    t.hue = wrap(floorHue(t) + tolerance(0) * 0.8);
    t.bandDrift.fill(0);
    addBeam(t, t.x);
    run(t, 0.7);
    expect(t.score).toBe(10);
  });
  it('grants brief invulnerability and ends the run at zero hearts', () => {
    const s = playing();
    s.hue = wrap(floorHue(s) + 0.3);
    addBeam(s, s.x);
    addBeam(s, s.x);
    run(s, 0.7);
    expect(s.hearts).toBe(2); // second beam in the same instant is covered by invulnerability
    s.hearts = 1;
    run(s, 1.5);
    s.beams.length = 0;
    addBeam(s, s.x);
    s.hue = wrap(floorHue(s) + 0.3);
    run(s, 0.7);
    expect(s.phase).toBe('over');
    expect(s.events.some((e) => e.type === 'over')).toBe(true);
  });
  it('spawns beams over time with a ramp that caps', () => {
    const s = createState(2);
    start(s);
    s.hue = floorHue(s);
    run(s, 4);
    expect(s.beams.length + s.events.filter((e) => e.type === 'flash').length).toBeGreaterThan(0);
    expect(beamInterval(0)).toBeGreaterThan(beamInterval(100));
    expect(beamInterval(9999)).toBe(1.7);
    expect(warnTime(9999)).toBe(0.8);
    expect(tolerance(9999)).toBe(0.05);
    expect(beamCount(0)).toBe(1);
    expect(beamCount(200)).toBe(3);
  });
});

describe('crumbs and fairness', () => {
  it('collects a crumb and builds the combo only while camouflaged', () => {
    const s = playing();
    s.crumbs.push({ x: s.x, life: 5 }, { x: s.x, life: 5 });
    run(s, 0.05);
    expect(s.combo).toBe(3);
    expect(s.score).toBe(20 + 30);
    s.hue = wrap(floorHue(s) + 0.3);
    s.crumbs.push({ x: s.x, life: 5 });
    run(s, 0.05);
    expect(s.combo).toBe(1);
  });
  it('crumbs expire', () => {
    const s = playing();
    s.crumbs.push({ x: 4, life: 0.1 });
    run(s, 0.3);
    expect(s.crumbs.length).toBe(0);
  });
  it('a gecko that always re-matches the floor and dodges nothing survives 90s on many seeds', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = createState(seed);
      start(s);
      for (let t = 0; t < 90; t += 0.02) {
        s.hue = floorHue(s); // perfect tracking bot
        step(s, 0.02, idle);
      }
      expect(s.phase).toBe('playing');
      expect(s.hearts).toBe(3);
    }
  });
  it('a bot with realistic hue speed limits survives the early game', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const s = createState(seed);
      start(s);
      for (let t = 0; t < 40; t += 0.02) {
        const target = floorHue(s);
        let d = wrap(target - s.hue);
        if (d > 0.5) d -= 1;
        step(s, 0.02, { move: 0, hue: Math.max(-1, Math.min(1, d * 20)) });
      }
      expect(s.hearts).toBeGreaterThan(0);
    }
  });
});
