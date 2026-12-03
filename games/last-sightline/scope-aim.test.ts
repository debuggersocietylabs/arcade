import { describe, expect, it } from 'vitest';
import { AIM_RADIANS_PER_WIDTH, panScopedAim } from './scope-aim';

describe('direct scoped angular input', () => {
  const start = {yaw: 0.2, pitch: 0.4};
  it('applies a stable turn immediately and reverses without a trailing offset', () => {
    const right = panScopedAim(start, 0.1, 0, 16 / 9);
    expect(right.yaw - start.yaw).toBeGreaterThan(0.13);
    expect(right.yaw - start.yaw).toBeLessThan(0.14);
    expect(right.pitch).toBe(start.pitch);
    expect(panScopedAim(right, -0.1, 0, 16 / 9).yaw).toBeCloseTo(start.yaw, 12);
    expect(panScopedAim(right, 0, 0, 16 / 9)).toEqual(right);
    expect(start).toEqual({yaw: 0.2, pitch: 0.4});
  });
  it('gives identical results for one coalesced event or one hundred small events', () => {
    const coarse = panScopedAim(start, 0.2, 0.1, 16 / 9);
    let fine = start;
    for (let i = 0; i < 100; i++) fine = panScopedAim(fine, 0.002, 0.001, 16 / 9);
    expect(fine.yaw).toBeCloseTo(coarse.yaw, 12);
    expect(fine.pitch).toBeCloseTo(coarse.pitch, 12);
  });
  it.each([[1280, 720], [960, 600], [390, 844]])('matches horizontal and vertical gain per pixel at %sx%s', (width, height) => {
    const right = panScopedAim(start, 50 / width, 0, width / height);
    const down = panScopedAim(start, 0, 50 / height, width / height);
    expect(right.yaw - start.yaw).toBeCloseTo(down.pitch - start.pitch, 12);
    expect(right.yaw - start.yaw).toBeCloseTo(50 / width * AIM_RADIANS_PER_WIDTH, 12);
  });
  it('keeps the existing rooftop pitch limits', () => {
    expect(panScopedAim(start, 0, 100, 1).pitch).toBe(1.35);
    expect(panScopedAim(start, 0, -100, 1).pitch).toBe(-0.1);
  });
  it('does not propagate invalid pointer dimensions into the camera', () => {
    for (const args of [[NaN, 0, 1], [0, Infinity, 1], [0.1, 0.1, 0], [0, 0, -1]]) {
      expect(panScopedAim(start, args[0]!, args[1]!, args[2]!)).toEqual(start);
    }
  });
});
