import type{Scene}from'@babylonjs/core/scene';
import{MeshBuilder}from'@babylonjs/core/Meshes/meshBuilder';
import{DynamicTexture}from'@babylonjs/core/Materials/Textures/dynamicTexture';
import{loadModel}from'@shared/models';
import{assetUrl}from'@shared/library';
import{litMaterial}from'@shared/engine';
import{instantiateFittedModel}from'./model-placement';
import{FREIGHT_YARDS,FREIGHT_PROPS}from'./freight';
import type{State}from'./logic';

/** A small bounded set of shared realistic props, grounded and fitted to the rule footprints. */
export async function createFreightView(scene:Scene,state:State,low:boolean){
 const [crate,cart]=await Promise.all(['wooden-crate-01','hand-truck'].map(id=>loadModel(scene,assetUrl(`props/${id}${low?'.lod':''}.glb`))));
 const paint=litMaterial(scene,'freight-paint','#65cfc0',0),dark=litMaterial(scene,'freight-sign','#17272b',0);
 for(const p of FREIGHT_PROPS){
  if(p.kind==='cart'){const n=instantiateFittedModel(cart!,scene,'freight-hand-truck',0,p.w,p.d,p.h);n.position.set(p.x,.2,p.z);}
  else if(p.kind==='crates')for(const [i,dx]of[-.6,.6,0].entries()){const n=instantiateFittedModel(crate!,scene,'freight-crate',0,1.2,.8,.5);n.position.set(p.x+dx,.2+(i===2?.5:0),p.z);}
 }
 const lamps=FREIGHT_YARDS.map((y,index)=>{
  for(const dx of[-4,4]){const stripe=MeshBuilder.CreateBox('freight-bay-edge',{width:.12,height:.012,depth:10},scene);stripe.position.set(y.x+dx,.215,y.z);stripe.material=paint;}
  for(const dz of[-5,5]){const stripe=MeshBuilder.CreateBox('freight-stop-line',{width:8,height:.012,depth:.15},scene);stripe.position.set(y.x,.215,y.z+dz);stripe.material=paint;}
  const texture=new DynamicTexture('freight-sign-text',{width:1024,height:256},scene,false),ctx=texture.getContext()as CanvasRenderingContext2D;
  ctx.fillStyle='#17272b';ctx.fillRect(0,0,1024,256);ctx.textAlign='center';ctx.fillStyle='#8cf0d6';ctx.font='bold 62px sans-serif';ctx.fillText(y.name.toUpperCase(),512,80);ctx.font='32px sans-serif';ctx.fillStyle='#ffffff';ctx.fillText(index===0?'STOP INSIDE BAY • HOLD STILL TO LOAD':'STOP INSIDE BAY • HOLD STILL TO UNLOAD',512,145);ctx.fillText(index===0?'CARS / VANS • $180 FOR UNDAMAGED CARGO':'RECEIVING • CARGO QUALITY AFFECTS PAY',512,205);texture.update();
  const mat=dark.clone('freight-lettering'+index);mat.diffuseTexture=texture;mat.emissiveColor.setAll(.15);mat.backFaceCulling=false;
  const sign=MeshBuilder.CreateBox('freight-yard-sign',{width:10,height:2.5,depth:.08},scene);sign.position.set(y.x,4.9,y.z-11);sign.material=mat;
  // Supports outside the bay; use the same explicit solids as the rules.
  for(const dx of[-5,5]){const pole=MeshBuilder.CreateCylinder('freight-sign-post',{diameter:.12,height:5,tessellation:8},scene);pole.position.set(y.x+dx,2.7,y.z-11);pole.material=dark;}
  const material=paint.clone('freight-signal'+index);material.emissiveColor.set(.08,.35,.25);
  const lamp=MeshBuilder.CreateSphere('freight-loading-signal',{diameter:.38,segments:8},scene);lamp.position.set(y.x,6.4,y.z-11);lamp.material=material;
  return{lamp,material};
 });
 // Mark the clear cross-quay route, north of the training yard and south of the warehouses.
 for(let x=-72;x<=72;x+=8){const dash=MeshBuilder.CreateBox('quay-route-dash',{width:3,height:.012,depth:.1},scene);dash.position.set(x,.215,-257);dash.material=paint;}
 return{update(){const f=state.world.freight;lamps.forEach((v,i)=>{const active=f.phase!=='idle'&&(f.phase==='loading'?i===0:i===1);v.material.emissiveColor.setAll(active?.45+Math.sin(state.time*5)*.3:.08);});},state(){return{yards:FREIGHT_YARDS,props:FREIGHT_PROPS.length};}};
}
