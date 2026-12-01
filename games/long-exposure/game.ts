import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { Camera } from '@babylonjs/core/Cameras/camera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { HDRCubeTexture } from '@babylonjs/core/Materials/Textures/hdrCubeTexture';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Scene } from '@babylonjs/core/scene';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import { createScene, emissiveMaterial } from '@shared/engine';
import { addCreditsLink, assetUrl, retarget } from '@shared/library';
import { loadModel } from '@shared/models';
import { getHighScore, submitHighScore } from '@shared/storage';
import type { GameContext, GameFactory, GameInstance } from '@shared/types';
import { createSfx } from './audio';
import {
  AIM_SPEED, FRAME_H, FRAME_W, FLARE_ON, FLARE_WARN, MAX_EXPOSURE, NIGHT_LEN, START_PLATES,
  createState, multiplier, spawnThroughFrame, step, type State,
} from './logic';

const SLUG = 'long-exposure';
const DOME = 380;
const POOL = 16;
const ROAD_Z = 24;
const CAR_SPEED = 30;
const CAR_FILES = ['vehicles/kiri-hatchback.glb', 'vehicles/fairheaven-wagon.glb', 'vehicles/lct-van.glb', 'vehicles/conquer-pickup.glb'];
const rad = (d: number) => (d * Math.PI) / 180;
const dirOf = (yaw: number, pitch: number, r = DOME): Vector3 =>
  new Vector3(Math.sin(rad(yaw)) * Math.cos(rad(pitch)) * r, 1.6 + Math.sin(rad(pitch)) * r, Math.cos(rad(yaw)) * Math.cos(rad(pitch)) * r);

