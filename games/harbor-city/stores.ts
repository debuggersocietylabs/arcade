import { bodyContact, bodyOf } from './collision';
import { giveWeapon } from './law';
import type { State, VehicleKind } from './logic';

export const STORES = {
  weapons: { name: 'Harbor Arms', x: -6.8, z: -18, color: '#e6b46b' },
  vehicles: { name: 'Harbor Motors', x: 6.8, z: -26, color: '#72d6bc' },
} as const;
export type StoreId = keyof typeof STORES;
export const OFFERS = [
  { id: 'smg', store: 'weapons', label: 'SMG', cost: 450 },
  { id: 'shotgun', store: 'weapons', label: 'Shotgun', cost: 700 },
  { id: 'ammo', store: 'weapons', label: 'Ammo refill', cost: 40 },
  { id: 'sedan', store: 'vehicles', label: 'Sedan', cost: 1200 },
  { id: 'hatch', store: 'vehicles', label: 'Hot hatch', cost: 1800 },
  { id: 'bike', store: 'vehicles', label: 'Motorcycle', cost: 850 },
] as const;
export type OfferId = (typeof OFFERS)[number]['id'];

export function nearbyStore(s: State): StoreId | undefined {
  if (s.mode !== 'foot') return;
  return (Object.keys(STORES) as StoreId[]).find(id => Math.hypot(s.player.x-STORES[id].x,s.player.z-STORES[id].z)<3.2);
}

export function offerOwned(s: State, id: OfferId): boolean {
  return id === 'smg' || id === 'shotgun' ? s.world.law.owned[id] : id !== 'ammo' && s.ownedVehicles.includes(id);
}

/** Deliver purchased cars on a clear stretch of the avenue, away from the shop entrance. */
export function deliverVehicle(s: State, kind: VehicleKind): boolean {
  for (let i=0; i<18; i++) {
    const candidate = {id:s.nextId,kind,x:2.7,z:-33-i*7,heading:0,speed:0,color:'#335e6b',occupied:false};
    const body = bodyOf(candidate);
    if (s.vehicles.some(v=>bodyContact(body,bodyOf(v)))) continue;
    if (s.world.traffic.some(v=>bodyContact(body,bodyOf(v)))) continue;
    if (s.buildings.some(b=>bodyContact(body,{...b,heading:0,halfWidth:b.w/2,halfLength:b.d/2}))) continue;
    s.nextId++;
    s.vehicles.push(candidate);
    return true;
  }
  return false;
}

export type PurchaseResult = {ok:true;message:string} | {ok:false;message:string};
export function purchase(s: State, id: OfferId): PurchaseResult {
  const offer = OFFERS.find(item=>item.id===id);
  if (!offer || nearbyStore(s)!==offer.store) return {ok:false,message:'Walk to the store entrance.'};
  if (offerOwned(s,id)) return {ok:false,message:'Already owned.'};
  if (s.cash<offer.cost) return {ok:false,message:'Not enough cash.'};
  if (id==='ammo') {
    const law=s.world.law;
    if (law.weapon==='bat' || law.reserve>=120) return {ok:false,message:'Select a gun that needs ammunition.'};
    law.reserve=Math.min(120,law.reserve+40);
  } else if (id==='smg'||id==='shotgun') {
    giveWeapon(s.world.law,id);
  } else {
    if (!deliverVehicle(s,id)) return {ok:false,message:'The delivery lane is occupied. Try again shortly.'};
    s.ownedVehicles.push(id);
  }
  s.cash-=offer.cost;
  return {ok:true,message:id==='sedan'||id==='hatch'||id==='bike'
    ? `${offer.label} delivered on the avenue south of Harbor Motors.`
    : `${offer.label} purchased.`};
}
