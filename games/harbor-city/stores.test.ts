import { expect, it } from 'vitest';
import { createState } from './logic';
import { STORES, purchase } from './stores';
import { parseSave } from './save';

it('checks location, funds and ownership before charging; delivers a usable car', () => {
  const s=createState(1);
  s.cash=3000;
  expect(purchase(s,'shotgun').ok).toBe(false);
  expect(s.cash).toBe(3000);
  Object.assign(s.player,STORES.weapons);
  expect(purchase(s,'shotgun').ok).toBe(true);
  expect(s.world.law.owned.shotgun).toBe(true);
  expect(s.cash).toBe(2300);
  expect(purchase(s,'shotgun').ok).toBe(false);
  expect(s.cash).toBe(2300);
  Object.assign(s.player,STORES.vehicles);
  const count=s.vehicles.length;
  expect(purchase(s,'bike').ok).toBe(true);
  expect(s.vehicles).toHaveLength(count+1);
  expect(s.vehicles.at(-1)?.kind).toBe('bike');
  expect(s.ownedVehicles).toEqual(['bike']);
  expect(s.cash).toBe(1450);
  expect(purchase(s,'bike').ok).toBe(false);
});

it('migrates old saves and validates persistent purchases', () => {
  const old=parseSave(JSON.stringify({v:1,cash:1200,upgrades:{engine:2,tires:1}}));
  expect(old.cash).toBe(1200);
  expect(old.upgrades.engine).toBe(2);
  expect(old.ownedVehicles).toEqual([]);
  const next=parseSave(JSON.stringify({...old,ownedWeapons:['shotgun','invalid'],ownedVehicles:['bike','bike','invalid']}));
  expect(next.ownedVehicles).toEqual(['bike']);
  expect(next.ownedWeapons).toEqual(['shotgun']);
});

it('clamps saved ammunition and preserves valid equipment',()=>{
  const saved=parseSave(JSON.stringify({ownedWeapons:['shotgun'],equipped:'shotgun',arsenal:{shotgun:{ammo:999,reserve:-4}}}));
  expect(saved.arsenal?.shotgun).toEqual({ammo:6,reserve:0});
  expect(saved.equipped).toBe('shotgun');
});
