// View layer for law & combat: police cruisers with sirens, the pistol in hand, tracers and muzzle flash.
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import type { Scene } from '@babylonjs/core/scene';
import { emissiveMaterial } from '@shared/engine';
import type { Actor } from './people';
import type { State } from './logic';
import { WEAPON_ORDER, type WeaponId } from './law';

export const POLICE_POOL = 7;
export interface LawView {
  update(dt: number, onFoot: boolean): void;
  /** Visual + audio for a shot. */
  shot(ox: number, oz: number, hx: number, hz: number): void;
  /** Show a weapon model on the ground at a position (returns a handle to update). */
  makePickup(weapon: WeaponId): TransformNode;
}

export function createLawView(scene: Scene, state: State, policeModel: AssetContainer, weaponModels: Record<WeaponId, AssetContainer>, player: Actor, glowExclude: (m: Mesh) => void): LawView {
  const redMat = emissiveMaterial(scene, 'siren-red', '#ff2020');
  const blueMat = emissiveMaterial(scene, 'siren-blue', '#2a55ff');
  redMat.disableLighting = true; blueMat.disableLighting = true;
  const cars = Array.from({ length: POLICE_POOL }, (_, i) => {
    const entries = policeModel.instantiateModelsToScene((n) => `cop${i}_${n}`, false);
    const holder = new TransformNode(`cop${i}`, scene);
    const model = entries.rootNodes[0] as TransformNode;
    model.parent = holder;
    model.rotationQuaternion = null;
    model.rotation.y = -Math.PI / 2;
    const bar = (mat: typeof redMat, x: number) => {
      const b = MeshBuilder.CreateBox(`cop${i}_light`, { width: 0.5, height: 0.16, depth: 0.28 }, scene);
      b.material = mat; b.parent = holder; b.position.set(x, 1.62, -0.05); b.isPickable = false;
      return b;
    };
    const lights = [bar(redMat, -0.32), bar(blueMat, 0.32)];
    holder.setEnabled(false);
    return { holder, lights };
  });

  // Weapons: each model is normalised to a real-world length with its longest axis along the hand's local z.
  const LENGTH: Record<WeaponId, number> = { pistol: 0.24, smg: 0.5, shotgun: 0.95, bat: 0.85 };
  const hand = player.root.getChildTransformNodes(false).find((n) => /R[ _]Hand$/i.test(n.name)) ?? null;
  const instance = (id: WeaponId, tag: string) => {
    const holder = new TransformNode(`${tag}_${id}`, scene);
    const entries = weaponModels[id].instantiateModelsToScene((n) => `${tag}_${id}_${n}`, false);
    const model = entries.rootNodes[0] as TransformNode;
    model.parent = holder; model.rotationQuaternion = null;
    const { min, max } = holder.getHierarchyBoundingVectors(true);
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
    for (const m of holder.getChildMeshes()) m.isPickable = false;
    return holder;
  };
  const held = Object.fromEntries(WEAPON_ORDER.map((id) => [id, instance(id, 'held')])) as Record<WeaponId, TransformNode>;
  for (const id of WEAPON_ORDER) { held[id].setEnabled(false); if (hand) held[id].parent = hand; }
  let gunFixed = false;

  const tracerMat = emissiveMaterial(scene, 'tracer', '#fff2b0');
  tracerMat.disableLighting = true;
  const tracer = MeshBuilder.CreateBox('tracer', { width: 0.05, height: 0.05, depth: 1 }, scene);
  tracer.material = tracerMat; tracer.isPickable = false; tracer.setEnabled(false);
  const flash = MeshBuilder.CreateSphere('muzzle', { diameter: 0.5, segments: 5 }, scene);
  flash.material = tracerMat; flash.isPickable = false; flash.setEnabled(false);
  glowExclude(tracer);
  let tracerLife = 0;

  return {
    shot(ox, oz, hx, hz) {
      const len = Math.hypot(hx - ox, hz - oz);
      tracer.position.set((ox + hx) / 2, 1.25, (oz + hz) / 2);
      tracer.rotation.y = Math.atan2(hx - ox, hz - oz);
      tracer.scaling.z = Math.max(0.3, len);
      tracer.setEnabled(true);
      flash.position.set(ox, 1.25, oz);
      flash.scaling.setAll(0.7 + Math.random() * 0.6);
      flash.setEnabled(true);
      tracerLife = 0.07;
    },
    makePickup(weapon) {
      const n = instance(weapon, 'pick');
      n.scaling.setAll(1.6);
      return n;
    },
    update(dt, onFoot) {
      const law = state.world.law, t = state.time;
      // Weapon only while on foot (hidden inside cars); fix up its scale once the skeleton has been posed.
      if (hand && !gunFixed && onFoot) {
        const s = new Vector3();
        hand.computeWorldMatrix(true).decompose(s);
        if (s.x > 1e-4) { for (const id of WEAPON_ORDER) held[id].scaling.setAll(1 / s.x); gunFixed = true; }
      }
      for (const id of WEAPON_ORDER) held[id].setEnabled(onFoot && !!hand && law.weapon === id);
      if (tracerLife > 0) { tracerLife -= dt; if (tracerLife <= 0) { tracer.setEnabled(false); flash.setEnabled(false); } }
      // Sirens: alternate red and blue.
      const phase = Math.floor(t * 6) % 2;
      redMat.emissiveColor = new Color3(1, 0.1, 0.1).scale(phase ? 1 : 0.15);
      blueMat.emissiveColor = new Color3(0.15, 0.3, 1).scale(phase ? 0.15 : 1);
      cars.forEach((c, i) => {
        const cop = [...law.cops,...state.world.patrol.cars][i];
        c.holder.setEnabled(!!cop);
        if (!cop) return;
        c.holder.position.set(cop.x, 0, cop.z);
        c.holder.rotation.y = cop.heading;
        c.holder.rotation.z = cop.hp <= 0 ? 0.12 : 0;
        for (const l of c.lights) l.setEnabled(cop.hp > 0 && law.heat >= 0.6);
      });
    },
  };
}
