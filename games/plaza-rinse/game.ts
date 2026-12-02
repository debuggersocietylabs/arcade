import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { Camera } from '@babylonjs/core/Cameras/camera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { HDRCubeTexture } from '@babylonjs/core/Materials/Textures/hdrCubeTexture';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Scene } from '@babylonjs/core/scene';
import type { AssetContainer, InstantiatedEntries } from '@babylonjs/core/assetContainer';
import type { AnimationGroup } from '@babylonjs/core/Animations/animationGroup';
import { createScene, emissiveMaterial } from '@shared/engine';
import { addCreditsLink, assetUrl, retarget } from '@shared/library';
import { loadModel } from '@shared/models';
import { getHighScore, submitHighScore } from '@shared/storage';
import type { GameContext, GameFactory, GameInstance } from '@shared/types';
import { createSfx } from './audio';
import {
  DURATION, GH, GW, HALF_D, HALF_W, MAX_COMPLAINTS, TANK_MAX, createState, start, step, type GameEvent, type State,
} from './logic';

const SLUG = 'plaza-rinse';
const POOL = 8;
const DROPS = 48;
const WALKER_FILES: { file: string; female: boolean }[] = [
  { file: 'characters/male-adult-05', female: false },
  { file: 'characters/female-adult-01', female: true },
  { file: 'characters/male-adult-08', female: false },
  { file: 'characters/female-adult-07', female: true },
];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Instantiate a model, scale so its height (or longest side with `byLen`) matches `size`, stand it on y=0. */
function fit(c: AssetContainer, name: string, size: number, byLen = false): TransformNode {
  const holder = new TransformNode(name);
  const inner = new TransformNode(name + '_in');
  inner.parent = holder;
  const entries = c.instantiateModelsToScene((n) => n, false);
  const root = entries.rootNodes[0] as TransformNode;
  root.parent = inner;
  holder.metadata = entries;
  const measure = () => {
    holder.computeWorldMatrix(true);
    for (const m of holder.getChildMeshes()) m.computeWorldMatrix(true);
    return holder.getHierarchyBoundingVectors(true);
  };
  let b = measure();
  if (byLen && b.max.x - b.min.x > b.max.z - b.min.z) { inner.rotation.y = Math.PI / 2; b = measure(); }
  const ref = byLen ? Math.max(b.max.x - b.min.x, b.max.z - b.min.z) : b.max.y - b.min.y;
  const s = size / ref;
  inner.scaling.setAll(s);
  inner.position.set(-((b.min.x + b.max.x) / 2) * s, -b.min.y * s, -((b.min.z + b.max.z) / 2) * s);
  return holder;
}

interface Slot { node: TransformNode; anims: Record<string, AnimationGroup>; id: number; mode: string }
interface Drop { m: Mesh; vx: number; vy: number; vz: number; life: number }

