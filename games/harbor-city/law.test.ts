import { describe, expect, it } from 'vitest';
import { createState, step, NO_CONTROLS } from './logic';
import { addHeat, aimAt, copTarget, fire, starsOf, steerTarget, stepLaw, MAG_SIZE, WEAPONS, cycleWeapon, giveWeapon, switchWeapon, applyArmor, createLaw, heal, addArmor, restartAfterDeath } from './law';
import { roadLine } from './logic';

const fresh = () => {
  const s = createState(3);
  s.world.peds = []; s.world.traffic = [];
  s.buildings = [];
  s.player.x = 0; s.player.z = 0; s.player.heading = 0;
  return s;
};

describe('wanted level', () => {
  it('maps heat to 0-5 stars and police count', () => {
    expect(starsOf(0)).toBe(0);
    expect(starsOf(0.7)).toBe(1);
    expect(starsOf(5)).toBe(3);
    expect(starsOf(99)).toBe(5);
    expect(copTarget(0)).toBe(0);
    expect(copTarget(5)).toBeGreaterThan(copTarget(1));
  });
  it('spawns police that close in once you are wanted', () => {
    const s = fresh();
    addHeat(s.world.law, 3);
    let closest = Infinity, seen = 0;
    for (let i = 0; i < 600; i++) {
      step(s, 0.05);
      const l = s.world.law;
      seen = Math.max(seen, l.cops.length);
      for (const c of [...l.cops,...l.officers]) closest = Math.min(closest, Math.hypot(c.x - s.player.x, c.z - s.player.z));
    }
    expect(seen).toBeGreaterThan(0);
    expect(closest).toBeLessThan(15); // officers leave stopped cruisers and approach firing range
  });
  it('heat fades when police lose sight of you, and they go away', () => {
    const s = fresh();
    addHeat(s.world.law, 1);
    s.world.law.hiddenT = 18;
    for (let i = 0; i < 400; i++) { s.world.law.cops = []; s.world.law.officers = []; stepLaw(s, 0.05); }
    expect(s.world.law.heat).toBe(0);
  });
  it('does not arrest or respawn merely because police are nearby', () => {
    const s=fresh();s.cash=1000;addHeat(s.world.law,3);s.world.law.cops.push({id:1,x:3,z:0,heading:0,speed:0,hp:100,wreck:0,cooldown:0});
    for(let i=0;i<200;i++){s.world.law.cops.forEach(c=>{c.x=3;c.z=0;c.speed=0;});s.world.law.officers=[];step(s,.05);}
    expect(s.world.law.busted).toBe(0);expect(s.cash).toBe(1000);expect(s.world.law.heat).toBeGreaterThan(0);expect(s.world.law.cops.length).toBeGreaterThan(0);
  });
  it('wasted when health runs out', () => {
    const s = fresh();
    s.cash = 500;
    s.world.law.health = 0;
    stepLaw(s, 0.05);
    expect(s.world.law.wasted).toBe(1);
    expect(s.world.law.health).toBe(0);expect(s.world.law.defeated).toBe(true);expect(s.cash).toBe(500);
    stepLaw(s,.05);expect(s.world.law.wasted).toBe(1);
    expect(restartAfterDeath(s)).toBe(true);expect(s.world.law.health).toBe(100);expect(s.cash).toBeLessThan(500);expect(restartAfterDeath(s)).toBe(false);
  });
});

describe('road routing for chasers', () => {
  it('goes straight at nearby targets and along the grid for far ones', () => {
    expect(steerTarget(0, 0, 10, 10)).toEqual({ x: 10, z: 10 });
    const t = steerTarget(roadLine(2) + 2, roadLine(2) + 20, roadLine(6), roadLine(6));
    expect(t.x).toBeCloseTo(roadLine(2));
  });
  it('turns at a junction toward the target column', () => {
    const t = steerTarget(roadLine(3), roadLine(3), roadLine(6), roadLine(3) + 100);
    expect(t.x).toBeCloseTo(roadLine(4));
  });
});