/** Instantiate a model, scale so its height (or longest horizontal side with `byLen`) matches `size`, stand it on y=0. */
function fit(c: AssetContainer, name: string, size: number, byLen = false): TransformNode {
  const holder = new TransformNode(name);
  const inner = new TransformNode(name + '_in');
  inner.parent = holder;
  const entries = c.instantiateModelsToScene((n) => `${name}_${n}`, false);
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

interface Streak { core: Mesh; glow: Mesh }

export const createGame: GameFactory = async ({ engine, canvas, hud }: GameContext): Promise<GameInstance> => {
  const params = new URLSearchParams(location.search);
  const renderer = String(engine.getGlInfo().renderer ?? '');
  const low = params.get('quality') === 'low' || (params.get('quality') !== 'high' && /swiftshader|llvmpipe|software/i.test(renderer));
  const scene = createScene(engine, '#050914');
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogColor = new Color3(0.03, 0.05, 0.1);
  scene.fogStart = 60;
  scene.fogEnd = 320;
  const sfx = createSfx();
  const credits = addCreditsLink();
  hud.showOverlay({ title: '📷 Long Exposure', lines: ['Loading the night sky…'] });

  const seedParam = Number(params.get('seed'));
  const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() & 0xffff) + 1;
  let state: State = createState(seed);

  // ---- assets ------------------------------------------------------------------------
  const [firC, tableC, humanC, animC, ...carC] = await Promise.all([
    loadModel(scene, assetUrl('nature/fir-sapling-medium.glb')),
    loadModel(scene, assetUrl('props/wooden-picnic-table.glb')),
    loadModel(scene, assetUrl('characters/male-adult-05.glb')),
    loadModel(scene, assetUrl('animations/male.glb')),
    ...CAR_FILES.map((f) => loadModel(scene, assetUrl(f))),
  ]);

  // ---- sky, lights, camera -----------------------------------------------------------
  let hdr: HDRCubeTexture | null = null;
  try {
    hdr = new HDRCubeTexture(assetUrl('hdri/night.hdr'), scene, 256);
    scene.environmentTexture = hdr;
    scene.environmentIntensity = 0.35;
    const sky = MeshBuilder.CreateBox('sky', { size: 900 }, scene);
    const skyMat = new StandardMaterial('skyMat', scene);
    skyMat.backFaceCulling = false;
    skyMat.reflectionTexture = hdr.clone();
    skyMat.reflectionTexture.coordinatesMode = Texture.SKYBOX_MODE;
    skyMat.reflectionTexture.level = 0.42;
    skyMat.disableLighting = true;
    skyMat.fogEnabled = false;
    sky.material = skyMat;
    sky.infiniteDistance = true;
    sky.isPickable = false;
  } catch { /* the dark clear colour is a fine fallback */ }
  const hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0), scene);
  hemi.intensity = 0.28;
  hemi.diffuse = new Color3(0.5, 0.6, 0.9);
  hemi.groundColor = new Color3(0.1, 0.12, 0.18);
  const moon = new DirectionalLight('moon', new Vector3(-0.4, -0.8, -0.5), scene);
  moon.intensity = 0.55;
  moon.diffuse = new Color3(0.6, 0.7, 1);

  const camera = new UniversalCamera('cam', new Vector3(0, 1.6, 0), scene);
  camera.minZ = 0.2;
  camera.maxZ = 1200;
  camera.inputs.clear();
  let vfov = 0.9;
  let frameBox = { w: 0, h: 0 };
  const frameEl = document.createElement('div');
  const fitCamera = () => {
    const w = engine.getRenderWidth();
    const h = Math.max(1, engine.getRenderHeight());
    const aspect = w / h;
    if (aspect < 1.1) { camera.fovMode = Camera.FOVMODE_HORIZONTAL_FIXED; camera.fov = 1.15; vfov = 2 * Math.atan(Math.tan(0.575) / aspect); }
    else { camera.fovMode = Camera.FOVMODE_VERTICAL_FIXED; camera.fov = 0.9; vfov = 0.9; }
    const cssH = canvas.clientHeight || h;
    const k = cssH / 2 / Math.tan(vfov / 2);
    frameBox = { w: 2 * Math.tan(rad(FRAME_W)) * k, h: 2 * Math.tan(rad(FRAME_H)) * k };
    frameEl.style.width = `${frameBox.w}px`;
    frameEl.style.height = `${frameBox.h}px`;
  };
  engine.onResizeObservable.add(fitCamera);

  // ---- world -------------------------------------------------------------------------
  const tex = (file: string, u: number, v: number): Texture => {
    const t = new Texture(assetUrl(file), scene, false, true, Texture.TRILINEAR_SAMPLINGMODE);
    t.uScale = u; t.vScale = v;
    return t;
  };
  const groundMat = new StandardMaterial('grass', scene);
  groundMat.diffuseTexture = tex('textures/grass/color.jpg', 90, 90);
  if (!low) groundMat.bumpTexture = tex('textures/grass/normal.jpg', 90, 90);
  groundMat.specularColor = Color3.Black();
  groundMat.diffuseColor = new Color3(0.45, 0.62, 0.5);
  const ground = MeshBuilder.CreateGround('ground', { width: 800, height: 800 }, scene);
  ground.material = groundMat;
  const roadMat = new StandardMaterial('road', scene);
  roadMat.diffuseTexture = tex('textures/road-asphalt/color.jpg', 120, 1);
  if (!low) roadMat.bumpTexture = tex('textures/road-asphalt/normal.jpg', 120, 1);
  roadMat.specularColor = new Color3(0.15, 0.15, 0.2);
  const road = MeshBuilder.CreateGround('roadStrip', { width: 800, height: 8 }, scene);
  road.material = roadMat;
  road.position.set(0, 0.03, ROAD_Z);
  const dirtMat = new StandardMaterial('dirt', scene);
  dirtMat.diffuseTexture = tex('textures/dirt/color.jpg', 12, 12);
  dirtMat.specularColor = Color3.Black();
  const camp = MeshBuilder.CreateGround('camp', { width: 16, height: 14 }, scene);
  camp.material = dirtMat;
  camp.position.set(-1, 0.02, 3);

  // fir trees: a ring of dark silhouettes
  const trees: TransformNode[] = [];
  const treeSpots: [number, number, number][] = [[-14, 12, 7], [-22, 6, 9], [16, 10, 6.5], [24, 4, 8], [-30, 16, 8], [32, 15, 9], [-8, 38, 8], [12, 40, 7]];
  for (const [x, z, h] of low ? treeSpots.slice(0, 5) : treeSpots) {
    const t = fit(firC, `fir${trees.length}`, h);
    t.position.set(x, 0, z);
    t.rotation.y = x * 0.37;
    trees.push(t);
  }
  const table = fit(tableC, 'table', 2.6, true);
  table.position.set(-5.2, 0, 5);
  table.rotation.y = 0.5;

  // a seated stargazer by the table (idle animation retargeted from the shared set)
  const human = fit(humanC, 'human', 1.78);
  human.position.set(-4.2, 0, 6.6);
  human.rotation.y = -2.5;
  const anims = retarget(animC.animationGroups, human.metadata as ReturnType<AssetContainer['instantiateModelsToScene']>);
  (anims['idle'] ?? Object.values(anims)[0])?.start(true);

  // passing car (appears during a headlight warning)
  const cars = carC.map((c, i) => { const n = fit(c, `car${i}`, i === 2 ? 6 : 4.6, true); n.setEnabled(false); n.position.y = 0.03; return n; });
  const headlight = new PointLight('headlight', new Vector3(0, 1, ROAD_Z), scene);
  headlight.diffuse = new Color3(1, 0.95, 0.8);
  headlight.intensity = 0;
  headlight.range = 80;
  let car: TransformNode | null = null;
  let carDir: 1 | -1 = 1;
  let carPick = 0;

  // meteor streaks on the sky dome
  const matCore = emissiveMaterial(scene, 'mCore', '#ffffff');
  const matCoreGold = emissiveMaterial(scene, 'mCoreGold', '#ffd24a');
  const matGlow = emissiveMaterial(scene, 'mGlow', '#9fc4ff');
  const matGlowGold = emissiveMaterial(scene, 'mGlowGold', '#ffb347');
  matGlow.alpha = 0.3; matGlowGold.alpha = 0.35;
  for (const m of [matCore, matCoreGold, matGlow, matGlowGold]) { m.fogEnabled = false; m.disableDepthWrite = true; }
  const streaks: Streak[] = Array.from({ length: POOL }, () => {
    const core = MeshBuilder.CreateBox('core', { width: 1, height: 1, depth: 1 }, scene);
    const glow = MeshBuilder.CreateBox('glow', { width: 1, height: 1, depth: 1 }, scene);
    core.material = matCore; glow.material = matGlow;
    for (const m of [core, glow]) { m.isPickable = false; m.setEnabled(false); m.alwaysSelectAsActiveMesh = true; }
    return { core, glow };
  });

  // ---- DOM overlays ------------------------------------------------------------------
  const style = document.createElement('style');
  style.textContent = `
  .le-frame{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;border:2px solid #ffffffb0;border-radius:4px;box-shadow:0 0 0 9999px #0000002e;transition:border-color .1s}
  .le-frame.open{border-color:#ff4a4a;box-shadow:0 0 0 9999px #00000040,0 0 18px #ff4a4a99}
  .le-frame::after{content:'';position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px;border:1px solid #fff9;border-radius:50%}
  .le-bar{position:absolute;left:0;right:0;bottom:-14px;height:6px;background:#0007;border-radius:3px;overflow:hidden}
  .le-bar>i{display:block;height:100%;width:0;background:#ff4a4a}
  .le-flash{position:absolute;inset:0;background:#fff7d6;opacity:0;pointer-events:none;z-index:3}
  .le-warn{position:absolute;top:70px;left:50%;transform:translateX(-50%);padding:6px 16px;border-radius:999px;background:#c62a2ae6;font-weight:800;letter-spacing:.06em;pointer-events:none;display:none;z-index:4;white-space:nowrap}
  .le-toast{position:absolute;top:24%;left:50%;transform:translateX(-50%);padding:8px 18px;border-radius:12px;background:#000a;border:1px solid #fff3;font-size:18px;font-weight:700;pointer-events:none;opacity:0;transition:opacity .25s;text-align:center;z-index:4}
  .le-shutter{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);width:92px;height:92px;border-radius:50%;border:5px solid #fff;background:radial-gradient(circle at 35% 30%,#ff7a7a,#b01818);color:#fff;font-weight:800;font-size:13px;letter-spacing:.08em;touch-action:none;user-select:none;-webkit-user-select:none;z-index:4;cursor:pointer}
  .le-shutter.on{transform:translateX(-50%) scale(.93);background:radial-gradient(circle at 35% 30%,#ffdede,#ff4040)}
  .le-roll{position:absolute;left:12px;bottom:14px;pointer-events:none;font-size:12px;color:#9bb;max-width:30vw}`;
  const flashEl = document.createElement('div'); flashEl.className = 'le-flash';
  const warnEl = document.createElement('div'); warnEl.className = 'le-warn';
  const toastEl = document.createElement('div'); toastEl.className = 'le-toast';
  const shutterBtn = document.createElement('button'); shutterBtn.className = 'le-shutter'; shutterBtn.textContent = 'HOLD'; shutterBtn.setAttribute('aria-label', 'Shutter (hold)');
  frameEl.className = 'le-frame';
  const barEl = document.createElement('div'); barEl.className = 'le-bar';
  const barFill = document.createElement('i'); barEl.append(barFill); frameEl.append(barEl);
  const app = document.getElementById('app') ?? document.body;
  app.append(style, frameEl, flashEl, warnEl, toastEl, shutterBtn);
  fitCamera();
  let toastTimer = 0;
  const toast = (text: string, ms = 1100) => {
    toastEl.textContent = text;
    toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toastEl.style.opacity = '0'; }, ms);
  };

  // ---- input -------------------------------------------------------------------------
  let keyShutter = false;
  let touchShutter = false;
  const keys = new Set<string>();
  let overAt = 0;
  let pendYaw = 0;
  let pendPitch = 0;
  let dragId: number | null = null;
  let lastX = 0;
  let lastY = 0;
  let best = getHighScore(SLUG);
  let dragMoved = 0;

  const showStart = () => hud.showOverlay({
    title: '📷 Long Exposure',
    lines: [
      'Geminid night. HOLD the shutter to stack meteor streaks on one plate: more streaks, bigger combo.',
      'Close it before headlights sweep by, or the plate is ruined. Moving the camera smears the shot.',
      'Arrows / WASD aim · hold Space = shutter · Touch: drag the sky, hold the red button · M mutes',
      best ? `Best: ${best}` : '',
      'Space or tap to start',
    ].filter(Boolean),
  });
  showStart();

  const begin = () => {
    sfx.unlock();
    if (state.phase === 'ready' || (state.phase === 'over' && performance.now() - overAt > 700)) {
      if (state.phase === 'over') state = createState(seed + state.shots + 1);
      state.phase = 'playing';
      state.latched = true; // release the shutter once before the first plate
      sfx.start();
      hud.showOverlay(null);
      toast('Aim, then hold the shutter', 1600);
    }
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'KeyM') { sfx.toggleMute(); return; }
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (state.phase !== 'playing') { if (!e.repeat) begin(); return; }
      keyShutter = true;
      sfx.unlock();
      return;
    }
    const k = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(k)) { e.preventDefault(); keys.add(k); }
  };
  const onKeyUp = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'Enter') keyShutter = false; keys.delete(e.code); };
  const onBlur = () => { keys.clear(); keyShutter = false; touchShutter = false; };
  const degPerPx = () => ((vfov * 180) / Math.PI) / Math.max(1, canvas.clientHeight);
  const onDown = (e: PointerEvent) => {
    sfx.unlock();
    dragId = e.pointerId; lastX = e.clientX; lastY = e.clientY; dragMoved = 0;
  };
  const onMove = (e: PointerEvent) => {
    if (dragId !== e.pointerId || state.phase !== 'playing') return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY; dragMoved += Math.abs(dx) + Math.abs(dy);
    pendYaw -= dx * degPerPx();
    pendPitch += dy * degPerPx();
  };
  const onUp = (e: PointerEvent) => {
    if (dragId !== e.pointerId) return;
    dragId = null;
    if (state.phase !== 'playing' && dragMoved < 12) begin();
  };
  const sDown = (e: PointerEvent) => { e.preventDefault(); e.stopPropagation(); sfx.unlock(); if (state.phase !== 'playing') { begin(); return; } touchShutter = true; shutterBtn.setPointerCapture(e.pointerId); };
  const sUp = () => { touchShutter = false; };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  shutterBtn.addEventListener('pointerdown', sDown);
  shutterBtn.addEventListener('pointerup', sUp);
  shutterBtn.addEventListener('pointercancel', sUp);
  shutterBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  // ---- main loop ---------------------------------------------------------------------
  let clock = 0;
  let flashLevel = 0;
  const handle = (ev: State['events'][number]) => {
    switch (ev.type) {
      case 'meteor': sfx.whoosh(ev.fire); break;
      case 'open': sfx.open(); break;
      case 'catch': sfx.catchMeteor(ev.points); toast(`+${ev.points}${ev.smeared ? ' (smeared)' : ''}`, 600); break;
      case 'plate':
        sfx.close(); sfx.plate(ev.bonus);
        toast(`Plate ${ev.score}  ·  ${ev.n} streak${ev.n > 1 ? 's' : ''} ×${multiplier(ev.n)}${ev.bonus ? '  ·  KEEPER! +1 plate' : ''}`, 2200);
        break;
      case 'blank': sfx.close(); toast('Blank plate: no meteors in frame', 1400); break;
      case 'ruined': sfx.ruined(); toast('💡 Plate ruined by headlights!', 2200); break;
      case 'warn': sfx.warn(); sfx.car(); startCar(); break;
      case 'over':
        overAt = performance.now();
        sfx.over();
        best = submitHighScore(SLUG, state.score);
        hud.showOverlay({
          title: ev.reason === 'dawn' ? '🌅 Dawn breaks' : '🎞️ Out of film',
          lines: [
            `Score ${state.score}${state.score >= best ? ' (new best!)' : ` · Best ${best}`}`,
            `${state.total} meteors caught on ${state.shots} plates · best plate ${state.best}`,
            'Space or tap to shoot another night',
          ],
        });
        break;
    }
  };
  function startCar() {
    car?.setEnabled(false);
    carPick = (carPick + 1) % cars.length;
    car = cars[carPick]!;
    carDir = state.flare?.dir ?? 1;
    car.setEnabled(true);
    car.rotation.y = carDir > 0 ? Math.PI / 2 : -Math.PI / 2;
    car.position.z = ROAD_Z + (carDir > 0 ? 1.8 : -1.8);
  }

  const tmpHead = new Vector3();
  const place = (m: Mesh, a: Vector3, b: Vector3, thick: number) => {
    const len = Vector3.Distance(a, b);
    m.position.copyFrom(a).addInPlace(b).scaleInPlace(0.5);
    m.lookAt(b);
    m.scaling.set(thick, thick, Math.max(0.01, len));
  };

  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    clock += dt;
    const kx = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    const ky = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
    const inv = 1 / Math.max(dt, 1e-3);
    const aim = { dyaw: kx * AIM_SPEED + pendYaw * inv, dpitch: ky * AIM_SPEED + pendPitch * inv };
    pendYaw = 0; pendPitch = 0;
    const wasFlare = state.flare?.stage;
    step(state, dt, aim, keyShutter || touchShutter);
    for (const ev of state.events.splice(0)) handle(ev);
    if (wasFlare === 'warn' && state.flare?.stage === 'on') { sfx.flash(); flashLevel = 1; }

    // camera
    camera.rotation.y = rad(state.yaw);
    camera.rotation.x = -rad(state.pitch);

    // dawn glow in the last 20 % of the night
    const dawn = Math.max(0, (state.time / NIGHT_LEN - 0.8) / 0.2);
    scene.environmentIntensity = 0.35 + dawn * 0.5;
    hemi.intensity = 0.28 + dawn * 0.5;

    // car + headlights
    if (state.flare && car) {
      const f = state.flare;
      const x = f.stage === 'warn' ? -carDir * CAR_SPEED * (FLARE_WARN - f.t) : carDir * CAR_SPEED * f.t;
      car.position.x = x;
      headlight.position.set(x, 1.2, ROAD_Z - 4);
      headlight.intensity = f.stage === 'warn' ? 0.5 + 2 * (f.t / FLARE_WARN) : 6;
      if (f.stage === 'on') flashLevel = Math.max(flashLevel, 1 - f.t / FLARE_ON * 0.5);
    } else if (car) {
      car.setEnabled(false); car = null; headlight.intensity = 0;
    }
    flashLevel = Math.max(0, flashLevel - dt * (state.flare?.stage === 'on' ? 0.5 : 3));
    flashEl.style.opacity = String(Math.min(0.9, flashLevel * 0.9));

    // warning banner
    if (state.flare && state.phase === 'playing') {
      const f = state.flare;
      warnEl.style.display = 'block';
      warnEl.textContent = f.stage === 'warn' ? `⚠ HEADLIGHTS ${f.dir > 0 ? '→' : '←'}  close the shutter!` : '💡 FLASH!';
      warnEl.style.opacity = Math.sin(clock * 18) > -0.3 ? '1' : '0.5';
    } else warnEl.style.display = 'none';

    // viewfinder
    frameEl.classList.toggle('open', state.open);
    barFill.style.width = `${Math.min(100, (state.exposure / MAX_EXPOSURE) * 100)}%`;
    shutterBtn.classList.toggle('on', state.open);
    shutterBtn.textContent = state.open ? 'OPEN' : 'HOLD';

    // meteors
    streaks.forEach((s, i) => {
      const m = state.meteors[i];
      if (!m) { s.core.setEnabled(false); s.glow.setEnabled(false); return; }
      const trail = Math.min(m.age, 0.3 + (m.bright >= 4 ? 0.3 : 0));
      const head = dirOf(m.yaw, m.pitch);
      const tail = dirOf(m.yaw - m.vy * trail, m.pitch - m.vp * trail);
      const fade = Math.min(1, m.age / 0.08) * Math.min(1, (m.life - m.age) / 0.25 + 0.05);
      const big = m.bright >= 4 ? 2.6 : m.bright >= 2 ? 1.5 : 1;
      tmpHead.copyFrom(head);
      place(s.core, tmpHead, tail, 1.3 * big);
      place(s.glow, tmpHead, tail, 4.2 * big);
      s.core.material = m.caught ? matCoreGold : matCore;
      s.glow.material = m.caught ? matGlowGold : matGlow;
      s.core.visibility = fade; s.glow.visibility = fade;
      s.core.setEnabled(true); s.glow.setEnabled(true);
    });

    const left = Math.max(0, Math.ceil(NIGHT_LEN - state.time));
    hud.setStats({
      Score: state.score,
      Film: state.plates,
      Dawn: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`,
    });
    scene.render();
  });

  return {
    dispose() {
      engine.stopRenderLoop();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      clearTimeout(toastTimer);
      for (const el of [style, frameEl, flashEl, warnEl, toastEl, shutterBtn]) el.remove();
      scene.dispose();
      hud.dispose();
      credits.remove();
    },
    getState() {
      return {
        phase: state.phase, score: state.score, plates: state.plates, shots: state.shots, time: state.time,
        yaw: state.yaw, pitch: state.pitch, open: state.open, exposure: state.exposure, total: state.total,
        flare: state.flare?.stage ?? null, meteors: state.meteors.length, startPlates: START_PLATES, fps: Math.round(engine.getFps()),
      };
    },
    command(name) {
      if (name === 'start') begin();
      else if (name === 'meteor') spawnThroughFrame(state, 2);
      else if (name === 'flare') { state.nextFlare = 0; }
      else if (name === 'dawn') state.time = NIGHT_LEN - 0.5;
    },
  };
};
