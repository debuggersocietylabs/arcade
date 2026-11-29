import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { createOrthoCamera2D, createScene, emissiveMaterial } from '@shared/engine';
import { createInput } from '@shared/input';
import { Rng } from '@shared/rng';
import { getHighScore, submitHighScore } from '@shared/storage';
import type { GameContext, GameFactory, GameInstance } from '@shared/types';
import { createSfx } from './audio';
import {
  BANDS, BAND_W, addBeam, BEAM_W, FLASH_TIME, HALF_W, MAX_CRUMBS, createState, isCamouflaged, start, step, tolerance, matchDiff,
  type State,
} from './logic';

const SLUG = 'hue-hush';
const VIEW_W = 10.6;
const POOL = 60;
const SAT = 0.62;
const VAL = 0.6;

function hsv(h: number, s: number, v: number): Color3 {
  const i = Math.floor(h * 6), f = h * 6 - i;
  const p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  const [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][((i % 6) + 6) % 6]!;
  return new Color3(r, g, b);
}

function alphaMat(scene: import('@babylonjs/core/scene').Scene, name: string, hex: string, alpha: number) {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = Color3.Black();
  m.specularColor = Color3.Black();
  m.emissiveColor = Color3.FromHexString(hex);
  m.alpha = alpha;
  m.disableLighting = true;
  return m;
}

interface Particle { mesh: Mesh; vx: number; vy: number; life: number; max: number }