describe('pistol', () => {
  it('kills a pedestrian in the line of fire and costs ammo', () => {
    const s = fresh();
    s.world.peds = [{ id: 7, x: 0, z: 10, heading: 0, bi: 0, bk: 0, u: 0, dir: 1, speed: 0, hue: 0 }];
    const ev = fire(s, 0);
    expect(ev && ev.t === 'shot' && ev.hit).toBe('ped');
    expect(s.world.law.dead[7]).toBeDefined();
    expect(s.world.law.ammo).toBe(MAG_SIZE - 1);
    expect(starsOf(s.world.law.heat)).toBeGreaterThanOrEqual(1);
  });
  it('is stopped by walls and respects the cooldown and reload', () => {
    const s = fresh();
    s.world.peds = [{ id: 7, x: 0, z: 20, heading: 0, bi: 0, bk: 0, u: 0, dir: 1, speed: 0, hue: 0 }];
    s.buildings = [{ x: 0, z: 10, w: 10, d: 4, h: 10, tint: 0 }];
    const ev = fire(s, 0);
    expect(ev && ev.t === 'shot' && ev.hit).toBe('wall');
    expect(fire(s, 0)).toBeNull(); // cooldown
    s.world.law.cooldown = 0;
    s.world.law.ammo = 0;
    expect(fire(s, 0)).toBeNull();
    expect(s.world.law.reload).toBeGreaterThan(0);
    for (let i = 0; i < 40; i++) stepLaw(s, 0.05);
    expect(s.world.law.ammo).toBe(MAG_SIZE);
  });
  it('wrecks a cruiser after enough hits and raises heat', () => {
    const s = fresh();
    s.world.law.cops.push({ id: 1, x: 0, z: 12, heading: 0, speed: 0, hp: 100, wreck: 0, cooldown: 0 });
    for (let i = 0; i < 6; i++) { s.world.law.cooldown = 0; s.world.law.ammo = MAG_SIZE; fire(s, 0); }
    expect(s.world.law.cops[0]!.hp).toBeLessThanOrEqual(0);
    expect(starsOf(s.world.law.heat)).toBeGreaterThanOrEqual(2);
  });
  it('auto-aims at a nearby target within the cone', () => {
    const s = fresh();
    s.world.peds = [{ id: 7, x: 4, z: 20, heading: 0, bi: 0, bk: 0, u: 0, dir: 1, speed: 0, hue: 0 }];
    expect(aimAt(s, 0)).toBeGreaterThan(0.1);
    expect(aimAt(s, Math.PI)).toBe(Math.PI);
  });
});

describe('weapons', () => {
  const foot = () => { const s = createState(5); s.mode = 'foot'; s.player.x = 0; s.player.z = 0; return s; };
  it('starts with pistol and bat; others locked', () => {
    const l = foot().world.law;
    expect(l.owned).toMatchObject({ pistol: true, bat: true, smg: false, shotgun: false });
    expect(switchWeapon(l, 'smg')).toBe(false);
  });
  it('picking up a weapon equips it with a full magazine and keeps the old stash', () => {
    const l = foot().world.law;
    l.ammo = 5; l.reserve = 7;
    giveWeapon(l, 'shotgun');
    expect(l.weapon).toBe('shotgun');
    expect(l.ammo).toBe(WEAPONS.shotgun.mag);
    switchWeapon(l, 'pistol');
    expect(l.ammo).toBe(5); expect(l.reserve).toBe(7);
  });
  it('picking up the held weapon only adds ammo; cycling skips locked weapons', () => {
    const l = foot().world.law;
    giveWeapon(l, 'smg'); giveWeapon(l, 'smg');
    expect(l.reserve).toBeGreaterThan(60);
    cycleWeapon(l, 1);
    expect(l.owned[l.weapon]).toBe(true);
  });
  it('shotgun fires several pellets and one trigger pull uses one shell', () => {
    const s = foot(); const l = s.world.law;
    giveWeapon(l, 'shotgun'); l.cooldown = 0;
    fire(s, 0);
    const shots = l.events.filter((e) => e.t === 'shot');
    expect(shots.length).toBe(WEAPONS.shotgun.pellets);
    expect(l.ammo).toBe(WEAPONS.shotgun.mag - 1);
  });
  it('shotgun is much slower than the SMG', () => {
    expect(WEAPONS.smg.cooldown).toBeLessThan(WEAPONS.shotgun.cooldown / 4);
  });
  it('bat swings without ammo and kills a pedestrian in reach', () => {
    const s = foot(); const l = s.world.law;
    switchWeapon(l, 'bat'); l.cooldown = 0;
    const q = s.world.peds[0]!; q.x = 0; q.z = 1.6;
    fire(s, 0);
    expect(l.dead[q.id]).toBeDefined();
    expect(l.ammo).toBe(0);
    expect(l.events.some((e) => e.t === 'click')).toBe(false);
  });
  it('walking onto a weapon pickup collects it, and it respawns later', () => {
    const s = foot(); const p = s.weaponPickups[0]!;
    s.player.x = p.x; s.player.z = p.z;
    step(s, 0.05, NO_CONTROLS);
    expect(p.taken).toBe(true);
    expect(s.world.law.owned[p.weapon]).toBe(true);
    s.player.x = 500;
    for (let i = 0; i < 2000; i++) step(s, 0.05, NO_CONTROLS);
    expect(p.taken).toBe(false);
  });
});

