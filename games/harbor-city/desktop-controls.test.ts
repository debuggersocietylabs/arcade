import{expect,it}from'vitest';
import{newFootInput,pressFootKey,releaseFootKey,aimHeld,resetFootInput}from'./desktop-controls';
it('double-tapping W starts a held sprint, ignoring key repeats and stopping on release',()=>{const s=newFootInput();pressFootKey(s,'KeyW',0);pressFootKey(s,'KeyW',20,true);expect(s.running).toBe(false);releaseFootKey(s,'KeyW');pressFootKey(s,'KeyW',180);expect(s.running).toBe(true);releaseFootKey(s,'KeyW');expect(s.running).toBe(false);pressFootKey(s,'KeyW',500);releaseFootKey(s,'KeyW');pressFootKey(s,'KeyW',650);expect(s.running).toBe(true);releaseFootKey(s,'KeyW');expect(s.running).toBe(false);});
it('slow taps do not run; backward input and blur cancel autorun',()=>{const s=newFootInput();pressFootKey(s,'KeyW',0);releaseFootKey(s,'KeyW');pressFootKey(s,'KeyW',500);expect(s.running).toBe(false);releaseFootKey(s,'KeyW');pressFootKey(s,'KeyW',600);expect(s.running).toBe(true);pressFootKey(s,'KeyS',700);expect(s.running).toBe(false);pressFootKey(s,'KeyV',800);resetFootInput(s);expect(aimHeld(s)).toBe(false);expect(s.running).toBe(false);});
it('Shift does not aim; V remains a keyboard toggle, with repeat and blur guards',()=>{const s=newFootInput();pressFootKey(s,'ShiftLeft',0);pressFootKey(s,'ShiftRight',1);expect(aimHeld(s)).toBe(false);releaseFootKey(s,'ShiftLeft');releaseFootKey(s,'ShiftRight');pressFootKey(s,'KeyV',20);pressFootKey(s,'KeyV',21,true);expect(aimHeld(s)).toBe(true);pressFootKey(s,'KeyV',40);expect(aimHeld(s)).toBe(false);resetFootInput(s);expect(aimHeld(s)).toBe(false);});

it('sprints at 10 metres per simulation second and turns movement with the view',async()=>{
 const {createState,step,RUN_SPEED,WALK_SPEED}=await import('./logic');
 const make=()=>{const s=createState(7);s.buildings=[];s.vehicles=[];s.world.peds=[];s.world.traffic=[];s.player={x:0,z:0,heading:0};return s;};
 const walk=make(),run=make();for(let i=0;i<20;i++){step(walk,.05,{throttle:1,steer:0,run:false,handbrake:false,camHeading:0});step(run,.05,{throttle:1,steer:0,run:true,handbrake:false,camHeading:0});}
 expect(RUN_SPEED).toBe(10);expect(run.player.z).toBeCloseTo(10);expect(walk.player.z).toBeCloseTo(WALK_SPEED);expect(run.player.z/walk.player.z).toBeGreaterThan(4);
 for(let i=0;i<20;i++)step(run,.05,{throttle:1,steer:0,run:true,handbrake:false,camHeading:Math.PI/2});expect(run.player.x).toBeGreaterThan(8);expect(run.player.heading).toBeCloseTo(Math.PI/2,3);
});
