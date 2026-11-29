import { BLOCKS, blockCenter, roadLine } from './logic';

/** Garage: spend cash on engine and handling upgrades that apply to every car you drive. Pure rules. */
export const GARAGE_RADIUS = 6;
export const MAX_LEVEL = 3;
export type UpgradeKind = 'engine' | 'tires';
export interface Upgrades { engine: number; tires: number }
export const noUpgrades = (): Upgrades => ({ engine: 0, tires: 0 });

export interface Garage { x: number; z: number }
/** On the west kerb of the first avenue west of the centre, mid-block (clear of junctions). */
export const createGarage = (): Garage => ({ x: roadLine(BLOCKS / 2 - 1) - 4.4, z: blockCenter(BLOCKS / 2 - 1) });

export const UPGRADE_INFO: Record<UpgradeKind, { label: string; blurb: string; costs: number[] }> = {
  engine: { label: 'Engine', blurb: '+8% top speed & +10% acceleration per level', costs: [150, 320, 600] },
  tires: { label: 'Tyres', blurb: '+9% steering grip per level (less skid in the wet)', costs: [100, 240, 480] },
};

export const nextCost = (u: Upgrades, k: UpgradeKind): number | null => (u[k] >= MAX_LEVEL ? null : UPGRADE_INFO[k].costs[u[k]]!);

export type BuyResult = { ok: true; cost: number } | { ok: false; reason: 'max' | 'cash' };
/** Buy the next level of an upgrade. The caller deducts `cost`; `u` is updated on success. */
export function buyUpgrade(u: Upgrades, k: UpgradeKind, cash: number): BuyResult {
  const cost = nextCost(u, k);
  if (cost === null) return { ok: false, reason: 'max' };
  if (cash < cost) return { ok: false, reason: 'cash' };
  u[k]++;
  return { ok: true, cost };
}

export const speedMult = (u: Upgrades) => 1 + 0.08 * u.engine;
export const accelMult = (u: Upgrades) => 1 + 0.1 * u.engine;
export const turnMult = (u: Upgrades) => 1 + 0.09 * u.tires;
/** Wet-road grip loss is softened by good tyres. */
export const wetGrip = (wet: number, u: Upgrades) => Math.min(1, 1 - (1 - wet) * (1 - 0.25 * u.tires));

export const inGarage = (g: Garage, p: { x: number; z: number; speed?: number }) =>
  Math.hypot(p.x - g.x, p.z - g.z) < GARAGE_RADIUS && Math.abs(p.speed ?? 0) < 6;
