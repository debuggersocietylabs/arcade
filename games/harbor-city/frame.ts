import {step,NO_CONTROLS,type State,type Controls} from './logic';
/** Consume a rendered frame in safe physics steps instead of dropping elapsed time at low FPS.
 * Cap catch-up at one second so resuming a background tab cannot create an unbounded stall.
 * step appends law events; retaining them across substeps preserves shots, pickups and defeat. */
export function advanceFrame(s:State,seconds:number,c:Controls=NO_CONTROLS):void{
 const elapsed=Number.isFinite(seconds)?Math.max(0,Math.min(1,seconds)):0;
 const count=Math.ceil(elapsed/.05);
 for(let i=0;i<count&&!s.world.law.defeated;i++)step(s,elapsed/count,c);
}
