// Sky dome: an inverted hemisphere with per-vertex colours, re-tinted as the time of day and weather change.
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import type { Lighting } from './daynight';
import { skyAt } from './skycolor';

export interface SkyDome { update(L: Lighting, overcast: number, camX: number, camZ: number): void; mesh: Mesh }

export function createSkyDome(scene: Scene): SkyDome {
  const mesh = MeshBuilder.CreateSphere('skydome', { diameter: 1200, segments: 24, sideOrientation: Mesh.BACKSIDE }, scene);
  const mat = new StandardMaterial('skydome-mat', scene);
  mat.disableLighting = true; mat.fogEnabled = false; mat.backFaceCulling = false;
  mat.diffuseColor = new Color3(1, 1, 1); mat.emissiveColor = new Color3(1, 1, 1); mat.specularColor = new Color3(0, 0, 0);
  mesh.material = mat;
  mesh.isPickable = false; mesh.applyFog = false; mesh.alwaysSelectAsActiveMesh = true;
  mesh.renderingGroupId = 0;
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!;
  const n = pos.length / 3, colors = new Float32Array(n * 4);
  const dirs = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3]!, y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]!, l = Math.hypot(x, y, z) || 1;
    dirs[i * 3] = x / l; dirs[i * 3 + 1] = y / l; dirs[i * 3 + 2] = z / l;
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colors, true);
  let lastKey = '';
  return {
    mesh,
    update(L, overcast, camX, camZ) {
      mesh.position.set(camX, -20, camZ);
      // Re-colour only when something visible changed (cheap anyway: ~600 vertices).
      const key = `${L.sky[0].toFixed(3)}${L.sky[1].toFixed(3)}${L.night.toFixed(3)}${L.sunDir[0].toFixed(2)}${overcast.toFixed(2)}`;
      if (key === lastKey) return;
      lastKey = key;
      // sunDir points from the sun toward the ground: the sun sits opposite, raised.
      let sx = -L.sunDir[0], sy = -L.sunDir[1] + 0.2, sz = -L.sunDir[2];
      const sl = Math.hypot(sx, sy, sz); sx /= sl; sy /= sl; sz /= sl;
      for (let i = 0; i < n; i++) {
        const dx = dirs[i * 3]!, dy = dirs[i * 3 + 1]!, dz = dirs[i * 3 + 2]!;
        const c = skyAt(L, dy < 0 ? 0 : dy, dx * sx + dy * sy + dz * sz, overcast);
        colors[i * 4] = c[0]; colors[i * 4 + 1] = c[1]; colors[i * 4 + 2] = c[2]; colors[i * 4 + 3] = 1;
      }
      mesh.updateVerticesData(VertexBuffer.ColorKind, colors);
    },
  };
}
