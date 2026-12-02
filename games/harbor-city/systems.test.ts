import { describe, expect, it } from 'vitest';
import { createState, step, interact, VEHICLE_SPECS, type Controls, NO_CONTROLS } from './logic';
import { rainAt, stepRain, gripFor, brakeFor } from './weather';
import { PAINT_COLORS, PAINT_COST, createShop, nextColor, tryPaint } from './shop';
import { emptySave, parseSave } from './save';
import { JOB_INFO, startMission, stepMissions } from './missions';

describe('weather', () => {
  it('rain stays in 0..1, is deterministic, and clear weather is common', () => {
    let dry = 0;
    for (let t = 0; t < 3000; t += 10) {
      const r = rainAt(t, 3);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(1);
      expect(rainAt(t, 3)).toBe(r);
      if (r === 0) dry++;
    }
    expect(dry).toBeGreaterThan(100); // out of 300 samples
    expect(dry).toBeLessThan(290); // it does rain sometimes
  });
  it('rain eases towards its target and wet roads reduce grip', () => {
    let r = 0;
    for (let i = 0; i < 20; i++) r = stepRain(r, 1, 0.1);
    expect(r).toBeGreaterThan(0.3);
    expect(r).toBeLessThan(1);
    expect(gripFor(1)).toBeLessThan(gripFor(0));
    expect(brakeFor(1)).toBeLessThan(brakeFor(0));
  });
  it('a wet road turns the car less than a dry one', () => {
    const turn = (rain: number) => {
      const s = createState(1);
      s.world.rain = rain;
      interact(s);
      const v = s.vehicles[0]!;
      v.speed = 20;
      const h0 = v.heading;
      v.x = 0; v.z = -150; v.heading = 0; // open road (x=0 runs between blocks)
      const c: Controls = { ...NO_CONTROLS, steer: 1 };
      s.world.rain = rain;
      for (let i = 0; i < 20; i++) { s.world.rain = rain; step(s, 0.02, c); }
      return Math.abs(v.heading - h0);
    };
    expect(turn(1)).toBeLessThan(turn(0));
  });
});

describe('camera-relative walking', () => {
  it('pushing right walks toward screen-right, whatever the player faces', () => {
    const s = createState(1);
    s.vehicles = []; // Isolate camera-relative movement from the parked spawn car's bumper.
    s.player = { x: 0, z: 0, heading: 0 };
    for (let i = 0; i < 40; i++) step(s, 0.02, { ...NO_CONTROLS, steer: 1, camHeading: 0 });
    expect(s.player.x).toBeGreaterThan(1.4); // 0.8 s at the revised 2 m/s walk speed, allowing the initial turn.
    expect(Math.abs(s.player.z)).toBeLessThan(0.4);
    // With the camera looking along +X, "forward" is +X.
    const s2 = createState(1);
    s2.vehicles = [];
    s2.player = { x: 0, z: 0, heading: 0 };
    for (let i = 0; i < 60; i++) step(s2, 0.02, { ...NO_CONTROLS, throttle: 1, camHeading: Math.PI / 2 });
    expect(s2.player.x).toBeGreaterThan(2.2);
    expect(Math.abs(s2.player.z)).toBeLessThan(0.4);
  });
  it('tank controls still work without camHeading', () => {
    const s = createState(1);
    s.player = { x: 0, z: 0, heading: 0 };
    step(s, 0.1, { ...NO_CONTROLS, steer: 1 });
    expect(s.player.heading).toBeGreaterThan(0);
  });
});

describe('paint shop and save', () => {
  it('respray cycles colours, needs cash and a car at the booth', () => {
    const shop = createShop();
    const car = { x: shop.x, z: shop.z, speed: 3 };
    expect(tryPaint(shop, { ...car, x: shop.x + 50 }, 999, undefined)).toEqual({ ok: false, reason: 'far' });
    expect(tryPaint(shop, car, PAINT_COST - 1, undefined)).toEqual({ ok: false, reason: 'cash' });
    const r = tryPaint(shop, car, PAINT_COST, PAINT_COLORS[0]);
    expect(r).toEqual({ ok: true, color: PAINT_COLORS[1], cost: PAINT_COST });
    shop.cooldown = 2;
    expect(tryPaint(shop, car, 999, undefined)).toEqual({ ok: false, reason: 'cooldown' });
    expect(nextColor(PAINT_COLORS[PAINT_COLORS.length - 1])).toBe(PAINT_COLORS[0]);
  });
  it('save parsing is tolerant of junk', () => {
    expect(parseSave(null)).toEqual(emptySave());
    expect(parseSave('not json')).toEqual(emptySave());
    const s = parseSave(JSON.stringify({ cash: 120.7, deliveries: -4, paint: { sedan: '#ff0000', bad: 'red' } }));
    expect(s.cash).toBe(120);
    expect(s.deliveries).toBe(0);
    expect(s.paint).toEqual({ sedan: '#ff0000' });
  });
});

