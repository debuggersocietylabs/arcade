import {overlapsFreightAccess} from './freight';
import { overlapsTrainingYard } from './training';
import { Rng } from '@shared/rng';
import { HALF, ROAD, WORLD_LIMIT, Z_MIN } from './layout';
import type { Building } from './logic';

/**
 * The harbor district: a quay south of the street grid with warehouses, stacked shipping containers,
 * two gantry cranes, wooden piers and moored buoys. Pure data; deterministic per seed.
 */
export const QUAY_Z = Z_MIN; // the edge of the quay; water lies beyond it
export const QUAY_START = -(HALF + ROAD / 2 + 4); // the sidewalk ends here
export const WATER_DEPTH = 220;

export interface Container { x: number; z: number; y: number; w: number; d: number; h: number; color: number; yaw: 0 | 1 }
export interface Crane { x: number; z: number }
export interface HarborLayout {
  warehouses: Building[];
  containers: Container[];
  cranes: Crane[];
  piers: { x: number; z: number }[];
  buoys: { x: number; z: number }[];
  cash: { x: number; z: number; value: number }[];
}
export const CONTAINER_COLORS = ['#b5483a', '#2f6f8f', '#d6a02c', '#4f7a4a', '#8a8f98'];

export function harborLayout(seed: number): HarborLayout {
  const rng = new Rng(seed * 31 + 4242);
  const warehouses: Building[] = [];
  const containers: Container[] = [];
  const west = -WORLD_LIMIT + 14, east = WORLD_LIMIT - 14;
  // Row of warehouses along the city side of the quay.
  let x = west;
  while (x < east - 40) {
    const w = rng.int(30, 44), d = rng.int(18, 24), h = rng.int(9, 14);
    if (rng.next() < 0.78) warehouses.push({ x: x + w / 2, z: QUAY_START - 12 - d / 2, w, d, h, tint: rng.int(0, 5), prop: false });
    x += w + rng.int(8, 14);
  }
  // Container stacks near the water: blocks of 2 rows x 4 containers, up to 3 high, with aisles between.
  const stackZ = [QUAY_START - 80, QUAY_START - 62];
  for (let bx = west + 10; bx < east - 40; bx += 56) {
    if (rng.next() < 0.25) continue; // gap
    for (const sz of stackZ) {
      for (let i = 0; i < 3; i++) {
        const levels = rng.int(1, 3);
        for (let l = 0; l < levels; l++) containers.push({ x: bx + i * 13.4, z: sz, y: l * 2.6, w: 12.2, d: 2.5, h: 2.6, color: rng.int(0, CONTAINER_COLORS.length - 1), yaw: 0 });
      }
    }
  }
  const cranes: Crane[] = [{ x: west + 90, z: QUAY_Z + 8 }, { x: east - 110, z: QUAY_Z + 8 }];
  const piers = [-150, -70, 40, 130].map((px) => ({ x: px, z: QUAY_Z }));
  const buoys = Array.from({ length: 10 }, () => ({ x: (rng.next() * 2 - 1) * 200, z: QUAY_Z - 30 - rng.next() * 120 }));
  const cash = Array.from({ length: 14 }, () => ({ x: (rng.next() * 2 - 1) * (WORLD_LIMIT - 20), z: QUAY_Z + 10 + rng.next() * 12, value: rng.int(8, 20) * 10 }));
  return { warehouses: warehouses.filter(b => !overlapsTrainingYard(b)&&!overlapsFreightAccess(b)), containers: containers.filter(b => !overlapsTrainingYard(b)&&!overlapsFreightAccess(b)), cranes, piers, buoys, cash };
}

/** Collision boxes for everything solid in the harbor. */
export function harborColliders(h: HarborLayout): Building[] {
  const out: Building[] = [...h.warehouses];
  // Containers collide as whole stacks: one box per column of equal x/z, as tall as its tallest container.
  const col = new Map<string, Building>();
  for (const c of h.containers) {
    const k = `${c.x}|${c.z}`, top = c.y + c.h;
    const b = col.get(k);
    if (b) b.h = Math.max(b.h, top);
    else col.set(k, { x: c.x, z: c.z, w: c.w, d: c.d, h: top, tint: 0, prop: true });
  }
  out.push(...col.values());
  for (const c of h.cranes) {
    for (const lx of [-9, 9]) out.push({ x: c.x + lx, z: c.z, w: 1.6, d: 1.6, h: 20, tint: 0, prop: true });
  }
  return out;
}
