import {policeExitClear,settleCruiser} from './police-clearance';
import {rayPrism} from './solid-geometry';
import {damageVehicle,type Damageable} from './vehicle-damage';
import { traceAim, rayBox3, directionTo, MUZZLE_HEIGHT, type Point3 } from './aim';
import { bodyOf, bodyContact, circleBodyContact } from './collision';
import type { Rng } from '@shared/rng';
import { BLOCKS, HALF, PITCH, WORLD_LIMIT, Z_MIN } from './layout';
import { roadLine, type State } from './logic';
import { laneFor, frightenPeds } from './traffic';
import { officerTarget, stepOfficers, type Officer } from './officers';

/**
 * Law & combat (pure): heat -> wanted stars, police cruisers that chase along the road grid,
 * a pistol with hit-scan shooting, health, busted / wasted. No Babylon, no DOM.
 */
export const STAR_THRESHOLDS = [0.6, 2.2, 4.5, 7.5, 11];
export const MAX_HEALTH = 100;
export const MAX_ARMOR = 100;
/** Armour soaks this share of each hit until it runs out. */
export const ARMOR_ABSORB = 0.7;
export const MAG_SIZE = 12;
export const START_RESERVE = 48;
export const FIRE_COOLDOWN = 0.28;
export const RELOAD_TIME = 1.3;
export const SHOT_RANGE = 55;

export type WeaponId = 'pistol' | 'smg' | 'shotgun' | 'bat';
export interface WeaponDef {
  id: WeaponId; name: string; mag: number; cooldown: number; reload: number; range: number; damage: number;
  /** Rays per trigger pull and their total spread (radians). */
  pellets: number; spread: number; melee: boolean; heat: number; price: number; key: string;
}
export const WEAPONS: Record<WeaponId, WeaponDef> = {
  pistol: { id: 'pistol', name: 'Pistol', mag: 12, cooldown: 0.28, reload: 1.3, range: 55, damage: 24, pellets: 1, spread: 0, melee: false, heat: 1, price: 0, key: 'Digit1' },
  smg: { id: 'smg', name: 'SMG', mag: 30, cooldown: 0.09, reload: 1.7, range: 48, damage: 14, pellets: 1, spread: 0.07, melee: false, heat: 0.8, price: 450, key: 'Digit2' },
  shotgun: { id: 'shotgun', name: 'Shotgun', mag: 6, cooldown: 0.85, reload: 2.2, range: 26, damage: 22, pellets: 7, spread: 0.34, melee: false, heat: 1.4, price: 700, key: 'Digit3' },
  bat: { id: 'bat', name: 'Bat', mag: 0, cooldown: 0.5, reload: 0, range: 2.6, damage: 40, pellets: 1, spread: 0, melee: true, heat: 0.7, price: 0, key: 'Digit4' },
};
export const WEAPON_ORDER: WeaponId[] = ['pistol', 'smg', 'shotgun', 'bat'];
/** Reserve ammo granted by a pickup / found on a kill, per weapon. */
export const PICKUP_AMMO: Record<WeaponId, number> = { pistol: 24, smg: 60, shotgun: 16, bat: 0 };
export const AUTO_AIM = 0.38; // radians either side of the facing direction
export const COP_HP = 100;
export const COP_RADIUS = 2.0;
export const BUST_TIME = 2.4;
/** Dispatch/search grace after each crime, before an unseen suspect can lose heat. */
export const SEARCH_GRACE = 18;
export const PISTOL_DAMAGE = 24;

export const starsOf = (heat: number) => STAR_THRESHOLDS.filter((t) => heat >= t).length;
export const copTarget = (stars: number) => [0, 1, 2, 3, 5, 6][Math.min(5, stars)]!;
export const copSpeed = (stars: number) => [0, 19, 22, 25, 28, 31][Math.min(5, stars)]!;