describe('job kinds', () => {
  it('taxi fares are two-stop jobs and the city offers them', () => {
    expect(JOB_INFO.fare.stops).toBe(2);
    const kinds = createState(1).world.missions.spots.map((s) => s.kind);
    expect(kinds).toContain('fare');
    expect(VEHICLE_SPECS.taxi.maxSpeed).toBeGreaterThan(0);
  });
});

import { MAX_LEVEL, accelMult, buyUpgrade, createGarage, inGarage, nextCost, noUpgrades, speedMult, wetGrip } from './garage';
import { createState as mk, step as stepState } from './logic';

describe('garage upgrades', () => {
  it('buys levels in order, charges the price and stops at the maximum', () => {
    const u = noUpgrades();
    expect(buyUpgrade(u, 'engine', 10)).toEqual({ ok: false, reason: 'cash' });
    const r = buyUpgrade(u, 'engine', 1000);
    expect(r).toEqual({ ok: true, cost: 150 });
    expect(u.engine).toBe(1);
    for (let i = 1; i < MAX_LEVEL; i++) buyUpgrade(u, 'engine', 1e6);
    expect(nextCost(u, 'engine')).toBeNull();
    expect(buyUpgrade(u, 'engine', 1e6)).toEqual({ ok: false, reason: 'max' });
  });
  it('upgrades scale performance and soften wet roads', () => {
    expect(speedMult({ engine: 3, tires: 0 })).toBeCloseTo(1.24);
    expect(accelMult(noUpgrades())).toBe(1);
    expect(wetGrip(0.72, { engine: 0, tires: 3 })).toBeGreaterThan(0.72);
    expect(wetGrip(1, { engine: 0, tires: 3 })).toBe(1);
  });
  it('an upgraded car reaches a higher top speed', () => {
    const top = (engine: number) => {
      const s = mk(1);
      s.upgrades = { engine, tires: 0 };
      s.mode = 'driving'; s.vehicleId = 1; s.vehicles[0]!.occupied = true;
      Object.assign(s.vehicles[0]!, { x: -400, z: -400, heading: 0 });
      let best = 0;
      for (let i = 0; i < 400; i++) { s.vehicles[0]!.z = Math.min(s.vehicles[0]!.z, 300); stepState(s, 0.05, { throttle: 1, steer: 0, handbrake: false, run: false }); best = Math.max(best, s.vehicles[0]!.speed); }
      return best;
    };
    expect(top(3)).toBeGreaterThan(top(0) * 1.1);
  });
  it('garage sits on the map and only works when slow', () => {
    const g = createGarage();
    expect(inGarage(g, { x: g.x, z: g.z, speed: 2 })).toBe(true);
    expect(inGarage(g, { x: g.x, z: g.z, speed: 20 })).toBe(false);
    expect(inGarage(g, { x: g.x + 50, z: g.z })).toBe(false);
  });
});

describe('checkpoint races', () => {
  it('are five short legs with a time refund per checkpoint', () => {
    expect(JOB_INFO.race.stops).toBe(5);
    expect(JOB_INFO.race.stopBonus).toBeGreaterThan(0);
    const s = mk(1);
    const kinds = s.world.missions.spots.map((p) => p.kind);
    expect(kinds).toContain('race');
    const spot = s.world.missions.spots.find((p) => p.kind === 'race')!;
    const m = startMission(s.world.missions, spot, s.world.rng, 0, 0);
    expect(m.waypoints).toHaveLength(5);
    const before = m.timeLeft;
    stepMissions(s.world.missions, s.world.rng, 0.01, m.waypoints[0]!, 0, 1);
    expect(m.timeLeft).toBeGreaterThan(before);
  });
});

import { signalFor, mayGo, CYCLE } from './lights';
import { stepTraffic, spawnTraffic } from './traffic';
import { Rng } from '@shared/rng';

describe('traffic lights', () => {
  it('alternate so cross traffic is never green together', () => {
    for (let t = 0; t < CYCLE * 2; t += 0.25) expect(mayGo('x', t) && mayGo('z', t) && signalFor('x', t) === 'green' && signalFor('z', t) === 'green').toBe(false);
    for (let t = 0; t < CYCLE; t += 0.25) {
      const z = signalFor('z', t), x = signalFor('x', t);
      expect(!(z === 'green' && x !== 'red')).toBe(true);
    }
  });
  it('a car approaching a red light stops short of the junction', () => {
    const rng = new Rng(5);
    const [car] = spawnTraffic(rng, 1, 1, { x: 9999, z: 9999 });
    // Put it 30 m south of junction line 4 heading north, in the lane for its axis.
    Object.assign(car!, { axis: 'z', dir: 1, heading: 0, x: 2.1, z: -30, nextIdx: 4, laneCoord: 2.1, speed: 10, cruise: 12 });
    // Find a time when north/south is red.
    let t0 = 0; while (signalFor('z', t0) !== 'red') t0 += 0.5;
    let t = t0; 
    for (let i = 0; i < 160 && signalFor('z', t) === 'red'; i++, t += 0.05) stepTraffic([car!], rng, 0.05, [], t);
    expect(car!.z).toBeLessThan(-4);
    expect(car!.speed).toBeLessThan(1.5);
  });
});
