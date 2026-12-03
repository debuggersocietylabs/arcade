import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Matrix } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import type { Scene } from '@babylonjs/core/scene';
import { Rng } from '@shared/rng';
import type { Building } from './logic';

/** Window texture cell: 4 x 4 windows. One cell covers CELL_W x CELL_H world units. */
export const CELL_W = 12;
export const CELL_H = 16;

export interface Facade { material: StandardMaterial; setNight(n: number): void }

/** Procedural facade: dark glass windows in a light wall (tinted per building by vertex colours) + lit windows at night. */
export function createFacade(scene: Scene, seed: number): Facade {
  const size = 256, cell = size / 4;
  const rng = new Rng(seed + 31);
  const diffuse = new DynamicTexture('facadeD', { width: size, height: size }, scene, true);
  const emissive = new DynamicTexture('facadeE', { width: size, height: size }, scene, true);
  const d = diffuse.getContext() as unknown as CanvasRenderingContext2D;
  const e = emissive.getContext() as unknown as CanvasRenderingContext2D;
  d.fillStyle = '#f2f2f2'; d.fillRect(0, 0, size, size);
  e.fillStyle = '#000'; e.fillRect(0, 0, size, size);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = c * cell, y = r * cell;
      d.fillStyle = '#c9c9cf'; d.fillRect(x + 11, y + 9, cell - 22, cell - 16); // frame
      const g = d.createLinearGradient(0, y + 12, 0, y + cell - 10);
      g.addColorStop(0, '#6f8fb5'); g.addColorStop(1, '#2d3f5c');
      d.fillStyle = g; d.fillRect(x + 14, y + 12, cell - 28, cell - 22);
      d.fillStyle = '#c9c9cf'; d.fillRect(x + cell / 2 - 1, y + 12, 2, cell - 22); // mullion
      d.fillStyle = '#d6d6dc'; d.fillRect(x + 8, y + cell - 11, cell - 16, 4); // sill
      if (rng.next() < 0.5) {
        const warm = rng.next() < 0.7;
        e.fillStyle = warm ? '#ffd27a' : '#bfe4ff';
        e.fillRect(x + 14, y + 12, cell - 28, cell - 22);
      }
    }
  }
  diffuse.update(); emissive.update();
  for (const t of [diffuse, emissive]) { t.wrapU = Texture.WRAP_ADDRESSMODE; t.wrapV = Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 4; }
  const material = new StandardMaterial('facade', scene);
  material.diffuseTexture = diffuse;
  material.emissiveTexture = emissive;
  material.emissiveColor = Color3.Black();
  material.specularColor = new Color3(0.08, 0.08, 0.1);
  return { material, setNight: (n) => { const v = Math.max(0, (n - 0.35) / 0.65); material.emissiveColor.set(v, v, v); } };
}

const hash = (a: number, b: number) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

