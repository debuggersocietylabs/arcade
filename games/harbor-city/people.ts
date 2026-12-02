// Realistic people (view layer): library characters + retargeted Rocketbox animations.
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import type { AnimationGroup } from '@babylonjs/core/Animations/animationGroup';
import type { Scene } from '@babylonjs/core/scene';
import { assetUrl, retarget } from '@shared/library';
import { loadModel } from '@shared/models';

export const MALE_SKINS = ['male-adult-01', 'male-adult-03', 'male-adult-05', 'male-adult-08', 'male-adult-10', 'male-adult-14', 'business-male-01', 'construction-male-01', 'delivery-male-01', 'gardener-male-01'];
export const FEMALE_SKINS = ['female-adult-01', 'female-adult-02', 'female-adult-04', 'female-adult-07', 'female-adult-09', 'female-adult-12', 'business-female-01', 'medical-female-01'];
export const PLAYER_SKIN = 'police-male-01';
export const OFFICER_SKINS = ['police-male-01', 'police-female-01'];

export interface Actor {
  root: TransformNode;
  anims: Record<string, AnimationGroup>;
  current: string;
  female: boolean;
  /** Switch animation (looping); no-op when already playing. */
  play(name: string, speed?: number): void;
  fall(seconds: number): void;
  action(name: string): void;
}

export interface PeopleLibrary {
  spawn(skin: string, name: string): Actor;
}

/** Load the character files and the shared animation sets once; spawn() then stamps out animated people. */
export async function loadPeople(scene: Scene, skins: string[], lod = false): Promise<PeopleLibrary> {
  const [maleAnim, femaleAnim, maleActions, femaleActions] = await Promise.all([
    loadModel(scene, assetUrl('animations/male.glb')),
    loadModel(scene, assetUrl('animations/female.glb')),
    loadModel(scene, assetUrl('animations/male-actions.glb')),
    loadModel(scene, assetUrl('animations/female-actions.glb')),
  ]);
  const containers = new Map<string, AssetContainer>();
  await Promise.all(skins.map(async (s) => { containers.set(s, await loadModel(scene, assetUrl(`characters/${s}${lod ? '.lod' : ''}.glb`))); }));
  return {
    spawn(skin, name) {
      const c = containers.get(skin)!;
      const female = /female/.test(skin);
      const entries = c.instantiateModelsToScene((n) => n, false);
      const root = new TransformNode(name, scene);
      (entries.rootNodes[0] as TransformNode).parent = root;
      const anims = retarget((female ? femaleAnim : maleAnim).animationGroups, entries);
      Object.assign(anims, retarget((female ? femaleActions : maleActions).animationGroups, entries));
      anims.run = anims.jog!;
      const actor = createActor(root, anims, female);
      return actor;
    },
  };
}

/** Manage loops, finite actions and deterministic death sampling for one instantiated rig. */
export function createActor(root: TransformNode, anims: Record<string, AnimationGroup>, female: boolean): Actor {
  let oneShot: AnimationGroup | undefined;
  const actor: Actor = {
    root, anims, current: '', female,
    play(n, speed = 1) {
      root.rotation.x = 0;
      if (oneShot?.isPlaying) return;
      oneShot = undefined;
      const group = anims[n];
      if (!group) return;
      if (actor.current === n) { group.speedRatio = speed; return; }
      if (actor.current) (actor.current === 'fallen' ? anims.fall : anims[actor.current])?.stop();
      actor.current = n;
      const g = anims[n];
      if (g) { g.speedRatio = speed; g.start(true); }
    },
    action(name) {
      const group = anims[name];
      if (!group || actor.current === 'fallen') return;
      for (const g of new Set(Object.values(anims))) g.stop();
      oneShot = group;
      actor.current = name;
      group.start(false);
    },
    fall(seconds) {
      const group = anims.fall!;
      if (actor.current !== 'fallen') {
        for (const g of new Set(Object.values(anims))) g.stop();
        oneShot = undefined;
        group.start(false);
        group.pause();
        actor.current = 'fallen';
      }
      root.rotation.x = 0;
      // Sample the authored clip by simulation time, retaining its final skeleton pose.
      const fps = group.targetedAnimations[0]?.animation.framePerSecond ?? 30;
      group.goToFrame(Math.min(group.to, group.from + Math.max(0, seconds) * fps));
    },
  };
  return actor;
}

/** Attach a metre-scaled prop to the animated right hand, compensating for the rig's units. */
export function equipHand(actor: Actor, model: AssetContainer): void {
  const hand = actor.root.getChildTransformNodes(false).find(node => /(?:R[_ ]Hand|RightHand)$/i.test(node.name));
  if (!hand) return;
  const grip = new TransformNode('weapon grip', actor.root.getScene());
  for (const node of model.instantiateModelsToScene(name => name, false).rootNodes) node.parent = grip;
  grip.parent = hand;
  const scale = new Vector3();
  const observer = actor.root.getScene().onBeforeRenderObservable.add(() => {
    hand.computeWorldMatrix(true).decompose(scale);
    if (scale.x > 0.0001) {
      grip.scaling.setAll(1 / Math.abs(scale.x));
      actor.root.getScene().onBeforeRenderObservable.remove(observer);
    }
  });
}
