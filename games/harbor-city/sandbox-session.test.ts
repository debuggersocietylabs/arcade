import { expect, it } from 'vitest';
import { Rng } from '@shared/rng';
import { createState, interact, step, WORLD_LIMIT, Z_MIN } from './logic';
import { cycleWeapon, fire, startReload } from './law';

for (const seed of [3,7,19,41]) {
  it(`keeps a mixed free-roam session consistent for seed ${seed}`,()=>{
    const s=createState(seed), input=new Rng(seed*83);
    interact(s);
    let throttle=1,steer=0;
    for(let tick=0;tick<900;tick++) {
      if(tick%30===0){throttle=input.pick([-1,0,1]);steer=input.pick([-1,0,1]);}
      if(tick%110===0)interact(s);
      if(tick%95===0)cycleWeapon(s.world.law,1);
      if(tick%13===0)fire(s,s.player.heading);
      if(tick%71===0)startReload(s.world.law);
      step(s,0.05,{throttle,steer,handbrake:tick%87<8,run:tick%60<20,camHeading:tick/120});
      if(tick%20!==0)continue;
      expect(Number.isFinite(s.player.x)&&Number.isFinite(s.player.z),`tick ${tick}`).toBe(true);
      expect(s.world.law.health).toBeGreaterThanOrEqual(0);
      expect(s.world.law.health).toBeLessThanOrEqual(100);
      expect(s.cash).toBeGreaterThanOrEqual(0);
      expect(s.world.law.ammo).toBeGreaterThanOrEqual(0);
      expect(new Set(s.vehicles.map(v=>v.id)).size).toBe(s.vehicles.length);
      expect(s.vehicles.filter(v=>v.occupied)).toHaveLength(s.mode==='driving'?1:0);
      for(const v of s.vehicles) {
        expect(Number.isFinite(v.x)&&Number.isFinite(v.z)&&Number.isFinite(v.speed)).toBe(true);
        expect(Math.abs(v.x)).toBeLessThanOrEqual(WORLD_LIMIT);
        expect(v.z).toBeGreaterThanOrEqual(Z_MIN);
        expect(v.z).toBeLessThanOrEqual(WORLD_LIMIT);
      }
    }
  });
}