export interface Cop extends Damageable { id: number; x: number; z: number; heading: number; speed: number; hp: number; wreck: number; cooldown: number; crewDeployed?:boolean }
export type LawEvent =
  | { t: 'shot'; ox: number; oz: number; hx: number; hz: number; hit: 'miss' | 'wall' | 'ped' | 'cop' | 'target' | 'vehicle'; weapon: WeaponId; surface?:'ground'|'concrete'|'metal'|'flesh'; oy?: number; hy?: number; target?: number }
  | { t: 'switch'; weapon: WeaponId } | { t: 'pickup'; weapon: WeaponId }
  | { t: 'click' } | { t: 'reload' } | { t: 'copDown'; x: number; z: number } | { t: 'pedDown'; x: number; z: number }
  | { t: 'copShot'; ox: number; oz: number; hx: number; hz: number } | { t: 'officerDown'; x: number; z: number }
  | {t:'vehicleBlast';x:number;z:number;id:number}
  | { t: 'busted' } | { t: 'wasted' } | { t: 'stars'; stars: number } | { t: 'hurt' } | { t: 'supply'; kind: 'health' | 'armor' };

export interface Law {
  heat: number;
  health: number;
  defeated: boolean;
  armor: number;
  ammo: number;
  reserve: number;
  reload: number;
  cooldown: number;
  cops: Cop[];
  officers: Officer[];
  nextCopId: number;
  bustT: number;
  hiddenT: number;
  /** ped id -> time of death (s). */
  dead: Record<number, number>;
  kills: number;
  lastCrashes: number;
  busted: number;
  wasted: number;
  lastStars: number;
  hurtCooldown: number;
  events: LawEvent[];
  weapon: WeaponId;
  owned: Record<WeaponId, boolean>;
  /** Stored magazine/reserve of the weapons not currently held. */
  stash: Record<WeaponId, { ammo: number; reserve: number }>;
}

export function createLaw(): Law {
  return {
    heat: 0, health: MAX_HEALTH, defeated:false, armor: 0, ammo: MAG_SIZE, reserve: START_RESERVE, reload: 0, cooldown: 0, cops: [], officers: [], nextCopId: 50_000,
    bustT: 0, hiddenT: 0, dead: {}, kills: 0, lastCrashes: 0, busted: 0, wasted: 0, lastStars: 0, hurtCooldown: 0, events: [],
    weapon: 'pistol', owned: { pistol: true, smg: false, shotgun: false, bat: true },
    stash: { pistol: { ammo: 0, reserve: 0 }, smg: { ammo: 0, reserve: 0 }, shotgun: { ammo: 0, reserve: 0 }, bat: { ammo: 0, reserve: 0 } },
  };
}

export const stars = (l: Law) => starsOf(l.heat);
export const addHeat = (l: Law, amount: number) => {
  l.heat = Math.min(14, Math.max(0, l.heat + amount));
  if (amount > 0) l.hiddenT = 0;
};

const idx = (c: number) => Math.max(0, Math.min(BLOCKS, Math.round((c + HALF) / PITCH)));
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Where a road-bound chaser should steer next to reach (tx,tz): follows the grid, goes straight when close. */
export function steerTarget(x: number, z: number, tx: number, tz: number): { x: number; z: number } {
  if (Math.hypot(tx - x, tz - z) < 32) return { x: tx, z: tz };
  const I = idx(x), J = idx(z), ti = idx(tx), tj = idx(tz);
  const dxl = Math.abs(x - roadLine(I)), dzl = Math.abs(z - roadLine(J));
  if (dxl < 7 && dzl < 7) { // at a junction: take the next step towards the target junction
    if (I !== ti) return { x: roadLine(I + Math.sign(ti - I)), z: roadLine(J) };
    if (J !== tj) return { x: roadLine(I), z: roadLine(J + Math.sign(tj - J)) };
    return { x: tx, z: tz };
  }
  if (dxl < dzl) { // on a north-south road: head to whichever end of this segment is nearer the target row
    const k = Math.max(0, Math.min(BLOCKS - 1, Math.floor((z + HALF) / PITCH)));
    const a = roadLine(k), b = roadLine(k + 1);
    return { x: roadLine(I), z: Math.abs(a - tz) < Math.abs(b - tz) ? a : b };
  }
  const k = Math.max(0, Math.min(BLOCKS - 1, Math.floor((x + HALF) / PITCH)));
  const a = roadLine(k), b = roadLine(k + 1);
  return { x: Math.abs(a - tx) < Math.abs(b - tx) ? a : b, z: roadLine(J) };
}

export const isAlive = (l: Law, pedId: number) => l.dead[pedId] === undefined;

