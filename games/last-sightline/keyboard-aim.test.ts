import{describe,it,expect}from'vitest';
import{keyboardAimDelta,panScopedAim}from'./scope-aim';
describe('keyboard aim timing',()=>{
 it('consumes the same half second at slow and normal render rates',()=>{const coarse=keyboardAimDelta(1,-1,.5);let dx=0,dy=0;for(let i=0;i<5;i++){const d=keyboardAimDelta(1,-1,.1);dx+=d.dx;dy+=d.dy;}expect(coarse.dx).toBeCloseTo(.21,12);expect(coarse.dx).toBeCloseTo(dx,12);expect(coarse.dy).toBeCloseTo(dy,12);});
 it('keeps the scoped angular endpoint independent of frame delivery',()=>{const initial={yaw:.1,pitch:.5},d=keyboardAimDelta(-1,1,.5),coarse=panScopedAim(initial,d.dx,d.dy,16/9);let fine=initial;for(let i=0;i<10;i++){const p=keyboardAimDelta(-1,1,.05);fine=panScopedAim(fine,p.dx,p.dy,16/9);}expect(coarse.yaw).toBeCloseTo(fine.yaw,12);expect(coarse.pitch).toBeCloseTo(fine.pitch,12);});
 it('does not pan a menu or ended run',()=>{expect(keyboardAimDelta(1,1,.5,false)).toEqual({dx:0,dy:0});});
 it('ignores invalid timing and direction without poisoning camera coordinates',()=>{for(const [x,y,t]of[[NaN,0,.1],[0,Infinity,.1],[1,1,NaN],[1,1,Infinity],[1,1,-1]])expect(keyboardAimDelta(x!,y!,t!)).toEqual({dx:0,dy:0});});
 it('retains the one-second catch-up ceiling and bounds direction',()=>{expect(keyboardAimDelta(5,-8,60)).toEqual({dx:.42,dy:-.42});});
 it('has no movement after release or with opposing directions cancelled',()=>{expect(keyboardAimDelta(0,0,.5)).toEqual({dx:0,dy:0});});
});
