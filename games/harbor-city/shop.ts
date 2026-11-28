import { BLOCKS, blockCenter, roadLine } from './logic';

/** Paint shop: drive a car into the booth to respray it. Pure rules. */
export const PAINT_COST = 60;
export const PAINT_COLORS = ['#e63946', '#f4a261', '#2a9d8f', '#4cc9f0', '#f1c40f', '#9b5de5', '#f8f9fa', '#ff6b9d', '#6ab04c', '#2d3142'];
export const SHOP_RADIUS = 5;

export interface Shop { x: number; z: number; cooldown: number }
/** A pull-in on the west kerb of the first N-S avenue east of the centre, mid-block (clear of junctions and parked cars). */
export const createShop = (): Shop => ({ x: roadLine(BLOCKS / 2 + 1) - 4.4, z: blockCenter(BLOCKS / 2), cooldown: 0 });

/** Next paint colour after `current` (wraps). Unknown colours start from the first. */
export function nextColor(current: string | undefined): string {
  const i = PAINT_COLORS.findIndex((c) => c.toLowerCase() === (current ?? '').toLowerCase());
  return PAINT_COLORS[(i + 1) % PAINT_COLORS.length]!;
}

export type PaintResult = { ok: true; color: string; cost: number } | { ok: false; reason: 'cash' | 'cooldown' | 'far' };

/** Try to respray a car at the shop. Caller deducts `cost` and records the colour. */
export function tryPaint(shop: Shop, car: { x: number; z: number; speed: number }, cash: number, current: string | undefined): PaintResult {
  if (Math.hypot(car.x - shop.x, car.z - shop.z) > SHOP_RADIUS || Math.abs(car.speed) > 14) return { ok: false, reason: 'far' };
  if (shop.cooldown > 0) return { ok: false, reason: 'cooldown' };
  if (cash < PAINT_COST) return { ok: false, reason: 'cash' };
  return { ok: true, color: nextColor(current), cost: PAINT_COST };
}