/** Pick the best auto-aim bearing near `facing` (cops first, then living pedestrians), else `facing`. */
export function aimAt(s: State, facing: number): number {
  const l = s.world.law, p = s.player;
  let best = facing, bestScore = AUTO_AIM;
  const consider = (x: number, z: number) => {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
    if (d > SHOT_RANGE || d < 0.5) return;
    const diff = Math.abs(wrapAngle(Math.atan2(dx, dz) - facing));
    const score = diff + d * 0.002;
    if (diff < AUTO_AIM && score < bestScore) { bestScore = score; best = Math.atan2(dx, dz); }
  };
  for (const c of l.cops) if (c.hp > 0) consider(c.x, c.z);
  for (const o of l.officers) if (o.hp > 0) consider(o.x, o.z);
  for (const q of s.world.peds) if (isAlive(l, q.id)) consider(q.x, q.z);
  return best;
}

/** Ray hit helper: nearest wall / cop / pedestrian along a ray. */
function castRay(s:State,ox:number,oz:number,dx:number,dz:number,range:number){return traceAim(s,{x:ox,y:MUZZLE_HEIGHT,z:oz},{x:dx,y:0,z:dz},range);}

export const currentWeapon = (l: Law): WeaponDef => WEAPONS[l.weapon];

/** Switch to an owned weapon (stores the magazine of the old one). Returns true on change. */
export function switchWeapon(l: Law, id: WeaponId): boolean {
  if (id === l.weapon || !l.owned[id]) return false;
  l.stash[l.weapon] = { ammo: l.ammo, reserve: l.reserve };
  l.weapon = id;
  l.ammo = l.stash[id].ammo; l.reserve = l.stash[id].reserve;
  l.reload = 0; l.cooldown = 0.25;
  l.events.push({ t: 'switch', weapon: id });
  return true;
}
export function cycleWeapon(l: Law, dir: 1 | -1 = 1): void {
  const owned = WEAPON_ORDER.filter((w) => l.owned[w]);
  const i = owned.indexOf(l.weapon);
  switchWeapon(l, owned[(i + dir + owned.length) % owned.length]!);
}
/** Pick up (or restock) a weapon. Auto-equips a newly acquired weapon. */
export function giveWeapon(l: Law, id: WeaponId): void {
  const def = WEAPONS[id];
  const fresh = !l.owned[id];
  l.owned[id] = true;
  if (def.melee) return;
  if (id === l.weapon) { l.reserve += PICKUP_AMMO[id]; return; }
  const st = l.stash[id];
  if (fresh) st.ammo = def.mag;
  st.reserve += PICKUP_AMMO[id];
  if (fresh) switchWeapon(l, id);
}

