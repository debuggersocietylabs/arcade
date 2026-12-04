import{expect,it}from'vitest';
import{cityBuildingBounds,CITY_BUILDINGS}from'./city-layout';
import{along,escapeRoutes,sidewalkRoutes}from'./street';
import{alternateEscapes}from'./evasion';
it('keeps building bodies separate instead of intersecting facades',()=>{const boxes=cityBuildingBounds();expect(boxes).toHaveLength(CITY_BUILDINGS.length);for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i]!,b=boxes[j]!;expect(Math.abs(a.x-b.x)>=(a.w+b.w)/2+.3||Math.abs(a.z-b.z)>=(a.d+b.d)/2+.3).toBe(true);}});
it('keeps both road lanes and adult pedestrian routes outside visible buildings',()=>{const boxes=cityBuildingBounds();for(const b of boxes)expect(b.z-b.d/2>12||b.z+b.d/2<0).toBe(true);for(const path of [...escapeRoutes,...alternateEscapes,...sidewalkRoutes]){let clear=true;for(let d=0;d<=path.distance;d+=.2){const p=along(path,d);clear&&=boxes.every(b=>Math.abs(p.x-b.x)>b.w/2+.3||Math.abs(p.z-b.z)>b.d/2+.3);}expect(clear).toBe(true);}});
it('fits the extended city backdrop on its ground and keeps the same bounded model budget',()=>{expect(CITY_BUILDINGS).toHaveLength(11);for(const b of cityBuildingBounds()){expect(Math.abs(b.x)+b.w/2).toBeLessThan(115);expect(b.z+b.d/2).toBeLessThan(150);expect(b.z-b.d/2).toBeGreaterThan(-40);}});
