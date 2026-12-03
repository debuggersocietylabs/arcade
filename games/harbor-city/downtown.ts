import {TOWER_FOOTPRINTS} from './tower-footprints';
import { BLOCKS, PITCH } from './layout';

const blockCenter = (i: number) => (i - (BLOCKS - 1) / 2) * PITCH;

/** Real tower models from the library (`buildings/downtown-towers.glb`), natural size in metres (origin: footprint centre, ground). */
export const TOWER_MODELS = {
  'modern-5': { w: 35.7, d: 35.7, h: 102.3 },
  'modern-4': { w: 38.7, d: 38.9, h: 80.7 },
  flatiron: { w: 56.5, d: 40.6, h: 85.9 },
  'art-deco': { w: 18, d: 31.3, h: 45.1 },
  classic: { w: 38.8, d: 31.6, h: 44.9 },
  'modern-1': { w: 26.2, d: 23.5, h: 37.1 },
  residential: { w: 36.9, d: 36.9, h: 27.9 },
  public: { w: 35.2, d: 35.2, h: 25.8 },
  mall: { w: 31.7, d: 31.6, h: 17.7 },
} as const;
export type TowerModel = keyof typeof TOWER_MODELS;

export interface Tower { footprint:{x:number;z:number}[]; model: TowerModel; x: number; z: number; /** Uniform scale applied to the model. */ scale: number; yaw: number; w: number; d: number; h: number }

/** Largest footprint edge allowed inside a 40 m block. */
export const MAX_FOOTPRINT = 36;

/** [block i, block k, model, quarter-turns] for the downtown core (centre 4x4 blocks), tallest in the middle. */
const PLAN: [number, number, TowerModel, number][] = [
  [3, 3, 'modern-5', 0], [4, 4, 'modern-4', 0], [3, 4, 'flatiron', 1], [4, 3, 'art-deco', 1],
  [2, 3, 'classic', 0], [2, 4, 'modern-1', 0], [5, 3, 'residential', 0], [5, 4, 'classic', 2],
  [3, 2, 'public', 0], [4, 2, 'mall', 0], [3, 5, 'mall', 2], [4, 5, 'public', 2],
  [2, 2, 'residential', 0], [5, 5, 'residential', 1], [2, 5, 'mall', 1], [5, 2, 'modern-1', 2],
];

export function planDowntown(): Tower[] {
  return PLAN.filter(([i, k]) => i < BLOCKS && k < BLOCKS).map(([i, k, model, q]) => {
    const m = TOWER_MODELS[model];
    const scale = Math.min(1, MAX_FOOTPRINT / Math.max(m.w, m.d));
    const swap = q % 2 === 1;
    return {
      footprint:TOWER_FOOTPRINTS[model].map(([x,z])=>({x:blockCenter(i)+(x*Math.cos(q*Math.PI/2)+z*Math.sin(q*Math.PI/2))*scale,z:blockCenter(k)+(-x*Math.sin(q*Math.PI/2)+z*Math.cos(q*Math.PI/2))*scale})),
      model, x: blockCenter(i), z: blockCenter(k), scale, yaw: (q * Math.PI) / 2,
      w: (swap ? m.d : m.w) * scale, d: (swap ? m.w : m.d) * scale, h: m.h * scale,
    };
  });
}
