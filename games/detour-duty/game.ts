import '@babylonjs/core/Culling/ray';
import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { HDRCubeTexture } from '@babylonjs/core/Materials/Textures/hdrCubeTexture';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Scene } from '@babylonjs/core/scene';
import type { AssetContainer, InstantiatedEntries } from '@babylonjs/core/assetContainer';
import type { AnimationGroup } from '@babylonjs/core/Animations/animationGroup';
import { Rng } from '@shared/rng';
import { createScene, emissiveMaterial, litMaterial } from '@shared/engine';
import { addCreditsLink, assetUrl, retarget } from '@shared/library';
import { loadModel } from '@shared/models';
import { getHighScore, submitHighScore } from '@shared/storage';
import type { GameContext, GameFactory, GameInstance } from '@shared/types';
import { createSfx } from './audio';
import {
  CONE_LIFE, CONE_Z, EXIT_Z, HAZARD_HALF, LANES, LANE_W, MAX_CONES, MAX_STRIKES, SPAWN_Z, createState, hazardActive, laneX,
  multiplier, step, toggleCone, type CarKind, type State,
} from './logic';

const SLUG = 'detour-duty';
const ROAD_HALF = (LANES * LANE_W) / 2;
const SIDEWALK = 7;
const CAR_FILES: Record<CarKind, { file: string; len: number }> = {
  sedan: { file: 'vehicles/fairheaven-sedan.glb', len: 4.6 },
  taxi: { file: 'vehicles/fairheaven-taxi.glb', len: 4.6 },
  van: { file: 'vehicles/lct-van.glb', len: 5.6 },
  pickup: { file: 'vehicles/conquer-pickup.glb', len: 5 },
  ambulance: { file: 'vehicles/shvan-ambulance.glb', len: 5.4 },
};
const KINDS = Object.keys(CAR_FILES) as CarKind[];
// The vehicle models point down +Z; our traffic drives toward -Z (toward the camera).
const CAR_YAW = Math.PI;

interface Burst { mesh: Mesh; vx: number; vy: number; vz: number; life: number }

/** Instantiate a model, scale it so its longest horizontal side is `len` metres, stand it on y=0 and centre it. */
function fit(c: AssetContainer, name: string, len: number): TransformNode {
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
  if (b.max.x - b.min.x > b.max.z - b.min.z) { inner.rotation.y = Math.PI / 2; b = measure(); }
  const s = len / Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
  inner.scaling.setAll(s);
  inner.position.set(-((b.min.x + b.max.x) / 2) * s, -b.min.y * s, -((b.min.z + b.max.z) / 2) * s);
  return holder;
}

