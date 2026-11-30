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

export const POLICE_POOL = 7;
export interface LawView {
  update(dt: number, onFoot: boolean): void;
  /** Visual + audio for a shot. */
  shot(ox: number, oz: number, hx: number, hz: number): void;
}

export function createLawView(scene: Scene, state: State, policeModel: AssetContainer, pistolModel: AssetContainer, player: Actor, glowExclude: (m: Mesh) => void): LawView {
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

  // Pistol parented to the player's right hand, scaled to a real-world size whatever the skeleton scale is.
  const hand = player.root.getChildTransformNodes(false).find((n) => /R[ _]Hand$/i.test(n.name)) ?? null;
  const gunRoot = new TransformNode('pistol', scene);
  const gunEntries = pistolModel.instantiateModelsToScene((n) => `pistol_${n}`, false);
  const gunModel = gunEntries.rootNodes[0] as TransformNode;
  gunModel.parent = gunRoot;
  gunModel.rotationQuaternion = null;
  gunModel.scaling.setAll(0.9);
  gunModel.rotation.set(0, Math.PI / 2, 0);
  for (const m of gunRoot.getChildMeshes()) m.isPickable = false;
  if (hand) gunRoot.parent = hand;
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
    update(dt, onFoot) {
      const law = state.world.law, t = state.time;
      // Pistol only while on foot (hidden inside cars); fix up its scale once the skeleton has been posed.
      gunRoot.setEnabled(onFoot && !!hand);
      if (hand && !gunFixed && onFoot) {
        const s = new Vector3();
        hand.computeWorldMatrix(true).decompose(s);
        if (s.x > 1e-4) { gunRoot.scaling.setAll(1 / s.x); gunFixed = true; }
      }
      if (tracerLife > 0) { tracerLife -= dt; if (tracerLife <= 0) { tracer.setEnabled(false); flash.setEnabled(false); } }
      // Sirens: alternate red and blue.
      const phase = Math.floor(t * 6) % 2;
      redMat.emissiveColor = new Color3(1, 0.1, 0.1).scale(phase ? 1 : 0.15);
      blueMat.emissiveColor = new Color3(0.15, 0.3, 1).scale(phase ? 0.15 : 1);
      cars.forEach((c, i) => {
        const cop = law.cops[i];
        c.holder.setEnabled(!!cop);
        if (!cop) return;
        c.holder.position.set(cop.x, 0, cop.z);
        c.holder.rotation.y = cop.heading;
        c.holder.rotation.z = cop.hp <= 0 ? 0.12 : 0;
        for (const l of c.lights) l.setEnabled(cop.hp > 0);
      });
    },
  };
}
