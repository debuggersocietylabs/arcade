import {afterEach,expect,it} from 'vitest';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine';
import {Scene} from '@babylonjs/core/scene';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {Animation} from '@babylonjs/core/Animations/animation';
import {AnimationGroup} from '@babylonjs/core/Animations/animationGroup';
import {createActor} from './people';

const engines:NullEngine[]=[];
afterEach(()=>engines.splice(0).forEach(e=>e.dispose()));
function fixture(){
  const engine=new NullEngine();engines.push(engine);
  const scene=new Scene(engine),root=new TransformNode('actor',scene),hip=new TransformNode('hip',scene);
  hip.parent=root;
  const groups:Record<string,AnimationGroup>={};
  for(const name of ['walk','pistol_fire','fall']){
    const animation=new Animation(name,'position.y',30,Animation.ANIMATIONTYPE_FLOAT,Animation.ANIMATIONLOOPMODE_CYCLE);
    animation.setKeys([{frame:0,value:1},{frame:30,value:name==='fall'?0.2:1.1}]);
    const group=new AnimationGroup(name,scene);group.addTargetedAnimation(animation,hip);groups[name]=group;
  }
  return {actor:createActor(root,groups,false),groups,hip};
}
it('lets a finite firing action finish before returning to the requested movement loop',()=>{
  const {actor,groups}=fixture();
  actor.play('walk');actor.action('pistol_fire');actor.play('walk');
  expect(actor.current).toBe('pistol_fire');
  expect(groups.walk!.isPlaying).toBe(false);
  groups.pistol_fire!.stop(); // Equivalent lifecycle state to reaching the end of the non-looping clip.
  actor.play('walk');
  expect(actor.current).toBe('walk');
  expect(groups.walk!.isPlaying).toBe(true);
});
it('interrupts actions with an articulated collapse and holds the final pose without moving the actor root',()=>{
  const {actor,hip}=fixture();
  actor.root.position.set(12,0.2,30);
  actor.action('pistol_fire');actor.fall(0.5);
  expect(hip.position.y).toBeCloseTo(0.6);
  actor.fall(5);
  expect(hip.position.y).toBeCloseTo(0.2);
  actor.fall(30);
  expect(hip.position.y).toBeCloseTo(0.2);
  expect(actor.root.position.asArray()).toEqual([12,0.2,30]);
  actor.play('walk');
  expect(actor.current).toBe('walk');
});