export const createGame: GameFactory = async ({ engine, canvas, hud }: GameContext): Promise<GameInstance> => {
  const params = new URLSearchParams(location.search);
  const renderer = String(engine.getGlInfo().renderer ?? '');
  const low = params.get('quality') === 'low' || (params.get('quality') !== 'high' && /swiftshader|llvmpipe|software/i.test(renderer));
  const scene = createScene(engine, '#27304a');
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogColor = new Color3(0.42, 0.45, 0.6);
  scene.fogStart = 45;
  scene.fogEnd = 150;
  const sfx = createSfx();
  const credits = addCreditsLink();
  hud.showOverlay({ title: '🧼 Plaza Rinse', lines: ['Sweeping the snow off the plaza…'] });

  const seedParam = Number(params.get('seed'));
  const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() & 0xffff) + 1;
  let state: State = createState(seed);
  let best = getHighScore(SLUG);

  // ---- assets ------------------------------------------------------------------------
  const lod = low ? '.lod' : '';
  const [lampC, benchC, binC, hydrantC, firC, gardenerC, animM, animF, ...walkC] = await Promise.all([
    loadModel(scene, assetUrl('props/street-lamp-01.glb')),
    loadModel(scene, assetUrl('props/painted-wooden-bench.glb')),
    loadModel(scene, assetUrl('props/metal-trash-can.glb')),
    loadModel(scene, assetUrl('props/fire-hydrant.glb')),
    loadModel(scene, assetUrl('nature/fir-sapling-medium.glb')),
    loadModel(scene, assetUrl(`characters/gardener-male-01${lod}.glb`)),
    loadModel(scene, assetUrl('animations/male.glb')),
    loadModel(scene, assetUrl('animations/female.glb')),
    ...WALKER_FILES.map((w) => loadModel(scene, assetUrl(`${w.file}${lod}.glb`))),
  ]);

  // ---- sky, lights, camera -----------------------------------------------------------
  const hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0), scene);
  hemi.diffuse = new Color3(0.8, 0.85, 1);
  hemi.groundColor = new Color3(0.75, 0.77, 0.9);
  const sun = new DirectionalLight('sun', new Vector3(-0.5, -0.8, 0.45), scene);
  sun.diffuse = new Color3(1, 0.78, 0.55);
  try {
    const hdr = new HDRCubeTexture(assetUrl('hdri/sunset.hdr'), scene, 256);
    scene.environmentTexture = hdr;
    const sky = MeshBuilder.CreateBox('sky', { size: 600 }, scene);
    const skyMat = new StandardMaterial('skyMat', scene);
    skyMat.backFaceCulling = false;
    skyMat.reflectionTexture = hdr.clone();
    skyMat.reflectionTexture.coordinatesMode = Texture.SKYBOX_MODE;
    skyMat.disableLighting = true;
    skyMat.fogEnabled = false;
    sky.material = skyMat;
    sky.infiniteDistance = true;
    sky.isPickable = false;
  } catch { /* the clear colour is a fine fallback */ }

  const camera = new UniversalCamera('cam', new Vector3(0, 13.5, -17.5), scene);
  camera.setTarget(new Vector3(0, 0, 1.2));
  camera.minZ = 0.5;
  camera.maxZ = 800;
  camera.inputs.clear();
  let portrait = false;
  const camPos = new Vector3(0, 13.5, -17.5);
  const fitCamera = () => {
    const aspect = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
    portrait = aspect < 0.9;
    if (aspect < 1.55) { camera.fovMode = Camera.FOVMODE_HORIZONTAL_FIXED; camera.fov = portrait ? 0.78 : 1.12; }
    else { camera.fovMode = Camera.FOVMODE_VERTICAL_FIXED; camera.fov = 0.78; }
  };
  fitCamera();
  engine.onResizeObservable.add(fitCamera);

  // ---- world -------------------------------------------------------------------------
  const tex = (file: string, u: number, v: number): Texture => {
    const t = new Texture(assetUrl(file), scene, false, true, Texture.TRILINEAR_SAMPLINGMODE);
    t.uScale = u; t.vScale = v;
    return t;
  };
  const paveMat = new StandardMaterial('pave', scene);
  paveMat.diffuseTexture = tex('textures/sidewalk-paving/color.jpg', 8, 5.5);
  if (!low) paveMat.bumpTexture = tex('textures/sidewalk-paving/normal.jpg', 8, 5.5);
  paveMat.specularColor = new Color3(0.2, 0.22, 0.28);
  paveMat.diffuseColor = new Color3(0.82, 0.84, 0.9);
  const plaza = MeshBuilder.CreateGround('plaza', { width: HALF_W * 2, height: HALF_D * 2 }, scene);
  plaza.material = paveMat;

  const snowMat = new StandardMaterial('snow', scene);
  snowMat.diffuseTexture = tex('textures/concrete/color.jpg', 40, 40);
  snowMat.diffuseColor = new Color3(0.95, 0.97, 1.1);
  snowMat.specularColor = Color3.Black();
  snowMat.emissiveColor = new Color3(0.32, 0.33, 0.4);
  const ground = MeshBuilder.CreateGround('ground', { width: 400, height: 400 }, scene);
  ground.material = snowMat;
  ground.position.y = -0.04;

  // curb + snow banks around the plaza
  const curbMat = new StandardMaterial('curb', scene);
  curbMat.diffuseTexture = tex('textures/concrete/color.jpg', 6, 1);
  curbMat.specularColor = Color3.Black();
  for (const [w, d, x, z] of [[HALF_W * 2 + 1.6, 0.8, 0, -HALF_D - 0.4], [HALF_W * 2 + 1.6, 0.8, 0, HALF_D + 0.4], [0.8, HALF_D * 2, -HALF_W - 0.4, 0], [0.8, HALF_D * 2, HALF_W + 0.4, 0]] as const) {
    const curb = MeshBuilder.CreateBox('curb', { width: w, depth: d, height: 0.16 }, scene);
    curb.material = curbMat;
    curb.position.set(x, 0.04, z);
  }
  const bank = MeshBuilder.CreateSphere('bank', { diameter: 1, segments: 8 }, scene);
  bank.material = snowMat;
  bank.setEnabled(false);
  let bi = 0;
  const addBank = (x: number, z: number, sx: number, sz: number) => {
    const b = bank.createInstance(`bank${bi++}`);
    b.position.set(x, 0.1, z);
    b.scaling.set(sx, 0.9, sz);
  };
  for (let x = -HALF_W - 3; x <= HALF_W + 3; x += 3.4) { addBank(x, -HALF_D - 1.6, 3.8, 1.8); addBank(x + 1.2, HALF_D + 1.8, 3.8, 2); }
  for (let z = -HALF_D + 1; z <= HALF_D - 1; z += 3.4) { addBank(-HALF_W - 1.8, z, 2, 3.8); addBank(HALF_W + 1.8, z + 1, 2, 3.8); }

  // brick buildings at the back with windows that light up at dusk
  const brickMat = new StandardMaterial('brick', scene);
  brickMat.diffuseTexture = tex('textures/brick-red/color.jpg', 6, 3);
  brickMat.specularColor = Color3.Black();
  if (!low) brickMat.bumpTexture = tex('textures/brick-red/normal.jpg', 6, 3);
  const winMat = emissiveMaterial(scene, 'win', '#ffcf7a');
  winMat.fogEnabled = false;
  winMat.alpha = 0.05;
  const win = MeshBuilder.CreateBox('win', { width: 1.1, height: 1.5, depth: 0.1 }, scene);
  win.material = winMat;
  win.setEnabled(false);
  let wi = 0;
  const blocks: [number, number, number][] = [[-14, 14, 11], [0, 12, 15], [14, 13, 9]];
  for (const [x, w, h] of blocks) {
    const b = MeshBuilder.CreateBox('block', { width: w, height: h, depth: 8 }, scene);
    b.material = brickMat;
    b.position.set(x, h / 2, HALF_D + 9);
    for (let wx = -w / 2 + 1.4; wx < w / 2 - 0.7; wx += 2.2) {
      for (let wy = 2.2; wy < h - 1; wy += 3) {
        if (Math.random() < 0.18) continue;
        const wInst = win.createInstance(`w${wi++}`);
        wInst.position.set(x + wx, wy, HALF_D + 4.95);
      }
    }
  }
  // the back wall and the side wings are dark silhouettes in the fog
  const sideMat = emissiveMaterial(scene, 'side', '#31364e');
  for (const sx of [-1, 1]) {
    const wing = MeshBuilder.CreateBox('wing', { width: 10, height: 10, depth: 30 }, scene);
    wing.material = sideMat;
    wing.position.set(sx * (HALF_W + 16), 5, 2);
  }

  // street lamps whose bulbs glow brighter as dusk comes
  const lampGlowMat = emissiveMaterial(scene, 'lampGlow', '#ffd9a0');
  lampGlowMat.fogEnabled = false;
  const poolMat = emissiveMaterial(scene, 'lampPool', '#ffcf80');
  const poolTex = new DynamicTexture('poolTex', 128, scene, false);
  const pctx = poolTex.getContext() as CanvasRenderingContext2D;
  const grad = pctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  pctx.fillStyle = grad; pctx.fillRect(0, 0, 128, 128);
  poolTex.update();
  poolTex.hasAlpha = true;
  poolMat.opacityTexture = poolTex;
  poolMat.alpha = 0;
  poolMat.disableDepthWrite = true;
  const lampSpots: [number, number, number][] = [[-HALF_W - 0.6, -HALF_D - 0.6, 0], [HALF_W + 0.6, -HALF_D - 0.6, 0], [-HALF_W - 0.6, HALF_D + 0.6, Math.PI], [HALF_W + 0.6, HALF_D + 0.6, Math.PI], [0, HALF_D + 0.9, Math.PI]];
  const bulbs: Mesh[] = [];
  for (const [x, z, r] of lampSpots) {
    const lamp = fit(lampC, `lamp${bulbs.length}`, 4.2);
    lamp.position.set(x, 0, z);
    lamp.rotation.y = r;
    const bulb = MeshBuilder.CreateSphere('bulb', { diameter: 0.45, segments: 6 }, scene);
    bulb.material = lampGlowMat;
    bulb.position.set(x, 4.0, z + (z < 0 ? 0.35 : -0.35));
    bulbs.push(bulb);
    const pool = MeshBuilder.CreateDisc('pool', { radius: 4.2, tessellation: 28 }, scene);
    pool.material = poolMat;
    pool.rotation.x = Math.PI / 2;
    pool.position.set(x * 0.9, 0.05, z * 0.9);
    pool.isPickable = false;
  }
  for (const [x, z, r] of [[-5, HALF_D + 1.1, Math.PI], [5.5, HALF_D + 1.1, Math.PI]] as const) {
    const b = fit(benchC, 'bench', 1.9, true);
    b.position.set(x, 0, z); b.rotation.y = r;
  }
  for (const [x, z] of [[-9.5, HALF_D + 1], [9.5, HALF_D + 1]] as const) { const b = fit(binC, 'bin', 0.95); b.position.set(x, 0, z); }
  const hyd = fit(hydrantC, 'hydrant', 0.8); hyd.position.set(HALF_W + 1, 0, -3);
  const firs: [number, number, number][] = [[-HALF_W - 5, -2, 9], [HALF_W + 5, 3, 10], [-HALF_W - 6, 8, 8], [HALF_W + 6, -6, 8.5]];
  const fairyMat = emissiveMaterial(scene, 'fairy', '#ffe08a');
  fairyMat.fogEnabled = false;
  for (const [x, z, h] of low ? firs.slice(0, 2) : firs) {
    const f = fit(firC, 'fir', h); f.position.set(x, 0, z); f.rotation.y = x;
    for (let k = 0; k < 9; k++) {
      const ang = k * 2.4;
      const yy = 1.2 + (k / 9) * (h * 0.65);
      const rr = 1.8 * (1 - yy / h) + 0.3;
      const bulb = MeshBuilder.CreateSphere('fairy', { diameter: 0.22, segments: 4 }, scene);
      bulb.material = fairyMat;
      bulb.position.set(x + Math.cos(ang) * rr, yy, z + Math.sin(ang) * rr - 0.3);
    }
  }

  // the operator at the nozzle
  const gardener = fit(gardenerC, 'operator', 1.8);
  gardener.position.set(0, 0, -HALF_D - 1.6);
  const opAnims = retarget(animM.animationGroups, gardener.metadata as InstantiatedEntries);
  (opAnims['idle'] ?? Object.values(opAnims)[0])?.start(true);

  // pedestrians (pooled)
  const slots: Slot[] = Array.from({ length: POOL }, (_, i) => {
    const k = i % WALKER_FILES.length;
    const node = fit(walkC[k]!, `walker${i}`, 1.75);
    node.setEnabled(false);
    const anims = retarget((WALKER_FILES[k]!.female ? animF : animM).animationGroups, node.metadata as InstantiatedEntries);
    return { node, anims, id: 0, mode: '' };
  });

  // grime overlay: one texel per grid cell, bilinear-filtered into soft mud
  const grimeTex = new DynamicTexture('grime', { width: GW, height: GH }, scene, false, Texture.BILINEAR_SAMPLINGMODE);
  grimeTex.hasAlpha = true;
  grimeTex.wrapU = Texture.CLAMP_ADDRESSMODE; grimeTex.wrapV = Texture.CLAMP_ADDRESSMODE;
  const gctx = grimeTex.getContext() as CanvasRenderingContext2D;
  const img = gctx.createImageData(GW, GH);
  const grimeMat = new StandardMaterial('grimeMat', scene);
  grimeMat.diffuseTexture = grimeTex;
  grimeMat.useAlphaFromDiffuseTexture = true;
  grimeMat.specularColor = Color3.Black();
  grimeMat.disableDepthWrite = true;
  const grime = MeshBuilder.CreateGround('grime', { width: HALF_W * 2, height: HALF_D * 2 }, scene);
  grime.material = grimeMat;
  grime.position.y = 0.025;
  grime.isPickable = false;
  let grimeClock = 0;
  const paintGrime = () => {
    const d = img.data;
    for (let j = 0; j < GH; j++) {
      const row = GH - 1 - j; // canvas row 0 is the +z edge of the ground mesh
      for (let i = 0; i < GW; i++) {
        const g = state.grid[j * GW + i]!;
        const o = (row * GW + i) * 4;
        d[o] = 74; d[o + 1] = 56; d[o + 2] = 40;
        d[o + 3] = Math.min(235, g * 290);
      }
    }
    gctx.putImageData(img, 0, 0);
    grimeTex.update(true);
  };
  paintGrime();

  // water stream + droplets
  const streamMat = emissiveMaterial(scene, 'stream', '#9fd8ff');
  streamMat.alpha = 0.55;
  streamMat.fogEnabled = false;
  const stream = MeshBuilder.CreateCylinder('stream', { height: 1, diameterTop: 0.05, diameterBottom: 0.16, tessellation: 8 }, scene);
  stream.material = streamMat;
  stream.isPickable = false;
  stream.setEnabled(false);
  const dropMat = emissiveMaterial(scene, 'drop', '#d8f1ff');
  dropMat.alpha = 0.8;
  const dropProto = MeshBuilder.CreateSphere('dropProto', { diameter: 0.14, segments: 4 }, scene);
  dropProto.material = dropMat;
  dropProto.setEnabled(false);
  const drops: Drop[] = Array.from({ length: DROPS }, (_, i) => {
    const m = dropProto.createInstance(`drop${i}`);
    m.setEnabled(false);
    return { m: m as unknown as Mesh, vx: 0, vy: 0, vz: 0, life: 0 };
  });
  let dropIx = 0;
  const reticle = MeshBuilder.CreateTorus('reticle', { diameter: 2.3, thickness: 0.07, tessellation: 32 }, scene);
  reticle.material = emissiveMaterial(scene, 'ret', '#ffffff');
  (reticle.material as StandardMaterial).alpha = 0.6;
  reticle.scaling.y = 0.05;
  reticle.isPickable = false;

  // snowfall
  const flake = MeshBuilder.CreateSphere('flake', { diameter: 0.09, segments: 3 }, scene);
  flake.material = emissiveMaterial(scene, 'flake', '#ffffff');
  flake.setEnabled(false);
  const flakes = Array.from({ length: low ? 50 : 140 }, (_, i) => {
    const f = flake.createInstance(`f${i}`);
    f.position.set(rand(-22, 22), rand(0, 14), rand(-12, 14));
    return { f, s: rand(0.8, 1.8), p: rand(0, 6) };
  });

  // ---- DOM overlays ------------------------------------------------------------------
  const style = document.createElement('style');
  style.textContent = `
  .pr-water{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);width:min(320px,70vw);pointer-events:none;z-index:4;text-align:center;font-size:11px;letter-spacing:.1em;color:#cfe6ff}
  .pr-water>div{height:12px;border-radius:6px;background:#0008;border:1px solid #fff4;overflow:hidden;margin-top:3px}
  .pr-water i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#4aa3ff,#9fe0ff)}
  .pr-water.dry i{background:#e66}
  .pr-toast{position:absolute;top:22%;left:50%;transform:translateX(-50%);padding:8px 18px;border-radius:12px;background:#000a;border:1px solid #fff3;font-size:18px;font-weight:700;pointer-events:none;opacity:0;transition:opacity .25s;text-align:center;z-index:4}
  .pr-mess{position:absolute;top:96px;left:50%;transform:translateX(-50%);padding:6px 16px;border-radius:999px;background:#c62a2ae6;font-weight:800;letter-spacing:.06em;pointer-events:none;display:none;z-index:4;white-space:nowrap}
  .pr-btn{position:absolute;right:12px;bottom:60px;z-index:4;font-size:12px;color:#cdd;background:#0008;border:1px solid #fff3;border-radius:8px;padding:4px 9px}
  .hud-stats{left:8px;right:8px;top:48px;justify-content:flex-end;gap:6px}
  .hud-stats span{font-size:16px;padding:4px 9px}
  @media (min-width:700px){.hud-stats{top:12px;left:auto;right:14px;gap:10px}.hud-stats span{font-size:20px;padding:6px 12px}}`;
  const waterEl = document.createElement('div'); waterEl.className = 'pr-water'; waterEl.innerHTML = 'WATER<div><i></i></div>';
  const waterFill = waterEl.querySelector('i') as HTMLElement;
  const toastEl = document.createElement('div'); toastEl.className = 'pr-toast';
  const messEl = document.createElement('div'); messEl.className = 'pr-mess';
  const muteBtn = document.createElement('button'); muteBtn.className = 'pr-btn'; muteBtn.textContent = '🔊 M'; muteBtn.setAttribute('aria-label', 'Mute');
  const app = document.getElementById('app') ?? document.body;
  app.append(style, waterEl, toastEl, messEl, muteBtn);
  let toastTimer = 0;
  const toast = (text: string, ms = 1200) => {
    toastEl.textContent = text;
    toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toastEl.style.opacity = '0'; }, ms);
  };

  // ---- input -------------------------------------------------------------------------
  const keys = new Set<string>();
  let spaceDown = false;
  let pointerDown = false;
  let pointerType = 'mouse';
  const pointerGround = { x: 0, z: -2 };
  let usePointer = false;
  let overAt = 0;
  const aim = { x: 0, z: -2 };

  const showStart = () => hud.showOverlay({
    title: '🧼 Plaza Rinse',
    lines: [
      'The lamps go on at dusk. Keep the plaza spotless until then!',
      'Commuters tramp slush across it and wet snow keeps dropping. Scrub it away with your pressure washer.',
      'Never spray a passer-by: three soakings and you are fired. Watch your tank: run dry and you must wait.',
      'Mouse: move + hold click · Arrows/WASD + hold Space · Touch: drag to spray · M mutes',
      best ? `Best: ${best}` : '',
      'Space, click or tap to start',
    ].filter(Boolean),
  });
  const showLoadedStart = () => showStart();
  showLoadedStart();

  const begin = () => {
    sfx.unlock();
    if (state.phase === 'ready' || (state.phase === 'over' && performance.now() - overAt > 700)) {
      start(state);
      aim.x = 0; aim.z = -2;
      sfx.start();
      hud.showOverlay(null);
      toast('Wash the mud away!', 1500);
    }
  };
  const groundPoint = (clientX: number, clientY: number, lift: number) => {
    const r = canvas.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * engine.getRenderWidth();
    const py = ((clientY - r.top) / r.height) * engine.getRenderHeight();
    const ray = scene.createPickingRay(px, py, null, camera);
    if (Math.abs(ray.direction.y) < 1e-4) return;
    const t = -ray.origin.y / ray.direction.y;
    if (t <= 0) return;
    pointerGround.x = ray.origin.x + ray.direction.x * t;
    pointerGround.z = ray.origin.z + ray.direction.z * t + lift;
    usePointer = true;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'KeyM') { muteBtn.textContent = sfx.toggleMute() ? '🔇 M' : '🔊 M'; return; }
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (state.phase !== 'playing') { if (!e.repeat) begin(); return; }
      spaceDown = true; usePointer = false; sfx.unlock();
      return;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) { e.preventDefault(); keys.add(e.code); usePointer = false; }
  };
  const onKeyUp = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') spaceDown = false; keys.delete(e.code); };
  const onBlur = () => { keys.clear(); spaceDown = false; pointerDown = false; };
  const onDown = (e: PointerEvent) => {
    sfx.unlock();
    pointerType = e.pointerType;
    if (state.phase !== 'playing') { begin(); return; }
    pointerDown = true;
    groundPoint(e.clientX, e.clientY, e.pointerType === 'touch' ? 2.4 : 0);
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  };
  const onMove = (e: PointerEvent) => {
    pointerType = e.pointerType;
    if (e.pointerType === 'touch' && !pointerDown) return;
    groundPoint(e.clientX, e.clientY, e.pointerType === 'touch' ? 2.4 : 0);
  };
  const onUp = () => { pointerDown = false; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  muteBtn.addEventListener('click', () => { muteBtn.textContent = sfx.toggleMute() ? '🔇 M' : '🔊 M'; });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  // ---- events ------------------------------------------------------------------------
  const handle = (ev: GameEvent) => {
    switch (ev.type) {
      case 'complaint': sfx.complaint(); toast(`😠 You soaked a passer-by! (${ev.n}/${MAX_COMPLAINTS})`, 1800); break;
      case 'dry': sfx.dry(); toast('Tank empty: let it refill', 1500); break;
      case 'wet': sfx.wet(); break;
      case 'mess': sfx.mess(); break;
      case 'over': {
        overAt = performance.now();
        sfx.spray(false);
        if (ev.reason === 'win') sfx.win(); else sfx.over();
        best = submitHighScore(SLUG, Math.round(state.score));
        const sc = Math.round(state.score);
        hud.showOverlay({
          title: ev.reason === 'win' ? '🏮 The lamps are lit!' : ev.reason === 'mess' ? '🧹 The plaza is ruined' : '😠 You are fired',
          lines: [
            `Score ${sc}${sc >= best ? ' (new best!)' : ` · Best ${best}`}`,
            ev.reason === 'win' ? `Plaza ${Math.round(state.clean * 100)}% clean at dusk, ${state.complaints} soaked` : `Lasted ${Math.round(state.time)}s of ${DURATION}s`,
            'Space, click or tap to rinse again',
          ],
        });
        break;
      }
      default: break;
    }
  };

  // ---- main loop ---------------------------------------------------------------------
  let clock = 0;
  const tmp = new Vector3();
  const spawnDrop = (x: number, z: number) => {
    const d = drops[dropIx++ % DROPS]!;
    d.m.position.set(x + rand(-0.25, 0.25), 0.1, z + rand(-0.25, 0.25));
    d.vx = rand(-2.4, 2.4); d.vz = rand(-2.4, 2.4); d.vy = rand(2.5, 5.5); d.life = 0.6;
    d.m.setEnabled(true);
  };

  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    clock += dt;
    const kx = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    const kz = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
    if (usePointer) { aim.x = pointerGround.x; aim.z = pointerGround.z; }
    else { aim.x += kx * 13 * dt; aim.z += kz * 13 * dt; }
    aim.x = Math.max(-HALF_W, Math.min(HALF_W, aim.x));
    aim.z = Math.max(-HALF_D, Math.min(HALF_D, aim.z));
    const trigger = spaceDown || (pointerDown && (pointerType === 'touch' || usePointer));
    step(state, dt, aim, trigger);
    for (const ev of state.events.splice(0)) handle(ev);

    // on a phone the camera pans along with the nozzle
    const panX = portrait ? Math.max(-6, Math.min(6, state.aimX * 0.6)) : 0;
    camPos.x += (panX - camPos.x) * Math.min(1, dt * 4);
    camera.position.set(camPos.x, portrait ? 12 : 13.5, portrait ? -13 : -17.5);
    camera.setTarget(new Vector3(camPos.x, 0, portrait ? -1.6 : 1.2));

    // dusk: sky dims and warms, lamps and windows come on
    const p = state.phase === 'ready' ? 0 : Math.min(1, state.time / DURATION);
    const dusk = smooth(0.35, 0.95, p);
    const won = state.phase === 'over' && state.reason === 'win';
    const lit = won ? 1 : smooth(0.5, 1, p);
    hemi.intensity = 1.0 - 0.45 * dusk;
    sun.intensity = 1.2 - 0.8 * dusk;
    scene.environmentIntensity = 0.9 - 0.45 * dusk;
    scene.clearColor.set(0.15 - 0.06 * dusk, 0.19 - 0.08 * dusk, 0.29 - 0.12 * dusk, 1);
    lampGlowMat.emissiveColor.set(0.35 + 0.65 * lit, 0.3 + 0.55 * lit, 0.2 + 0.4 * lit);
    poolMat.alpha = 0.05 + 0.55 * lit;
    winMat.alpha = 0.05 + 0.75 * smooth(0.3, 0.9, p);

    // grime texture (every 3rd frame is plenty)
    if (state.phase !== 'ready' && ++grimeClock % 3 === 0) paintGrime();

    // operator + stream
    const ox = Math.max(-6, Math.min(6, state.aimX * 0.5));
    gardener.position.x += (ox - gardener.position.x) * Math.min(1, dt * 6);
    gardener.rotation.y = Math.atan2(state.aimX - gardener.position.x, state.aimZ - gardener.position.z);
    tmp.set(gardener.position.x + 0.25, 1.15, gardener.position.z + 0.6);
    const on = state.nozzleOn && state.phase === 'playing';
    stream.setEnabled(on);
    if (on) {
      const target = new Vector3(state.aimX, 0.05, state.aimZ);
      const len = Vector3.Distance(tmp, target);
      stream.position.copyFrom(tmp).addInPlace(target).scaleInPlace(0.5);
      stream.scaling.set(1 + Math.sin(clock * 40) * 0.1, len, 1);
      stream.lookAt(target);
      stream.rotate(new Vector3(1, 0, 0), Math.PI / 2);
      for (let k = 0; k < 2; k++) spawnDrop(state.aimX, state.aimZ);
    }
    sfx.spray(on);
    reticle.position.set(state.aimX, 0.06, state.aimZ);
    (reticle.material as StandardMaterial).emissiveColor.set(on ? 0.4 : 1, on ? 0.8 : 1, 1);
    reticle.setEnabled(state.phase === 'playing');
    for (const d of drops) {
      if (!d.m.isEnabled()) continue;
      d.life -= dt;
      d.vy -= 14 * dt;
      d.m.position.x += d.vx * dt; d.m.position.y = Math.max(0.03, d.m.position.y + d.vy * dt); d.m.position.z += d.vz * dt;
      if (d.life <= 0) d.m.setEnabled(false);
    }

    // walkers
    const seen = new Set<number>();
    for (const w of state.walkers) {
      let slot = slots.find((s) => s.id === w.id);
      if (!slot) {
        slot = slots.find((s) => s.id === 0);
        if (!slot) continue;
        slot.id = w.id;
        slot.mode = '';
        slot.node.setEnabled(true);
      }
      seen.add(w.id);
      slot.node.position.set(w.x, 0, w.z);
      slot.node.rotation.y = Math.atan2(w.tx - w.x, w.tz - w.z);
      const mode = w.soaked ? 'walk_fast' : 'walk';
      if (slot.mode !== mode) {
        slot.anims[slot.mode]?.stop();
        (slot.anims[mode] ?? Object.values(slot.anims)[0])?.start(true);
        slot.mode = mode;
      }
    }
    for (const s of slots) {
      if (s.id !== 0 && !seen.has(s.id)) { s.id = 0; s.node.setEnabled(false); s.anims[s.mode]?.stop(); }
    }

    // snow
    for (const f of flakes) {
      const q = f.f.position;
      q.y -= f.s * dt * 1.4;
      q.x += Math.sin(clock * 0.8 + f.p) * dt * 0.5;
      if (q.y < 0) { q.y = 14; q.x = rand(-22, 22); q.z = rand(-12, 14); }
    }

    // HUD
    const left = Math.max(0, Math.ceil(DURATION - state.time));
    hud.setStats({
      Score: Math.round(state.score),
      Clean: `${Math.round(state.clean * 100)}%`,
      Dusk: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`,
      Soaked: `${state.complaints}/${MAX_COMPLAINTS}`,
    });
    waterFill.style.width = `${(state.water / TANK_MAX) * 100}%`;
    waterEl.classList.toggle('dry', state.dry);
    if (state.phase === 'playing' && state.clean < 0.5) {
      messEl.style.display = 'block';
      messEl.textContent = `⚠ TOO MUDDY: clean it up! ${Math.max(0, 6 - state.mess).toFixed(1)}s`;
      messEl.style.opacity = Math.sin(clock * 16) > -0.3 ? '1' : '0.55';
    } else messEl.style.display = 'none';
    scene.render();
  });

  return {
    dispose() {
      engine.stopRenderLoop();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      sfx.spray(false);
      clearTimeout(toastTimer);
      for (const el of [style, waterEl, toastEl, messEl, muteBtn]) el.remove();
      scene.dispose();
      hud.dispose();
      credits.remove();
    },
    getState() {
      return {
        phase: state.phase, score: Math.round(state.score), time: state.time, clean: state.clean, water: state.water, dry: state.dry,
        complaints: state.complaints, walkers: state.walkers.length, reason: state.reason, mess: state.mess,
        anim: opAnims['idle']?.isPlaying ?? null, aimX: state.aimX, aimZ: state.aimZ, nozzleOn: state.nozzleOn, fps: Math.round(engine.getFps()),
      };
    },
    command(name) {
      if (name === 'start') begin();
      else if (name === 'dusk') {
        // The next render still applies normal win/loss rules, even under software WebGL.
        state.time = DURATION;
      }
      else if (name === 'mud') { for (let k = 0; k < 40; k++) state.grid.fill(1, k * 150, k * 150 + 150); }
      else if (name === 'walker') { state.nextWalker = 0; }
      else if (name === 'soak') { const w = state.walkers[0]; if (w) { aim.x = w.x; aim.z = w.z; usePointer = false; } }
    },
  };
};
