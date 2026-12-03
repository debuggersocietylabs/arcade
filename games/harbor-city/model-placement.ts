import{TransformNode}from'@babylonjs/core/Meshes/transformNode';import{Quaternion}from'@babylonjs/core/Maths/math.vector';import type{AssetContainer}from'@babylonjs/core/assetContainer';import type{Scene}from'@babylonjs/core/scene';
/** Preserve the loader's handedness and every root. Fit the visible geometry, never its arbitrary origin. */
export function fitModelRoots(roots:TransformNode[],holder:TransformNode,yaw:number,width?:number,length?:number,height?:number){
 const raw=new TransformNode(holder.name+'-native',holder.getScene());for(const r of roots)r.parent=raw;
 const rotate=new TransformNode(holder.name+'-orientation',holder.getScene());raw.parent=rotate;rotate.rotation.y=yaw;
 const b=rotate.getHierarchyBoundingVectors(true),ext=b.max.subtract(b.min),centre=b.min.add(b.max).scale(.5);
 rotate.parent=holder;rotate.position.set(-centre.x,-b.min.y,-centre.z);
 const fit=new TransformNode(holder.name+'-fit',holder.getScene());fit.parent=holder;rotate.parent=fit;
 fit.scaling.set(width?width/Math.max(.001,ext.x):1,height?height/Math.max(.001,ext.y):1,length?length/Math.max(.001,ext.z):1);
 return{raw,fit,meshes:holder.getChildMeshes()};
}
export function instantiateFittedModel(container:AssetContainer,scene:Scene,name:string,yaw:number,width?:number,length?:number,height?:number){const holder=new TransformNode(name,scene),entries=container.instantiateModelsToScene(n=>name+'_'+n,false);fitModelRoots(entries.rootNodes as TransformNode[],holder,yaw,width,length,height);return holder;}
/** A kit part may have a centering offset under a mirrored glTF root. Preserve its full world transform. */
export function clonePlacedPart(src:TransformNode,scene:Scene,name:string,x:number,z:number,yaw:number,scale:number){
 src.computeWorldMatrix(true);const matrix=src.getWorldMatrix().clone();const outer=new TransformNode(name+'-placement',scene);outer.position.set(x,0,z);outer.rotation.y=yaw;outer.scaling.setAll(scale);
 const copy=src.clone(name,outer)!;copy.rotationQuaternion=new Quaternion();matrix.decompose(copy.scaling,copy.rotationQuaternion,copy.position);copy.setEnabled(true);copy.getChildMeshes().forEach(m=>m.setEnabled(true));return outer;
}
