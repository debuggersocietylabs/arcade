import { describe, expect, it } from 'vitest';
import { createState, step } from './logic';
import { addHeat, fire, stepLaw } from './law';
import { officerTarget, OFFICER_RANGE } from './officers';

const fresh = () => {
  const s = createState(5);
  s.world.peds = []; s.world.traffic = []; s.buildings = [];
  s.player.x = 0; s.player.z = 0; s.player.heading = 0;
  return s;
};

describe('officers on foot', () => {
  it('appear from the first star and scale with the wanted level', () => {
    expect(officerTarget(0)).toBe(0);
    expect(officerTarget(1)).toBeGreaterThan(0);
    expect(officerTarget(2)).toBeGreaterThan(0);
    expect(officerTarget(5)).toBeGreaterThan(officerTarget(2));
  });
  it('deploy from a stopped cruiser, close to firing range and hurt a player on foot', () => {
    const s = fresh();
    addHeat(s.world.law, 4.6); // 3 stars
    s.world.law.cops=[{id:88,x:0,z:18,heading:Math.PI,speed:0,hp:100,wreck:0,cooldown:0}];
    let minD = Infinity, seen = 0, shots = 0;
    for (let i = 0; i < 400; i++) {
      stepLaw(s, 0.05); s.world.law.heat = 4.6;
      seen = Math.max(seen, s.world.law.officers.length);
      for (const o of s.world.law.officers) minD = Math.min(minD, Math.hypot(o.x, o.z));
      shots += s.world.law.events.filter((e) => e.t === 'copShot').length;
      s.world.law.events.length = 0; s.world.law.health = 100;
    }
    expect(seen).toBeGreaterThan(0);
    expect(minD).toBeLessThan(OFFICER_RANGE + 1);
    expect(shots).toBeGreaterThan(0);
  });
  it('can be shot down for cash and heat, and leave when the heat is gone', () => {
    const s = fresh();
    s.world.law.heat = 5;
    s.world.law.officers.push({ id: 9, x: 0, z: 8, heading: Math.PI, hp: 20, cooldown: 5, moving: false, female: false, downAt: 0 });
    const cash = s.cash;
    fire(s, 0);
    expect(s.world.law.officers[0]!.hp).toBeLessThanOrEqual(0);
    expect(s.cash).toBe(cash + 60);
    expect(s.world.law.events.some((e) => e.t === 'officerDown')).toBe(true);
    s.world.law.heat = 0;
    for (let i = 0; i < 300; i++) step(s, 0.05);
    expect(s.world.law.officers.length).toBe(0);
  });
});
