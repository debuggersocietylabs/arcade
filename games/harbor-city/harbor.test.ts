import { describe, expect, it } from 'vitest';
import { QUAY_START, QUAY_Z, harborColliders, harborLayout } from './harbor';
import { HALF, WORLD_LIMIT, Z_MIN, clampWorld, createState } from './logic';

describe('harbor district', () => {
  it('is deterministic and lies south of the street grid', () => {
    const a = harborLayout(5), b = harborLayout(5);
    expect(a).toEqual(b);
    expect(a.warehouses.length).toBeGreaterThan(3);
    expect(a.containers.length).toBeGreaterThan(20);
    for (const w of a.warehouses) expect(w.z + w.d / 2).toBeLessThan(QUAY_START);
    for (const c of a.containers) { expect(c.z).toBeLessThan(QUAY_START); expect(c.z).toBeGreaterThan(QUAY_Z); }
  });
  it('keeps solids inside the world and the world reaches the quay', () => {
    const cols = harborColliders(harborLayout(2));
    for (const b of cols) { expect(Math.abs(b.x) + b.w / 2).toBeLessThan(WORLD_LIMIT + 2); expect(b.z - b.d / 2).toBeGreaterThan(Z_MIN); }
    const p = { x: 0, z: -9999 };
    clampWorld(p);
    expect(p.z).toBe(Z_MIN);
    expect(Z_MIN).toBeLessThan(-HALF);
  });
  it('is part of the playable world state', () => {
    const s = createState(1);
    expect(s.buildings.some((b) => b.z < -HALF - 20)).toBe(true);
    expect(s.pickups.some((p) => p.z < -HALF - 20)).toBe(true);
  });
});
