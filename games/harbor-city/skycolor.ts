/** Pure sky gradient maths (no Babylon): colour of the dome at a given height and angle from the sun. */
import type { Lighting } from './daynight';

export type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Zenith colour: deeper blue by day, near black at night, dusky at the horizon hours. */
export function zenithOf(L: Lighting): RGB {
  const day: RGB = [0.16, 0.38, 0.8], night: RGB = [0.01, 0.02, 0.07];
  const base = mix(day, night, L.night);
  // Warm the zenith slightly at dawn/dusk (night between 0.2 and 0.9 and the horizon is orange).
  const twilight = Math.max(0, 1 - Math.abs(L.night - 0.55) / 0.45);
  return mix(base, [0.28, 0.2, 0.42], twilight * 0.45);
}

/**
 * Colour of a sky point. `elev` = 0 at the horizon .. 1 at the zenith; `sunDot` = cosine of the angle to the sun.
 * `overcast` 0..1 flattens everything to grey.
 */
export function skyAt(L: Lighting, elev: number, sunDot: number, overcast = 0): RGB {
  const horizon = L.sky, zen = zenithOf(L);
  const e = Math.pow(Math.max(0, Math.min(1, elev)), 0.55);
  let c = mix(horizon, zen, e);
  const glow = Math.pow(Math.max(0, sunDot), 14) * (1 - L.night * 0.85) * (1 - overcast);
  const disc = Math.pow(Math.max(0, sunDot), 600) * (1 - L.night) * (1 - overcast);
  c = mix(c, [1, 0.86, 0.6], Math.min(0.7, glow * 0.7));
  c = mix(c, [1, 1, 0.95], Math.min(1, disc * 2));
  if (overcast > 0) {
    const g = (horizon[0] + horizon[1] + horizon[2]) / 3 * (0.8 + 0.2 * (1 - e));
    c = mix(c, [g, g, g * 1.04], overcast * 0.75);
  }
  return c;
}
