import {damageAppearance} from './vehicle-effects';
import {instantiateFittedModel} from './model-placement';
// View layer for law & combat: police cruisers with sirens, the pistol in hand, muzzle bloom and impact debris.
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import type { Scene } from '@babylonjs/core/scene';
import { emissiveMaterial } from '@shared/engine';
import type { Actor } from './people';
import type { Point3 } from './aim';
import type { State } from './logic';
import { WEAPON_ORDER, type WeaponId } from './law';
import {type ImpactKind,createShotEffects } from './shot-effects';

export const POLICE_POOL = 7;
export interface LawView {
  update(dt: number, onFoot: boolean, aimPoint?: Point3): void;
  vehicleBounds():{id:number;visible:boolean;min:number[];max:number[]}[];
  weaponState(): {parts:string[];direction:number[];length:number};
  /** Visual + audio for a shot. */
  shot(ox: number, oz: number, hx: number, hz: number, oy?: number, hy?: number, fromPlayer?: boolean,surface?:ImpactKind): void;
  /** Show a weapon model on the ground at a position (returns a handle to update). */
  makePickup(weapon: WeaponId): TransformNode;
}

export function createLawView(scene: Scene, state: State, policeModel: AssetContainer, weaponModels: Record<WeaponId, AssetContainer>, player: Actor, _glowExclude: (m: Mesh) => void): LawView {
  const redMat = emissiveMaterial(scene, 'siren-red', '#ff2020');
  const blueMat = emissiveMaterial(scene, 'siren-blue', '#2a55ff');
  redMat.disableLighting = true; blueMat.disableLighting = true;
  const createCar = (i:number) => {
    const holder=instantiateFittedModel(policeModel,scene,`cop${i}`,Math.PI/2,1.83,5);
    const bar = (mat: typeof redMat, x: number) => {
      const b = MeshBuilder.CreateBox(`cop${i}_light`, { width: 0.5, height: 0.16, depth: 0.28 }, scene);
      b.material = mat; b.parent = holder; b.position.set(x, 1.62, -0.05); b.isPickable = false;
      return b;
    };
    const lights = [bar(redMat, -0.32), bar(blueMat, 0.32)];
    holder.setEnabled(false);
    return { holder, lights };
  };
  const cars=Array.from({length:POLICE_POOL},(_,i)=>createCar(i));

  // Weapons: each model is normalised to a real-world length with its longest axis along the hand's local z.
  const LENGTH: Record<WeaponId, number> = { pistol: 0.24, smg: 0.5, shotgun: 0.95, bat: 0.85 };
  const hand = player.root.getChildTransformNodes(false).find((n) => /R[ _]Hand$/i.test(n.name)) ?? null;
  const instance = (id: WeaponId, tag: string) => {
    const holder = new TransformNode(`${tag}_${id}`, scene);
    const entries = weaponModels[id].instantiateModelsToScene((n) => `${tag}_${id}_${n}`, false);
    const model = entries.rootNodes[0] as TransformNode;
    model.parent = holder; model.rotationQuaternion = null;
    // This source is a kit: retain one assembled pistol, excluding the spare variant, magazines and loose round.
    if (id === 'pistol') for (const mesh of holder.getChildMeshes()) if(mesh.getTotalVertices()>0)mesh.setEnabled(/service_pistol_(pistol|slide|hammer|trigger)_a/.test(mesh.name));
    const { min, max } = holder.getHierarchyBoundingVectors(true, mesh => mesh.isEnabled());
    const ext = max.subtract(min), long = Math.max(ext.x, ext.y, ext.z) || 1;
    const k = LENGTH[id] / long;
    const centre = min.add(max).scale(0.5);
    // Wrap so the model is centred, scaled and rotated (longest axis -> z).
    const pivot = new TransformNode(`${tag}_${id}_pivot`, scene);
    model.parent = pivot;
    pivot.parent = holder;
    pivot.scaling.setAll(k);
    model.position.copyFrom(centre.scale(-1));
    if (ext.x >= ext.y && ext.x >= ext.z) pivot.rotation.y = Math.PI / 2;
    else if (ext.y >= ext.z) pivot.rotation.x = Math.PI / 2;
    // Side-view inspection: pistol and SMG barrels point toward -Z after axis normalization; shotgun points +Z.
    if (id === 'pistol' || id === 'smg') pivot.rotation.y += Math.PI;
    for (const m of holder.getChildMeshes()) m.isPickable = false;
    return holder;
  };
  const held = Object.fromEntries(WEAPON_ORDER.map((id) => [id, instance(id, 'held')])) as Record<WeaponId, TransformNode>;
  for (const id of WEAPON_ORDER) { held[id].setEnabled(false); if (hand) held[id].parent = hand; }
  let gunFixed = false;
  let currentAim: Point3 | undefined;
  let wasAimed = false;
  const pendingShots: {ox:number;oz:number;hx:number;hz:number;oy:number;hy:number;fromPlayer:boolean;surface?:ImpactKind}[]=[];
  scene.onBeforeRenderObservable.add(() => {
    if(hand && currentAim) {
      wasAimed=true;
      const handPosition=new Vector3();const parentMatrix=hand.computeWorldMatrix(true);parentMatrix.decompose(undefined,undefined,handPosition);const inverseParent=parentMatrix.clone().invert();
      for(const id of WEAPON_ORDER) {
        const model=held[id];
        if(currentAim && state.mode==='foot' && id===state.world.law.weapon && id!=='bat') {
          const direction=new Vector3(currentAim.x,currentAim.y,currentAim.z).subtract(handPosition).normalize();
          const localForward=Vector3.TransformNormal(direction,inverseParent).normalize();
          const candidateUp=Vector3.TransformNormal(Vector3.Up(),inverseParent).normalize();
          const localRight=Vector3.Cross(candidateUp,localForward).normalize();
          const localUp=Vector3.Cross(localForward,localRight).normalize();
          // Model +Z is the calibrated barrel axis. Transform directions through the full mirrored rig matrix.
          model.rotationQuaternion=Quaternion.FromLookDirectionRH(localForward,localUp);
          const gripPosition=handPosition.add(direction.scale(id==='pistol'?0.06:0.15));
          model.position.copyFrom(Vector3.TransformCoordinates(gripPosition,inverseParent));
        } else {model.rotationQuaternion=null;model.rotation.set(0,0,0);model.position.setAll(0);}
      }
    }
    if(!currentAim && wasAimed){for(const id of WEAPON_ORDER){held[id].rotationQuaternion=null;held[id].rotation.setAll(0);held[id].position.setAll(0);}wasAimed=false;}
    for(const shot of pendingShots) {
      const target=new Vector3(shot.hx,shot.hy,shot.hz);
      const dir=target.subtract(new Vector3(shot.ox,shot.oy,shot.oz)).normalize();
      const playerShot=shot.fromPlayer&&state.mode==='foot';
      let origin=new Vector3(shot.ox,shot.oy,shot.oz).add(dir.scale(0.4));
      if(playerShot && currentAim && hand) {const model=held[state.world.law.weapon];model.computeWorldMatrix(true);origin=model.getAbsolutePosition().add(dir.scale(LENGTH[state.world.law.weapon]/2));}
      effects.fire(origin,target,shot.surface??(target.y<.4?'ground':'concrete'));
    }
    pendingShots.length=0;
  });

  const effects = createShotEffects(scene);
  return {
    shot(ox, oz, hx, hz, oy = 1.25, hy = 1.1, fromPlayer = true, surface) { pendingShots.push({ox,oz,hx,hz,oy,hy,fromPlayer,surface}); },
    vehicleBounds(){return cars.flatMap((v,i)=>{const car=[...state.world.law.cops,...state.world.patrol.cars][i];if(!car)return[];const b=v.holder.getHierarchyBoundingVectors(true);return[{id:car.id,visible:v.holder.isEnabled(),min:b.min.asArray(),max:b.max.asArray()}];});},
    weaponState() { const model=held[state.world.law.weapon],forward=model.getDirection(Vector3.Forward());return {parts:model.getChildMeshes().filter(m=>m.isEnabled()&&m.getTotalVertices()>0).map(m=>m.name),direction:forward.normalizeToNew().asArray(),length:forward.length()*LENGTH[state.world.law.weapon]}; },
    makePickup(weapon) {
      const n = instance(weapon, 'pick');
      n.scaling.setAll(1.6);
      return n;
    },
    update(dt, onFoot, aimPoint) {
      currentAim=aimPoint;
      const law = state.world.law, t = state.time;
      // Weapon only while on foot (hidden inside cars); fix up its scale once the skeleton has been posed.
      if (hand && !gunFixed && onFoot) {
        const s = new Vector3();
        hand.computeWorldMatrix(true).decompose(s);
        if (Math.abs(s.x) > 1e-4) { for (const id of WEAPON_ORDER) held[id].scaling.setAll(1 / Math.abs(s.x)); gunFixed = true; }
      }
      for (const id of WEAPON_ORDER) held[id].setEnabled(onFoot && !!hand && law.weapon === id);
      effects.update(dt);
      // Sirens: alternate red and blue.
      const phase = Math.floor(t * 6) % 2;
      redMat.emissiveColor = new Color3(1, 0.1, 0.1).scale(phase ? 1 : 0.15);
      blueMat.emissiveColor = new Color3(0.15, 0.3, 1).scale(phase ? 0.15 : 1);
      // Wrecks remain physical until towed: every live or wrecked collider needs a visible model.
      while(cars.length<law.cops.length+state.world.patrol.cars.length)cars.push(createCar(cars.length));
      cars.forEach((c, i) => {
        const cop = [...law.cops,...state.world.patrol.cars][i];
        c.holder.setEnabled(!!cop);
        if (!cop) return;
        c.holder.position.set(cop.x, 0, cop.z);
        c.holder.rotation.y = cop.heading;
        damageAppearance(c.holder,cop,dt);
        for (const l of c.lights) l.setEnabled(cop.hp > 0 && law.heat >= 0.6);
      });
    },
  };
}
