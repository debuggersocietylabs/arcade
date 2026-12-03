import{Matrix,Vector3}from'@babylonjs/core/Maths/math.vector';import{MeshBuilder}from'@babylonjs/core/Meshes/meshBuilder';import type{AssetContainer}from'@babylonjs/core/assetContainer';import type{Scene}from'@babylonjs/core/scene';import{litMaterial}from'@shared/engine';import{modelBounds,thinInstanceModel}from'./art';import type{SceneryItem,SceneryKind}from'./scenery';
/** Anchor tree trunks and lamp bases, rather than the centre of an overhanging crown or arm. */
function baseCentre(c:AssetContainer,minY:number){let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(const m of c.meshes){const p=m.getVerticesData('position');if(!p)continue;const matrix=m.computeWorldMatrix(true);for(let i=0;i<p.length;i+=3){const v=Vector3.TransformCoordinates(new Vector3(p[i]!,p[i+1]!,p[i+2]!),matrix);if(v.y>minY+.12)continue;x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);z0=Math.min(z0,v.z);z1=Math.max(z1,v.z);}}return Number.isFinite(x0)?{x:(x0+x1)/2,z:(z0+z1)/2}:null;}
export function createSceneryView(scene:Scene,items:SceneryItem[],assets:Partial<Record<SceneryKind,AssetContainer>>,low:boolean){
 for(const kind of new Set(items.map(p=>p.kind))){const group=items.filter(p=>p.kind===kind),sample=group[0]!,asset=assets[kind];
  if(low&&!kind.startsWith('tree')){
   const mesh=sample.radius?MeshBuilder.CreateCylinder('solid-'+kind,{height:sample.h,diameter:sample.radius*2,tessellation:kind==='lamp'?6:12},scene):MeshBuilder.CreateBox('solid-'+kind,{width:sample.w,height:sample.h,depth:sample.d},scene);
   mesh.material=litMaterial(scene,'solid-'+kind,kind==='fountain'?'#8b9294':kind==='bush'?'#527250':kind==='barrier'?'#a4a397':kind==='bench'?'#785943':'#4d5559');
   mesh.position.y=sample.h/2;mesh.bakeCurrentTransformIntoVertices();mesh.position.setAll(0);
   for(const p of group)mesh.thinInstanceAdd(Matrix.Scaling(p.w/sample.w,p.h/sample.h,p.d/sample.d).multiply(Matrix.RotationY(p.yaw)).multiply(Matrix.Translation(p.x,.2,p.z)),false);mesh.thinInstanceBufferUpdated('matrix');mesh.thinInstanceRefreshBoundingInfo(true);continue;
  }
  if(!asset)continue;const b=modelBounds(asset),anchor=(kind==='lamp'||kind.startsWith('tree'))?baseCentre(asset,b.min[1]):null,cx=anchor?.x??(b.min[0]+b.max[0])/2,cz=anchor?.z??(b.min[2]+b.max[2])/2;
  thinInstanceModel(asset,scene,group.map(p=>Matrix.Translation(-cx,-b.min[1],-cz).multiply(Matrix.Scaling(p.w/(b.max[0]-b.min[0]),p.h/(b.max[1]-b.min[1]),p.d/(b.max[2]-b.min[2]))).multiply(Matrix.RotationY(p.yaw)).multiply(Matrix.Translation(p.x,.2,p.z))));
 }
}
