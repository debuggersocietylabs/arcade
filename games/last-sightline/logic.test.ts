import { describe, expect, it } from 'vitest';
import { advance, begin, buy, fire, missions, pickTarget, readProfile, reward, weapons } from './logic';

describe('Last Sightline rules', () => {
  it('scores correct shots, enforces cooldown and fails on the third civilian', () => {
    const run = begin('free', 'scout');
    expect(fire(run, 'hostile')).toBe('hostile');
    expect(run.score).toBe(40);
    expect(fire(run, 'civilian')).toBe('cooldown');
    for (let i = 0; i < 3; i++) {
      advance(run, weapons.scout.cooldown);
      expect(fire(run, 'civilian')).toBe('civilian');
    }
    expect(run).toMatchObject({ phase: 'failed', score: 0, hits: 1, casualties: 3 });
    expect(fire(run, 'hostile')).toBe('cooldown');
  });

  it('clears a mission on its objective and banks its bonus only on success', () => {
    const run = begin('shift', 'relay');
    for (let i = 0; i < missions.shift.goal; i++) {
      fire(run, 'hostile');
      advance(run, weapons.relay.cooldown);
    }
    expect(run.phase).toBe('cleared');
    expect(reward(run)).toBe(80);
    const failed = begin('blackout', 'scout');
    fire(failed, 'hostile');
    advance(failed, missions.blackout.seconds);
    expect(failed.phase).toBe('failed');
    expect(reward(failed)).toBe(10);
  });

  it('keeps free play untimed and awards nothing until a run ends', () => {
    const run = begin('free', 'scout');
    advance(run, 600);
    fire(run, 'hostile');
    advance(run, weapons.scout.cooldown);
    expect(fire(run)).toBe('miss');
    expect(run.score).toBe(35);
    expect(reward(run)).toBe(0);
    run.phase = 'ended';
    expect(reward(run)).toBe(8);
  });

  it('gives touch a wider target without selecting a hidden or further target', () => {
    const visible = { active: true, x: 0.45, top: 0.5, bottom: 0.55 };
    const hidden = { ...visible, active: false, x: 0.47 };
    const offBody = { x: 0.48, y: 0.557 };
    expect(pickTarget([visible, hidden], offBody, 390, 844, false)).toBeUndefined();
    expect(pickTarget([visible, hidden], offBody, 390, 844, true)).toBe(visible);
    const closer = { ...visible, x: 0.475 };
    expect(pickTarget([visible, closer], offBody, 390, 844, true)).toBe(closer);
  });

  it('charges only once per purchase and reopens a compatible, validated save', () => {
    const profile = readProfile({ version: 1, credits: 180, equipped: 'vega', owned: ['invalid'] });
    expect(profile.equipped).toBe('scout');
    expect(buy(profile, 'vega')).toBe(false);
    expect(buy(profile, 'relay')).toBe(true);
    expect(buy(profile, 'relay')).toBe(true);
    expect(buy(profile, 'optic')).toBe(true);
    expect(buy(profile, 'optic')).toBe(false);
    expect(readProfile(JSON.parse(JSON.stringify(profile)))).toEqual({
      version: 1, credits: 0, owned: ['scout', 'relay'], equipped: 'relay', optic: true,
    });
    expect(readProfile('corrupt').credits).toBe(0);
  });
});

import { along, escapeRoutes, escapeSpeed, route } from './street';

it('moves along city routes without crossing blocks and reaches the escape point', () => {
  const path = route([[0, 0], [10, 0], [10, 10]], false);
  expect(along(path, 15)).toMatchObject({x:10,z:5,escaped:false});
  expect(along(path, 25)).toMatchObject({x:10,z:10,escaped:true});
  for (const escape of escapeRoutes) {
    expect(along(escape, escape.distance).escaped).toBe(true);
    expect(escape.distance / escapeSpeed).toBeGreaterThan(15);
  }
});

it('configures larger finite objectives while endless keeps accepting hits',()=>{
 const finite=begin('shift','scout',4);fire(finite,'hostile');advance(finite,1);fire(finite,'hostile');expect(finite.phase).toBe('active');advance(finite,1);fire(finite,'hostile');advance(finite,1);fire(finite,'hostile');expect(finite.phase).toBe('cleared');
 const endless=begin('free','scout',Infinity);for(let i=0;i<25;i++){advance(endless,1);fire(endless,'hostile');}expect(endless.hits).toBe(25);expect(endless.phase).toBe('active');advance(endless,10000);expect(endless.phase).toBe('active');
});