/** Fire the held weapon on foot (melee swing for the bat). Returns the shot event, or null when nothing was fired. */
export function fire(s: State, facing: number, point?: Point3): LawEvent | null {
  const l = s.world.law, w = WEAPONS[l.weapon];
  if (s.mode !== 'foot' || l.cooldown > 0 || l.reload > 0 || l.health <= 0) return null;
  if (point && !directionTo({x:s.player.x,y:MUZZLE_HEIGHT,z:s.player.z},point)) return null;
  if (!w.melee && l.ammo <= 0) {
    if (l.reserve > 0) startReload(l);
    else { l.cooldown = 0.4; l.events.push({ t: 'click' }); }
    return null;
  }
  if (!w.melee) l.ammo--;
  l.cooldown = w.cooldown;
  if(!w.melee)frightenPeds(s.world.peds,l.dead,s.player,32,8);
  const aim = point ? Math.atan2(point.x - s.player.x, point.z - s.player.z) : aimAt(s, facing);
  s.player.heading = aim;
  let last: LawEvent | null = null;
  let hitPedAny = false, hitCopAny = false, hitTargetAny = false;
  for (let p = 0; p < w.pellets; p++) {
    const a = aim + (w.pellets > 1 ? ((p / (w.pellets - 1)) - 0.5) * w.spread : (s.world.rng.next() - 0.5) * w.spread);
    const dx = Math.sin(a), dz = Math.cos(a);
    const ox = s.player.x + (point ? Math.sin(aim)*0.25 : dx*0.6), oz = s.player.z + (point ? Math.cos(aim)*0.25 : dz*0.6);
    const direction = point ? directionTo({x:ox,y:MUZZLE_HEIGHT,z:oz},point)! : {x:dx,y:0,z:dz};
    // Apply authored weapon spread to the explicit ray; never snap manual aim onto another actor.
    if (point) {
      const spread = a - aim, c = Math.cos(spread), sn = Math.sin(spread), x = direction.x;
      direction.x = x * c + direction.z * sn; direction.z = direction.z * c - x * sn;
    }
    const r = point ? traceAim(s,{x:ox,y:MUZZLE_HEIGHT,z:oz},direction,w.range) : castRay(s,ox,oz,dx,dz,w.range);
    const hx = ox + direction.x * r.bestT, hz = oz + direction.z * r.bestT;
    if (r.kind === 'ped' && r.ped) { killPed(s, r.ped.id, r.ped.x, r.ped.z); hitPedAny = true; }
    else if (r.kind === 'cop' && r.cop) { damageCop(s, r.cop, w.damage); hitCopAny = true; }
    else if (r.kind === 'cop' && r.off) { damageOfficer(s, r.off, w.damage); hitCopAny = true; }
    if(r.kind==='vehicle'&&r.vehicle)hitMotor(s,r.vehicle,w.damage);
    if (r.kind === 'target' && r.target !== null) { s.targetHits[r.target] = (s.targetHits[r.target] ?? 0) + 1; hitTargetAny = true; }
    last = { t: 'shot', ox, oz, hx, hz, hit: r.kind, weapon: w.id,surface:r.ped||r.off?'flesh':r.vehicle||r.cop?'metal':MUZZLE_HEIGHT+direction.y*r.bestT<.4?'ground':'concrete', ...(point ? {oy:MUZZLE_HEIGHT,hy:MUZZLE_HEIGHT+direction.y*r.bestT} : {}), ...(r.target !== null ? {target:r.target} : {}) };
    l.events.push(last);
  }
  addHeat(l, hitPedAny ? w.heat : hitCopAny ? w.heat * 0.5 : hitTargetAny ? 0 : w.melee ? 0.05 : 0.05 * Math.min(3, w.pellets));
  if (!w.melee && l.ammo === 0 && l.reserve > 0) startReload(l);
  return last;
}

export function startReload(l: Law): void {
  const w = WEAPONS[l.weapon];
  if (w.melee || l.reload > 0 || l.ammo >= w.mag || l.reserve <= 0) return;
  l.reload = w.reload;
  l.events.push({ t: 'reload' });
}

export function killPed(s: State, id: number, x: number, z: number): void {
  const l = s.world.law;
  if (l.dead[id] !== undefined) return;
  l.dead[id] = s.time;
  const victim=s.world.peds.find(p=>p.id===id);if(victim){victim.panic=0;victim.moving=0;}
  frightenPeds(s.world.peds,l.dead,{x,z},18,10);
  l.kills++;
  s.cash += 20 + s.world.rng.int(0, 40);
  if (!WEAPONS[l.weapon].melee) l.reserve += 4;
  l.events.push({ t: 'pedDown', x, z });
}

type Motor=Damageable&{id:number;x:number;z:number};
function hitMotor(s:State,v:Motor,damage:number){
 const result=damageVehicle(v,damage,s.time);if(result!=='exploded')return false;if('wreck'in v)(v as Cop).wreck=40;
 s.world.law.events.push({t:'vehicleBlast',x:v.x,z:v.z,id:v.id});addHeat(s.world.law,1);
 frightenPeds(s.world.peds,s.world.law.dead,v,45,12);
 const f=s.mode==='driving'?s.vehicles.find(c=>c.id===s.vehicleId)??s.player:s.player,d=Math.hypot(f.x-v.x,f.z-v.z);if(d<6)hurt(s,Math.max(0,100*(1-d/6)));
 for(const p of s.world.peds)if(Math.hypot(p.x-v.x,p.z-v.z)<4)killPed(s,p.id,p.x,p.z);
 for(const o of [...s.world.law.officers,...s.world.patrol.officers]){const d=Math.hypot(o.x-v.x,o.z-v.z);if(d<5)damageOfficer(s,o,100*(1-d/5));}
 for(const other of [...s.vehicles,...s.world.traffic,...s.world.law.cops,...s.world.patrol.cars]){if(other===v)continue;const d=Math.hypot(other.x-v.x,other.z-v.z);if(d<5)hitMotor(s,other,85*(1-d/5));}
 return true;
}
function damageCop(s: State, c: Cop, dmg: number): void {
 const was=c.hp;if(hitMotor(s,c,dmg)&&was>0){c.wreck=40;s.cash+=120;addHeat(s.world.law,1);if(!WEAPONS[s.world.law.weapon].melee)s.world.law.reserve+=6;s.world.law.events.push({t:'copDown',x:c.x,z:c.z});}
}