export const createGame: GameFactory = ({ engine, canvas, hud }: GameContext): GameInstance => {
  const scene = createScene(engine, '#0a0919');
  new HemisphericLight('light', new Vector3(0, 0, -1), scene);
  const camera = createOrthoCamera2D(scene, 10);
  const sfx = createSfx();
  const seedParam = Number(new URLSearchParams(location.search).get('seed'));
  const seedRng = new Rng(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() >>> 0));
  const nextSeed = () => (Number.isFinite(seedParam) && seedParam > 0 ? seedParam : seedRng.int(1, 1e9));

  let viewH = 12;
  let gy = -4;
  const fit = () => {
    const aspect = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
    viewH = Math.max(7.5, VIEW_W / aspect);
    const w = viewH * aspect;
    camera.orthoTop = viewH / 2;
    camera.orthoBottom = -viewH / 2;
    camera.orthoLeft = -w / 2;
    camera.orthoRight = w / 2;
    gy = -viewH / 2 + Math.max(1.9, viewH * 0.17);
  };
  fit();
  engine.onResizeObservable.add(fit);

  // floor bands
  const bandMats: StandardMaterial[] = [];
  const bands: Mesh[] = [];
  for (let i = 0; i < BANDS; i++) {
    const m = MeshBuilder.CreatePlane(`band${i}`, { width: BAND_W, height: 1 }, scene);
    m.position.set(-HALF_W + BAND_W * (i + 0.5), 0, 0.5);
    const mat = emissiveMaterial(scene, `bandMat${i}`, '#ffffff');
    m.material = mat;
    bandMats.push(mat);
    bands.push(m);
  }
  const sepMat = alphaMat(scene, 'sep', '#000000', 0.35);
  const seps: Mesh[] = [];
  for (let i = 0; i <= BANDS; i++) {
    const m = MeshBuilder.CreatePlane(`sep${i}`, { width: 0.06, height: 1 }, scene);
    m.position.set(-HALF_W + i * BAND_W, 0, 0.45);
    m.material = sepMat;
    seps.push(m);
  }
  // lodge walls beyond the carpet
  const wallMat = emissiveMaterial(scene, 'wall', '#14122b');
  const walls = [-1, 1].map((side) => {
    const m = MeshBuilder.CreatePlane(`wall${side}`, { width: 20, height: 1 }, scene);
    m.position.set(side * (HALF_W + 10.04), 0, 0.5);
    m.material = wallMat;
    return m;
  });
  // vignette dimming (darkness of the long night)
  const nightMat = alphaMat(scene, 'night', '#05040f', 0.38);
  const night = MeshBuilder.CreatePlane('night', { width: 40, height: 1 }, scene);
  night.position.z = 0.35;
  night.material = nightMat;

  // beams
  const beamFillMat = [0, 1, 2].map((i) => alphaMat(scene, `beamFill${i}`, '#fff2b0', 0.1));
  const edgeMat = alphaMat(scene, 'edge', '#ffe9a0', 0.55);
  const beamMeshes = [0, 1, 2].map((i) => {
    const fill = MeshBuilder.CreatePlane(`beam${i}`, { width: BEAM_W, height: 1 }, scene);
    fill.material = beamFillMat[i]!;
    const l = MeshBuilder.CreatePlane(`beamL${i}`, { width: 0.08, height: 1 }, scene);
    const r = MeshBuilder.CreatePlane(`beamR${i}`, { width: 0.08, height: 1 }, scene);
    l.material = r.material = edgeMat;
    const lamp = MeshBuilder.CreateDisc(`lamp${i}`, { radius: 0.34, tessellation: 20 }, scene);
    lamp.material = emissiveMaterial(scene, `lampMat${i}`, '#ffe38a');
    for (const m of [fill, l, r, lamp]) m.isVisible = false;
    return { fill, l, r, lamp };
  });

  // crumbs
  const crumbMat = emissiveMaterial(scene, 'crumb', '#ffe56b');
  const crumbHaloMat = alphaMat(scene, 'crumbHalo', '#ffe56b', 0.25);
  const crumbs = Array.from({ length: MAX_CRUMBS + 1 }, (_, i) => {
    const m = MeshBuilder.CreateDisc(`crumb${i}`, { radius: 0.2, tessellation: 16 }, scene);
    m.material = crumbMat;
    m.position.z = 0.2;
    const h = MeshBuilder.CreateDisc(`crumbHalo${i}`, { radius: 0.42, tessellation: 20 }, scene);
    h.material = crumbHaloMat;
    h.position.z = 0.22;
    m.isVisible = h.isVisible = false;
    return { m, h };
  });

  // gecko: outline, body, head, tail, feet
  const geckoMat = emissiveMaterial(scene, 'gecko', '#ffffff');
  const outlineMat = alphaMat(scene, 'outline', '#000000', 0.4);
  const gecko = new Mesh('gecko', scene);
  const part = (name: string, kind: 'disc', radius: number, x: number, y: number, sx = 1, sy = 1) => {
    const o = MeshBuilder.CreateDisc(`${name}o`, { radius: radius + 0.07, tessellation: 20 }, scene);
    o.material = outlineMat;
    o.parent = gecko;
    o.position.set(x, y, 0.12);
    o.scaling.set(sx, sy, 1);
    const b = MeshBuilder.CreateDisc(name, { radius, tessellation: 20 }, scene);
    b.material = geckoMat;
    b.parent = gecko;
    b.position.set(x, y, 0.1);
    b.scaling.set(sx, sy, 1);
    void kind;
  };
  part('body', 'disc', 0.3, 0, 0, 1, 1.5);
  part('head', 'disc', 0.23, 0, 0.62);
  part('tail1', 'disc', 0.16, 0, -0.62);
  part('tail2', 'disc', 0.11, 0, -0.9);
  for (const [fx, fy] of [[-0.34, 0.3], [0.34, 0.3], [-0.34, -0.3], [0.34, -0.3]] as const) part(`f${fx}${fy}`, 'disc', 0.11, fx, fy);
  const eyeMat = emissiveMaterial(scene, 'eye', '#101018');
  for (const ex of [-0.1, 0.1]) {
    const e = MeshBuilder.CreateDisc(`eye${ex}`, { radius: 0.05, tessellation: 10 }, scene);
    e.material = eyeMat;
    e.parent = gecko;
    e.position.set(ex, 0.68, 0.05);
  }
  const ringOk = alphaMat(scene, 'ringOk', '#7dffb0', 0.9);
  const ringBad = alphaMat(scene, 'ringBad', '#ff7a7a', 0.9);
  const ring = MeshBuilder.CreateTorus('ring', { diameter: 1.9, thickness: 0.06, tessellation: 40 }, scene);
  ring.rotation.x = Math.PI / 2;
  ring.position.z = 0.15;
  ring.material = ringBad;

  // particles
  const partMat = emissiveMaterial(scene, 'part', '#ffffff');
  const parts: Particle[] = Array.from({ length: POOL }, (_, i) => {
    const mesh = MeshBuilder.CreateDisc(`p${i}`, { radius: 0.09, tessellation: 8 }, scene);
    mesh.material = partMat;
    mesh.position.z = 0.05;
    mesh.isVisible = false;
    return { mesh, vx: 0, vy: 0, life: 0, max: 1 };
  });
  const burst = (x: number, y: number, n: number, speed: number) => {
    let made = 0;
    for (const p of parts) {
      if (made >= n) break;
      if (p.life > 0) continue;
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v;
      p.life = p.max = 0.5 + Math.random() * 0.3;
      p.mesh.position.x = x;
      p.mesh.position.y = y;
      p.mesh.isVisible = true;
      made++;
    }
  };

  // state
  let state: State = createState(nextSeed());
  let best = getHighScore(SLUG);
  let overAt = 0;
  let shake = 0;
  let flashFx = 0;
  let spottedFx = 0;
  let lastWarnTick = 0;
  let targetX: number | null = null;
  let hueHold = 0;
  let clock = 0;
  const heartsStr = () => '♥'.repeat(Math.max(0, state.hearts)) + '♡'.repeat(Math.max(0, 3 - state.hearts));

  const showStart = () =>
    hud.showOverlay({
      title: 'HUE HUSH',
      lines: [
        'The longest night: lanterns sweep the lodge floor.',
        'Match your colour to the carpet beneath you, or step out of the beam!',
        '← → move · ↑ ↓ turn your colour dial · collect glints for combos',
        'Touch: drag to move, hold the 🎨 buttons to change colour. Space or tap to start.',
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
      state = createState(nextSeed());
      start(state);
      sfx.start();
      hud.showOverlay(null);
    }
  };

  const input = createInput(canvas, (cmd) => {
    if (cmd === 'action') begin();
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'KeyM') sfx.toggleMute();
  };
  window.addEventListener('keydown', onKey);

  // touch/mouse drag steering
  const worldX = (clientX: number) => {
    const r = canvas.getBoundingClientRect();
    return ((clientX - r.left) / r.width - 0.5) * (camera.orthoRight! - camera.orthoLeft!);
  };
  let dragging = false;
  const onDown = (e: PointerEvent) => {
    dragging = true;
    targetX = worldX(e.clientX);
  };
  const onMove = (e: PointerEvent) => {
    if (dragging) targetX = worldX(e.clientX);
  };
  const onUp = () => {
    dragging = false;
    targetX = null;
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  // on-screen hue buttons (touch devices)
  const pad = document.createElement('div');
  pad.className = 'hue-pad';
  const style = document.createElement('style');
  style.textContent = `.hue-pad{position:fixed;left:0;right:0;bottom:max(14px,env(safe-area-inset-bottom));display:none;justify-content:space-between;padding:0 18px;pointer-events:none;z-index:5}
@media (pointer: coarse){.hue-pad{display:flex}}
.hue-pad button{pointer-events:auto;width:84px;height:84px;border-radius:50%;border:2px solid #fff8;background:conic-gradient(from 0deg,#e66,#ec6,#6e6,#6ee,#66e,#e6e,#e66);color:#fff;font-size:22px;text-shadow:0 0 6px #000;touch-action:none;opacity:.8}`;
  const mkBtn = (label: string, dir: number) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.setAttribute('aria-label', dir < 0 ? 'Shift colour back' : 'Shift colour forward');
    const down = (e: Event) => { e.preventDefault(); e.stopPropagation(); hueHold = dir; sfx.unlock(); };
    const up = () => { if (hueHold === dir) hueHold = 0; };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointerleave', up);
    b.addEventListener('pointercancel', up);
    return b;
  };
  pad.append(mkBtn('🎨◀', -1), mkBtn('▶🎨', 1));
  document.getElementById('app')?.append(style, pad);

  const sync = (dt: number) => {
    clock += dt;
    const camX = (Math.random() - 0.5) * shake;
    const camY = (Math.random() - 0.5) * shake;
    camera.position.x = camX;
    camera.position.y = camY;
    shake = Math.max(0, shake - dt * 2.5);

    for (let i = 0; i < BANDS; i++) {
      bands[i]!.scaling.y = viewH + 2;
      seps[i]!.scaling.y = viewH + 2;
      bandMats[i]!.emissiveColor = hsv(state.bandHue[i]!, SAT, VAL);
    }
    seps[BANDS]!.scaling.y = viewH + 2;
    for (const w of walls) w.scaling.y = viewH + 2;
    night.scaling.y = viewH + 2;

    // beams
    beamMeshes.forEach((bm, i) => {
      const b = state.beams[i];
      const show = !!b;
      bm.fill.isVisible = bm.l.isVisible = bm.r.isVisible = bm.lamp.isVisible = show;
      if (!b) return;
      const flashing = b.age >= b.warn;
      const prog = Math.min(1, b.age / b.warn);
      const a = flashing ? 0.42 * (1 - (b.age - b.warn) / FLASH_TIME) + 0.08 : 0.07 + 0.06 * prog + 0.05 * Math.sin(b.age * (10 + prog * 24));
      beamFillMat[i]!.alpha = a;
      beamFillMat[i]!.emissiveColor = flashing ? new Color3(1, 1, 0.9) : new Color3(1, 0.9, 0.55);
      bm.fill.position.set(b.x, 0, 0.3);
      bm.fill.scaling.y = viewH + 2;
      bm.l.position.set(b.x - BEAM_W / 2, 0, 0.29);
      bm.r.position.set(b.x + BEAM_W / 2, 0, 0.29);
      bm.l.scaling.y = bm.r.scaling.y = viewH + 2;
      bm.lamp.position.set(b.x, viewH / 2 - 0.7, 0.28);
      bm.lamp.scaling.setAll(flashing ? 1.5 : 1 + 0.15 * Math.sin(clock * 12));
    });
    edgeMat.alpha = 0.35 + 0.3 * Math.min(1, flashFx);

    // crumbs
    crumbs.forEach((c, i) => {
      const cr = state.crumbs[i];
      c.m.isVisible = c.h.isVisible = !!cr;
      if (!cr) return;
      const blink = cr.life < 1.5 && Math.floor(clock * 8) % 2 === 0;
      c.m.isVisible = c.h.isVisible = !blink;
      const bob = Math.sin(clock * 4 + i) * 0.08;
      c.m.position.set(cr.x, gy + bob, 0.2);
      c.h.position.set(cr.x, gy + bob, 0.22);
      c.h.scaling.setAll(1 + 0.2 * Math.sin(clock * 6 + i));
    });

    // gecko
    const col = hsv(state.hue, SAT, VAL);
    geckoMat.emissiveColor = col;
    gecko.position.set(state.x, gy, 0);
    gecko.rotation.z = Math.sin(clock * 6) * 0.05;
    gecko.setEnabled(state.invuln <= 0 || Math.floor(clock * 14) % 2 === 0);
    const camo = isCamouflaged(state);
    ring.material = camo ? ringOk : ringBad;
    const d = matchDiff(state) / tolerance(state.time);
    ring.position.set(state.x, gy, 0.15);
    ring.scaling.setAll(camo ? 0.9 + 0.05 * Math.sin(clock * 5) : Math.min(1.25, 0.95 + d * 0.08));
    ring.isVisible = state.phase === 'playing' || state.phase === 'ready';

    // particles
    for (const p of parts) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.vy -= 3 * dt;
      p.mesh.scaling.setAll(Math.max(0.01, p.life / p.max));
      if (p.life <= 0) p.mesh.isVisible = false;
    }
    flashFx = Math.max(0, flashFx - dt * 3);
    spottedFx = Math.max(0, spottedFx - dt * 2);
    night.material = nightMat;
    nightMat.alpha = 0.38 - 0.25 * flashFx + 0.2 * spottedFx;
  };

  const drain = () => {
    for (const e of state.events) {
      if (e.type === 'crumb') {
        sfx.crumb(e.combo);
        burst(e.x, gy, 8, 3.5);
      } else if (e.type === 'flash') {
        sfx.flash();
        flashFx = 1;
      } else if (e.type === 'safe') {
        sfx.safe(e.perfect);
        burst(e.x, gy, e.perfect ? 16 : 8, 4);
      } else if (e.type === 'spotted') {
        sfx.spotted();
        shake = 0.6;
        spottedFx = 1;
        burst(e.x, gy, 14, 5);
      } else if (e.type === 'over') {
        sfx.over();
        overAt = performance.now();
        best = submitHighScore(SLUG, state.score);
        hud.showOverlay({
          title: 'SPOTTED!',
          lines: [`Score ${state.score}${state.score >= best ? ' · new best!' : ` · best ${best}`}`, `Best combo ×${state.bestCombo}`, 'Space or tap to hide again'],
        });
      }
    }
    state.events.length = 0;
  };

  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    let move = (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);
    if (targetX !== null && move === 0) move = Math.max(-1, Math.min(1, (targetX - state.x) * 5));
    const hueCmd = (input.isDown('up') ? 1 : 0) - (input.isDown('down') ? 1 : 0) || hueHold;
    const hadBeam = state.beams.some((b) => b.age < b.warn);
    step(state, dt, { move, hue: hueCmd });
    if (hadBeam) {
      const b = state.beams.find((q) => q.age < q.warn);
      if (b && clock - lastWarnTick > 0.35 - 0.25 * (b.age / b.warn)) {
        sfx.warn();
        lastWarnTick = clock;
      }
    }
    drain();
    sync(dt);
    best = Math.max(best, 0);
    hud.setStats({ Score: state.score, Best: Math.max(best, state.score), Hearts: heartsStr(), Combo: `×${state.combo}` });
    scene.render();
  });

  return {
    dispose() {
      engine.stopRenderLoop();
      input.dispose();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      pad.remove();
      style.remove();
      scene.dispose();
      hud.dispose();
    },
    getState: () => ({
      phase: state.phase, score: state.score, hearts: state.hearts, combo: state.combo, x: state.x, hue: state.hue,
      camouflaged: isCamouflaged(state), beams: state.beams.length, crumbs: state.crumbs.length, time: state.time,
    }),
    command(name) {
      if (name === 'start' || name === 'restart') begin();
      else if (name === 'match') state.hue = state.bandHue[Math.max(0, Math.min(BANDS - 1, Math.floor((state.x + HALF_W) / BAND_W)))]!;
      else if (name === 'beam') addBeam(state, state.x);
      else if (name === 'mismatch') state.hue = (state.hue + 0.5) % 1;
    },
  };
};
