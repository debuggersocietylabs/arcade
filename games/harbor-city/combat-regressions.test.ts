import { expect, it } from 'vitest';
import { createState, step } from './logic';
import { addHeat, killPed } from './law';

it('keeps a fallen pedestrian at the impact point while other pedestrians keep walking', () => {
  const s = createState(1);
  const dead = s.world.peds[0]!;
  const alive = s.world.peds[1]!;
  const impact = { x: dead.x, z: dead.z, u: dead.u };
  const before = alive.u;
  killPed(s, dead.id, dead.x, dead.z);
  for (let i = 0; i < 40; i++) step(s, 0.05);
  expect({x:dead.x,z:dead.z,u:dead.u}).toEqual(impact);
  expect(alive.u).not.toBe(before);
});

it('spawns an armed response at one star that pursues and shoots the player', () => {
  const s = createState(1);
  s.buildings = [];
  s.world.peds = [];
  s.world.traffic = [];
  let shot = false, officerSeen = false, closest = Infinity, hurt = false;
  addHeat(s.world.law, 1.2);
  for (let i = 0; i < 600; i++) {
    s.world.law.cops = [];
    step(s, 0.05);
    officerSeen ||= s.world.law.officers.length > 0;
    for (const o of s.world.law.officers) closest = Math.min(closest, Math.hypot(o.x-s.player.x,o.z-s.player.z));
    shot ||= s.world.law.events.some(e=>e.t==='copShot');
    hurt ||= s.world.law.health < 100;
    s.world.law.events.length=0;
    s.world.law.bustT=0;
  }
  expect(officerSeen).toBe(true);
  expect(closest).toBeLessThan(16);
  expect(shot).toBe(true);
  expect(hurt).toBe(true);
});
