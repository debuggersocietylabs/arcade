import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { createOrthoCamera2D, createScene } from '@shared/engine';
import { createInput } from '@shared/input';
import { getHighScore, submitHighScore } from '@shared/storage';
import type { GameContext, GameFactory, GameInstance } from '@shared/types';
import { createSfx } from './audio';
import {
  GLOW_RADIUS, HEIGHT, PING_MAX_R, PING_SPEED, brightness, caveAt, createState, ping, restart, speedAt, start, step,
  type State,
} from './logic';

const SLUG = 'echo-bat';
const COL_W = 0.25;
const MAX_COLS = 190;
const ROWS = 4;
const FAR = 22;
const MIN_VIEW_W = 11;
const RING_POOL = 6;
const MOTH_POOL = 20;
const PART_POOL = 70;

function canvasTexture(scene: import('@babylonjs/core/scene').Scene, size: number, draw: (g: CanvasRenderingContext2D, n: number) => void) {
  const tex = new DynamicTexture('tex', { width: size, height: size }, scene, true);
  tex.hasAlpha = true;
  const g = tex.getContext() as unknown as CanvasRenderingContext2D;
  g.clearRect(0, 0, size, size);
  draw(g, size);
  tex.update();
  return tex;
}

function texMaterial(scene: import('@babylonjs/core/scene').Scene, name: string, tex: DynamicTexture) {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = Color3.Black();
  m.specularColor = Color3.Black();
  m.emissiveTexture = tex;
  m.opacityTexture = tex;
  m.backFaceCulling = false;
  return m;
}

interface Particle { mesh: Mesh; x: number; y: number; vx: number; vy: number; life: number; max: number; size: number }

