// Realistic people (view layer): library characters + retargeted Rocketbox animations.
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
}

export interface PeopleLibrary {
  spawn(skin: string, name: string): Actor;
}

/** Load the character files and the shared animation sets once; spawn() then stamps out animated people. */
export async function loadPeople(scene: Scene, skins: string[], lod = false): Promise<PeopleLibrary> {
  const [maleAnim, femaleAnim] = await Promise.all([
    loadModel(scene, assetUrl('animations/male.glb')),
    loadModel(scene, assetUrl('animations/female.glb')),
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
      const actor: Actor = {
        root, anims, current: '', female,
        play(n, speed = 1) {
          if (actor.current === n) { anims[n]?.speedRatio !== speed && (anims[n]!.speedRatio = speed); return; }
          if (actor.current) anims[actor.current]?.stop();
          actor.current = n;
          const g = anims[n];
          if (g) { g.speedRatio = speed; g.start(true); }
        },
      };
      return actor;
    },
  };
}
