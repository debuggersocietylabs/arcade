import{expect,it}from'vitest';
import{begin,fire,advance}from'./logic';
import{createEncounter,advanceEncounter,escapeSuspect}from'./encounter';
it('ends on the first civilian and cannot score or accumulate more casualties after failure',()=>{const r=begin('free','scout');fire(r,'hostile');advance(r,1);fire(r,'civilian');expect(r.phase).toBe('failed');expect(r.casualties).toBe(1);const before={...r};advance(r,30);expect(fire(r,'hostile')).toBe('cooldown');expect(fire(r,'civilian')).toBe('cooldown');expect(r).toEqual(before);});
it('allows two escapes but ends exactly on the third, ignoring repeated reports from a waiting slot',()=>{const e=createEncounter(null);advanceEncounter(e,3);expect(escapeSuspect(e,0)).toBe(false);expect(escapeSuspect(e,0)).toBe(false);expect(e.escaped).toBe(1);expect(escapeSuspect(e,1)).toBe(false);expect(e.escaped).toBe(2);expect(escapeSuspect(e,2)).toBe(true);expect(e.escaped).toBe(3);});
