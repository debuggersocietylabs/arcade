import {expect,it} from 'vitest';
import {pickMarkerMemory} from './touch-target';
const a={active:true,trail:[{x:.2,y:.4,frame:9,time:1000}]};
it('recognises the last painted marker for two frames at its actual pixel-sized hit area',()=>{
 expect(pickMarkerMemory([a],{x:.2,y:.4},390,844,10,1200)).toBe(a);
 expect(pickMarkerMemory([a],{x:.2+27/390,y:.4},390,844,10,1200)).toBe(a);
 expect(pickMarkerMemory([a],{x:.2+29/390,y:.4},390,844,10,1200)).toBeUndefined();
});
it('does not reuse old markers or target an actor outside the current view',()=>{
 expect(pickMarkerMemory([a],{x:.2,y:.4},390,844,12,1200)).toBeUndefined();
 expect(pickMarkerMemory([{...a,active:false}],{x:.2,y:.4},390,844,10,1200)).toBeUndefined();
});
it('resolves overlapping memories to the closest painted icon',()=>{
 const b={active:true,trail:[{x:.21,y:.4,frame:10,time:1100}]};
 expect(pickMarkerMemory([a,b],{x:.209,y:.4},390,844,10,1200)).toBe(b);
});
it('ignores invalid viewport geometry',()=>{
 expect(pickMarkerMemory([a],{x:.2,y:.4},0,844,10,1200)).toBeUndefined();
});

it('expires marker memory after 1.5 seconds even if rendering stalls',()=>{
 expect(pickMarkerMemory([a],{x:.2,y:.4},390,844,10,2501)).toBeUndefined();
});
