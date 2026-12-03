/** Desktop gestures, independent of DOM/render timing. Times are milliseconds. */
export interface FootInput{running:boolean;lastTap:number|null;forwardDown:boolean;aimToggle:boolean;pointerAim:boolean;pointerTap:number|null;pointerX:number;pointerY:number}
export const newFootInput=():FootInput=>({running:false,lastTap:null,forwardDown:false,aimToggle:false,pointerAim:false,pointerTap:null,pointerX:0,pointerY:0});
export function pressFootKey(s:FootInput,code:string,now:number,repeat=false){
 if(repeat)return;if(code==='KeyV')s.aimToggle=!s.aimToggle;
 if(code==='KeyS'||code==='ArrowDown'){s.running=false;s.lastTap=null;}
 if((code==='KeyW'||code==='ArrowUp')&&!s.forwardDown){s.forwardDown=true;if(s.lastTap!==null&&now-s.lastTap>=0&&now-s.lastTap<=280){s.running=true;s.lastTap=null;}else s.lastTap=now;}
}
export function releaseFootKey(s:FootInput,code:string){if(code==='KeyW'||code==='ArrowUp'){s.forwardDown=false;if(s.running)s.lastTap=null;s.running=false;}}
export function pressAimPointer(s:FootInput,now:number,x:number,y:number){s.pointerAim=s.pointerTap!==null&&now-s.pointerTap>=0&&now-s.pointerTap<=320&&Math.hypot(x-s.pointerX,y-s.pointerY)<=20;s.pointerTap=s.pointerAim?null:now;s.pointerX=x;s.pointerY=y;}
export function releaseAimPointer(s:FootInput){s.pointerAim=false;}
export const aimHeld=(s:FootInput)=>s.pointerAim||s.aimToggle;
export function resetFootInput(s:FootInput){Object.assign(s,newFootInput());}
