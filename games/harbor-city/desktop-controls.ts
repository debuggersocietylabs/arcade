/** Desktop stance and double-tap state, independent of DOM and rendering. Times are milliseconds. */
export interface FootInput {running:boolean;lastTap:number|null;forwardDown:boolean;shiftLeft:boolean;shiftRight:boolean;aimToggle:boolean}
export const newFootInput=():FootInput=>({running:false,lastTap:null,forwardDown:false,shiftLeft:false,shiftRight:false,aimToggle:false});
export function pressFootKey(s:FootInput,code:string,now:number,repeat=false){
 if(code==='ShiftLeft')s.shiftLeft=true;
 if(code==='ShiftRight')s.shiftRight=true;
 if(repeat)return;
 if(code==='KeyV')s.aimToggle=!s.aimToggle;
 if(code==='KeyS'||code==='ArrowDown'){s.running=false;s.lastTap=null;}
 if((code==='KeyW'||code==='ArrowUp')&&!s.forwardDown){s.forwardDown=true;if(s.lastTap!==null&&now-s.lastTap>=0&&now-s.lastTap<=280){s.running=!s.running;s.lastTap=null;}else s.lastTap=now;}
}
export function releaseFootKey(s:FootInput,code:string){if(code==='KeyW'||code==='ArrowUp')s.forwardDown=false;if(code==='ShiftLeft')s.shiftLeft=false;if(code==='ShiftRight')s.shiftRight=false;}
export const aimHeld=(s:FootInput)=>s.shiftLeft||s.shiftRight||s.aimToggle;
export function resetFootInput(s:FootInput){Object.assign(s,newFootInput());}
