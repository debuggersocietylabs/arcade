// The shared realistic asset library (repo debuggersocietylabs/arcade-assets, served at /arcade-assets/).
// Browse arcade-assets/catalog.json to see what exists. Loading these files at runtime is expected and allowed.
import type { AnimationGroup } from '@babylonjs/core/Animations/animationGroup';
import type { InstantiatedEntries } from '@babylonjs/core/assetContainer';

export interface LibraryAsset {
  id: string;
  category: 'character' | 'animation' | 'building' | 'prop' | 'vehicle' | 'weapon' | 'nature' | 'texture' | 'hdri';
  name: string;
  file?: string;
  files?: string[];
  license: string;
  author: string;
  source: string;
  bytes: number;
  size?: [number, number, number];
  triangles?: number;
  animations?: string[];
  gender?: 'male' | 'female';
  lod?: boolean;
}

const BASE: string = import.meta.env?.VITE_ASSET_BASE ?? '/arcade-assets/';

/** URL of a library file, e.g. assetUrl('characters/police-male-01.glb'). Use it with loadModel from @shared/models. */
export const assetUrl = (file: string): string => BASE + file;

/**
 * The visible "Credits" link that CC-BY assets require. Every game that uses library assets calls this once;
 * call .remove() on the result in dispose(). Opens in a new tab so the game is not lost.
 */
export function addCreditsLink(parent: HTMLElement = document.getElementById('app') ?? document.body): HTMLAnchorElement {
  const link = document.createElement('a');
  link.className = 'credits-link';
  link.href = assetUrl('CREDITS.md');
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = 'Asset credits';
  parent.append(link);
  return link;
}

export async function loadCatalog(): Promise<LibraryAsset[]> {
  const res = await fetch(assetUrl('catalog.json'));
  if (!res.ok) throw new Error(`asset catalog: HTTP ${res.status}`);
  return ((await res.json()) as { assets: LibraryAsset[] }).assets;
}

/**
 * Put a shared animation set (animations/male.glb or female.glb, loaded once) onto one character.
 * `character` is the result of container.instantiateModelsToScene(name => name); bones are matched by name.
 * Returns the character's own animation groups by name: groups.walk.start(true).
 */
export function retarget(source: AnimationGroup[], character: InstantiatedEntries): Record<string, AnimationGroup> {
  const byName = new Map<string, unknown>();
  for (const root of character.rootNodes) {
    byName.set(root.name, root);
    for (const node of root.getDescendants(false)) byName.set(node.name, node);
  }
  return Object.fromEntries(
    source.map((group) => {
      const copy = group.clone(group.name, (target) => byName.get((target as { name: string }).name) ?? target);
      copy.stop();
      return [group.name, copy];
    }),
  );
}
