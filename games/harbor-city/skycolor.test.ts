import { describe, expect, it } from 'vitest';
import { lightingAt } from './daynight';
import { skyAt, zenithOf } from './skycolor';

describe('sky colour', () => {
  it('is bluer and darker at the zenith than the horizon by day', () => {
    const L = lightingAt(12);
    const h = skyAt(L, 0, 0), z = skyAt(L, 1, 0);
    expect(z[2]).toBeGreaterThan(z[0]);
    expect(z[0] + z[1] + z[2]).toBeLessThan(h[0] + h[1] + h[2]);
  });
  it('night is darker than day', () => {
    const sum = (c: number[]) => c[0]! + c[1]! + c[2]!;
    expect(sum(zenithOf(lightingAt(0)))).toBeLessThan(sum(zenithOf(lightingAt(12))) / 4);
  });
  it('shows a sun glow only towards the sun and only by day', () => {
    const day = lightingAt(12);
    expect(skyAt(day, 0.3, 1)[0]).toBeGreaterThan(skyAt(day, 0.3, -1)[0]);
    const night = lightingAt(0);
    expect(skyAt(night, 0.3, 1)[1]).toBeLessThan(0.3);
  });
  it('overcast reduces saturation', () => {
    const L = lightingAt(12);
    const clear = skyAt(L, 0.8, 0), grey = skyAt(L, 0.8, 0, 1);
    expect(Math.max(...grey) - Math.min(...grey)).toBeLessThan(Math.max(...clear) - Math.min(...clear));
  });
});
