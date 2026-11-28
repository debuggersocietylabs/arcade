import { describe, expect, it } from 'vitest';
import { createState, step, interact, VEHICLE_SPECS, type Controls, NO_CONTROLS } from './logic';
import { rainAt, stepRain, gripFor, brakeFor } from './weather';
import { PAINT_COLORS, PAINT_COST, createShop, nextColor, tryPaint } from './shop';
import { emptySave, parseSave } from './save';
import { JOB_INFO } from './missions';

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
    s.player = { x: 0, z: 0, heading: 0 };
    for (let i = 0; i < 40; i++) step(s, 0.02, { ...NO_CONTROLS, steer: 1, camHeading: 0 });
    expect(s.player.x).toBeGreaterThan(2);
    expect(Math.abs(s.player.z)).toBeLessThan(2.5);
    // With the camera looking along +X, "forward" is +X.
    const s2 = createState(1);
    s2.player = { x: 0, z: 0, heading: 0 };
    for (let i = 0; i < 60; i++) step(s2, 0.02, { ...NO_CONTROLS, throttle: 1, camHeading: Math.PI / 2 });
    expect(s2.player.x).toBeGreaterThan(3);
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
