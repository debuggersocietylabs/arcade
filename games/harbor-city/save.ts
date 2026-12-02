import { VEHICLE_KINDS, type VehicleKind } from './logic';
import { WEAPON_ORDER, WEAPONS, type WeaponId } from './law';
/** Persisted progress (localStorage). Pure helpers + guarded storage so tests and private windows are safe. */
export const SAVE_KEY = 'arcade:harbor-city:save';

export interface Save { arsenal?: Partial<Record<WeaponId,{ammo:number;reserve:number}>>; equipped?: WeaponId; ownedWeapons: WeaponId[]; ownedVehicles: VehicleKind[]; v: 1; cash: number; deliveries: number; earned: number; paint: Record<string, string>; upgrades: { engine: number; tires: number } }
export const emptySave = (): Save => ({ ownedWeapons: [], ownedVehicles: [], v: 1, cash: 0, deliveries: 0, earned: 0, paint: {}, upgrades: { engine: 0, tires: 0 } });

export function parseSave(raw: string | null): Save {
  if (!raw) return emptySave();
  try {
    const j = JSON.parse(raw) as Partial<Save>;
    const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0);
    const paint: Record<string, string> = {};
    if (j.paint && typeof j.paint === 'object') {
      for (const [k, v] of Object.entries(j.paint)) if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) paint[k] = v;
    }
    const lvl = (n: unknown) => Math.min(3, num(n));
    const up = (j.upgrades ?? {}) as Partial<Save['upgrades']>;
    const arsenal: Save['arsenal'] = {};
    if (j.arsenal && typeof j.arsenal === 'object') {
      for (const id of WEAPON_ORDER) {
        const slot=j.arsenal[id];
        if(slot && typeof slot==='object') arsenal[id]={ammo:Math.min(WEAPONS[id].mag,num(slot.ammo)),reserve:Math.min(9999,num(slot.reserve))};
      }
    }
    const inventory = Object.keys(arsenal).length ? {arsenal,equipped:WEAPON_ORDER.includes(j.equipped!)?j.equipped:undefined} : {};
    return { ...inventory, ownedWeapons: WEAPON_ORDER.filter(id => Array.isArray(j.ownedWeapons) && j.ownedWeapons.includes(id)), ownedVehicles: Array.isArray(j.ownedVehicles) ? [...new Set(j.ownedVehicles.filter(id => VEHICLE_KINDS.includes(id)))] : [], v: 1, cash: num(j.cash), deliveries: num(j.deliveries), earned: num(j.earned), paint, upgrades: { engine: lvl(up.engine), tires: lvl(up.tires) } };
  } catch { return emptySave(); }
}

export function loadSave(): Save {
  try { return parseSave(localStorage.getItem(SAVE_KEY)); } catch { return emptySave(); }
}
export function writeSave(s: Save): void {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
