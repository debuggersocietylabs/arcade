/** Pure day/night cycle: hour of day -> lighting parameters. No Babylon, no DOM. */

export const DAY_SECONDS = 480; // one full 24h cycle in real seconds
export const START_HOUR = 9;

export interface Lighting {
  /** 0 = full day, 1 = full night (drives lit windows, street lights, headlights). */
  night: number;
  sunIntensity: number;
  ambient: number;
  /** Sky / fog colour as 0..1 RGB. */
  sky: [number, number, number];
  /** Sun direction (pointing from the sun toward the ground). */
  sunDir: [number, number, number];
}

type Key = { h: number; sky: [number, number, number]; ambient: number; sun: number; night: number };
const hex = (c: number): [number, number, number] => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
const KEYS: Key[] = [
  { h: 0, sky: hex(0x0a1030), ambient: 0.32, sun: 0.05, night: 1 },
  { h: 5, sky: hex(0x101a44), ambient: 0.34, sun: 0.05, night: 1 },
  { h: 6.5, sky: hex(0xf2a07b), ambient: 0.5, sun: 0.45, night: 0.5 },
  { h: 8.5, sky: hex(0x9fd0ff), ambient: 0.72, sun: 0.85, night: 0 },
  { h: 16, sky: hex(0x9fd0ff), ambient: 0.72, sun: 0.85, night: 0 },
  { h: 18, sky: hex(0xff9466), ambient: 0.52, sun: 0.5, night: 0.35 },
  { h: 19.5, sky: hex(0x3a2d5c), ambient: 0.38, sun: 0.15, night: 0.85 },
  { h: 21, sky: hex(0x0a1030), ambient: 0.32, sun: 0.05, night: 1 },
  { h: 24, sky: hex(0x0a1030), ambient: 0.32, sun: 0.05, night: 1 },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const wrapHour = (h: number) => ((h % 24) + 24) % 24;

export function lightingAt(hourRaw: number): Lighting {
  const hour = wrapHour(hourRaw);
  let i = 0;
  while (i < KEYS.length - 2 && hour >= KEYS[i + 1]!.h) i++;
  const a = KEYS[i]!, b = KEYS[i + 1]!;
  const t = (hour - a.h) / (b.h - a.h);
  // Sun travels east -> west over 6h..18h; below the horizon at night.
  const ang = ((hour - 6) / 12) * Math.PI;
  const elev = Math.sin(ang);
  return {
    night: lerp(a.night, b.night, t),
    sunIntensity: lerp(a.sun, b.sun, t),
    ambient: lerp(a.ambient, b.ambient, t),
    sky: [lerp(a.sky[0], b.sky[0], t), lerp(a.sky[1], b.sky[1], t), lerp(a.sky[2], b.sky[2], t)],
    sunDir: [-Math.cos(ang) * 0.8, -Math.max(0.25, Math.abs(elev)), -0.35],
  };
}

export const clockText = (hour: number) => {
  const h = Math.floor(wrapHour(hour));
  const m = Math.floor((wrapHour(hour) - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
