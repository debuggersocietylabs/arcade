/** Data-driven harbor practice yard: open entrance to the north, steel targets and a concrete backstop. */
export const TRAINING_YARD = { name: 'Harbor Training Yard', x: 0, z: -271, w: 24, d: 26, lineZ: -264 };
export const TRAINING_TARGETS = [-6, 0, 6].map((x, id) => ({id, x, y: 1.6 + id * 0.25, z: -280, radius: 0.48}));
export const TRAINING_COVER = [
  {x: 0, z: -284, w: 24, d: 0.7, h: 3.2, y: 0.2, tint: 0, prop: true},
  {x: -12, z: -273, w: 0.7, d: 22, h: 2.2, y: 0.2, tint: 0, prop: true},
  {x: 12, z: -273, w: 0.7, d: 22, h: 2.2, y: 0.2, tint: 0, prop: true},
  {x: -5, z: -268, w: 1.95, d: 0.81, h: 1.05, y: 0.2, tint: 0, prop: true},
  {x: 5, z: -268, w: 2.97, d: 1.24, h: 1.6, y: 0.2, tint: 0, prop: true},
];
export function overlapsTrainingYard(b: {x:number;z:number;w:number;d:number}): boolean {
  return Math.abs(b.x-TRAINING_YARD.x)<(b.w+TRAINING_YARD.w)/2+2 && Math.abs(b.z-TRAINING_YARD.z)<(b.d+TRAINING_YARD.d)/2+2;
}
