/** Traffic lights: one shared signal phase for the whole grid (pure). North/south traffic ('z') and east/west ('x') alternate. */
export const GREEN = 9;
export const AMBER = 1.6;
export const ALL_RED = 1.2;
export const CYCLE = 2 * (GREEN + AMBER + ALL_RED);
export type Signal = 'green' | 'amber' | 'red';

export function signalFor(axis: 'x' | 'z', time: number): Signal {
  // Offset east/west by half a cycle so one axis is always red while the other is green or amber.
  const t = (((axis === 'z' ? time : time + CYCLE / 2) % CYCLE) + CYCLE) % CYCLE;
  if (t < GREEN) return 'green';
  if (t < GREEN + AMBER) return 'amber';
  return 'red';
}
export const mayGo = (axis: 'x' | 'z', time: number) => signalFor(axis, time) !== 'red';
export const SIGNAL_COLOR: Record<Signal, [number, number, number]> = { green: [0.2, 1, 0.45], amber: [1, 0.75, 0.15], red: [1, 0.2, 0.2] };
