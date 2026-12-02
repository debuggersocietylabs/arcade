import { describe, expect, it } from 'vitest';
import { createState } from './logic';
import { hijack, hijackTarget, HIJACK_HEAT } from './hijack';

describe('hijacking', () => {
  it('needs a traffic car in reach and slow enough', () => {
    const s = createState(3);
    const c = s.world.traffic[0]!;
    s.player = { x: c.x + 20, z: c.z, heading: 0 };
    expect(hijackTarget(s)).toBeUndefined();
    s.player = { x: c.x + 2, z: c.z, heading: 0 };
    c.speed = 25;
    expect(hijackTarget(s)).toBeUndefined();
    c.speed = 6;
    expect(hijackTarget(s)).toBe(c);
  });
  it('takes the car, keeps its kind and speed, adds heat and respawns the traffic slot', () => {
    const s = createState(3);
    const c = s.world.traffic[0]!;
    const { kind, id, x, z } = { ...c };
    c.speed = 7;
    s.player = { x: x + 1.5, z, heading: 0 };
    const n = s.vehicles.length;
    const v = hijack(s)!;
    expect(v.kind).toBe(kind);
    expect(v.speed).toBe(7);
    expect(s.mode).toBe('driving');
    expect(s.vehicleId).toBe(v.id);
    expect(s.vehicles.length).toBe(n + 1);
    expect(s.world.law.heat).toBeGreaterThanOrEqual(HIJACK_HEAT - 0.01);
    expect(c.id).toBe(id);
    expect(c.kind).toBe(kind);
    expect(Math.hypot(c.x - x, c.z - z)).toBeGreaterThan(5);
    expect(s.world.hijacks).toBe(1);
  });
  it('does nothing while driving', () => {
    const s = createState(3);
    s.mode = 'driving';
    expect(hijack(s)).toBeUndefined();
  });
});
