import { expect, it } from 'vitest';
import { createState, step } from './logic';

it('patrols peacefully, then transfers the same nearby police into pursuit', () => {
  const s=createState(1);
  expect(s.world.patrol.cars).toHaveLength(2);
  expect(s.world.patrol.officers).toHaveLength(2);
  const officer=s.world.patrol.officers[0]!;
  const before={x:officer.x,z:officer.z};
  for(let i=0;i<30;i++)step(s,0.05);
  expect(Math.hypot(officer.x-before.x,officer.z-before.z)).toBeGreaterThan(0.5);
  expect(s.world.law.health).toBe(100);
  expect(s.world.law.heat).toBe(0);
  const carId=s.world.patrol.cars[0]!.id;
  s.world.law.heat=2.5;
  step(s,0.05);
  expect(s.world.patrol.cars).toHaveLength(0);
  expect(s.world.law.cops.some(c=>c.id===carId)).toBe(true);
  expect(s.world.law.officers.some(o=>o.id===officer.id)).toBe(true);
});
