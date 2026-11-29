import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { createOrthoCamera2D, createScene, emissiveMaterial } from '@shared/engine';
import { createInput } from '@shared/input';
import { submitHighScore, loadNumber } from '@shared/storage';
import type { GameContext, GameFactory, GameInstance } from '@shared/types';
import { createSfx } from './audio';
import { H, HALF_H, HALF_W, POND_R, PULL_RADIUS, PUSH_RADIUS, W, createState, start, step, type State } from './logic';

const SLUG = 'pulse-pup';
const POOL = 80;

interface Particle { mesh: Mesh; vx: number; vy: number; life: number; max: number }
interface PuffView { root: Mesh; body: Mesh; gold: boolean }

const alphaMat = (scene: import('@babylonjs/core/scene').Scene, name: string, hex: string, alpha: number): StandardMaterial => {
  const m = emissiveMaterial(scene, name, hex);
  m.alpha = alpha;
  return m;
};

export const createGame: GameFactory = ({ engine, canvas, hud }: GameContext): GameInstance => {
  const scene = createScene(engine, '#173a22');
  new HemisphericLight('light', new Vector3(0, 0, -1), scene);
  const camera = createOrthoCamera2D(scene, H + 3);
  const fitCamera = () => {
    const aspect = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
    const viewH = Math.max(H + 3, (W + 1.2) / aspect);
    camera.orthoTop = viewH / 2;
    camera.orthoBottom = -viewH / 2;
    camera.orthoLeft = (-viewH / 2) * aspect;
    camera.orthoRight = (viewH / 2) * aspect;
  };

  const seed0 = Number(new URLSearchParams(location.search).get('seed')) || (Math.random() * 1e6) | 0;
  let seedCounter = seed0;
  const sfx = createSfx();

  // ---- meadow
  const grass = MeshBuilder.CreatePlane('grass', { width: W, height: H }, scene);
  grass.material = emissiveMaterial(scene, 'grass', '#2f7a3c');
  grass.position.z = 0.5;
  for (let i = 0; i < 14; i++) {
    const stripe = MeshBuilder.CreatePlane(`stripe${i}`, { width: W / 14, height: H }, scene);
    stripe.material = emissiveMaterial(scene, `st${i}`, i % 2 ? '#2a7036' : '#337f41');
    stripe.position.set(-W / 2 + (i + 0.5) * (W / 14), 0, 0.45);
  }
  const fenceMat = emissiveMaterial(scene, 'fence', '#c8955a');
  for (const [w, h, x, y] of [[W + 0.6, 0.3, 0, HALF_H + 0.15], [W + 0.6, 0.3, 0, -HALF_H - 0.15], [0.3, H, -HALF_W - 0.15, 0], [0.3, H, HALF_W + 0.15, 0]] as const) {
    const f = MeshBuilder.CreatePlane('fence', { width: w, height: h }, scene);
    f.material = fenceMat;
    f.position.set(x, y, 0.4);
  }

  // ---- pen
  const penOuter = MeshBuilder.CreateDisc('penOuter', { radius: 1, tessellation: 48 }, scene);
  penOuter.material = emissiveMaterial(scene, 'penOuter', '#ffd96a');
  penOuter.position.z = 0.3;
  const penInner = MeshBuilder.CreateDisc('penInner', { radius: 1, tessellation: 48 }, scene);
  penInner.material = emissiveMaterial(scene, 'penInner', '#a8672a');
  penInner.position.z = 0.28;

  // ---- ponds (pool, rebuilt per level count)
  const pondMat = emissiveMaterial(scene, 'pond', '#2c8fd6');
  const pondRim = emissiveMaterial(scene, 'pondRim', '#9fdcff');
  const pondViews: { rim: Mesh; pool: Mesh }[] = [];
  const syncPonds = (n: number) => {
    while (pondViews.length < n) {
      const rim = MeshBuilder.CreateDisc('pr', { radius: POND_R + 0.12, tessellation: 32 }, scene);
      rim.material = pondRim;
      rim.position.z = 0.26;
      const pool = MeshBuilder.CreateDisc('pp', { radius: POND_R, tessellation: 32 }, scene);
      pool.material = pondMat;
      pool.position.z = 0.25;
      pondViews.push({ rim, pool });
    }
    pondViews.forEach((v, i) => { v.rim.isVisible = v.pool.isVisible = i < n; });
  };

  // ---- pup
  const pupRoot = MeshBuilder.CreateDisc('pup', { radius: 0.01 }, scene);
  pupRoot.position.z = 0.1;
  const pupMat = emissiveMaterial(scene, 'pupMat', '#ff9a3c');
  const part = (name: string, r: number, x: number, y: number, mat: StandardMaterial, z = 0, sx = 1, sy = 1) => {
    const m = MeshBuilder.CreateDisc(name, { radius: r, tessellation: 20 }, scene);
    m.material = mat;
    m.parent = pupRoot;
    m.position.set(x, y, z);
    m.scaling.set(sx, sy, 1);
    return m;
  };
  const earMat = emissiveMaterial(scene, 'ear', '#8a4a16');
  part('earL', 0.18, -0.3, 0.32, earMat, 0.02, 0.8, 1.3);
  part('earR', 0.18, 0.3, 0.32, earMat, 0.02, 0.8, 1.3);
  part('pupBody', 0.42, 0, 0, pupMat, 0);
  part('snout', 0.2, 0, -0.2, emissiveMaterial(scene, 'snout', '#ffd9a8'), -0.01, 1.1, 0.8);
  const dark = emissiveMaterial(scene, 'dark', '#1a1020');
  part('eyeL', 0.06, -0.15, 0.1, dark, -0.02);
  part('eyeR', 0.06, 0.15, 0.1, dark, -0.02);
  part('nose', 0.07, 0, -0.18, dark, -0.02);
  const pulseMatPull = alphaMat(scene, 'ringPull', '#6df0ff', 0.55);
  const pulseMatPush = alphaMat(scene, 'ringPush', '#ffb86d', 0.55);
  const pulseRing = MeshBuilder.CreateTorus('pulseRing', { diameter: 2, thickness: 0.08, tessellation: 48 }, scene);
  pulseRing.rotation.x = Math.PI / 2;
  pulseRing.position.z = 0.12;
  pulseRing.isVisible = false;

  // ---- puffs
  const puffMat = emissiveMaterial(scene, 'puff', '#f2f6ff');
  const goldMat = emissiveMaterial(scene, 'puffGold', '#ffe27a');
  const puffViews: PuffView[] = [];
  const makePuff = (gold: boolean): PuffView => {
    const root = MeshBuilder.CreateDisc('puffRoot', { radius: 0.01 }, scene);
    root.position.z = 0.15;
    const body = MeshBuilder.CreateDisc('puffBody', { radius: 0.5, tessellation: 20 }, scene);
    body.material = gold ? goldMat : puffMat;
    body.parent = root;
    for (const [x, y, r] of [[-0.3, 0.2, 0.28], [0.3, 0.2, 0.28], [0, 0.38, 0.3], [-0.25, -0.22, 0.25], [0.25, -0.22, 0.25]] as const) {
      const b = MeshBuilder.CreateDisc('puffBump', { radius: r, tessellation: 14 }, scene);
      b.material = gold ? goldMat : puffMat;
      b.parent = root;
      b.position.set(x, y, 0.01);
    }
    for (const ex of [-0.14, 0.14]) {
      const e = MeshBuilder.CreateDisc('puffEye', { radius: 0.06, tessellation: 10 }, scene);
      e.material = dark;
      e.parent = root;
      e.position.set(ex, 0.02, -0.02);
    }
    return { root, body, gold };
  };

  // ---- particles
  const partMat = emissiveMaterial(scene, 'part', '#ffffff');
  const parts: Particle[] = Array.from({ length: POOL }, (_, i) => {
    const mesh = MeshBuilder.CreateDisc(`p${i}`, { radius: 0.1, tessellation: 8 }, scene);
    mesh.material = partMat;
    mesh.position.z = 0.05;
    mesh.isVisible = false;
    return { mesh, vx: 0, vy: 0, life: 0, max: 1 };
  });
  const burst = (x: number, y: number, n: number, speed: number, hex?: string) => {
    let made = 0;
    for (const p of parts) {
      if (made >= n) break;
      if (p.life > 0) continue;
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v;
      p.life = p.max = 0.5 + Math.random() * 0.4;
      p.mesh.position.x = x;
      p.mesh.position.y = y;
      p.mesh.isVisible = true;
      void hex;
      made++;
    }
  };

  // ---- state
  let state: State = createState(seedCounter);
  let best = loadNumber(`best:${SLUG}`, 0);
  let overAt = 0;
  let shake = 0;
  let levelBanner = 0;
  let lastMode: State['mode'] = 'none';
  let clock = 0;
  let joyX = 0, joyY = 0;
  let touchPull = false, touchPush = false;

  const showStart = () =>
    hud.showOverlay({
      title: 'PULSE PUP',
      lines: [
        'Herd every fluffy puff into the glowing pen before time runs out!',
        'Hold PULL to draw puffs toward you, hold PUSH to shoo them away. Ponds splash puffs back and cost time.',
        'Arrows/WASD move · Space/Z pull · X/Shift push · M mute',
        'Touch: drag to steer, hold the PULL / PUSH buttons. Space or tap to start.',
      ],
    });
  showStart();

  const begin = () => {
    sfx.unlock();
    if (state.phase === 'ready') {
      start(state);
      sfx.start();
      hud.showOverlay(null);
    } else if (state.phase === 'over' && performance.now() - overAt > 700) {
      state = createState(++seedCounter);
      start(state);
      sfx.start();
      hud.showOverlay(null);
    }
  };

  const input = createInput(canvas, (cmd) => {
    if (cmd === 'action' && state.phase !== 'playing') begin();
  });
  const keys = new Set<string>();
  const onKeyDown = (e: KeyboardEvent) => {
    keys.add(e.code);
    if (e.code === 'KeyM') sfx.toggleMute();
    if (['Space', 'KeyZ', 'KeyX', 'ShiftLeft', 'ShiftRight'].includes(e.code)) sfx.unlock();
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
  const onBlur = () => keys.clear();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  // touch: drag = virtual joystick
  let dragId: number | null = null, dsx = 0, dsy = 0;
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || dragId !== null) return;
    dragId = e.pointerId; dsx = e.clientX; dsy = e.clientY; joyX = joyY = 0;
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== dragId) return;
    const dx = e.clientX - dsx, dy = e.clientY - dsy;
    // re-anchor so the stick follows long drags
    const len = Math.hypot(dx, dy);
    if (len > 70) { dsx = e.clientX - (dx / len) * 70; dsy = e.clientY - (dy / len) * 70; }
    joyX = Math.max(-1, Math.min(1, dx / 40));
    joyY = Math.max(-1, Math.min(1, -dy / 40));
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId === dragId) { dragId = null; joyX = joyY = 0; }
  };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  const pad = document.createElement('div');
  pad.className = 'pup-pad';
  const style = document.createElement('style');
  style.textContent = `.pup-pad{position:fixed;left:0;right:0;bottom:max(14px,env(safe-area-inset-bottom));display:none;justify-content:space-between;padding:0 16px;pointer-events:none;z-index:5}
@media (pointer: coarse){.pup-pad{display:flex}}
.pup-pad button{pointer-events:auto;width:92px;height:92px;border-radius:50%;border:2px solid #fff9;color:#fff;font:700 15px system-ui,sans-serif;text-shadow:0 0 6px #000;touch-action:none;opacity:.85;user-select:none}
.pup-pad .pull{background:#1a8aa8}.pup-pad .push{background:#c9701f}.pup-pad button.on{filter:brightness(1.5)}`;
  const mkBtn = (label: string, cls: string, set: (v: boolean) => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = cls;
    b.setAttribute('aria-label', label);
    const down = (e: Event) => { e.preventDefault(); e.stopPropagation(); set(true); b.classList.add('on'); sfx.unlock(); if (state.phase !== 'playing') begin(); };
    const up = () => { set(false); b.classList.remove('on'); };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('pointercancel', up);
    return b;
  };
  pad.append(mkBtn('🌀 PULL', 'pull', (v) => (touchPull = v)), mkBtn('💨 PUSH', 'push', (v) => (touchPush = v)));
  document.getElementById('app')?.append(style, pad);

  const drain = () => {
    for (const e of state.events) {
      if (e.type === 'deliver') {
        sfx.deliver(e.combo, e.gold);
        burst(e.x, e.y, e.gold ? 18 : 10, 5);
        shake = Math.max(shake, 0.1);
      } else if (e.type === 'splash') {
        sfx.splash();
        burst(e.x, e.y, 14, 4);
        shake = 0.3;
      } else if (e.type === 'clear') {
        sfx.clear();
        levelBanner = 1.6;
        burst(state.pup.x, state.pup.y, 24, 7);
      } else if (e.type === 'over') {
        sfx.over();
        overAt = performance.now();
        best = submitHighScore(SLUG, state.score);
        hud.showOverlay({
          title: "TIME'S UP!",
          lines: [`Score ${state.score}${state.score >= best ? ' · new best!' : ` · best ${best}`}`, `Reached level ${state.level} · best combo ×${state.bestCombo}`, 'Space or tap to herd again'],
        });
      }
    }
    state.events.length = 0;
  };

  const sync = (dt: number) => {
    clock += dt;
    camera.position.x = (Math.random() - 0.5) * shake;
    camera.position.y = (Math.random() - 0.5) * shake;
    shake = Math.max(0, shake - dt * 2);
    levelBanner = Math.max(0, levelBanner - dt);

    // pen (pulsing)
    const pr = state.pen.r * (1 + Math.sin(clock * 3) * 0.02);
    penOuter.position.x = penInner.position.x = state.pen.x;
    penOuter.position.y = penInner.position.y = state.pen.y;
    penOuter.scaling.set(pr, pr, 1);
    penInner.scaling.set(pr * 0.86, pr * 0.86, 1);

    syncPonds(state.ponds.length);
    state.ponds.forEach((q, i) => {
      const v = pondViews[i]!;
      v.rim.position.x = v.pool.position.x = q.x;
      v.rim.position.y = v.pool.position.y = q.y;
      const k = 1 + Math.sin(clock * 2 + i) * 0.03;
      v.pool.scaling.set(k, k, 1);
    });

    pupRoot.position.x = state.pup.x;
    pupRoot.position.y = state.pup.y;
    pupRoot.position.z = 0.1;
    pulseRing.isVisible = state.mode !== 'none';
    if (state.mode !== 'none') {
      const R = state.mode === 'pull' ? PULL_RADIUS : PUSH_RADIUS;
      const ph = (clock * 1.6) % 1;
      const k = state.mode === 'pull' ? 1 - ph : ph;
      const d = R * (0.25 + 0.75 * k);
      pulseRing.scaling.set(d, d, d);
      pulseRing.position.x = state.pup.x;
      pulseRing.position.y = state.pup.y;
      pulseRing.material = state.mode === 'pull' ? pulseMatPull : pulseMatPush;
    }

    // puffs: match views to state
    while (puffViews.length < state.puffs.length) puffViews.push(makePuff(state.puffs[puffViews.length]!.gold));
    // rebuild views if gold flags drift (deliveries remove arbitrary puffs)
    for (let i = 0; i < puffViews.length; i++) {
      const f = state.puffs[i];
      const v = puffViews[i]!;
      if (!f) { v.root.setEnabled(false); continue; }
      if (v.gold !== f.gold) {
        v.root.getChildMeshes().forEach((m) => m.dispose());
        v.root.dispose();
        puffViews[i] = makePuff(f.gold);
      }
      const view = puffViews[i]!;
      view.root.setEnabled(true);
      view.root.position.x = f.x;
      view.root.position.y = f.y;
      const sp = Math.hypot(f.vx, f.vy);
      const squash = 1 + Math.min(0.2, sp * 0.03) * Math.sin(clock * 18 + i);
      view.root.scaling.set(squash, 2 - squash, 1);
    }

    for (const p of parts) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.vx *= 0.95; p.vy *= 0.95;
      const k = Math.max(0, p.life / p.max);
      p.mesh.scaling.setAll(k);
      if (p.life <= 0) p.mesh.isVisible = false;
    }
  };

  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    fitCamera();
    const kx = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    const ky = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
    const pull = keys.has('Space') || keys.has('KeyZ') || touchPull;
    const push = keys.has('KeyX') || keys.has('ShiftLeft') || keys.has('ShiftRight') || touchPush;
    step(state, dt, { x: kx || joyX, y: ky || joyY, pull, push });
    if (state.mode !== lastMode) {
      sfx.pulse(state.mode === 'none' ? 'pull' : state.mode, state.mode !== 'none');
      lastMode = state.mode;
    }
    drain();
    sync(dt);
    const bars = Math.round(state.energy * 6);
    hud.setStats({
      Score: state.score,
      Time: Math.ceil(state.timeLeft),
      [`Lv ${state.level}`]: `${state.delivered}/${state.totalPuffs}`,
      Pulse: '▮'.repeat(bars) + '▯'.repeat(6 - bars),
    });
    scene.render();
  });

  void Color3;
  return {
    dispose() {
      engine.stopRenderLoop();
      input.dispose();
      sfx.pulse('pull', false);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      pad.remove();
      style.remove();
      scene.dispose();
      hud.dispose();
    },
    getState: () => ({
      phase: state.phase, score: state.score, level: state.level, timeLeft: state.timeLeft, energy: state.energy,
      delivered: state.delivered, puffs: state.puffs.length, ponds: state.ponds.length, combo: state.combo,
      pup: { ...state.pup }, pen: { ...state.pen }, mode: state.mode, banner: levelBanner,
    }),
    command(name) {
      if (name === 'start') begin();
      // test hooks
      if (name === 'win-level') { state.puffs.forEach((f) => { f.x = state.pen.x; f.y = state.pen.y; }); }
      if (name === 'timeout') state.timeLeft = 0.01;
    },
  };
};
