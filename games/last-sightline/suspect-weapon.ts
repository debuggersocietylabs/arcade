import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import type {AssetContainer} from '@babylonjs/core/assetContainer';
import type {Actor} from '../harbor-city/people';

/** One assembled pistol from a multipart kit, scaled in metres even on a mirrored adult rig. */
export function equipSuspect(actor:Actor,container:AssetContainer) {
  const hand=actor.root.getChildTransformNodes(false).find(n=>/R[ _]Hand$/i.test(n.name));
  if(!hand)return;
  const scene=actor.root.getScene();
  const grip=new TransformNode('suspect pistol grip',scene);
  const entries=container.instantiateModelsToScene(n=>n,false);
  for(const node of entries.rootNodes)node.parent=grip;
  for(const m of grip.getChildMeshes()){
    m.isPickable=false;
    if(m.getTotalVertices()>0)m.setEnabled(/service_pistol_(pistol|slide|hammer|trigger)_a/.test(m.name));
  }
  const {min,max}=grip.getHierarchyBoundingVectors(true,m=>m.isEnabled());
  const ext=max.subtract(min),centre=min.add(max).scale(.5),long=Math.max(ext.x,ext.y,ext.z);
  const pivot=new TransformNode('suspect pistol axes',scene);pivot.parent=grip;
  for(const node of entries.rootNodes){node.parent=pivot;(node as TransformNode).position.subtractInPlace(centre);}
  pivot.scaling.setAll(.24/long);
  if(ext.x>=ext.y&&ext.x>=ext.z)pivot.rotation.y=Math.PI/2;
  else if(ext.y>=ext.z)pivot.rotation.x=Math.PI/2;
  pivot.rotation.y+=Math.PI;
  grip.parent=hand;
  const scale=new Vector3();
  const observer=scene.onBeforeRenderObservable.add(()=>{
    hand.computeWorldMatrix(true).decompose(scale);
    if(Math.abs(scale.x)>.0001){grip.scaling.setAll(1/Math.abs(scale.x));scene.onBeforeRenderObservable.remove(observer);}
  });
  return {state(){return {length:Vector3.TransformNormal(new Vector3(0,0,.24),grip.computeWorldMatrix(true)).length(),scale:grip.scaling.x,parts:grip.getChildMeshes().filter(m=>m.isEnabled()&&m.getTotalVertices()>0).map(m=>m.name)};}};
}
