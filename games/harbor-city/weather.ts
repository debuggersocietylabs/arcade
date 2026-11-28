/** Weather: pure rules. Rain intensity is a smooth function of world time so it is deterministic per seed. */

export const WEATHER_PERIOD = 300; // seconds between the middle of one front and the next (average)

/** Rain amount 0..1 at world time t (seconds) for a seed. Clear skies about 60% of the time. */
export function rainAt(t: number, seed: number): number {
  const a = Math.sin((t / WEATHER_PERIOD) * Math.PI * 2 + seed * 1.7);
  const b = Math.sin((t / (WEATHER_PERIOD * 0.37)) * Math.PI * 2 + seed * 0.3) * 0.25;
  const v = a + b - 0.45; // bias to dry weather
  return Math.max(0, Math.min(1, v * 1.6));
}

/** Smoothly chase the target so rain fades in and out instead of popping. */
export function stepRain(current: number, target: number, dt: number): number {
  const k = 1 - Math.exp(-dt * 0.5);
  return current + (target - current) * k;
}

/** Wet roads: grip multiplier for turning (1 dry, down to 0.72 in a downpour). */
export const gripFor = (rain: number) => 1 - 0.28 * rain;
/** Wet roads also lengthen braking and slow acceleration a little. */
export const brakeFor = (rain: number) => 1 - 0.3 * rain;