export const createGame: GameFactory = ({ engine, canvas, hud }: GameContext): GameInstance => {
  const scene = createScene(engine, '#05060f');
  const camera = createOrthoCamera2D(scene, HEIGHT + 1);
  const sfx = createSfx();

  // ---- camera: visible height grows on portrait screens so at least MIN_VIEW_W units are visible
  let viewH = HEIGHT + 1;
  let viewW = 20;
  const fit = () => {
    const aspect = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
    viewH = Math.max(HEIGHT + 1, MIN_VIEW_W / aspect);
    viewW = viewH * aspect;
    camera.orthoTop = viewH / 2;
    camera.orthoBottom = -viewH / 2;
    camera.orthoLeft = -viewW / 2;
    camera.orthoRight = viewW / 2;
  };
  fit();
  engine.onResizeObservable.add(fit);

  // ---- walls: two vertex-coloured strips (ceiling, floor)
  const wallMat = new StandardMaterial('wall', scene);
  wallMat.diffuseColor = Color3.Black();
  wallMat.specularColor = Color3.Black();
  wallMat.emissiveColor = Color3.White();
  wallMat.backFaceCulling = false;
  wallMat.disableLighting = true;

  const makeWall = (name: string) => {
    const mesh = new Mesh(name, scene);
    const idx: number[] = [];
    for (let i = 0; i < MAX_COLS - 1; i++) {
      for (let r = 0; r < ROWS - 1; r++) {
        const a = i * ROWS + r, b = (i + 1) * ROWS + r;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const vd = new VertexData();
    vd.positions = new Float32Array(MAX_COLS * ROWS * 3);
    vd.colors = new Float32Array(MAX_COLS * ROWS * 4).fill(1);
    vd.indices = idx;
    vd.applyToMesh(mesh, true);
    mesh.material = wallMat;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.position.z = 1;
    return mesh;
  };
  const ceil = makeWall('ceil');
  const floor = makeWall('floor');
  const wallPos = [new Float32Array(MAX_COLS * ROWS * 3), new Float32Array(MAX_COLS * ROWS * 3)];
  const wallCol = [new Float32Array(MAX_COLS * ROWS * 4), new Float32Array(MAX_COLS * ROWS * 4)];

  // ---- sprites
  const ringTex = canvasTexture(scene, 256, (g, n) => {
    for (const [w, a] of [[16, 0.18], [8, 0.5], [3, 1]] as const) {
      g.strokeStyle = `rgba(140,240,255,${a})`;
      g.lineWidth = w;
      g.beginPath();
      g.arc(n / 2, n / 2, n * 0.45, 0, Math.PI * 2);
      g.stroke();
    }
  });
  const ringMat = texMaterial(scene, 'ring', ringTex);
  const rings = Array.from({ length: RING_POOL }, (_, i) => {
    const m = MeshBuilder.CreatePlane('ring' + i, { size: 1 }, scene);
    m.material = ringMat;
    m.position.z = 0.5;
    m.isVisible = false;
    return m;
  });

  const orbTex = (inner: string, outer: string) =>
    canvasTexture(scene, 128, (g, n) => {
      const grad = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      grad.addColorStop(0, inner);
      grad.addColorStop(0.35, outer);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, n, n);
    });
  const mothMat = texMaterial(scene, 'moth', orbTex('rgba(255,250,200,1)', 'rgba(255,200,70,0.55)'));
  const glowMat = texMaterial(scene, 'glow', orbTex('rgba(120,200,255,0.5)', 'rgba(60,110,200,0.18)'));
  const sparkCyan = texMaterial(scene, 'sparkC', orbTex('rgba(200,250,255,1)', 'rgba(80,220,255,0.6)'));
  const sparkGold = mothMat;
  const sparkRed = texMaterial(scene, 'sparkR', orbTex('rgba(255,210,200,1)', 'rgba(255,80,70,0.6)'));

  const glow = MeshBuilder.CreatePlane('glow', { size: GLOW_RADIUS * 2.4 }, scene);
  glow.material = glowMat;
  glow.position.z = 0.8;
  glow.visibility = 0.5;

  const batTex = canvasTexture(scene, 128, (g, n) => {
    g.font = `${n * 0.8}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('🦇', n / 2, n / 2 + n * 0.04);
  });
  const bat = MeshBuilder.CreatePlane('bat', { size: 1.5 }, scene);
  bat.material = texMaterial(scene, 'bat', batTex);
  bat.position.z = 0.2;

  const moths = Array.from({ length: MOTH_POOL }, (_, i) => {
    const m = MeshBuilder.CreatePlane('moth' + i, { size: 1.1 }, scene);
    m.material = mothMat;
    m.position.z = 0.4;
    m.isVisible = false;
    return m;
  });

  const parts: Particle[] = Array.from({ length: PART_POOL }, (_, i) => {
    const mesh = MeshBuilder.CreatePlane('p' + i, { size: 1 }, scene);
    mesh.position.z = 0.3;
    mesh.isVisible = false;
    return { mesh, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 0.3 };
  });
  const burst = (x: number, y: number, n: number, mat: StandardMaterial, speed: number, size: number) => {
    for (let k = 0; k < n; k++) {
      const p = parts.find((q) => q.life <= 0);
      if (!p) return;
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
      p.life = p.max = 0.5 + Math.random() * 0.4;
      p.size = size * (0.6 + Math.random() * 0.8);
      p.mesh.material = mat;
      p.mesh.isVisible = true;
    }
  };

  // ---- game state
  const seedParam = Number(new URLSearchParams(location.search).get('seed'));
  let seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 100000) + 1;
  let state: State = createState(seed);
  let best = getHighScore(SLUG);
  let desiredY = 0;
  let shake = 0;
  let flash = 0;
  const batScreenX = () => -viewW * 0.28;

  const showStart = () =>
    hud.showOverlay({
      title: '🦇 ECHO BAT',
      lines: [
        'The cave is pitch black. Send out echoes to light the walls, then fly through the dark.',
        'Eat glowing moths to refill your echo energy.',
        'Up/Down (W/S) steer · Space = echo. Touch: drag to steer, tap = echo.',
        'Press Space or tap to start',
      ],
    });
  showStart();

  const doAction = () => {
    sfx.unlock();
    if (state.phase === 'ready') {
      start(state);
      hud.showOverlay(null);
    } else if (state.phase === 'playing') {
      if (!ping(state)) sfx.empty();
    } else if (state.phase === 'over' && state.overTime > 0.6) {
      seed++;
      state = restart(state, seed);
      desiredY = 0;
      hud.showOverlay(null);
      start(state);
    }
  };

  const input = createInput(canvas, (cmd) => {
    if (cmd === 'action') doAction();
    else if (cmd === 'up' || cmd === 'down') sfx.unlock();
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'KeyM') sfx.toggleMute();
  };
  window.addEventListener('keydown', onKey);

  // pointer drag (relative steering) for touch and mouse; a mouse click without drag = echo
  let dragStartY = 0, dragStartDesired = 0, dragging = false, down = false, downType = '';
  const onDown = (e: PointerEvent) => {
    down = true; dragging = false; downType = e.pointerType;
    dragStartY = e.clientY; dragStartDesired = desiredY;
    sfx.unlock();
  };
  const onMove = (e: PointerEvent) => {
    if (!down) return;
    if (!dragging && Math.abs(e.clientY - dragStartY) > 8) dragging = true;
    if (dragging) {
      const wpp = viewH / Math.max(1, canvas.clientHeight);
      desiredY = dragStartDesired - (e.clientY - dragStartY) * wpp * 1.1;
    }
  };
  const onUp = () => {
    if (down && !dragging && downType === 'mouse') doAction();
    down = false; dragging = false;
  };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  // ---- per-frame
  const base = [0.035, 0.03, 0.085];
  const buildWall = (which: 0 | 1, x0: number, cols: number) => {
    const pos = wallPos[which]!, col = wallCol[which]!;
    const sign = which === 0 ? 1 : -1; // ceiling grows upward, floor downward
    for (let i = 0; i < MAX_COLS; i++) {
      const wx = x0 + Math.min(i, cols - 1) * COL_W;
      const { lo, hi } = caveAt(state, wx);
      const edge = which === 0 ? hi : lo;
      const sx = wx - state.dist + batScreenX();
      const rowsY = [edge, edge + sign * 0.9, edge + sign * 2.6, sign * FAR];
      const b = brightness(state, wx, edge);
      const b2 = brightness(state, wx, edge + sign * 1.2) * 0.6;
      const lit = [b, b2 * 0.6 + b * 0.15, 0, 0];
      const tint = [[0.25, 0.95, 1.0], [0.1, 0.3, 0.55], [0, 0, 0], [0, 0, 0]];
      for (let r = 0; r < ROWS; r++) {
        const o = (i * ROWS + r) * 3;
        pos[o] = sx; pos[o + 1] = rowsY[r]!; pos[o + 2] = 0;
        const c = (i * ROWS + r) * 4;
        const l = lit[r]!, t = tint[r]!;
        col[c] = Math.min(1, base[0]! + t[0]! * l + flash * 0.5);
        col[c + 1] = Math.min(1, base[1]! + t[1]! * l + flash * 0.05);
        col[c + 2] = Math.min(1, base[2]! + t[2]! * l + flash * 0.05);
        col[c + 3] = 1;
      }
    }
    const m = which === 0 ? ceil : floor;
    m.updateVerticesData(VertexBuffer.PositionKind, pos);
    m.updateVerticesData(VertexBuffer.ColorKind, col);
  };

  let t = 0;
  let prevLives = state.lives;
  let lastHud = '';
  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    t += dt;
    const dir = (input.isDown('up') ? 1 : 0) - (input.isDown('down') ? 1 : 0);
    desiredY = Math.max(-HEIGHT / 2, Math.min(HEIGHT / 2, desiredY + dir * 9 * dt));
    step(state, dt, { targetY: desiredY });
    if (state.lives < prevLives) desiredY = state.y;
    prevLives = state.lives;

    for (const ev of state.events.splice(0)) {
      const bx = batScreenX();
      if (ev === 'ping') { sfx.ping(); burst(bx, state.y, 10, sparkCyan, 3, 0.25); }
      else if (ev === 'moth') { sfx.moth(); burst(bx, state.y, 16, sparkGold, 4, 0.35); }
      else if (ev === 'hit') { sfx.hit(); shake = 0.6; flash = 0.6; burst(bx, state.y, 18, sparkRed, 5, 0.35); }
      else if (ev === 'start') sfx.start();
      else if (ev === 'over') {
        sfx.over();
        best = submitHighScore(SLUG, state.score);
        hud.showOverlay({
          title: 'LOST IN THE DARK',
          lines: [
            `You flew ${Math.floor(state.dist)} m and ate ${state.moths} moths.`,
            `Score ${state.score} · Best ${best}`,
            'Press Space or tap to fly again',
          ],
        });
      }
    }
    shake = Math.max(0, shake - dt * 2.5);
    flash = Math.max(0, flash - dt * 2);
    camera.position.x = (Math.random() - 0.5) * shake * 0.6;
    camera.position.y = (Math.random() - 0.5) * shake * 0.6;

    // walls
    const cols = Math.min(MAX_COLS, Math.ceil((viewW + 3) / COL_W) + 1);
    const left = state.dist - viewW / 2 - batScreenX();
    const startX = Math.floor(left / COL_W) * COL_W - COL_W;
    buildWall(0, startX, cols);
    buildWall(1, startX, cols);

    // bat
    const bx = batScreenX();
    const idle = state.phase === 'ready' ? Math.sin(t * 2) * 0.6 : 0;
    bat.position.x = bx;
    bat.position.y = state.y + idle;
    bat.scaling.x = 0.85 + 0.25 * Math.sin(t * (state.phase === 'playing' ? 22 : 8));
    bat.rotation.z = -state.vy * 0.025;
    bat.isVisible = state.phase !== 'over' || Math.floor(t * 10) % 2 === 0;
    bat.visibility = state.invuln > 0 ? (Math.floor(t * 16) % 2 === 0 ? 0.35 : 1) : 1;
    glow.position.x = bx;
    glow.position.y = bat.position.y;
    glow.visibility = 0.35 + 0.1 * Math.sin(t * 3);

    // rings
    rings.forEach((m, i) => {
      const p = state.pings[i];
      if (!p) { m.isVisible = false; return; }
      const r = Math.min(PING_MAX_R, p.age * PING_SPEED);
      m.isVisible = true;
      m.position.x = p.x - state.dist + bx;
      m.position.y = p.y;
      m.scaling.x = m.scaling.y = (r / 0.45) || 0.01;
      m.visibility = Math.max(0, 1 - r / PING_MAX_R) * 0.9;
    });

    // moths
    const visible = state.mothList.filter((m) => Math.abs(m.x - state.dist) < viewW);
    moths.forEach((m, i) => {
      const src = visible[i];
      if (!src) { m.isVisible = false; return; }
      const b = brightness(state, src.x, src.y);
      m.isVisible = true;
      m.position.x = src.x - state.dist + bx;
      m.position.y = src.y + Math.sin(t * 3 + src.x) * 0.15;
      const s = 0.8 + 0.2 * Math.sin(t * 9 + src.x * 3);
      m.scaling.x = m.scaling.y = s;
      m.visibility = Math.min(1, 0.22 + 0.78 * b);
    });

    // particles
    for (const p of parts) {
      if (p.life <= 0) { p.mesh.isVisible = false; continue; }
      p.life -= dt;
      p.x += (p.vx - (state.phase === 'playing' ? state.speed : 0)) * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97; p.vy *= 0.97;
      p.mesh.position.x = p.x;
      p.mesh.position.y = p.y;
      p.mesh.scaling.x = p.mesh.scaling.y = p.size * 2;
      p.mesh.visibility = Math.max(0, p.life / p.max);
    }

    // HUD (only touch the DOM when something changed)
    const n = Math.floor(state.energy / 0.25 + 1e-6);
    const hudKey = `${state.score}|${best}|${state.lives}|${n}`;
    if (hudKey !== lastHud) {
      lastHud = hudKey;
      hud.setStats({
        Score: state.score,
        Best: Math.max(best, state.score),
        Lives: '♥'.repeat(state.lives) + '♡'.repeat(Math.max(0, 3 - state.lives)),
        Echo: '◉'.repeat(n) + '○'.repeat(4 - n),
      });
    }
    scene.render();
  });

  return {
    dispose() {
      engine.stopRenderLoop();
      input.dispose();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointerdown', onDown);
      scene.dispose();
      hud.dispose();
    },
    getState: () => ({
      phase: state.phase, score: state.score, lives: state.lives, energy: state.energy, dist: state.dist,
      y: state.y, pings: state.pings.length, moths: state.moths, speed: speedAt(state.dist),
    }),
    command(name) {
      if (name === 'start' || name === 'action') doAction();
      else if (name === 'ping') doAction();
      else if (name === 'up') desiredY += 3;
      else if (name === 'down') desiredY -= 3;
      else if (name === 'autopilot') desiredY = state.y; // no-op helper
    },
  };
};