export const createGame: GameFactory = async ({ engine, canvas, hud }: GameContext): Promise<GameInstance> => {
  const params = new URLSearchParams(location.search);
  const renderer = String(engine.getGlInfo().renderer ?? '');
  const low = params.get('quality') === 'low' || (params.get('quality') !== 'high' && /swiftshader|llvmpipe|software/i.test(renderer));
  const scene = createScene(engine, '#f2b98a');
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogColor = new Color3(0.93, 0.7, 0.55);
  scene.fogStart = 70;
  scene.fogEnd = 210;
  const sfx = createSfx();
  const credits = addCreditsLink();
  hud.showOverlay({ title: '🚧 Detour Duty', lines: ['Loading assets…'] });

  const seedParam = Number(params.get('seed'));
  const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() & 0xffff) + 1;
  const state: State = createState(seed);

  // ---- assets ------------------------------------------------------------------------
  const carFiles = KINDS.map((k) => loadModel(scene, assetUrl(CAR_FILES[k].file)));
  const [coneC, lampC, workerC, animC, ...carC] = await Promise.all([
    loadModel(scene, assetUrl('props/traffic-cones.glb')),
    loadModel(scene, assetUrl('props/street-lamp-01.glb')),
    loadModel(scene, assetUrl('characters/construction-male-01.glb')),
    loadModel(scene, assetUrl('animations/male.glb')),
    ...carFiles,
  ]);
  const carModels = Object.fromEntries(KINDS.map((k, i) => [k, carC[i]!])) as Record<CarKind, AssetContainer>;

  // ---- sky, lights, camera -----------------------------------------------------------
  try {
    const hdr = new HDRCubeTexture(assetUrl('hdri/sunset.hdr'), scene, 256);
    scene.environmentTexture = hdr;
    scene.environmentIntensity = 0.85;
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
  } catch { /* the flat clear colour is a fine fallback */ }
  const hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0), scene);
  hemi.intensity = 0.55;
  hemi.groundColor = new Color3(0.4, 0.33, 0.3);
  const sun = new DirectionalLight('sun', new Vector3(0.5, -0.8, 0.5), scene);
  sun.intensity = 1.5;
  sun.diffuse = new Color3(1, 0.82, 0.62);

  const camera = new UniversalCamera('cam', new Vector3(0, 30, -30), scene);
  camera.fov = 0.9;
  camera.minZ = 0.5;
  camera.maxZ = 900;
  const fitCamera = () => {
    const aspect = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
    const portrait = aspect < 1.1;
    // High and narrow, framed on the stretch where cones and sinkholes are, so cars and cones read clearly.
    camera.position.set(0, portrait ? 44 : 31, portrait ? -16 : -12);
    camera.setTarget(new Vector3(0, 0, portrait ? 25 : 28));
    camera.fov = portrait ? 0.92 : 0.6;
  };
  fitCamera();
  engine.onResizeObservable.add(fitCamera);

  // ---- world -------------------------------------------------------------------------
  const tex = (file: string, u: number, v: number, srgb = true): Texture => {
    const t = new Texture(assetUrl(file), scene, false, true, Texture.TRILINEAR_SAMPLINGMODE);
    t.uScale = u; t.vScale = v; void srgb;
    t.anisotropicFilteringLevel = low ? 1 : 4;
    return t;
  };
  const LEN = 260;
  const roadMat = new StandardMaterial('road', scene);
  roadMat.diffuseTexture = tex('textures/road-asphalt/color.jpg', 5, LEN / 10);
  roadMat.bumpTexture = low ? null : tex('textures/road-asphalt/normal.jpg', 5, LEN / 10);
  roadMat.specularColor = new Color3(0.15, 0.15, 0.15);
  const road = MeshBuilder.CreateGround('road', { width: ROAD_HALF * 2, height: LEN }, scene);
  road.material = roadMat;
  road.position.set(0, 0, 60);
  road.isPickable = false;
  const walkMat = new StandardMaterial('walk', scene);
  walkMat.diffuseTexture = tex('textures/sidewalk-paving/color.jpg', 2, LEN / 6);
  walkMat.bumpTexture = low ? null : tex('textures/sidewalk-paving/normal.jpg', 2, LEN / 6);
  walkMat.specularColor = new Color3(0.1, 0.1, 0.1);
  for (const side of [-1, 1]) {
    const w = MeshBuilder.CreateBox('walk', { width: SIDEWALK, height: 0.3, depth: LEN }, scene);
    w.material = walkMat;
    w.position.set(side * (ROAD_HALF + SIDEWALK / 2), 0.15, 60);
    w.isPickable = false;
  }
  // lane dashes
  const dashMat = emissiveMaterial(scene, 'dash', '#e8e2cf');
  const dashSrc = MeshBuilder.CreateBox('dashSrc', { width: 0.18, height: 0.02, depth: 2.4 }, scene);
  dashSrc.material = dashMat;
  dashSrc.isPickable = false;
  for (let l = 1; l < LANES; l++) {
    for (let z = -20; z < 140; z += 6) {
      const d = dashSrc.createInstance('d');
      d.position.set(laneX(l) - LANE_W / 2, 0.02, z);
    }
  }
  for (const side of [-1, 1]) {
    const edge = MeshBuilder.CreateBox('edge', { width: 0.2, height: 0.02, depth: LEN }, scene);
    edge.material = dashMat;
    edge.position.set(side * (ROAD_HALF - 0.2), 0.02, 60);
    edge.isPickable = false;
  }
  // building blocks along both sides, skinned with the library's PBR facade textures
  const skins = ['facade', 'brick-red', 'facade-office', 'plaster', 'brick-dark', 'facade-glass'];
  const skinMats = skins.map((name, i) => {
    const m = new StandardMaterial('skin' + i, scene);
    m.diffuseTexture = tex(`textures/${name}/color.jpg`, 3, 4);
    m.bumpTexture = low ? null : tex(`textures/${name}/normal.jpg`, 3, 4);
    m.specularColor = new Color3(0.12, 0.12, 0.12);
    return m;
  });
  const bRng = new Rng(11);
  for (const side of [-1, 1]) {
    let z = -22;
    let n = 0;
    while (z < 150) {
      const depth = 14 + bRng.next() * 10;
      const width = 16 + bRng.next() * 8;
      const height = 10 + bRng.next() * 16;
      const mat = skinMats[n++ % skinMats.length]!.clone('b' + side + n) as StandardMaterial;
      for (const t of ([mat.diffuseTexture, mat.bumpTexture].filter(Boolean) as Texture[])) { t.uScale = Math.round(depth / 5); t.vScale = Math.round(height / 4); }
      const b = MeshBuilder.CreateBox('bld', { width, height, depth }, scene);
      b.material = mat;
      b.isPickable = false;
      b.position.set(side * (ROAD_HALF + SIDEWALK + 0.5 + width / 2), height / 2, z + depth / 2);
      z += depth + 0.6;
    }
    for (let z = -10; z < 120; z += low ? 44 : 22) {
      const lamp = fit(lampC, `lamp${side}${z}`, 0.9);
      lamp.position.set(side * (ROAD_HALF + 1.2), 0.3, z);
      lamp.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }

  // ---- worker --------------------------------------------------------------------------
  const worker = fit(workerC, 'worker', 1.0);
  worker.scaling.setAll(1.85);
  worker.position.set(-ROAD_HALF - 2.2, 0.3, CONE_Z - 1);
  worker.rotation.y = Math.PI / 2;
  let anims: Record<string, AnimationGroup> = {};
  let current = '';
  const play = (name: string, loop: boolean) => {
    if (current) anims[current]?.stop();
    current = name;
    const g = anims[name];
    if (!g) return;
    g.start(loop);
    if (!loop) g.onAnimationGroupEndObservable.addOnce(() => { if (current === name) play('idle', true); });
  };
  try {
    anims = retarget(animC.animationGroups, worker.metadata as InstantiatedEntries);
    play('idle', true);
  } catch { /* animations are decoration */ }

  // ---- pads (where cones drop) ---------------------------------------------------------
  const padMat = emissiveMaterial(scene, 'pad', '#ffb347');
  padMat.alpha = 0.22;
  padMat.disableDepthWrite = true;
  const pads = Array.from({ length: LANES }, (_, l) => {
    const p = MeshBuilder.CreateBox('pad', { width: LANE_W - 0.5, height: 0.03, depth: 3.2 }, scene);
    p.material = padMat.clone('pad' + l);
    p.position.set(laneX(l), 0.05, CONE_Z);
    p.isPickable = false;
    return p;
  });

  // ---- cones ---------------------------------------------------------------------------
  const coneViews = new Map<number, { node: TransformNode; ring: Mesh }>();
  const ringMat = emissiveMaterial(scene, 'ring', '#ffd166');
  // ---- hazards ---------------------------------------------------------------------------
  const holeMat = litMaterial(scene, 'hole', '#0a0807', 0);
  const warnMat = emissiveMaterial(scene, 'warn', '#ff8a1f');
  const rimMat = emissiveMaterial(scene, 'rim', '#ff4d2e');
  const hazardViews = new Map<number, { hole: Mesh; warn: Mesh; rim: Mesh }>();

  // ---- cars ----------------------------------------------------------------------------
  const carViews = new Map<number, TransformNode>();
  const honked = new Set<number>();

  // ---- particles -----------------------------------------------------------------------
  const sparkMat = emissiveMaterial(scene, 'spark', '#ffb347');
  const sparkSrc = MeshBuilder.CreateSphere('sparkSrc', { diameter: 0.4, segments: 4 }, scene);
  sparkSrc.material = sparkMat;
  sparkSrc.setEnabled(false);
  const bursts: Burst[] = [];
  const spawnBurst = (x: number, z: number, n: number, speed: number) => {
    for (let i = 0; i < n && bursts.length < 90; i++) {
      const mesh = sparkSrc.clone('b');
      mesh.setEnabled(true);
      mesh.position.set(x, 0.8, z);
      const a = Math.random() * Math.PI * 2;
      bursts.push({ mesh, vx: Math.cos(a) * speed * Math.random(), vy: 3 + Math.random() * 6, vz: Math.sin(a) * speed * Math.random(), life: 0.9 });
    }
  };

  // ---- input -----------------------------------------------------------------------------
  let sel = 2;
  let overAt = 0;
  const resetWorld = () => {
    for (const v of carViews.values()) v.dispose();
    carViews.clear(); honked.clear();
    for (const v of coneViews.values()) { v.node.dispose(); v.ring.dispose(); }
    coneViews.clear();
    for (const v of hazardViews.values()) { v.hole.dispose(); v.warn.dispose(); v.rim.dispose(); }
    hazardViews.clear();
  };
  const begin = () => {
    sfx.unlock();
    if (state.phase === 'ready') {
      state.phase = 'playing'; sfx.start(); hud.showOverlay(null);
    } else if (state.phase === 'over' && performance.now() - overAt > 700) {
      resetWorld();
      Object.assign(state, createState(seed + state.nextId));
      state.phase = 'playing'; sfx.start(); hud.showOverlay(null);
    }
  };
  let lastPick = '';
  const laneAt = (e: PointerEvent): number | null => {
    const r = canvas.getBoundingClientRect();
    const ray = scene.createPickingRay((e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height), Matrix.Identity(), camera);
    if (ray.direction.y >= -1e-4) { lastPick = 'miss'; return null; }
    const t = -ray.origin.y / ray.direction.y;
    const pick = { pickedPoint: ray.origin.add(ray.direction.scale(t)) };
    lastPick = `${pick.pickedPoint.x.toFixed(1)},${pick.pickedPoint.z.toFixed(1)}`;
    const lane = Math.round(pick.pickedPoint.x / LANE_W + (LANES - 1) / 2);
    return lane >= 0 && lane < LANES ? lane : null;
  };
  const onDown = (e: PointerEvent) => {
    sfx.unlock();
    if (state.phase !== 'playing') { begin(); return; }
    const l = laneAt(e);
    if (l !== null) { sel = l; toggleCone(state, l); }
  };
  const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') { const l = laneAt(e); if (l !== null) sel = l; } };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat) return;
    const k = e.code;
    if (k === 'KeyM') { sfx.toggleMute(); return; }
    if (state.phase !== 'playing') { if (k === 'Space' || k === 'Enter') { e.preventDefault(); begin(); } return; }
    const digit = /^(Digit|Numpad)([1-5])$/.exec(k);
    if (digit) { sel = Number(digit[2]) - 1; toggleCone(state, sel); return; }
    if (k === 'ArrowLeft' || k === 'KeyA') sel = Math.max(0, sel - 1);
    else if (k === 'ArrowRight' || k === 'KeyD') sel = Math.min(LANES - 1, sel + 1);
    else if (k === 'Space' || k === 'ArrowDown' || k === 'KeyS' || k === 'ArrowUp' || k === 'KeyW' || k === 'Enter') { e.preventDefault(); toggleCone(state, sel); }
  };
  window.addEventListener('keydown', onKey);

  let best = getHighScore(SLUG);
  hud.showOverlay({
    title: '🚧 Detour Duty',
    lines: [
      'Sinkholes keep opening in the road. Cars never see them in time, but they DO see cones.',
      'Drop a cone in a lane to make traffic swerve around it. Keep cars out of the holes, and never hold up an ambulance. 3 strikes and you are fired.',
      'Tap a lane or press 1-5 (or ← → and Space) · cones vanish after a few seconds · M mutes',
      best ? `Best: ${best}` : '',
      'Space or tap to start',
    ].filter(Boolean),
  });

  // ---- main loop -----------------------------------------------------------------------
  let clock = 0;
  let shake = 0;
  let hintT = 0;
  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    clock += dt;
    step(state, dt);

    for (const ev of state.events.splice(0)) {
      if (ev.type === 'cone') { sfx.cone(ev.placed); if (ev.placed) play('wave', false); }
      else if (ev.type === 'pass') sfx.pass(ev.kind === 'ambulance');
      else if (ev.type === 'save') { sfx.save(); hud.setHint(`Nice detour! +${ev.points}`); hintT = 0.9; }
      else if (ev.type === 'crash') { sfx.crash(); spawnBurst(ev.x, ev.z, 24, 9); shake = 1; hud.setHint('Crash! Strike!'); hintT = 1.2; }
      else if (ev.type === 'delayed') { sfx.crash(); shake = 0.6; hud.setHint('Ambulance delayed! Strike!'); hintT = 1.4; }
      else if (ev.type === 'over') {
        overAt = performance.now(); sfx.over(); sfx.siren(false);
        const prevBest = best;
        best = submitHighScore(SLUG, state.score);
        hud.showOverlay({
          title: '🚨 Shift over!',
          lines: [`Score ${state.score}${state.score > prevBest ? ' (new best!)' : ` · Best ${best}`}`,
            `${state.passed} cars through · ${state.saves} detours`, 'Space or tap to try again'],
        });
      }
    }
    if (hintT > 0) { hintT -= dt; if (hintT <= 0) hud.setHint(null); }

    // cars
    const live = new Set<number>();
    let ambulance = false;
    for (const c of state.cars) {
      live.add(c.id);
      let v = carViews.get(c.id);
      if (!v) {
        v = fit(carModels[c.kind], `car${c.id}`, CAR_FILES[c.kind].len);
        v.getChildMeshes().forEach((m) => { m.isPickable = false; });
        carViews.set(c.id, v);
      }
      const steer = laneX(c.lane) - c.x;
      v.position.set(c.x, 0.05, c.z);
      v.rotation.y = CAR_YAW + steer * 0.12;
      v.rotation.z = c.wreck > 0 ? 0.35 : 0;
      v.rotation.x = c.wreck > 0 ? -0.08 : 0;
      if (c.kind === 'ambulance' && c.wreck <= 0) ambulance = true;
      if (c.wait > 1.4 && !honked.has(c.id) && c.wreck <= 0) { honked.add(c.id); sfx.horn(); }
    }
    for (const [id, v] of carViews) if (!live.has(id)) { v.dispose(); carViews.delete(id); honked.delete(id); }
    sfx.siren(ambulance && state.phase === 'playing');

    // cones
    const liveCones = new Set<number>();
    for (const c of state.cones) {
      liveCones.add(c.id);
      let v = coneViews.get(c.id);
      if (!v) {
        const node = fit(coneC, `cone${c.id}`, 3.0);
        node.getChildMeshes().forEach((m) => { m.isPickable = false; });
        const ring = MeshBuilder.CreateTorus('ring', { diameter: 3.0, thickness: 0.14, tessellation: 24 }, scene);
        ring.material = ringMat; ring.isPickable = false;
        v = { node, ring };
        coneViews.set(c.id, v);
      }
      v.node.position.set(laneX(c.lane), 0.05, CONE_Z);
      v.ring.position.set(laneX(c.lane), 0.1, CONE_Z);
      const k = Math.max(0.15, c.life / CONE_LIFE);
      v.ring.scaling.set(k, 1, k);
    }
    for (const [id, v] of coneViews) if (!liveCones.has(id)) { v.node.dispose(); v.ring.dispose(); coneViews.delete(id); }
    pads.forEach((p, l) => {
      const taken = state.cones.some((c) => c.lane === l);
      (p.material as StandardMaterial).alpha = taken ? 0.05 : l === sel && state.phase === 'playing' ? 0.55 : 0.18;
    });

    // hazards
    const liveHaz = new Set<number>();
    for (const h of state.hazards) {
      liveHaz.add(h.id);
      let v = hazardViews.get(h.id);
      if (!v) {
        const mk = (n: string, mat: StandardMaterial, y: number) => {
          const m = MeshBuilder.CreateDisc(n, { radius: 1, tessellation: 28 }, scene);
          m.rotation.x = Math.PI / 2; m.material = mat; m.isPickable = false; m.position.set(laneX(h.lane), y, h.z);
          return m;
        };
        v = { warn: mk('warn', warnMat, 0.03), rim: mk('rim', rimMat, 0.04), hole: mk('hole', holeMat, 0.06) };
        hazardViews.set(h.id, v);
      }
      const active = hazardActive(h);
      const pulse = 0.9 + 0.1 * Math.sin(clock * 16);
      v.warn.scaling.set(1.9 * pulse, 1, HAZARD_HALF + 0.6);
      v.rim.scaling.set(1.65, 1, HAZARD_HALF * 0.95 + 0.2);
      v.hole.scaling.set(1.35, 1, HAZARD_HALF * 0.8);
      v.warn.setEnabled(!active || Math.sin(clock * 6) > 0);
      v.rim.setEnabled(active);
      v.hole.setEnabled(active);
      if (!active) v.warn.visibility = Math.sin(clock * 14) > 0 ? 1 : 0.35;
    }
    for (const [id, v] of hazardViews) if (!liveHaz.has(id)) { v.hole.dispose(); v.warn.dispose(); v.rim.dispose(); hazardViews.delete(id); }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]!;
      b.life -= dt; b.vy -= 18 * dt;
      b.mesh.position.x += b.vx * dt; b.mesh.position.z += b.vz * dt; b.mesh.position.y = Math.max(0.1, b.mesh.position.y + b.vy * dt);
      b.mesh.scaling.setAll(Math.max(0.05, b.life));
      if (b.life <= 0) { b.mesh.dispose(); bursts.splice(i, 1); }
    }
    shake = Math.max(0, shake - dt * 2);
    camera.position.x = (Math.random() - 0.5) * shake * 1.2;

    const strikes = '●'.repeat(state.strikes) + '○'.repeat(Math.max(0, MAX_STRIKES - state.strikes));
    hud.setStats({ Score: state.score, Streak: `${state.streak} (x${multiplier(state.streak)})`, Strikes: strikes, Cones: `${MAX_CONES - state.cones.length}/${MAX_CONES}` });
    scene.render();
  });

  return {
    dispose() {
      engine.stopRenderLoop();
      window.removeEventListener('keydown', onKey);
      scene.dispose();
      hud.dispose();
      credits.remove();
    },
    getState() {
      return {
        phase: state.phase, score: state.score, strikes: state.strikes, streak: state.streak, passed: state.passed, time: state.time,
        cars: state.cars.map((c) => ({ id: c.id, lane: c.lane, z: c.z, kind: c.kind, wreck: c.wreck })),
        cones: state.cones.map((c) => c.lane), hazards: state.hazards.map((h) => ({ lane: h.lane, active: hazardActive(h) })),
        fps: Math.round(engine.getFps()), lastPick, sel, exitZ: EXIT_Z, spawnZ: SPAWN_Z,
      };
    },
    command(name) {
      if (name === 'start') begin();
      else if (name.startsWith('cone:')) toggleCone(state, Number(name.slice(5)));
      else if (name.startsWith('hole:')) state.hazards.push({ id: state.nextId++, lane: Number(name.slice(5)), z: 24, age: 0, life: 12 });
      else if (name === 'strikes') { state.strikes = MAX_STRIKES - 1; }
      else if (name === 'crash') { state.strikes = MAX_STRIKES; state.phase = 'over'; state.events.push({ type: 'over' }); }
    },
  };
};