/** Armour absorbs a share of the damage (and wears down). Returns the damage that reaches health. */
export function applyArmor(l: Law, dmg: number): number {
  if (l.armor <= 0) return dmg;
  const soak = Math.min(l.armor, dmg * ARMOR_ABSORB);
  l.armor -= soak;
  return dmg - soak;
}
export function heal(l: Law, amount: number): void { l.health = Math.min(MAX_HEALTH, l.health + amount); }
export function addArmor(l: Law, amount: number): void { l.armor = Math.min(MAX_ARMOR, l.armor + amount); }

function damageOfficer(s: State, o: Officer, dmg: number): void {
  const l = s.world.law, was = o.hp;
  o.hp -= dmg;
  if (was > 0 && o.hp <= 0) {
    o.downAt = s.time; addHeat(l, 1); s.cash += 60;
    frightenPeds(s.world.peds,l.dead,o,18,10);
    if (!WEAPONS[l.weapon].melee) l.reserve += 4;
    l.events.push({ t: 'officerDown', x: o.x, z: o.z });
  }
}

function hurt(s: State, dmg: number): void {
  const l = s.world.law;
  if (l.hurtCooldown > 0) return;
  l.hurtCooldown = 0.45;
  l.health -= applyArmor(l, dmg);
  l.events.push({ t: 'hurt' });
}

function spawnCop(s: State, rng: Rng, minDist: number): void {
  const l = s.world.law, f = s.mode === 'driving' ? s.vehicles.find((v) => v.id === s.vehicleId) ?? s.player : s.player;
  for (let tries = 0; tries < 20; tries++) {
    const j = rng.int(0, BLOCKS), axis = rng.next() < 0.5 ? 'z' : 'x', dir: 1 | -1 = rng.next() < 0.5 ? 1 : -1;
    const along = (rng.next() * 2 - 1) * (HALF - 10), lane = laneFor(axis, dir, j);
    const x = axis === 'z' ? lane : along, z = axis === 'z' ? along : lane;
    if (Math.hypot(x - f.x, z - f.z) < minDist || Math.hypot(x - f.x, z - f.z) > 230) continue;
    if (l.cops.some((c) => Math.hypot(c.x - x, c.z - z) < 12)) continue;
    const heading = axis === 'z' ? (dir === 1 ? 0 : Math.PI) : dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    l.cops.push({ id: l.nextCopId++, x, z, heading, speed: 6, hp: COP_HP, wreck: 0, cooldown: 0 });
    return;
  }
}

/** Reset after being arrested or killed: lose some cash, clear heat and cops, back on foot at the start. */
function respawn(s: State, penalty: number): void {
  const l = s.world.law;
  const v = s.vehicles.find((o) => o.id === s.vehicleId);
  if (v) { v.occupied = false; v.speed = 0; }
  s.vehicleId = null; s.mode = 'foot';
  s.player.x = 0; s.player.z = -6; s.player.heading = 0;
  s.cash -= Math.min(s.cash, penalty);
  l.cops = []; l.officers = []; l.heat = 0; l.health = MAX_HEALTH; l.armor = 0; l.reload = 0; l.bustT = 0; l.defeated=false; l.hiddenT = 0; l.lastStars = 0;
}

/** Recover only after the view has shown the full defeat sequence. Save schema is unchanged. */
export function restartAfterDeath(s:State):boolean {if(!s.world.law.defeated)return false;respawn(s,50+Math.floor(s.cash*.08));return true;}
function defeat(s:State){const l=s.world.law;if(l.defeated)return;l.health=0;l.defeated=true;l.wasted++;l.events.push({t:'wasted'});const v=s.vehicles.find(v=>v.id===s.vehicleId);if(v)v.speed=0;}

