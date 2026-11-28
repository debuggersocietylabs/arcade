import { describe, expect, it } from 'vitest';
import { Rng } from '@shared/rng';
import { HALF, VEHICLE_SPECS, createState, step } from './logic';
import { clockText, lightingAt } from './daynight';
import { CRASH_PENALTY, JOB_INFO, SPOT_RADIUS, createMissions, rankOf, startMission, stepMissions } from './missions';
import { SIDEWALK_R, spawnPeds, spawnTraffic, stepPeds, stepTraffic } from './traffic';

describe('traffic', () => {
  it('spawns on lanes, keeps moving and stays inside the city', () => {
    const rng = new Rng(5);
    const cars = spawnTraffic(rng, 20, 1);
    expect(cars.length).toBeGreaterThan(10);
    for (let i = 0; i < 60 * 90; i++) stepTraffic(cars, rng, 1 / 60, []);
    for (const c of cars) {
      expect(Math.abs(c.x)).toBeLessThan(HALF + 10);
      expect(Math.abs(c.z)).toBeLessThan(HALF + 10);
      expect(Number.isFinite(c.x + c.z)).toBe(true);
    }
    expect(cars.filter((c) => c.speed > 3).length).toBeGreaterThan(cars.length / 2);
  });
  it('brakes for an obstacle ahead', () => {
    const rng = new Rng(2);
    const [c] = spawnTraffic(rng, 1, 1);
    const car = c!;
    car.speed = car.cruise;
    const ob = { x: car.x + Math.sin(car.heading) * 8, z: car.z + Math.cos(car.heading) * 8, r: 1.5 };
    for (let i = 0; i < 120; i++) stepTraffic([car], rng, 1 / 60, [ob]);
    expect(car.speed).toBeLessThan(2);
  });
  it('pedestrians stay on the sidewalk ring', () => {
    const rng = new Rng(9);
    const peds = spawnPeds(rng, 10, 1);
    for (let i = 0; i < 600; i++) stepPeds(peds, 0.1, rng, []);
    for (const p of peds) {
      const dx = Math.abs(p.x - (p.bi - 3.5) * 52), dz = Math.abs(p.z - (p.bk - 3.5) * 52);
      expect(Math.max(dx, dz)).toBeCloseTo(SIDEWALK_R, 3);
    }
  });
});

describe('missions', () => {
  it('starts a job at a spot, pays on arrival and ranks up', () => {
    const rng = new Rng(3);
    const m = createMissions(rng);
    expect(m.spots.length).toBeGreaterThanOrEqual(4);
    const spot = m.spots[0]!;
    expect(stepMissions(m, rng, 0.1, { x: spot.x, z: spot.z }, 0, 1)).toBe(0);
    expect(m.active).not.toBeNull();
    const a = m.active!;
    expect(a.timeTotal).toBeGreaterThan(JOB_INFO[a.kind].slack);
    let pay = 0;
    for (const w of a.waypoints) pay += stepMissions(m, rng, 0.1, w, 0, 2);
    expect(m.active).toBeNull();
    expect(pay).toBeGreaterThan(a.payout);
    expect(m.deliveries).toBe(1);
    expect(spot.cooldown).toBeGreaterThan(0);
    expect(rankOf(4)).toBe(3);
  });
  it('fails on timeout and penalises crashes', () => {
    const rng = new Rng(4);
    const m = createMissions(rng);
    const spot = m.spots[0]!;
    startMission(m, spot, rng, 0, 0);
    const t0 = m.active!.timeLeft;
    stepMissions(m, rng, 1, { x: 0, z: 0 }, 2, 1);
    expect(m.active!.timeLeft).toBeCloseTo(t0 - 1 - 2 * CRASH_PENALTY, 5);
    for (let i = 0; i < 400 && m.active; i++) stepMissions(m, rng, 1, { x: 0, z: 0 }, 2, 2 + i);
    expect(m.active).toBeNull();
    expect(m.failures).toBe(1);
    expect(m.toast?.ok).toBe(false);
  });
  it('does not restart during cooldown, and spots are outside the start radius', () => {
    const rng = new Rng(4);
    const m = createMissions(rng);
    const spot = m.spots[0]!;
    spot.cooldown = 5;
    stepMissions(m, rng, 0.1, { x: spot.x, z: spot.z }, 0, 0);
    expect(m.active).toBeNull();
    expect(Math.hypot(m.spots[1]!.x - spot.x, m.spots[1]!.z - spot.z)).toBeGreaterThan(SPOT_RADIUS);
  });
});

describe('world integration', () => {
  it('vehicles have kinds with distinct handling; the spawn car is a sedan', () => {
    const s = createState(1);
    expect(s.vehicles[0]!.kind).toBe('sedan');
    expect(new Set(s.vehicles.map((v) => v.kind)).size).toBeGreaterThan(2);
    expect(VEHICLE_SPECS.bike.maxSpeed).toBeGreaterThan(VEHICLE_SPECS.truck.maxSpeed);
  });
  it('simulates traffic, peds and the clock through step()', () => {
    const s = createState(1);
    const h0 = s.world.hour;
    for (let i = 0; i < 600; i++) step(s, 1 / 60);
    expect(s.world.hour).toBeGreaterThan(h0);
    expect(s.world.traffic.some((c) => c.speed > 1)).toBe(true);
  });
});

describe('day/night', () => {
  it('is bright at noon and dark at midnight; wraps hours', () => {
    expect(lightingAt(12).night).toBe(0);
    expect(lightingAt(0).night).toBe(1);
    expect(lightingAt(36).night).toBeCloseTo(lightingAt(12).night);
    expect(lightingAt(12).sunIntensity).toBeGreaterThan(lightingAt(23).sunIntensity);
    expect(clockText(13.5)).toBe('13:30');
  });
});
