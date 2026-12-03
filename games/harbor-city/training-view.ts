import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import type {Scene} from '@babylonjs/core/scene';
import type {AssetContainer} from '@babylonjs/core/assetContainer';
import {Matrix} from '@babylonjs/core/Maths/math.vector';
import {litMaterial} from '@shared/engine';
import {modelBounds} from './art';
import {TRAINING_COVER,TRAINING_TARGETS,TRAINING_YARD} from './training';
import type {State} from './logic';

/** Compute these before the shared source is baked/instanced by the street-prop batch. */
export function trainingBarrierPlacements(barrier:AssetContainer):Matrix[] {
  const matrices:Matrix[]=[];
  const bounds=modelBounds(barrier);
  // Library model metre dimensions are used for a matching, low cover line.
  for(const cover of TRAINING_COVER.slice(3)){const scale=cover.h/(bounds.max[1]-bounds.min[1]);matrices.push(Matrix.Translation(-(bounds.min[0]+bounds.max[0])/2,-bounds.min[1],-(bounds.min[2]+bounds.max[2])/2).multiply(Matrix.Scaling(scale,scale,scale)).multiply(Matrix.Translation(cover.x,cover.y,cover.z)));}
  return matrices;
}

/** Small permanent harbor landmark, using the already-loaded licensed concrete barrier. */
export function createTrainingView(scene:Scene,state:State) {
  const concrete=litMaterial(scene,'range-concrete','#8a8c86',0.02);
  const quay=scene.getMaterialByName('quay') as StandardMaterial;
  if(quay?.diffuseTexture){const texture=(quay.diffuseTexture as Texture).clone();texture.uScale=6;texture.vScale=2;concrete.diffuseTexture=texture;}
  if(quay?.bumpTexture){const texture=(quay.bumpTexture as Texture).clone();texture.uScale=6;texture.vScale=2;concrete.bumpTexture=texture;}
  const metal=litMaterial(scene,'range-steel','#69747a',0.45);
  const paint=litMaterial(scene,'range-paint','#dfb85c',0.1);
  for(const b of TRAINING_COVER.slice(0,3)){
    const wall=MeshBuilder.CreateBox('range backstop',{width:b.w,height:b.h,depth:b.d},scene);wall.position.set(b.x,b.h/2+0.2,b.z);wall.material=concrete;
  }
  const line=MeshBuilder.CreateBox('range firing line',{width:20,height:0.015,depth:0.12},scene);line.position.set(0,0.215,TRAINING_YARD.lineZ);line.material=paint;
  const signs=new DynamicTexture('yard sign',{width:1024,height:256},scene,false);
  const ctx=signs.getContext() as CanvasRenderingContext2D;ctx.fillStyle='#1c2a30';ctx.fillRect(0,0,1024,256);ctx.fillStyle='#efc775';ctx.font='bold 64px sans-serif';ctx.textAlign='center';ctx.fillText('HARBOR TRAINING YARD',512,88);ctx.fillStyle='#e2e7df';ctx.font='30px sans-serif';ctx.fillText('DOUBLE-CLICK HOLD / V: AIM     SPACE: FIRE',512,150);ctx.fillText('STEEL PLATES  •  STAY BEHIND THE LINE',512,205);signs.update();
  const signMat=litMaterial(scene,'yard sign','#ffffff',0);signMat.diffuseTexture=signs;signMat.emissiveColor.setAll(0.12);signMat.backFaceCulling=false;
  const sign=MeshBuilder.CreatePlane('training yard sign',{width:11,height:2.75},scene);sign.position.set(0,4.8,-284.4);sign.rotation.y=Math.PI;sign.material=signMat;
  const plates=TRAINING_TARGETS.map(t=>{
    const post=MeshBuilder.CreateCylinder('target post',{height:t.y-0.2,diameter:0.065,tessellation:8},scene);post.position.set(t.x,(t.y+0.2)/2,t.z);post.material=metal;
    const plate=MeshBuilder.CreateCylinder(`steel target ${t.id}`,{height:0.065,diameter:t.radius*2,tessellation:24},scene);plate.rotation.x=Math.PI/2;plate.position.set(t.x,t.y,t.z);plate.material=metal;
    const ring=MeshBuilder.CreateTorus('painted target ring',{diameter:0.65,thickness:0.035,tessellation:24},scene);ring.rotation.x=Math.PI/2;ring.position.set(t.x,t.y,t.z+0.04);ring.material=paint;
    return {plate,ring,hits:0,kick:0};
  });
  return {update(elapsed:number){plates.forEach((p,i)=>{if(p.hits!==state.targetHits[i]){p.hits=state.targetHits[i]!;p.kick=0.55;}else p.kick=Math.max(0,p.kick-elapsed);p.plate.rotation.x=Math.PI/2+Math.cos((0.55-p.kick)*30)*p.kick*0.35;p.ring.rotation.x=p.plate.rotation.x;});}};
}
