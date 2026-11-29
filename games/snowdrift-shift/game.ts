import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { createScene, emissiveMaterial, litMaterial } from '@shared/engine';
import { createInput } from '@shared/input';
import { getHighScore, submitHighScore } from '@shared/storage';
import type { GameContext, GameFactory, GameInstance } from '@shared/types';
import { createSfx } from './audio';
import {
  HX, HZ, LIMIT, BLADE_FWD, createState, driveToward, radiusOf, snowOnRoad, step, type Drive, type State,
} from './logic';

const SLUG = 'snowdrift-shift';
const FLAKES = 90;
const BURST_POOL = 70;

interface Burst { mesh: Mesh; vx: number; vy: number; vz: number; life: number }

export const createGame: GameFactory = ({ engine, canvas, hud }: GameContext): GameInstance => {
  const scene = createScene(engine, '#101a33');
  scene.fogMode = 3; // linear
  scene.fogColor = new Color3(0.07, 0.1, 0.2);
  scene.fogStart = 50;
  scene.fogEnd = 140;
  const sfx = createSfx();

  const seedParam = Number(new URLSearchParams(location.search).get('seed'));
  const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() & 0xffff) + 1;
  const state: State = createState(seed);

  // ---- lights & camera ---------------------------------------------------------------
  const hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0), scene);
  hemi.intensity = 0.85;
  hemi.diffuse = new Color3(0.75, 0.82, 1);
  hemi.groundColor = new Color3(0.3, 0.34, 0.5);
  const sun = new DirectionalLight('moon', new Vector3(-0.4, -1, 0.5), scene);
  sun.intensity = 0.55;
  sun.diffuse = new Color3(0.8, 0.85, 1);

  const camera = new ArcRotateCamera('cam', -Math.PI / 2, 0.85, 22, Vector3.Zero(), scene);
  camera.fov = 0.8;
  let portrait = false;
  const fit = () => {
    const aspect = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
    portrait = aspect < 1.1;
    camera.alpha = portrait ? 0 : -Math.PI / 2;
    camera.beta = portrait ? 0.55 : 0.85;
    const needW = portrait ? 2 * HZ + 5 : 2 * HX + 4;
    camera.radius = Math.max(17, needW / 2 / (Math.tan(camera.fov / 2) * aspect));
  };
  fit();
  engine.onResizeObservable.add(fit);

  // ---- world -------------------------------------------------------------------------
  const matSnow = litMaterial(scene, 'snow', '#dbe6f7', 0.3);
  const matRoad = litMaterial(scene, 'road', '#3b4256', 0);
  const verge = MeshBuilder.CreateGround('verge', { width: 120, height: 90 }, scene);
  verge.material = matSnow;
  verge.position.y = -0.02;
  const road = MeshBuilder.CreateBox('road', { width: HX * 2, height: 0.1, depth: HZ * 2 }, scene);
  road.material = matRoad;
  road.position.y = -0.05;
  const ground = MeshBuilder.CreateGround('pick', { width: 120, height: 90 }, scene);
  ground.visibility = 0;
  ground.isPickable = true;
  const matDash = emissiveMaterial(scene, 'dash', '#d9b650');
  for (let i = -5; i <= 5; i++) {
    const d = MeshBuilder.CreateBox('dash', { width: 1.6, height: 0.02, depth: 0.18 }, scene);
    d.material = matDash;
    d.position.set(i * 2.3, 0.01, 0);
    d.isPickable = false;
  }

  // scenery: cottages with lit windows and pines along both long edges
  const matWall = litMaterial(scene, 'wall', '#8a5a44');
  const matRoof = litMaterial(scene, 'roof', '#e9eef9');
  const matWin = emissiveMaterial(scene, 'win', '#ffcc66');
  const matPine = litMaterial(scene, 'pine', '#1f5d4a');
  const matTrunk = litMaterial(scene, 'trunk', '#4a3426');
  const place = (x: number, z: number, scale: number, kind: 'house' | 'pine') => {
    if (kind === 'house') {
      const b = MeshBuilder.CreateBox('h', { width: 3 * scale, height: 2 * scale, depth: 2.4 * scale }, scene);
      b.material = matWall; b.position.set(x, scale, z);
      const r = MeshBuilder.CreateCylinder('r', { diameter: 3.6 * scale, height: 1.4 * scale, tessellation: 4 }, scene);
      r.material = matRoof; r.rotation.y = Math.PI / 4; r.scaling.z = 0.8; r.position.set(x, 2.5 * scale, z);
      const w = MeshBuilder.CreateBox('w', { width: 0.6 * scale, height: 0.6 * scale, depth: 0.1 }, scene);
      w.material = matWin; w.position.set(x - 0.7 * scale, 1.1 * scale, z + (z < 0 ? 1.25 : -1.25) * scale);
      for (const m of [b, r, w]) m.isPickable = false;
    } else {
      const t = MeshBuilder.CreateCylinder('t', { diameter: 0.4, height: 1, tessellation: 6 }, scene);
      t.material = matTrunk; t.position.set(x, 0.5, z);
      for (let k = 0; k < 3; k++) {
        const c = MeshBuilder.CreateCylinder('c', { diameterTop: 0, diameterBottom: (2.6 - k * 0.6) * scale, height: 1.6 * scale, tessellation: 7 }, scene);
        c.material = matPine; c.position.set(x, (1.4 + k * 1.0) * scale, z);
        c.isPickable = false;
      }
      t.isPickable = false;
    }
  };
  for (let i = 0; i < 6; i++) {
    const x = -HX + 2 + i * 5.2;
    for (const side of [-1, 1]) {
      place(x + (side > 0 ? 1.4 : 0), side * (HZ + 4.2 + (i % 2) * 1.2), 1 + (i % 3) * 0.1, i % 3 === 1 ? 'pine' : 'house');
      place(x + 2.5, side * (HZ + 8), 1.2, 'pine');
    }
  }
  for (const side of [-1, 1]) for (let k = -3; k <= 3; k++) place(side * (HX + 4 + (k % 2)), k * 3.2, 1.1, 'pine');

  // ---- plough ------------------------------------------------------------------------
  const plow = new TransformNode('plow', scene);
  const matBody = litMaterial(scene, 'pbody', '#ff8a1f', 0.4);
  const matCab = litMaterial(scene, 'pcab', '#ffd166', 0.4);
  const matDark = litMaterial(scene, 'pdark', '#1b1d26', 0.1);
  const matBlade = litMaterial(scene, 'pblade', '#c7d2e6', 0.6);
  const mk = (m: Mesh, mat: typeof matBody, x: number, y: number, z: number) => {
    m.material = mat; m.parent = plow; m.position.set(x, y, z); m.isPickable = false; return m;
  };
  mk(MeshBuilder.CreateBox('body', { width: 1.6, height: 0.7, depth: 2.3 }, scene), matBody, 0, 0.7, 0);
  mk(MeshBuilder.CreateBox('cab', { width: 1.3, height: 0.7, depth: 1.0 }, scene), matCab, 0, 1.35, -0.3);
  for (const [x, z] of [[-0.9, -0.8], [0.9, -0.8], [-0.9, 0.8], [0.9, 0.8]] as const) {
    const w = MeshBuilder.CreateCylinder('wheel', { diameter: 0.8, height: 0.35, tessellation: 12 }, scene);
    w.rotation.z = Math.PI / 2;
    mk(w, matDark, x, 0.4, z);
  }
  const blade = MeshBuilder.CreateBox('blade', { width: 3.2, height: 0.95, depth: 0.28 }, scene);
  mk(blade, matBlade, 0, 0.6, BLADE_FWD + 0.1);
  blade.rotation.x = -0.25;
  const beacon = MeshBuilder.CreateSphere('beacon', { diameter: 0.35 }, scene);
  const matBeacon = emissiveMaterial(scene, 'beacon', '#ffb300');
  mk(beacon, matBeacon, 0, 1.9, -0.3);
  const matHead = emissiveMaterial(scene, 'head', '#fff3b0');
  for (const x of [-0.5, 0.5]) mk(MeshBuilder.CreateSphere('hl', { diameter: 0.28 }, scene), matHead, x, 0.8, 1.15);

  // ---- snow piles --------------------------------------------------------------------
  const pileMeshes = new Map<number, { mesh: Mesh; age: number }>();
  const matPile = litMaterial(scene, 'pile', '#ffffff', 0.5);
  const matPileBig = litMaterial(scene, 'pilebig', '#cfe6ff', 0.6);

  // ---- falling snow & bursts ---------------------------------------------------------
  const matFlake = emissiveMaterial(scene, 'flake', '#ffffff');
  const flakeSrc = MeshBuilder.CreateSphere('flake', { diameter: 0.14, segments: 4 }, scene);
  flakeSrc.material = matFlake;
  flakeSrc.isPickable = false;
  const flakes = Array.from({ length: FLAKES }, (_, i) => {
    const m = flakeSrc.createInstance('f' + i);
    const f = { m, x: 0, y: 0, z: 0, v: 0, sway: 0 };
    f.x = (state.rng.next() * 2 - 1) * 24; f.z = (state.rng.next() * 2 - 1) * 16; f.y = state.rng.next() * 14;
    f.v = 1.5 + state.rng.next() * 2; f.sway = state.rng.next() * 6;
    return f;
  });
  const burstSrc = MeshBuilder.CreateSphere('burst', { diameter: 0.3, segments: 4 }, scene);
  burstSrc.material = matFlake;
  burstSrc.setEnabled(false);
  const bursts: Burst[] = [];
  const spawnBurst = (x: number, z: number, n: number, speed: number) => {
    for (let i = 0; i < n && bursts.length < BURST_POOL; i++) {
      const mesh = burstSrc.clone('b');
      mesh.setEnabled(true);
      mesh.position.set(x, 0.5, z);
      const a = Math.random() * Math.PI * 2;
      bursts.push({ mesh, vx: Math.cos(a) * speed * Math.random(), vy: 2 + Math.random() * 4, vz: Math.sin(a) * speed * Math.random(), life: 0.8 });
    }
  };

  // ---- input -------------------------------------------------------------------------
  let touchTarget: { x: number; z: number } | null = null;
  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const pick = scene.pick((e.clientX - r.left) * (canvas.width / r.width), (e.clientY - r.top) * (canvas.height / r.height), (m) => m === ground);
    if (pick?.hit && pick.pickedPoint) touchTarget = { x: pick.pickedPoint.x, z: pick.pickedPoint.z };
  };
  const onDown = (e: PointerEvent) => { if (e.pointerType !== 'mouse') aim(e); };
  const onMove = (e: PointerEvent) => { if (touchTarget && e.pointerType !== 'mouse') aim(e); };
  const onUp = () => { touchTarget = null; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  let overAt = 0;
  const begin = () => {
    sfx.unlock();
    if (state.phase === 'ready') {
      state.phase = 'playing';
      sfx.start();
      hud.showOverlay(null);
    } else if (state.phase === 'over' && performance.now() - overAt > 700) {
      Object.assign(state, createState(seed + state.nextId));
      for (const p of pileMeshes.values()) p.mesh.dispose();
      pileMeshes.clear();
      state.phase = 'playing';
      sfx.start();
      hud.showOverlay(null);
    }
  };
  const input = createInput(canvas, (cmd) => {
    if (cmd === 'action') begin();
    else if (cmd === 'pause') sfx.unlock();
  });
  const onKey = (e: KeyboardEvent) => { if (e.code === 'KeyM') sfx.toggleMute(); };
  window.addEventListener('keydown', onKey);

  let best = getHighScore(SLUG);
  const showStart = () => hud.showOverlay({
    title: '❄️ Snowdrift Shift',
    lines: [
      'Snow keeps falling on the road. Plough it off the edges before the town is snowed in!',
      'Drifts that touch MERGE: bigger drifts score far more, but are heavy and slow you down.',
      'Arrows / WASD: steer and drive · Touch: hold a finger where you want to go · M mutes',
      best ? `Best: ${best}` : 'Space or tap to start',
      best ? 'Space or tap to start' : '',
    ].filter(Boolean),
  });
  showStart();

  // ---- main loop ---------------------------------------------------------------------
  let shake = 0;
  let clock = 0;
  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    clock += dt;
    let drive: Drive = { throttle: 0, steer: 0 };
    if (touchTarget) drive = driveToward(state, touchTarget.x, touchTarget.z);
    const kThrottle = (input.isDown('up') ? 1 : 0) - (input.isDown('down') ? 1 : 0);
    const kSteer = (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);
    if (kThrottle || kSteer) drive = { throttle: kThrottle, steer: kSteer };
    step(state, dt, drive);

    for (const ev of state.events.splice(0)) {
      if (ev.type === 'clear') { spawnBurst(ev.x, ev.z, Math.min(16, 4 + ev.mass * 2), 4 + ev.mass * 0.4); sfx.clear(ev.mass); shake = Math.max(shake, Math.min(0.5, ev.mass * 0.05)); hud.setHint(`+${ev.points}`); setTimeout(() => hud.setHint(null), 700); }
      else if (ev.type === 'merge') { if (ev.mass >= 3) { sfx.merge(ev.mass); spawnBurst(ev.x, ev.z, 3, 2); } }
      else if (ev.type === 'gust') sfx.gust();
      else if (ev.type === 'over') {
        overAt = performance.now();
        sfx.over();
        best = submitHighScore(SLUG, state.score);
        hud.showOverlay({
          title: '🏔️ Snowed in!',
          lines: [`Score ${state.score}${state.score >= best ? ' (new best!)' : ` · Best ${best}`}`, `Cleared ${state.cleared} snow · biggest drift ${state.biggest}`, 'Space or tap to try again'],
        });
      }
    }

    // plough
    plow.position.set(state.px, 0, state.pz);
    plow.rotation.y = state.heading;
    beacon.scaling.setAll(0.7 + 0.5 * Math.abs(Math.sin(clock * 5)));
    sfx.engine(Math.min(1, Math.abs(state.speed) / 7.5), Math.min(1, state.pushed / 10), state.phase === 'playing');

    // piles
    const live = new Set<number>();
    for (const p of state.piles) {
      live.add(p.id);
      let e = pileMeshes.get(p.id);
      if (!e) {
        const mesh = MeshBuilder.CreateSphere('pile', { diameter: 2, segments: 8 }, scene);
        mesh.isPickable = false;
        e = { mesh, age: 0 };
        pileMeshes.set(p.id, e);
      }
      e.age += dt;
      const r = radiusOf(p.mass) * Math.min(1, 0.3 + e.age * 3);
      e.mesh.material = p.mass >= 6 ? matPileBig : matPile;
      e.mesh.scaling.set(r, r * 0.7, r);
      e.mesh.position.set(p.x, r * 0.35, p.z);
    }
    for (const [id, e] of pileMeshes) if (!live.has(id)) { e.mesh.dispose(); pileMeshes.delete(id); }

    // falling snow
    for (const f of flakes) {
      f.y -= f.v * dt;
      f.x += Math.sin(clock + f.sway) * 0.4 * dt;
      if (f.y < 0) { f.y = 14; f.x = (Math.random() * 2 - 1) * 24; f.z = (Math.random() * 2 - 1) * 16; }
      f.m.position.set(f.x, f.y, f.z);
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]!;
      b.life -= dt; b.vy -= 14 * dt;
      b.mesh.position.x += b.vx * dt; b.mesh.position.z += b.vz * dt; b.mesh.position.y = Math.max(0.1, b.mesh.position.y + b.vy * dt);
      b.mesh.scaling.setAll(Math.max(0.05, b.life));
      if (b.life <= 0) { b.mesh.dispose(); bursts.splice(i, 1); }
    }

    // camera shake
    shake = Math.max(0, shake - dt * 1.5);
    camera.target.set((Math.random() - 0.5) * shake, 0, (Math.random() - 0.5) * shake);

    const pct = Math.round((snowOnRoad(state) / LIMIT) * 100);
    hud.setStats({ Score: state.score, Best: Math.max(best, state.score), Snow: `${pct}%${pct >= 75 ? ' ⚠️' : ''}` });
    scene.render();
  });

  return {
    dispose() {
      engine.stopRenderLoop();
      input.dispose();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      scene.dispose();
      hud.dispose();
    },
    getState() {
      return {
        phase: state.phase, score: state.score, time: state.time, cleared: state.cleared, biggest: state.biggest,
        px: state.px, pz: state.pz, heading: state.heading, speed: state.speed,
        snow: snowOnRoad(state), piles: state.piles.map((p) => ({ ...p })),
      };
    },
    command(name) {
      if (name === 'start') begin();
      else if (name === 'spawn-pile') state.piles.push({ id: state.nextId++, x: state.px, z: state.pz + 3, mass: 2 });
      else if (name === 'flood') for (let i = 0; i < 70; i++) state.piles.push({ id: state.nextId++, x: (i % 14) * 1.7 - 11, z: Math.floor(i / 14) * 3 - 6, mass: 1 });
    },
  };
};
