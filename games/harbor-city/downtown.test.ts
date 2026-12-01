import { describe, expect, it } from 'vitest';
import { planDowntown, MAX_FOOTPRINT, TOWER_MODELS } from './downtown';
import { createState, resolveBuildings, blockCenter } from './logic';

describe('downtown', () => {
  it('fits every tower inside its 40 m block, tallest in the middle', () => {
    const towers = planDowntown();
    expect(towers.length).toBeGreaterThanOrEqual(12);
    for (const t of towers) {
      expect(Math.max(t.w, t.d)).toBeLessThanOrEqual(MAX_FOOTPRINT + 0.01);
      expect(TOWER_MODELS[t.model]).toBeDefined();
    }
    const tallest = [...towers].sort((a, b) => b.h - a.h)[0]!;
    expect(Math.abs(tallest.x)).toBeLessThan(40);
    expect(tallest.h).toBeGreaterThan(95);
  });
  it('is part of the world: colliders exist, spawn stays free, one tower per block', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = createState(seed);
      expect(s.towers.length).toBe(planDowntown().length);
      for (const t of s.towers) {
        expect(resolveBuildings(s.buildings, { x: t.x, z: t.z }, 0.5), `seed ${seed}`).toBe(true);
        expect(s.parks.some((p) => p.x === t.x && p.z === t.z)).toBe(false);
        expect(s.buildings.filter((b) => !b.prop && Math.abs(b.x - t.x) < 20 && Math.abs(b.z - t.z) < 20)).toHaveLength(0);
      }
      expect(resolveBuildings(s.buildings, { x: 0, z: 0 }, 0.5)).toBe(false);
      for (const v of s.vehicles) expect(resolveBuildings(s.buildings, { x: v.x, z: v.z }, 1.7)).toBe(false);
    }
    expect(blockCenter(3)).toBeLessThan(0);
  });
});