export function stepLaw(s: State, dt: number): void {
  const l = s.world.law, rng = s.world.rng;
  if(l.defeated)return;
  if(l.health<=0){defeat(s);return;}
  l.cooldown = Math.max(0, l.cooldown - dt);
  l.hurtCooldown = Math.max(0, l.hurtCooldown - dt);
  if (l.reload > 0) {
    l.reload -= dt;
    if (l.reload <= 0) { const n = Math.min(WEAPONS[l.weapon].mag - l.ammo, l.reserve); l.ammo += n; l.reserve -= n; l.reload = 0; }
  }
  const drv = s.mode === 'driving' ? s.vehicles.find((v) => v.id === s.vehicleId) : undefined;
  const f = drv ?? s.player;

  // Crashing into traffic draws attention.
  if (s.crashes > l.lastCrashes) { addHeat(l, 0.3 * (s.crashes - l.lastCrashes)); }
  l.lastCrashes = s.crashes;

  // Run-overs: fast vehicles kill pedestrians they hit.
  if (drv && Math.abs(drv.speed) > 5) {
    for (const q of s.world.peds) {
      if (l.dead[q.id] === undefined && circleBodyContact(q, 0.3, bodyOf(drv))) { killPed(s, q.id, q.x, q.z); addHeat(l, 0.9); }
    }
    // Apply the same physical impact before pursuit steering can push officers out of the car.
    for(const officer of [...l.officers,...s.world.patrol.officers]){
      if(officer.hp>0&&circleBodyContact(officer,.3,bodyOf(drv)))damageOfficer(s,officer,officer.hp);
    }
  }
  // Pedestrians killed long ago respawn on their loops.
  for (const k of Object.keys(l.dead)) if (s.time - l.dead[Number(k)]! > 45) delete l.dead[Number(k)];

  // Stars gained / lost.
  const st = starsOf(l.heat);
  if (st !== l.lastStars) { l.events.push({ t: 'stars', stars: st }); l.lastStars = st; }

  // Police spawn up to the wanted level; they are cleaned up when the heat is gone.
  const want = copTarget(st);
  const alive = l.cops.filter((c) => c.hp > 0).length;
  if (alive < want && rng.next() < dt * 1.2) spawnCop(s, rng, st >= 4 ? 55 : 65);
  // Wrecks are towed away; with no heat left the remaining cruisers give up once they are out of sight.
  l.cops = l.cops.filter((c) => (c.hp > 0 || c.wreck > 0) && (st > 0 || c.hp <= 0 || Math.hypot(c.x - f.x, c.z - f.z) < 60));

  let nearest = Infinity;
  for (const c of l.cops) {
    if (c.hp <= 0) { c.wreck -= dt; c.speed *= Math.exp(-dt * 2); c.x += Math.sin(c.heading) * c.speed * dt; c.z += Math.cos(c.heading) * c.speed * dt; continue; }
    const tgt = steerTarget(c.x, c.z, f.x, f.z);
    const want2 = Math.atan2(tgt.x - c.x, tgt.z - c.z);
    const diff = wrapAngle(want2 - c.heading);
    if(!c.crewDeployed)c.heading += Math.max(-1, Math.min(1, diff * 3)) * 2.6 * dt;
    const dToP = Math.hypot(f.x - c.x, f.z - c.z);
    const onFootClose = dToP < 20;
    const desired = onFootClose ? 0 : copSpeed(st) * (1 - 0.65 * Math.min(1, Math.abs(diff) / 1.1));
    c.speed += Math.max(-30 * dt, Math.min(14 * dt, desired - c.speed));
    if(c.crewDeployed)c.speed=0;
    c.x += Math.sin(c.heading) * c.speed * dt;
    c.z += Math.cos(c.heading) * c.speed * dt;
    const nearby=[...s.vehicles.filter(v=>v!==drv),...s.world.traffic,...l.cops.filter(o=>o!==c)].map(v=>bodyOf({...v,kind:'kind'in v?v.kind:'sedan'}));
    if(settleCruiser(c,s.buildings,nearby))c.speed*=.4;
    c.x = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, c.x)); c.z = Math.max(Z_MIN, Math.min(WORLD_LIMIT, c.z));
    nearest = Math.min(nearest, dToP);
    // Contact with the player's car (ramming) or running down the player on foot.
    const contact = drv ? bodyContact(bodyOf(drv),{...c,halfWidth:0.915,halfLength:2.5}) : undefined;
    if (drv && contact) {
      const push=contact.depth;
      drv.x+=contact.x*push*0.5;drv.z+=contact.z*push*0.5;
      c.x-=contact.x*push*0.5;c.z-=contact.z*push*0.5;
      const impact = Math.abs(c.speed - drv.speed * 0.5);
      if (impact > 5) { drv.speed *= 0.82; c.speed *= 0.7; damageCop(s, c, impact * 0.4); s.crashes++; }
    }
  }

  // Officers on foot chase and shoot after their cruiser has stopped.
  // Cruisers deliver a visible crew. No hidden drive-by gunfire or proximity damage.
  for(const car of l.cops)if(st>0&&car.hp>0&&!car.crewDeployed&&l.officers.length+2<=Math.min(16,officerTarget(st)+2)&&Math.abs(car.speed)<1&&Math.hypot(car.x-f.x,car.z-f.z)<22){
   const right={x:Math.cos(car.heading),z:-Math.sin(car.heading)};let delivered=0;
   for(const side of [-1,1]){
    const door={x:car.x+right.x*side*1.5,z:car.z+right.z*side*1.5};
    const start={x:car.x+right.x*side*.25,z:car.z+right.z*side*.25};
    const solids=[...s.vehicles,...s.world.traffic,...l.cops].map(v=>({...bodyOf({...v,kind:'kind'in v?v.kind:'sedan'}),id:v.id}));
    if(!policeExitClear(start,door,s.buildings,solids,car.id))continue;
    l.officers.push({id:l.nextCopId++,x:car.x+right.x*side*.25,z:car.z+right.z*side*.25,heading:car.heading,hp:60,cooldown:1,moving:false,female:side===1,downAt:0,vehicleId:car.id,exitTime:1,exitX:door.x,exitZ:door.z});delivered++;
   }
   if(delivered){car.crewDeployed=true;l.events.push({t:'stars',stars:st});}
  }
  const octx = {
    buildings: s.buildings, time: s.time, rng, tx: f.x, tz: f.z, inCar: !!drv, stars: st,
    solids:[...s.vehicles,...s.world.traffic,...l.cops].map(v=>({...bodyOf({...v,kind:('kind'in v?v.kind:'sedan')}),id:v.id})),
    clear:(ox:number,oz:number,tx:number,tz:number)=>{const d=Math.hypot(tx-ox,tz-oz)||1,origin={x:ox,y:1.4,z:oz},dir={x:(tx-ox)/d,y:0,z:(tz-oz)/d};if(s.buildings.some(b=>{const t=b.footprint?rayPrism(origin,dir,b.footprint,b.y??0,(b.y??0)+b.h):rayBox3(origin,dir,b);return t!==null&&t<d;}))return false;return ![...s.vehicles,...s.world.traffic,...l.cops].some(v=>{if(v===drv)return false;const body=bodyOf({...v,kind:'kind'in v?v.kind:'sedan'}),t=rayBox3(origin,dir,{...v,w:body.halfWidth*2,d:body.halfLength*2,h:'kind'in v&&v.kind==='truck'?2.8:1.6});return t!==null&&t<d;});},
    hurt: (dmg: number) => hurt(s, dmg),
    onShot: (ox: number, oz: number, hx: number, hz: number) => {l.events.push({ t: 'copShot', ox, oz, hx, hz });frightenPeds(s.world.peds,l.dead,{x:ox,z:oz},32,8);},
    limit: { x: WORLD_LIMIT, zMin: Z_MIN, zMax: WORLD_LIMIT },
  };
  stepOfficers(l.officers, dt, octx);
  for (const o of l.officers) if (o.hp > 0) { const d = Math.hypot(o.x - f.x, o.z - f.z); nearest = Math.min(nearest, d);  }

  // Heat cools after an uninterrupted search grace outside the response range.
  l.hiddenT = l.heat > 0 && nearest > 70 ? l.hiddenT + dt : 0;
  if (l.heat > 0 && l.hiddenT > SEARCH_GRACE) addHeat(l, -0.4 * dt);

  // Proximity never arrests the player. Only actual damage can end a pursuit.
  l.bustT=0;
  if(l.health<=0){defeat(s);return;}
  if (st === 0 && l.health < MAX_HEALTH) l.health = Math.min(MAX_HEALTH, l.health + 2 * dt);
}