describe('armour and supplies', () => {
  it('armour soaks 70% of a hit and wears down', () => {
    const l = createLaw(); l.armor = 50;
    expect(applyArmor(l, 20)).toBeCloseTo(6);
    expect(l.armor).toBeCloseTo(36);
    l.armor = 5;
    expect(applyArmor(l, 20)).toBeCloseTo(15);
    expect(l.armor).toBe(0);
  });
  it('heal and armour cap at their maxima', () => {
    const l = createLaw(); l.health = 30;
    heal(l, 500); addArmor(l, 500);
    expect(l.health).toBe(100); expect(l.armor).toBe(100);
  });
});

it('walking onto a kit heals once, armour kit only when needed', () => {
  const s = createState(3);
  const kit = s.supplies.find((k) => k.kind === 'health')!;
  const armor = s.supplies.find((k) => k.kind === 'armor')!;
  s.player.x = kit.x; s.player.z = kit.z;
  step(s, 0.05, NO_CONTROLS);
  expect(kit.taken).toBe(false); // full health: left alone
  s.world.law.health = 20;
  step(s, 0.05, NO_CONTROLS);
  expect(kit.taken).toBe(true);
  expect(s.world.law.health).toBeGreaterThanOrEqual(80);
  s.player.x = armor.x; s.player.z = armor.z;
  step(s, 0.05, NO_CONTROLS);
  expect(s.world.law.armor).toBe(60);
});


it('a new crime after a long peaceful session retains wanted status through dispatch', () => {
  const s = fresh();
  for (let i=0;i<1200;i++) stepLaw(s,0.05);
  expect(s.world.law.hiddenT).toBe(0);
  // Exactly at the first-star threshold used to drop below it on the next frame.
  addHeat(s.world.law,0.6);
  for (let i=0;i<300;i++) {
    s.world.law.cops=[]; s.world.law.officers=[];
    stepLaw(s,0.05);
    expect(starsOf(s.world.law.heat)).toBe(1);
  }
  addHeat(s.world.law,0.3);
  expect(s.world.law.hiddenT).toBe(0);
  for (let i=0;i<300;i++) {
    s.world.law.cops=[]; s.world.law.officers=[];
    stepLaw(s,0.05);
    expect(starsOf(s.world.law.heat)).toBe(1);
  }
});

it('officer gunfire drains health and triggers one defeat, never a proximity arrest',()=>{
 const s=fresh();s.vehicles=[];s.player={x:0,z:0,heading:0};s.world.law.health=14;addHeat(s.world.law,2);
 s.world.law.officers.push({id:777,x:0,z:5,heading:Math.PI,hp:60,cooldown:0,moving:false,female:false,downAt:0});
 for(let i=0;i<1000&&!s.world.law.defeated;i++)step(s,.05);
 expect(s.world.law.wasted).toBe(1);expect(s.world.law.busted).toBe(0);expect(s.world.law.health).toBe(0);expect(s.world.law.events.some(e=>e.t==='copShot')).toBe(true);
});
