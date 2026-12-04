import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Scene } from '@babylonjs/core/scene';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { litMaterial } from '@shared/engine';
import { assetUrl } from '@shared/library';
import { loadModel } from '@shared/models';
import { PURSUIT_COVER } from './reactions';
import {CITY_BUILDINGS,ESCAPE_SIGNS} from './city-layout';
import {clonePlacedPart,instantiateFittedModel} from '../harbor-city/model-placement';
import {FOOTPRINTS} from '../harbor-city/collision';
import { modelBounds, thinInstanceModel } from '../harbor-city/art';
import { createSkyDome } from '../harbor-city/skydome';
import { lightingAt } from '../harbor-city/daynight';

import trafficLightUrl from '../harbor-city/assets/props/trafficlight.glb?url';
import towerUrl from '../harbor-city/assets/props/water-tower.glb?url';

const DAYLIGHT = 16.4;
export const cameraSpot = new Vector3(-3.1, 14.5, -16.5);
export const streetFocus = new Vector3(0.8, 2.8, 13);



export async function createCity(scene: Scene, low: boolean) {
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogStart = 48;
  scene.fogEnd = 155;
  const lighting = lightingAt(DAYLIGHT);
  scene.fogColor = Color3.FromArray(lighting.sky).scale(0.92);
  const sky = new HemisphericLight('afternoon sky', Vector3.Up(), scene);
  sky.intensity = 1.17;
  sky.groundColor = Color3.FromHexString('#827062');
  const sun = new DirectionalLight('late afternoon sun', new Vector3(-0.59, -0.68, -0.42), scene);
  sun.diffuse = Color3.FromHexString('#ffe0af');
  sun.intensity = 1.6;
  createSkyDome(scene).update(lighting, 0.07, cameraSpot.x, cameraSpot.z);

  const texture = (file: string, u: number, v: number) => {
    const t = new Texture(assetUrl(file), scene);
    t.uScale = u;
    t.vScale = v;
    t.anisotropicFilteringLevel = low ? 1 : 8;
    return t;
  };
  const surface = (name: string, folder: string, hex: string, u: number, v: number) => {
    const m = litMaterial(scene, name, hex, 0.1);
    m.diffuseTexture = texture(`textures/${folder}/color.jpg`, u, v);
    if (!low) m.bumpTexture = texture(`textures/${folder}/normal.jpg`, u, v);
    return m;
  };
  const road = surface('worn asphalt', 'road-asphalt-worn', '#93959b', 27, 23);
  const paving = surface('paving', 'sidewalk-paving', '#c7bbb0', 12, 2);
  const plaza = surface('plaza tile', 'sidewalk-paving', '#b1b4b9', 8, 4);
  const concrete = surface('rooftop concrete', 'concrete', '#b7b7b3', 4, 2);
  const stucco = surface('cornice', 'concrete', '#d6c8ac', 4, 1);
  const curb = litMaterial(scene, 'curb stone', '#a49d92', 0.06);
  const stripe = litMaterial(scene, 'road paint', '#e5e0cc', 0);
  const yellow = litMaterial(scene, 'lane paint', '#d2ac54', 0);

  const slab = (name: string, x: number, y: number, z: number, w: number, h: number, d: number, material: typeof road) => {
    const mesh = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    mesh.position.set(x, y, z);
    mesh.material = material;
    return mesh;
  };
  const asphalt = MeshBuilder.CreateGround('Harbor City asphalt', { width: 230, height: 190 }, scene);
  asphalt.position.z = 55;
  asphalt.material = road;
  slab('near sidewalk', 0, 0, -2.5, 79, 0.22, 5, paving);
  slab('far sidewalk', 0, 0, 14.7, 79, 0.22, 5.3, paving);
  slab('public plaza', 0, 0.035, 25, 50, 0.15, 22, plaza);
  for (const z of [0, 12.16]) slab('concrete curb', 0, 0.08, z, 79, 0.16, 0.21, curb);
  for (let x = -42; x < 47; x += 6) {
    if (Math.abs(x - 3) < 4) continue;
    slab('center lane stripe', x, 0.014, 6, 2.8, 0.015, 0.12, yellow);
  }
  for (let z = 0.7; z < 12; z += 1.05) slab('marked pedestrian crossing', 3, 0.018, z, 3, 0.015, 0.44, stripe);
  slab('east stop line', 6.2, 0.02, 3.1, 0.22, 0.015, 5.9, stripe);
  slab('west stop line', -0.15, 0.02, 9.15, 0.22, 0.015, 5.9, stripe);

  slab('roof deck', -2.8, 10.35, -21, 24, 0.85, 14.7, concrete);
  const parapet = slab('roof parapet', -2.8, 11, -13.85, 24, 1.25, 0.34, stucco);
  slab('parapet cap', -2.8, 11.65, -13.85, 24, 0.10, 0.49, concrete);
  slab('west parapet', -14.75, 11, -20.75, 0.32, 1.25, 14.2, stucco);
  slab('rooftop access', -9.5, 12.04, -23.3, 4.4, 2.8, 3.7, stucco);
  parapet.isPickable = false;

  const [pack, trees, lamp, traffic, bench, bin, sedan, taxi, roof, barrier] = await Promise.all([
    loadModel(scene, assetUrl('buildings/downtown-towers.glb')),
    loadModel(scene, assetUrl(low?'nature/island-tree-02.lod.glb':'nature/island-tree-01.glb')),
    loadModel(scene, assetUrl('props/street-lamp-01.glb')),
    loadModel(scene, trafficLightUrl),
    loadModel(scene, assetUrl('props/painted-wooden-bench.glb')),
    loadModel(scene, assetUrl('props/metal-trash-can.glb')),
    loadModel(scene, assetUrl(`vehicles/fairheaven-sedan${low ? '.lod' : ''}.glb`)),
    loadModel(scene, assetUrl(`vehicles/fairheaven-taxi${low ? '.lod' : ''}.glb`)),
    loadModel(scene, towerUrl),
    loadModel(scene, assetUrl('props/concrete-road-barrier-02.glb')),
  ]);
  pack.addAllToScene();
  const roots = new Map(pack.transformNodes.filter(n => n.name.startsWith('tower-')).map(n => [n.name.slice(6), n]));
  for (const node of roots.values()) node.setEnabled(false);
  const placedBuildings:{model:string;x:number;z:number;node:TransformNode}[]=[];
  for (const [model, x, z, scale, yaw] of CITY_BUILDINGS) {
    if(low&&Math.hypot(x-cameraSpot.x,z-cameraSpot.z)>90)continue;
    const source=roots.get(model);if(!source)continue;
    const copy=clonePlacedPart(source,scene,`rooftop-${model}-${x}`,x,z,yaw,scale);
    placedBuildings.push({model,x,z,node:copy});
    copy.getChildMeshes().forEach(mesh => { mesh.isPickable = false; });
    copy.freezeWorldMatrix();copy.getChildMeshes().forEach(mesh=>mesh.freezeWorldMatrix());
  }
  const placements = (xs: number[], z: number, y = 0.11) => xs.map(x => Matrix.Translation(x, y, z));
  // Match visual metre bounds to the same boxes used by bullet rules; instance this source once.
  const bounds=modelBounds(barrier);
  thinInstanceModel(barrier,scene,PURSUIT_COVER.map(c=>Matrix.Translation(
    -(bounds.min[0]+bounds.max[0])/2,-bounds.min[1],-(bounds.min[2]+bounds.max[2])/2)
    .multiply(Matrix.Scaling(c.w/(bounds.max[0]-bounds.min[0]),c.h/(bounds.max[1]-bounds.min[1]),c.d/(bounds.max[2]-bounds.min[2])))
    .multiply(Matrix.Translation(c.x,c.y,c.z))));

  const treeBounds=modelBounds(trees),treeScale=low?5.02/(treeBounds.max[1]-treeBounds.min[1]):1;
  thinInstanceModel(trees, scene, [-13, -4, 9, 16].map(x => Matrix.Translation(0,-treeBounds.min[1],0).multiply(Matrix.Scaling(treeScale,treeScale,treeScale)).multiply(Matrix.Translation(x, 0.12, 26))));
  thinInstanceModel(lamp, scene, [...placements([-16, 8, 22], 13.4), ...placements([-7, 14], -0.65)]);
  thinInstanceModel(traffic, scene, placements([-1.6, 7.0], -0.45));
  thinInstanceModel(bench, scene, placements([-10, 5, 14], 25.5));
  thinInstanceModel(bin, scene, placements([-11.8, 12], 24.6));
  thinInstanceModel(roof, scene, [Matrix.Scaling(3.2, 3.2, 3.2).multiply(Matrix.Translation(-10, 13.5, -23.3))]);

  function car(container: AssetContainer, name: string, x: number, z: number, direction: number, speed: number,kind:'sedan'|'taxi') {
    const spec=FOOTPRINTS[kind];
    const root=instantiateFittedModel(container,scene,name,Math.PI/2,spec.halfWidth*2,spec.halfLength*2);
    root.rotation.y = direction * Math.PI / 2;
    root.position.set(x, 0.04, z);
    return { root, x, direction, speed,kind,length:spec.halfLength*2,width:spec.halfWidth*2 };
  }
  const cars = [car(sedan, 'eastbound sedan', -13, 2.9, 1, 5.6,'sedan'),
    car(taxi, 'westbound taxi', 12, 9.0, -1, 4.6,'taxi'), car(sedan, 'far traffic', 29, 9.0, -1, 4.6,'sedan'),
    car(taxi, 'parked taxi', -13, 11.3, -1, 0,'taxi')];

  const signPost=litMaterial(scene,'alley sign steel','#39434a',.2);
  for(const sign of ESCAPE_SIGNS){
    const post=MeshBuilder.CreateCylinder('alley sign post',{height:2.9,diameter:.07,tessellation:8},scene);post.position.set(sign.x,1.45,sign.z);post.material=signPost;
    const tex=new DynamicTexture(sign.label,{width:256,height:64},scene,false),ctx=tex.getContext();ctx.fillStyle='#203c3b';ctx.fillRect(0,0,256,64);ctx.strokeStyle='#d6dfd7';ctx.lineWidth=3;ctx.strokeRect(4,4,248,56);ctx.font='bold 23px sans-serif';(ctx as CanvasRenderingContext2D).textAlign='center';ctx.fillStyle='#eef0df';ctx.fillText(sign.label,128,40);tex.update();
    const mat=litMaterial(scene,sign.label,'#ffffff',.1);mat.diffuseTexture=tex;mat.backFaceCulling=false;
    const plate=MeshBuilder.CreatePlane(sign.label,{width:2.4,height:.6},scene);plate.position.set(sign.x,2.6,sign.z);plate.material=mat;
  }
  const buildingBounds=placedBuildings.map(({model,x,z,node})=>{const b=node.getHierarchyBoundingVectors(true);return{model,x,z,min:b.min.asArray(),max:b.max.asArray()};});

  const shadowTexture = new DynamicTexture('contact shadow', 64, scene, false);
  const context = shadowTexture.getContext();
  const falloff = context.createRadialGradient(32, 32, 2, 32, 32, 32);
  falloff.addColorStop(0, 'rgba(28,22,21,.65)');
  falloff.addColorStop(1, 'rgba(28,22,21,0)');
  context.fillStyle = falloff;
  context.fillRect(0, 0, 64, 64);
  shadowTexture.hasAlpha = true;
  shadowTexture.update();
  const shadowMaterial = litMaterial(scene, 'contact shadow material', '#ffffff', 0);
  shadowMaterial.diffuseTexture = shadowTexture;
  shadowMaterial.useAlphaFromDiffuseTexture = true;
  shadowMaterial.disableLighting = true;

  return {
    bounds(){return{buildings:buildingBounds,cars:cars.map(c=>{const b=c.root.getHierarchyBoundingVectors(true);return{kind:c.kind,length:c.length,width:c.width,min:b.min.asArray(),max:b.max.asArray()};})};},
    shadow(name: string) {
      const mesh = MeshBuilder.CreateGround(name, { width: 1.2, height: 0.8 }, scene);
      mesh.material = shadowMaterial;
      mesh.isPickable = false;
      return mesh;
    },
    lighting(hour: number) {
      const daylight = hour > 19 ? 0.52 : 1;
      sun.intensity = 1.6 * daylight;
      sky.intensity = 1.17 * daylight;
    },
    moveTraffic(time: number) {
      for (const car of cars) car.root.position.x = ((car.x + 50 + time * car.direction * car.speed) % 100 + 100) % 100 - 50;
    },
  };
}
