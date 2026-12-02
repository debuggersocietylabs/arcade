import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Camera } from '@babylonjs/core/Cameras/camera';
import { Vector3, Matrix } from '@babylonjs/core/Maths/math.vector';
import { Viewport } from '@babylonjs/core/Maths/math.viewport';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { createAudio } from '@shared/audio';
import { createScene, emissiveMaterial } from '@shared/engine';
import { addCreditsLink, assetUrl } from '@shared/library';
import { loadModel } from '@shared/models';
import { getHighScore, submitHighScore } from '@shared/storage';
import type { GameFactory } from '@shared/types';
import { advance, begin, buy, fire, missions, pickTarget, readProfile, reward, weapons } from './logic';
import type { Mode, Run, Target, Weapon } from './logic';
import { createCity, cameraSpot, streetFocus } from './city';
import { equipHand, loadPeople } from '../harbor-city/people';
import { along, escapeRoutes, escapeSpeed, sidewalkRoutes } from './street';
import './style.css';

const slug = 'last-sightline';
const saveKey = 'arcade:last-sightline:profile';
const markerText = { hostile: '◆', civilian: '○' };
const layout: Target[] = ['hostile', 'hostile', ...Array<Target>(22).fill('civilian')];
const viewport = new Viewport(0, 0, 1, 1);
const identity = Matrix.Identity();
const moveKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export const createGame: GameFactory = async ({ engine, canvas, hud }) => {
  const root = canvas.parentElement!;
  const audio = createAudio();
  const credits = addCreditsLink(root);
  const quality = new URLSearchParams(location.search).get('quality');
  const low = quality === 'low' || (quality !== 'high' && /swiftshader|llvmpipe|software/i.test(String(engine.getGlInfo().renderer)));
  if (low) engine.setHardwareScalingLevel(Math.max(1.5, engine.getHardwareScalingLevel()));
  const scene = createScene(engine, '#9fd0ff');
  const camera = new FreeCamera('rooftop', cameraSpot.clone(), scene);
  camera.fovMode = Camera.FOVMODE_HORIZONTAL_FIXED;
  camera.fov = 1.18;
  camera.minZ = 0.15;
  camera.maxZ = 700;
  camera.setTarget(streetFocus);
  hud.showOverlay({ title: 'HARBOR ROOFTOP', lines: ['Loading the city and crowd…'] });
  const skins = ['male-adult-01', 'male-adult-05', 'business-male-01', 'construction-male-01', 'female-adult-01', 'business-female-01'];
  const [city, people, pistol] = await Promise.all([
    createCity(scene, low),
    loadPeople(scene, skins, low),
    loadModel(scene, assetUrl('weapons/service-pistol.glb')),
  ]);
  hud.showOverlay(null);

  const ui = document.createElement('section');
  ui.className = 'overwatch';
  ui.innerHTML = `
    <div class="ow-markers"></div>
    <div class="ow-reticle" aria-hidden="true" hidden></div>
    <div class="ow-card">
      <p class="ow-kicker">HARBOR CITY · ROOFTOP</p>
      <h1>Last Sightline</h1>
      <p>Two armed suspects are fleeing through the plaza. Stop both before they reach the alleys. Keep the crowd safe.</p>
      <p class="ow-result" role="status"></p>
      <div class="ow-missions" aria-label="Missions"></div>
      <span class="ow-wallet" hidden></span>
      <div hidden class="ow-shop" aria-label="Armory"></div>
      <p class="ow-keys">Mouse or arrows aim · Hold mouse to scope · Space fires · Z toggles scope</p>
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
    const skin = kind === 'hostile' ? (index === 0 ? 'male-adult-05' : 'business-male-01') : skins[(index - 2) % skins.length]!;
    const person = people.spawn(skin, `pedestrian-${index}`);
    const actor = person.root;
    person.play(kind === 'hostile' ? 'run' : 'walk', kind === 'hostile' ? 0.95 : 0.8);
    if (kind === 'hostile') equipHand(person, pistol);
    const shadow = city.shadow(`pedestrian-shadow-${index}`);
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.tabIndex = -1;
    marker.className = `ow-marker ow-${kind}`;
    marker.setAttribute('aria-label', kind === 'hostile' ? 'Hostile target' : 'Civilian target');
    marker.textContent = markerText[kind];
    markers.append(marker);
    return { actor, person, shadow, marker, kind, downAt: -1, x: 0, y: 0, top: 0, bottom: 0, cooldown: 0, respawns: 0, active: false };
  });

  let run: Run | undefined;
  let zoomed = false, zoomHeld = false;
  let shotLife = 0, shotCount = 0;
  const laserMaterial = emissiveMaterial(scene, 'laser red', '#ff594d');
  const tracerMaterial = emissiveMaterial(scene, 'bullet light', '#fff0b0');
  const laserDot = MeshBuilder.CreateSphere('aim laser', { diameter: 0.075, segments: 6 }, scene);
  laserDot.material = laserMaterial;
  laserDot.isPickable = false;
  const tracer = MeshBuilder.CreateBox('bullet tracer', { width: 0.025, height: 0.025, depth: 1 }, scene);
  tracer.material = tracerMaterial;
  tracer.isPickable = false;
  tracer.setEnabled(false);
  const impact = MeshBuilder.CreateSphere('impact', { diameter: 0.22, segments: 5 }, scene);
  impact.material = tracerMaterial;
  impact.isPickable = false;
  impact.setEnabled(false);
  function aimPoint() {
    const ray = scene.createPickingRay(aim.x * engine.getRenderWidth() * engine.getHardwareScalingLevel(), aim.y * engine.getRenderHeight() * engine.getHardwareScalingLevel(), Matrix.Identity(), camera);
    const picked = scene.pickWithRay(ray, mesh => mesh.isPickable && mesh !== laserDot && mesh !== tracer && mesh !== impact);
    return picked?.pickedPoint ?? ray.origin.add(ray.direction.scale(45));
  }
  function applyZoom() {
    const enabled = zoomed || zoomHeld;
    camera.fov = enabled ? 0.48 : 1.18;
    zoomButton.setAttribute('aria-pressed', String(enabled));
    ui.classList.toggle('ow-scoped', enabled);
  }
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
    applyZoom();
  }

  function start(mode: Mode) {
    run = begin(mode, profile.equipped);
    city.lighting(16.4);
    aim = { x: 0.5, y: 0.5 };
    movementTime = 0;
    for (const actor of actors) {
      actor.cooldown = 0; actor.downAt = -1; actor.person.play(actor.kind === 'hostile' ? 'run' : 'walk', actor.kind === 'hostile' ? 0.95 : 0.8);
      actor.respawns = 0;
    }
    zoomed = false; zoomHeld = false; applyZoom();
    statusClock = 1;
    feedback.textContent = 'Hold mouse to scope · Space fires · Z toggles scope';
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

  button('Start pursuit', () => start('shift'), missionList, 'Two fleeing suspects · protect civilians');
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
      hit.cooldown = Infinity;
      hit.downAt = idle;
    }
    const destination = hit ? hit.actor.position.add(new Vector3(0, 1, 0)) : aimPoint();
    const origin = camera.position.add(new Vector3(0.16, -0.18, 0.45));
    tracer.position.copyFrom(origin.add(destination).scale(0.5));
    tracer.scaling.z = Vector3.Distance(origin, destination);
    tracer.lookAt(destination);
    tracer.setEnabled(true);
    impact.position.copyFrom(destination);
    impact.setEnabled(true);
    shotLife = 0.18;
    shotCount++;
    ui.classList.add('ow-fired');
    audio.unlock(); audio.noise(0.15, 0.4, 2000); audio.blip(95, 0.12, { slideTo: 35, gain: 0.18 });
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
    if (e.pointerType === 'touch') shot(true);
    else { zoomHeld = true; applyZoom(); canvas.focus(); }
  }, events);
  window.addEventListener('pointerup', () => { zoomHeld = false; applyZoom(); }, events);
  window.addEventListener('pointercancel', () => { zoomHeld = false; applyZoom(); }, events);
  window.addEventListener('keydown', (e) => {
    if (run?.phase !== 'active' || (e.target instanceof HTMLElement && e.target.closest('button, a'))) return;
    if (moveKeys.includes(e.code)) { e.preventDefault(); keys.add(e.code); }
    if (e.code === 'Space' || e.code === 'KeyZ') {
      e.preventDefault();
      if (!e.repeat) e.code === 'Space' ? shot() : zoom();
    }
  }, events);
  window.addEventListener('keyup', (e) => keys.delete(e.code), events);
  window.addEventListener('blur', () => { keys.clear(); zoomHeld = false; applyZoom(); }, events);

  engine.runRenderLoop(() => {
    const elapsed = document.hidden ? 0 : Math.min(1, engine.getDeltaTime() / 1000);
    const dt = Math.min(0.1, elapsed);
    idle += dt;
    shotLife = Math.max(0, shotLife - dt);
    if (shotLife === 0) { tracer.setEnabled(false); impact.setEnabled(false); ui.classList.remove('ow-fired'); }
    laserDot.setEnabled(run?.phase === 'active');
    if (run?.phase === 'active') {
      laserDot.position.copyFrom(aimPoint());
      const distance = Vector3.Distance(camera.position, laserDot.position);
      laserDot.setEnabled(distance > 3);
      laserDot.scaling.setAll(Math.min(1, distance / 15));
    }
    if (run?.phase === 'active') {
      movementTime += dt;
      const cooldown = run.cooldown;
      advance(run, dt);
      run.cooldown = Math.max(0, cooldown - elapsed);
      if (run.phase !== 'active') finish();
    }
    const active = run?.phase === 'active';
    const time = run ? movementTime : idle % 12;
    city.moveTraffic(time);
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
      a.actor.setEnabled(true);
      if (a.downAt >= 0) {
        a.person.fall(idle - a.downAt);
        a.marker.hidden = true;
        a.active = false;
        continue;
      }
      const path = a.kind === 'hostile' ? escapeRoutes[i]! : sidewalkRoutes[(i - 2) % sidewalkRoutes.length]!;
      const distance = a.kind === 'hostile' ? time * escapeSpeed : ((i - 2) * 6.7 + time * (0.85 + (i % 4) * 0.1));
      const position = along(path, distance);
      if (active && a.kind === 'hostile' && a.cooldown === 0 && position.escaped) {
        run!.phase = 'failed';
        finish();
      }
      a.actor.position.set(position.x, 0.12, position.z);
      a.actor.rotation.y = position.yaw;
      a.shadow.position.set(position.x, 0.14, position.z);
      a.shadow.setEnabled(a.cooldown <= 0);
      const project = (y: number) => Vector3.Project(a.actor.position.add(new Vector3(0, y, 0)), identity, transform, viewport);
      const head = project(1.85);
      const feet = project(0);
      a.x = (feet.x + head.x) / 2;
      a.y = (feet.y + head.y) / 2;
      a.top = head.y;
      a.bottom = feet.y;
      a.active = a.cooldown <= 0 && a.x > 0.01 && a.x < 0.99 && a.y > 0 && a.y < 1;
      a.marker.hidden = !active || !a.active || a.kind === 'civilian';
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
      audio.dispose();
      scene.dispose();
      hud.dispose();
    },
    getState() {
      return { zoomed: zoomed || zoomHeld, shotCount, shotVisible: shotLife > 0, fallen: actors.filter(a => a.downAt >= 0).map(a => ({kind:a.kind, x:a.actor.position.x,z:a.actor.position.z, tilt:a.actor.rotation.x})), phase: run?.phase ?? 'menu', run: run && { ...run }, credits: profile.credits, equipped: profile.equipped,
        actors: actors.filter(a => a.active).map(({ kind, x, y, actor, person }) => ({ kind, x, y, world: { x: actor.position.x, z: actor.position.z }, animation: person.current, pose: person.root.getChildTransformNodes(false).find(n => n.name === 'Bip01_R_Calf')?.rotationQuaternion?.asArray() })) };
    },
  };
};
