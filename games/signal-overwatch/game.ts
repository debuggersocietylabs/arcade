import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Camera } from '@babylonjs/core/Cameras/camera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { Vector3, Matrix } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Viewport } from '@babylonjs/core/Maths/math.viewport';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { createScene } from '@shared/engine';
import { addCreditsLink, assetUrl, retarget } from '@shared/library';
import { loadModel } from '@shared/models';
import { getHighScore, submitHighScore } from '@shared/storage';
import type { GameFactory } from '@shared/types';
import { advance, begin, buy, fire, missions, pickTarget, readProfile, reward, weapons } from './logic';
import type { Mode, Run, Target, Weapon } from './logic';
import './style.css';

const slug = 'signal-overwatch';
const saveKey = 'arcade:signal-overwatch:profile';
const markerText = { hostile: '◆', civilian: '○' };
const layout: Target[] = ['hostile', 'civilian', 'hostile', 'civilian', 'hostile', 'civilian'];
const viewport = new Viewport(0, 0, 1, 1);
const identity = Matrix.Identity();
const moveKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export const createGame: GameFactory = async ({ engine, canvas, hud }) => {
  const root = canvas.parentElement!;
  const credits = addCreditsLink(root);
  const low = new URLSearchParams(location.search).get('quality') !== 'high';
  if (low) engine.setHardwareScalingLevel(Math.max(1.5, engine.getHardwareScalingLevel()));
  const scene = createScene(engine, '#525b71');
  const camera = new FreeCamera('overwatch', new Vector3(0, 7, -20), scene);
  camera.fovMode = Camera.FOVMODE_HORIZONTAL_FIXED;
  camera.fov = 0.97;
  camera.minZ = 0.5;
  camera.setTarget(new Vector3(0, 2, 3));
  const sun = new DirectionalLight('sun', new Vector3(-0.6, -0.8, 0.4), scene);
  sun.intensity = 2;
  sun.diffuse = Color3.FromHexString('#ffc88c');
  const ambient = new HemisphericLight('sky', Vector3.Up(), scene);
  ambient.intensity = 1.5;

  const pavement = MeshBuilder.CreateGround('freight yard', { width: 60, height: 60 }, scene);
  const asphalt = new PBRMaterial('weathered asphalt', scene);
  const roadTexture = new Texture(assetUrl('textures/road-asphalt-worn/color.jpg'), scene);
  roadTexture.uScale = roadTexture.vScale = 10;
  asphalt.albedoTexture = roadTexture;
  asphalt.metallic = 0;
  asphalt.roughness = 0.92;
  pavement.material = asphalt;

  const [warehouse, hostile, civilian, walkMale, walkFemale, barrier] = await Promise.all([
    loadModel(scene, assetUrl('buildings/modular-factory-facade.glb')),
    loadModel(scene, assetUrl(`characters/military-male-01${low ? '.lod' : ''}.glb`)),
    loadModel(scene, assetUrl(`characters/business-female-01${low ? '.lod' : ''}.glb`)),
    loadModel(scene, assetUrl('animations/male.glb')),
    loadModel(scene, assetUrl('animations/female.glb')),
    loadModel(scene, assetUrl('props/concrete-road-barrier.glb')),
  ]);
  const backdrop = new TransformNode('warehouse backdrop', scene);
  for (const node of warehouse.instantiateModelsToScene().rootNodes) node.parent = backdrop;
  backdrop.scaling.setAll(0.55);
  backdrop.position.set(0, 0, 13);
  const walls = new PBRMaterial('warehouse brick', scene);
  walls.albedoColor = Color3.FromHexString('#634940');
  walls.albedoTexture = new Texture(assetUrl('textures/brick-dark/color.jpg'), scene);
  walls.metallic = 0;
  walls.roughness = 0.89;
  const shell = MeshBuilder.CreateBox('warehouse shell', { width: 29, height: 16, depth: 6 }, scene);
  shell.position.set(0, 8, 17);
  shell.material = walls;
  for (const x of [-11.5, 0, 11.5]) {
    const curb = new TransformNode('yard barrier', scene);
    for (const node of barrier.instantiateModelsToScene().rootNodes) node.parent = curb;
    curb.position.set(x, 0, 7);
  }
  const stripeMaterial = new PBRMaterial('worn yard paint', scene);
  stripeMaterial.albedoColor = Color3.FromHexString('#c59e4e');
  stripeMaterial.metallic = 0;
  stripeMaterial.roughness = 1;
  for (const z of [-8, 6]) {
    const stripe = MeshBuilder.CreateGround('yard lane marking', { width: 29, height: 0.13 }, scene);
    stripe.position.set(0, 0.015, z);
    stripe.material = stripeMaterial;
  }

  const ui = document.createElement('section');
  ui.className = 'overwatch';
  ui.innerHTML = `
    <div class="ow-markers"></div>
    <div class="ow-reticle" aria-hidden="true" hidden></div>
    <div class="ow-card">
      <p class="ow-kicker">FREIGHT YARD OPERATIONS</p>
      <h1>Signal Overwatch</h1>
      <p>Fire only at <b class="ow-hostile">◆ hostiles</b>. Protect <b class="ow-civilian">○ civilians</b>.</p>
      <p class="ow-result" role="status"></p>
      <div class="ow-missions" aria-label="Missions"></div>
      <h2>Armory <span class="ow-wallet"></span></h2>
      <div class="ow-shop" aria-label="Armory"></div>
      <p class="ow-keys">Mouse or arrows aim. Click or Space fires. Tap a target on touch.</p>
    </div>
    <div class="ow-actions" hidden><span class="ow-feedback" role="status"></span><button type="button" class="ow-zoom" aria-pressed="false">Zoom (Z)</button><button type="button" class="ow-end">End run</button></div>
  `;
  root.append(ui);
  const panel = ui.querySelector<HTMLElement>('.ow-card')!;
  const markers = ui.querySelector<HTMLElement>('.ow-markers')!;
  const cross = ui.querySelector<HTMLElement>('.ow-reticle')!;
  const actions = ui.querySelector<HTMLElement>('.ow-actions')!;
  const zoomButton = ui.querySelector<HTMLButtonElement>('.ow-zoom')!;
  const feedback = ui.querySelector<HTMLElement>('.ow-feedback')!;
  const result = ui.querySelector<HTMLElement>('.ow-result')!;
  const wallet = ui.querySelector<HTMLElement>('.ow-wallet')!;
  const shop = ui.querySelector<HTMLElement>('.ow-shop')!;
  const missionList = ui.querySelector<HTMLElement>('.ow-missions')!;
  const readSave = () => {
    try { return readProfile(JSON.parse(localStorage.getItem(saveKey) ?? 'null')); }
    catch { return readProfile(null); }
  };
  const profile = readSave();
  function persist() {
    try { localStorage.setItem(saveKey, JSON.stringify(profile)); }
    catch { /* Storage is optional in private or restricted contexts. */ }
  }

  const actors = layout.map((kind, index) => {
    const actor = new TransformNode(`actor-${index}`, scene);
    const model = (kind === 'hostile' ? hostile : civilian).instantiateModelsToScene(name => name, false);
    const source = kind === 'hostile' ? walkMale : walkFemale;
    const walks = retarget(source.animationGroups.filter(group => group.name === 'walk'), model);
    walks.walk?.start(true, 0.72);
    for (const node of model.rootNodes) node.parent = actor;
    actor.rotation.y = Math.PI;
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.tabIndex = -1;
    marker.className = `ow-marker ow-${kind}`;
    marker.setAttribute('aria-label', kind === 'hostile' ? 'Hostile target' : 'Civilian target');
    marker.textContent = markerText[kind];
    markers.append(marker);
    return { actor, marker, kind, x: 0, y: 0, top: 0, bottom: 0, cooldown: 0, respawns: 0, active: false };
  });

  let run: Run | undefined;
  let zoomed = false;
  let statusClock = 0;
  let aim = { x: 0.5, y: 0.5 };
  let idle = 0;
  let movementTime = 0;
  const keys = new Set<string>();
  const dispose = new AbortController();
  const events = { signal: dispose.signal };

  function button(label: string, activate: () => void, parent: HTMLElement, detail?: string) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    if (detail) element.append(Object.assign(document.createElement('small'), { textContent: detail }));
    element.addEventListener('click', activate);
    parent.append(element);
    return element;
  }

  function armory() {
    wallet.textContent = `${profile.credits} credits`;
    shop.replaceChildren();
    for (const item of [...Object.keys(weapons) as Weapon[], 'optic'] as const) {
      const owned = item === 'optic' ? profile.optic : profile.owned.includes(item);
      const name = item === 'optic' ? 'Focus optic' : weapons[item].name;
      const cost = item === 'optic' ? 80 : weapons[item].cost;
      const equipped = item === 'optic' ? owned : profile.equipped === item;
      const text = equipped ? 'Equipped' : owned ? 'Equip' : `${cost} credits`;
      const control = button(name, () => {
        if (!buy(profile, item)) return;
        persist();
        armory();
        shop.querySelectorAll('button')[item === 'optic' ? 3 : Object.keys(weapons).indexOf(item)]?.focus();
      }, shop, text);
      control.disabled = equipped || (!owned && profile.credits < cost);
    }
  }

  function zoom() {
    zoomed = !zoomed;
    camera.fov = zoomed ? (profile.optic ? 0.65 : 0.75) : 0.97;
    zoomButton.setAttribute('aria-pressed', String(zoomed));
  }

  function start(mode: Mode) {
    run = begin(mode, profile.equipped);
    const light = mode === 'blackout' ? 0.27 : mode === 'freight' ? 0.58 : 1;
    sun.intensity = 2 * light;
    ambient.intensity = 1.5 * light;
    scene.clearColor.set(0.32 * light, 0.36 * light, 0.45 * light, 1);
    aim = { x: 0.5, y: 0.5 };
    movementTime = 0;
    for (const actor of actors) {
      actor.cooldown = 0;
      actor.respawns = 0;
    }
    if (zoomed) zoom();
    statusClock = 1;
    feedback.textContent = 'Identify before firing.';
    panel.hidden = true;
    actions.hidden = cross.hidden = false;
    canvas.focus();
  }

  function finish() {
    if (!run) return;
    const payout = reward(run);
    profile.credits = Math.min(Number.MAX_SAFE_INTEGER, profile.credits + payout);
    persist();
    const best = submitHighScore(slug, run.score);
    result.textContent = `${run.phase === 'cleared' ? 'Mission cleared' : run.phase === 'failed' ? 'Run failed' : 'Run ended'}. Score ${run.score} · Best ${best} · +${payout} credits`;
    actions.hidden = cross.hidden = true;
    hud.setStats({});
    panel.hidden = false;
    armory();
    missionList.querySelector('button')?.focus();
  }

  for (const [id, mode] of Object.entries(missions)) button(mode.title, () => start(id as Mode), missionList, mode.description);
  armory();
  result.textContent = `Best score ${getHighScore(slug)}`;
  zoomButton.addEventListener('click', () => {
    zoom();
    canvas.focus();
  }, events);
  ui.querySelector('.ow-end')!.addEventListener('click', () => {
    if (!run || run.phase !== 'active') return;
    run.phase = 'ended';
    finish();
  }, events);

  function shot(touch = false, marked?: (typeof actors)[number]) {
    if (!run || run.phase !== 'active') return;
    const hit = marked?.active ? marked : pickTarget(actors, aim, canvas.clientWidth, canvas.clientHeight, touch);
    const outcome = fire(run, hit?.kind);
    if (outcome === 'cooldown') return;
    if (hit) {
      hit.active = false;
      hit.cooldown = 1.4;
    }
    feedback.textContent = outcome === 'hostile' ? 'Hostile stopped · +40' : outcome === 'civilian' ? 'Civilian hit · −50' : 'Miss · −5';
    statusClock = 1;
    if (run.phase !== 'active') finish();
  }

  function pointer(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    aim = { x: clamp((event.clientX - rect.left) / rect.width), y: clamp((event.clientY - rect.top) / rect.height) };
  }
  for (const actor of actors) {
    actor.marker.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.pointerType === 'mouse') return;
      event.preventDefault();
      pointer(event);
      shot(true, actor);
    }, events);
  }

  canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') pointer(e); }, events);
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer(e);
    shot(e.pointerType === 'touch');
  }, events);
  window.addEventListener('keydown', (e) => {
    if (run?.phase !== 'active' || (e.target instanceof HTMLElement && e.target.closest('button, a'))) return;
    if (moveKeys.includes(e.code)) { e.preventDefault(); keys.add(e.code); }
    if (e.code === 'Space' || e.code === 'KeyZ') {
      e.preventDefault();
      if (!e.repeat) e.code === 'Space' ? shot() : zoom();
    }
  }, events);
  window.addEventListener('keyup', (e) => keys.delete(e.code), events);
  window.addEventListener('blur', () => keys.clear(), events);

  engine.runRenderLoop(() => {
    const elapsed = document.hidden ? 0 : Math.min(1, engine.getDeltaTime() / 1000);
    const dt = Math.min(0.1, elapsed);
    idle += dt;
    if (run?.phase === 'active') {
      movementTime += dt;
      advance(run, elapsed);
      if (run.phase !== 'active') finish();
    }
    const active = run?.phase === 'active';
    const time = active ? movementTime : idle;
    const speed = active ? missions[run!.mode].speed + (run!.mode === 'free' ? Math.min(0.9, time / 130) : 0) : 0.55;
    aim.x = clamp(aim.x + (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * dt * 0.42);
    aim.y = clamp(aim.y + (Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))) * dt * 0.42);
    cross.style.left = `${aim.x * 100}%`;
    cross.style.top = `${aim.y * 100}%`;
    const transform = camera.getViewMatrix().multiply(camera.getProjectionMatrix());

    for (const [i, a] of actors.entries()) {
      if (a.cooldown > 0) {
        a.cooldown -= elapsed;
        if (a.cooldown <= 0) a.respawns++;
      }
      a.actor.setEnabled(a.cooldown <= 0);
      const column = i % 3;
      const lane = Math.floor(i / 3);
      const phase = i * 3.17 + a.respawns * 1.46;
      const traversal = time * speed * 1.1 + phase;
      a.actor.position.set((column - 1) * 5.2 + 2 * Math.sin(traversal), 0, -4 + lane * 6.5 + 0.6 * Math.sin(time * speed + phase));
      a.actor.rotation.y = Math.atan2(2.2 * Math.cos(traversal), 0.6 * Math.cos(time * speed + phase));
      const project = (y: number) => Vector3.Project(a.actor.position.add(new Vector3(0, y, 0)), identity, transform, viewport);
      const head = project(1.85);
      const feet = project(0);
      a.x = (feet.x + head.x) / 2;
      a.y = (feet.y + head.y) / 2;
      a.top = head.y;
      a.bottom = feet.y;
      a.active = a.cooldown <= 0 && a.x > 0.01 && a.x < 0.99 && a.y > 0 && a.y < 1;
      a.marker.hidden = !active || !a.active;
      a.marker.style.left = `${head.x * 100}%`;
      a.marker.style.top = `${head.y * 100}%`;
    }
    if (active && (statusClock += dt) > 0.18) {
      const { mode, score, casualties, hits, cooldown, time } = run!;
      const mission = missions[mode];
      hud.setStats({ Score: score, Hostiles: mode === 'free' ? hits : `${hits}/${mission.goal}`, Civilians: `${casualties}/3`,
        Time: mode === 'free' ? '∞' : Math.max(0, Math.ceil(mission.seconds - time)), Status: cooldown > 0 ? 'Wait' : 'Ready' });
      statusClock = 0;
    }
    scene.render();
  });

  return {
    dispose() {
      dispose.abort();
      engine.stopRenderLoop();
      ui.remove();
      credits.remove();
      scene.dispose();
      hud.dispose();
    },
    getState() {
      return { phase: run?.phase ?? 'menu', run: run && { ...run }, credits: profile.credits, equipped: profile.equipped,
        actors: actors.filter(a => a.active).map(({ kind, x, y }) => ({ kind, x, y })) };
    },
  };
};
