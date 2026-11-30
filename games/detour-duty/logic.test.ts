import { describe, expect, it } from 'vitest';
import {
  CONE_Z, EXIT_Z, HAZARD_WARN, LANES, MAX_CONES, MAX_STRIKES, createState, laneX, multiplier, spawnInterval, step, toggleCone, type Car, type State,
} from './logic';

const playing = (seed = 1): State => { const s = createState(seed); s.phase = 'playing'; return s; };
const car = (s: State, lane: number, z: number, over: Partial<Car> = {}): Car => {
  const c: Car = { id: s.nextId++, kind: 'sedan', x: laneX(lane), z, lane, speed: 12, base: 12, wreck: 0, gone: false, wait: 0, swerved: false, ...over };
  s.cars.push(c);
  return c;
};
const quiet = (s: State) => { s.spawnT = 999; s.hazardT = 999; };
const run = (s: State, secs: number) => { for (let i = 0; i < secs * 60; i++) step(s, 1 / 60); };

describe('detour-duty logic', () => {
  it('does nothing until playing', () => {
    const s = createState(); step(s, 1); expect(s.time).toBe(0);
    expect(toggleCone(s, 1)).toBe(false);
  });
  it('places, removes and caps cones', () => {
    const s = playing();
    expect(toggleCone(s, 1)).toBe(true); expect(s.cones).toHaveLength(1);
    toggleCone(s, 1); expect(s.cones).toHaveLength(0);
    for (let l = 0; l < LANES; l++) toggleCone(s, l);
    expect(s.cones).toHaveLength(MAX_CONES);
    expect(s.cones.some((c) => c.lane === LANES - 1)).toBe(true); // newest kept, oldest recycled
  });
  it('cones expire', () => {
    const s = playing(); quiet(s); toggleCone(s, 2); run(s, 7); expect(s.cones).toHaveLength(0);
  });
  it('a car passing scores points and builds the streak', () => {
    const s = playing(); quiet(s); car(s, 2, 30); run(s, 6);
    expect(s.passed).toBe(1); expect(s.score).toBe(10); expect(s.streak).toBe(1);
  });
  it('a car drives into an active sinkhole and crashes', () => {
    const s = playing(); quiet(s);
    s.hazards.push({ id: 99, lane: 2, z: 20, age: HAZARD_WARN + 1, life: 30 });
    car(s, 2, 40); run(s, 4);
    expect(s.strikes).toBe(1); expect(s.cars.some((c) => c.wreck > 0)).toBe(true);
  });
  it('a sinkhole that is still only a warning is safe to cross', () => {
    const s = playing(); quiet(s);
    s.hazards.push({ id: 99, lane: 2, z: 20, age: 0, life: 30 });
    const c = car(s, 2, 30); run(s, 1.2); expect(s.strikes).toBe(0); expect(c.z).toBeLessThan(20);
  });
  it('a cone makes a car swerve into a free neighbour lane and avoid the hole', () => {
    const s = playing(); quiet(s);
    s.hazards.push({ id: 99, lane: 2, z: 20, age: HAZARD_WARN + 1, life: 60 });
    toggleCone(s, 2); s.cones[0]!.life = 60;
    const c = car(s, 2, CONE_Z + 12); run(s, 9);
    expect(c.swerved).toBe(true); expect(c.lane).not.toBe(2); expect(s.strikes).toBe(0);
    expect(s.passed).toBe(1);
  });
  it('a car with no free lane queues behind the cone', () => {
    const s = playing(); quiet(s);
    toggleCone(s, 0); s.cones[0]!.life = 60;
    car(s, 1, CONE_Z + 4, { speed: 0, base: 0 }); // blocks the only neighbour lane
    const c = car(s, 0, CONE_Z + 12); run(s, 3);
    expect(c.z).toBeGreaterThan(CONE_Z); expect(c.lane).toBe(0);
  });
  it('an ambulance held up too long costs a strike', () => {
    const s = playing(); quiet(s);
    toggleCone(s, 0); s.cones[0]!.life = 60;
    car(s, 1, CONE_Z + 4, { speed: 0, base: 0 });
    car(s, 0, CONE_Z + 10, { kind: 'ambulance', base: 15, speed: 15 });
    run(s, 6); expect(s.strikes).toBe(1);
  });
  it('three strikes end the run', () => {
    const s = playing(); quiet(s);
    for (let i = 0; i < MAX_STRIKES; i++) {
      s.hazards = [{ id: 90 + i, lane: 2, z: 20, age: HAZARD_WARN + 1, life: 60 }];
      s.cars = [car(s, 2, 30)]; run(s, 3);
    }
    expect(s.phase).toBe('over'); expect(s.events.some((e) => e.type === 'over')).toBe(true);
  });
  it('is deterministic per seed and the ramp gets harder', () => {
    const a = playing(7), b = playing(7);
    run(a, 30); run(b, 30);
    expect(a.cars.map((c) => [c.lane, Math.round(c.z)])).toEqual(b.cars.map((c) => [c.lane, Math.round(c.z)]));
    expect(spawnInterval(60)).toBeLessThan(spawnInterval(0));
    expect(multiplier(40)).toBeGreaterThan(multiplier(0));
  });
  it('never blocks every lane with sinkholes', () => {
    const s = playing(3); s.hazardT = 0;
    for (let i = 0; i < 60 * 300 && s.phase === 'playing'; i++) { step(s, 1 / 60); expect(s.hazards.length).toBeLessThan(LANES - 1); s.strikes = 0; }
  });
  it('cars never leave the road', () => {
    const s = playing(5); for (let i = 0; i < 60 * 60; i++) { step(s, 1 / 60); s.strikes = 0; if (i % 90 === 0) toggleCone(s, i % LANES); }
    for (const c of s.cars) expect(c.z).toBeGreaterThan(EXIT_Z - 1);
  });
  it('balance: an idle player is fired quickly, a cone-placing bot survives and scores', () => {
    const idle = playing(21); run(idle, 120);
    expect(idle.phase).toBe('over');
    let alive = 0, total = 0;
    for (const seed of [1, 2, 3, 4]) {
      const bot = playing(seed);
      for (let i = 0; i < 60 * 120 && bot.phase === 'playing'; i++) {
        step(bot, 1 / 60);
        if (i % 6 === 0) for (const h of bot.hazards) if (!bot.cones.some((c) => c.lane === h.lane) && bot.cones.length < 3) toggleCone(bot, h.lane);
      }
      if (bot.phase === 'playing') alive++;
      total += bot.score;
    }
    expect(alive).toBeGreaterThanOrEqual(2);
    expect(total).toBeGreaterThan(1000);
  });
});