/** All buildings merged into one mesh (one draw call) with metric UVs so windows keep a constant size. */
export function buildCityMesh(scene: Scene, buildings: Building[], tints: string[]): Mesh {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  const quad = (p: number[][], n: number[], uvs: number[][], c: number[]) => {
    const base = pos.length / 3;
    for (let i = 0; i < 4; i++) { pos.push(...p[i]!); nor.push(...n); uv.push(...uvs[i]!); col.push(...c, 1); }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (const b of buildings) {
    const base = Color3.FromHexString(tints[b.tint % tints.length]!);
    const k = 0.88 + hash(b.x, b.z) * 0.18;
    const c = [Math.min(1, base.r * k), Math.min(1, base.g * k), Math.min(1, base.b * k)];
    if(b.footprint){
      const poly=[...b.footprint];if(poly.reduce((n,p,i)=>n+p.x*poly[(i+1)%poly.length]!.z-p.z*poly[(i+1)%poly.length]!.x,0)<0)poly.reverse();
      for(let i=0;i<poly.length;i++){const a=poly[i]!,z=poly[(i+1)%poly.length]!,dx=z.x-a.x,dz=z.z-a.z,len=Math.hypot(dx,dz)||1;quad([[a.x,0,a.z],[z.x,0,z.z],[z.x,b.h,z.z],[a.x,b.h,a.z]],[dz/len,0,-dx/len],[[0,0],[len/CELL_W,0],[len/CELL_W,b.h/CELL_H],[0,b.h/CELL_H]],c);}
      const base=pos.length/3;for(const p of poly){pos.push(p.x,b.h,p.z);nor.push(0,1,0);uv.push(.01,.01);col.push(...c.map(v=>v*.7),1);}for(let i=1;i<poly.length-1;i++)idx.push(base,base+i,base+i+1);continue;
    }
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, h = b.h;
    const off = hash(b.z, b.x);
    // Whole floors only, so the window rows line up with the roof.
    const vt = Math.floor(h / 4) * 4 / CELL_H, v0 = 0.06;
    const faces: { p: number[][]; n: number[]; len: number; o: number }[] = [
      { p: [[x0, 0, z0], [x1, 0, z0], [x1, h, z0], [x0, h, z0]], n: [0, 0, -1], len: b.w, o: 0 },
      { p: [[x1, 0, z0], [x1, 0, z1], [x1, h, z1], [x1, h, z0]], n: [1, 0, 0], len: b.d, o: 0.25 },
      { p: [[x1, 0, z1], [x0, 0, z1], [x0, h, z1], [x1, h, z1]], n: [0, 0, 1], len: b.w, o: 0.5 },
      { p: [[x0, 0, z1], [x0, 0, z0], [x0, h, z0], [x0, h, z1]], n: [-1, 0, 0], len: b.d, o: 0.75 },
    ];
    for (const f of faces) {
      const u0 = off + f.o, u1 = u0 + Math.floor(f.len / 3) * 3 / CELL_W;
      quad(f.p, f.n, [[u0, v0], [u1, v0], [u1, v0 + vt], [u0, v0 + vt]], c);
    }
    // Roof samples a plain wall corner of the texture; slightly darker.
    const rc = c.map((v) => v * 0.7);
    quad([[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], [0, 1, 0], [[0.01, 0.01], [0.02, 0.01], [0.02, 0.02], [0.01, 0.02]], rc);
    // Ground-floor plinth band.
  }
  const mesh = new Mesh('city', scene);
  const vd = new VertexData();
  vd.positions = pos; vd.normals = nor; vd.uvs = uv; vd.colors = col; vd.indices = idx;
  vd.applyToMesh(mesh);
  mesh.freezeWorldMatrix();
  return mesh;
}

/**
 * Turn the (single or multi) meshes of a loaded glb into thin-instanced scenery: one draw call per source mesh,
 * placed at the given matrices. Node transforms are baked into the vertices first.
 */
export function thinInstanceModel(container: AssetContainer, scene: Scene, placements: Matrix[]): Mesh[] {
  const out: Mesh[] = [];
  if (placements.length === 0) return out; // nothing to draw: do not leave a stray copy at the origin
  for (const m of container.meshes) {
    if (!(m instanceof Mesh) || m.getTotalVertices() === 0) continue;
    m.computeWorldMatrix(true);
    const world = m.getWorldMatrix().clone();
    m.parent = null;
    m.bakeTransformIntoVertices(world);
    m.position.setAll(0); m.rotationQuaternion = null; m.rotation.setAll(0); m.scaling.setAll(1);
    scene.addMesh(m);
    m.alwaysSelectAsActiveMesh = true;
    for (const p of placements) m.thinInstanceAdd(p, false);
    m.thinInstanceBufferUpdated('matrix');
    m.thinInstanceRefreshBoundingInfo(true);
    m.freezeWorldMatrix();
    out.push(m);
  }
  return out;
}

/** Local bounding box of a container's geometry (after node transforms), for sizing and grounding. */
export function modelBounds(container: AssetContainer): { min: [number, number, number]; max: [number, number, number] } {
  const min: [number, number, number] = [Infinity, Infinity, Infinity], max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const m of container.meshes) {
    if (m.getTotalVertices() === 0) continue;
    m.computeWorldMatrix(true);
    const b = m.getBoundingInfo().boundingBox;
    for (const v of [b.minimumWorld, b.maximumWorld]) {
      min[0] = Math.min(min[0], v.x); min[1] = Math.min(min[1], v.y); min[2] = Math.min(min[2], v.z);
      max[0] = Math.max(max[0], v.x); max[1] = Math.max(max[1], v.y); max[2] = Math.max(max[2], v.z);
    }
  }
  return { min, max };
}
