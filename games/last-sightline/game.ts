import{newEscapePlan,armEscape,chooseEscape,escapePosition}from'./evasion';
import {createEncounter,advanceEncounter,downSuspect,escapeSuspect,HOSTILE_SLOTS,type Encounter} from './encounter';
import {setLoadingMessage} from './loading';
import { panScopedAim, UNSCOPED_FOV, SCOPED_FOV } from './scope-aim';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Camera } from '@babylonjs/core/Cameras/camera';
import { Vector3, Matrix } from '@babylonjs/core/Maths/math.vector';
import { Viewport } from '@babylonjs/core/Maths/math.viewport';
import { createAudio } from '@shared/audio';
import { createScene } from '@shared/engine';
import { addCreditsLink, assetUrl } from '@shared/library';
import { loadModel } from '@shared/models';
import { getHighScore, submitHighScore } from '@shared/storage';
import type { GameFactory } from '@shared/types';
import { advance, begin, buy, fire, pickTarget, readProfile, reward, weapons } from './logic';
import type { Mode, Run, Target, Weapon } from './logic';
import { createCity, cameraSpot, streetFocus } from './city';
import { loadPeople } from '../harbor-city/people';
import { along, escapeRoutes, escapeSpeed, sidewalkRoutes } from './street';
import { createShotEffects } from '../harbor-city/shot-effects';
import { newReaction, alertReaction, advanceReaction, coverIntersection, PURSUIT_COVER } from './reactions';
import { equipSuspect } from './suspect-weapon';
import {pickMarkerMemory, TOUCH_MARKER_SIZE, type MarkerStamp} from './touch-target';
import './style.css';

const slug = 'last-sightline';
const saveKey = 'arcade:last-sightline:profile';
const markerText = { hostile: '◆', civilian: '○' };
const layout: Target[] = [...Array<Target>(HOSTILE_SLOTS).fill('hostile'), ...Array<Target>(22).fill('civilian')];
const viewport = new Viewport(0, 0, 1, 1);
const identity = Matrix.Identity();
const moveKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export const createGame: GameFactory = async ({ engine, canvas, hud }) => {
  const root = canvas.parentElement!;
  const audio = createAudio();
  const credits = addCreditsLink(root);
  const params=new URLSearchParams(location.search);
  const quality = params.get('quality');
  const low = quality === 'low' || (quality !== 'high' && /swiftshader|llvmpipe|software/i.test(String(engine.getGlInfo().renderer)));
  if (low) engine.setHardwareScalingLevel(Math.max(2, engine.getHardwareScalingLevel()));
  const scene = createScene(engine, '#9fd0ff');
  const camera = new FreeCamera('rooftop', cameraSpot.clone(), scene);
  camera.fovMode = Camera.FOVMODE_HORIZONTAL_FIXED;
  camera.fov = UNSCOPED_FOV;
  camera.inertia = 0;
  camera.minZ = 0.15;
  camera.maxZ = 700;
  camera.setTarget(streetFocus);
  setLoadingMessage('Loading the city, crowd and animations…');
  const skins = ['male-adult-01', 'male-adult-05', 'business-male-01', 'construction-male-01', 'female-adult-01', 'business-female-01'];
  const [city, people, pistol] = await Promise.all([
    createCity(scene, low),
    loadPeople(scene, skins, low),
    loadModel(scene, assetUrl('weapons/service-pistol.glb')),
  ]);
  hud.showOverlay(null);setLoadingMessage('Preparing the rooftop and first frame…');

  const ui = document.createElement('section');
  ui.className = 'overwatch';
  ui.innerHTML = `
    <div class="ow-markers"></div>
    <div class="ow-scope" aria-hidden="true"><div class="ow-scope-lines"><i></i><b></b><span>3× · MRAD</span></div></div>
    <div class="ow-reticle" aria-hidden="true" hidden></div>
    <div class="ow-card">
      <p class="ow-kicker">HARBOR CITY · ROOFTOP</p>
      <h1>Last Sightline</h1>
      <p>Armed suspects are fleeing through the plaza. Stop them before they reach the alleys, or play an endless pursuit. Keep the crowd safe. Shots alert suspects to take cover and make nearby civilians flee. Nearby impacts can make a suspect switch escape alleys after cover.</p>
      <p class="ow-result" role="status"></p>
      <label class="ow-setting">Pursuit length <select aria-label="Pursuit length"><option value="2">2 suspects · classic</option><option value="4" selected>4 suspects</option><option value="6">6 suspects</option><option value="10">10 suspects</option><option value="endless">Endless · keep spawning</option></select></label><p class="ow-mode-help">Four suspects in staggered groups. Three civilian casualties end a run.</p><div class="ow-missions" aria-label="Missions"></div>
      <span class="ow-wallet" hidden></span>
      <div hidden class="ow-shop" aria-label="Armory"></div>
      <p class="ow-keys">Mouse or arrows aim · Hold mouse to scope · Space fires while aiming · Z toggles scope</p>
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
    const skin = kind === 'hostile' ? (index % 2 === 0 ? 'male-adult-05' : 'business-male-01') : skins[(index - HOSTILE_SLOTS) % skins.length]!;
    const person = people.spawn(skin, `pedestrian-${index}`);
    const actor = person.root;
    person.play(kind === 'hostile' ? 'run' : 'walk', kind === 'hostile' ? escapeSpeed / 2.9 : (0.85 + (index % 4) * 0.1) / 1.6);
    const weapon = kind === 'hostile' ? equipSuspect(person, pistol) : undefined;
    const shadow = city.shadow(`pedestrian-shadow-${index}`);
    const marker = document.createElement('button');
    marker.type = 'button';
    marker.tabIndex = -1;
    marker.className = `ow-marker ow-${kind}`;
    marker.setAttribute('aria-label', kind === 'hostile' ? 'Hostile target' : 'Civilian target');
    marker.textContent = markerText[kind];
    markers.append(marker);
    return { actor, person, shadow, marker, kind, weapon, reaction:newReaction(kind==='hostile'?0:(index-HOSTILE_SLOTS)*6.7),escape:newEscapePlan(), covered:false, trail:[] as MarkerStamp[], downAt: -1, x: 0, y: 0, top: 0, bottom: 0, cooldown: 0, respawns: 0, active: false };
  });

  let run: Run | undefined;
  let encounter:Encounter|undefined;
  const settings=ui.querySelector<HTMLSelectElement>('select')!;
  settings.addEventListener('change',()=>{ui.querySelector('.ow-mode-help')!.textContent=settings.value==='endless'?'Endless suspects respawn after falling or escaping. Three civilian casualties end the run.':`${settings.value} suspects in staggered groups. Stop them before escape; protect civilians.`;});
  let zoomed = false, zoomHeld = false;
  let shotLife = 0, shotCount = 0;
  let lastShot: {blocked:boolean;point:number[];marked:boolean}|undefined;
  const effects = createShotEffects(scene);
  let wasScoped = false;
  let pointerPosition = { x: 0.5, y: 0.5 };
  function aimRay(x: number, y: number) {
    camera.getViewMatrix(true);
    camera.getProjectionMatrix(true);
    return scene.createPickingRay(x * engine.getRenderWidth() * engine.getHardwareScalingLevel(), y * engine.getRenderHeight() * engine.getHardwareScalingLevel(), Matrix.Identity(), camera);
  }
  function aimPoint() {
    const ray = aimRay(aim.x, aim.y);
    return scene.pickWithRay(ray, mesh => mesh.isPickable && mesh.isEnabled() && mesh.isVisible)?.pickedPoint ?? ray.origin.add(ray.direction.scale(80));
  }
  function pan(dx: number, dy: number) {
    const next = panScopedAim({yaw: camera.rotation.y, pitch: camera.rotation.x}, dx, dy, engine.getAspectRatio(camera));
    camera.rotation.set(next.pitch, next.yaw, 0);
    camera.getViewMatrix(true);
  }
  function applyZoom() {
    const enabled = zoomed || zoomHeld;
    if (enabled && !wasScoped) {
      // Centre the rifle on the exact direction under the pointer before changing FOV.
      const ray = aimRay(aim.x, aim.y);
      camera.setTarget(camera.position.add(ray.direction.scale(100)));
      aim = { x: 0.5, y: 0.5 };
    }
    wasScoped = enabled;
    camera.fov = enabled ? SCOPED_FOV : UNSCOPED_FOV;
    camera.getViewMatrix(true);
    camera.getProjectionMatrix(true);
    zoomButton.setAttribute('aria-pressed', String(enabled));
    ui.classList.toggle('ow-scoped', enabled);
    canvas.style.cursor = run?.phase === 'active' ? 'none' : '';
  }
  let statusClock = 0;
  let aim = { x: 0.5, y: 0.5 };
  let idle = 0;
  let movementTime = 0, frameSeconds=0, renderFrame=0;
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
    const goal=settings.value==='endless'?null:Number(settings.value);
    encounter=createEncounter(goal);
    run = begin(goal===null?'free':mode, profile.equipped,goal??Infinity);
    city.lighting(16.4);
    aim = { x: 0.5, y: 0.5 };
    movementTime = 0;lastShot=undefined;
    camera.setTarget(streetFocus);
    pointerPosition = { x: 0.5, y: 0.5 };
    wasScoped = false;
    for (const actor of actors) {
      actor.cooldown = 0; actor.downAt = -1; actor.person.play(actor.kind === 'hostile' ? 'run' : 'walk', actor.kind === 'hostile' ? escapeSpeed / 2.9 : (0.85 + (actors.indexOf(actor) % 4) * 0.1) / 1.6);
      actor.respawns = 0;
      actor.escape=newEscapePlan();actor.reaction=newReaction(actor.kind==='hostile'?0:(actors.indexOf(actor)-HOSTILE_SLOTS)*6.7);actor.covered=false;actor.trail=[];
    }
    zoomed = false; zoomHeld = false; applyZoom();
    statusClock = 1;
    feedback.textContent = 'Hold mouse to scope · Space fires while aiming · Z toggles scope';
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
    zoomed = zoomHeld = false; applyZoom();
    hud.setStats({});
    panel.hidden = false;
    armory();
    missionList.querySelector('button')?.focus();
  }

  button('Start pursuit', () => start('shift'), missionList, 'Choose a length · protect civilians');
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

  function projectBounds(a: (typeof actors)[number], transform: Matrix) {
    const project = (y: number) => Vector3.Project(a.actor.position.add(new Vector3(0, y, 0)), identity, transform, viewport);
    const slot=a.kind==='hostile'?encounter?.slots[actors.indexOf(a)]:undefined;
    if(a.downAt>=0||!a.actor.isEnabled()||(a.kind==='hostile'&&encounter&&slot?.phase!=='active')){a.active=false;return;}
    const headHeight=a.reaction.coverTime>0?1.05:1.85;
    const head = project(headHeight);
    a.covered=!!coverIntersection(camera.position,a.actor.position.add(new Vector3(0,headHeight,0)));
    const feet = project(0);
    a.x = (feet.x + head.x) / 2;
    a.y = (feet.y + head.y) / 2;
    a.top = head.y;
    a.bottom = feet.y;
    a.active = a.cooldown <= 0 && a.x > 0.01 && a.x < 0.99 && a.y > 0 && a.y < 1;
  }

  function shot(touch = false, marked?: (typeof actors)[number]) {
    if (!run || run.phase !== 'active') return;
    if(!zoomed&&!zoomHeld){feedback.textContent='Enter aim mode: hold mouse or press Z before firing';if(touch){zoomed=true;applyZoom();}return;}
    // Input may pan or zoom between render frames. Hit tests must use the current camera.
    const transform = camera.getViewMatrix(true).multiply(camera.getProjectionMatrix(true));
    for (const a of actors) if (a.downAt < 0) projectBounds(a, transform);
    const intent=marked??(touch?pickMarkerMemory(actors.filter(a=>a.kind==='hostile'&&a.downAt<0),aim,canvas.clientWidth,canvas.clientHeight,renderFrame,performance.now()):undefined);
    // A marker tap that left the viewport must not fall through to a civilian underneath it.
    const candidate = intent ? (intent.active?intent:undefined) : pickTarget(actors, aim, canvas.clientWidth, canvas.clientHeight, touch);
    const ray=intent?aimRay(intent.x,intent.top+(intent.bottom-intent.top)*.15):aimRay(aim.x,aim.y);
    const depth=candidate&&Math.abs(ray.direction.z)>1e-6?(candidate.actor.position.z-ray.origin.z)/ray.direction.z:80;
    const endpoint=candidate?ray.origin.add(ray.direction.scale(Math.max(0,depth))):aimPoint();
    const cover=coverIntersection(ray.origin,endpoint);
    const hit=cover?undefined:candidate;
    const outcome = fire(run, hit?.kind);
    if (outcome === 'cooldown') return;
    if (hit) {
      hit.active = false;
      hit.cooldown = Infinity;
      hit.downAt = idle;
      if(hit.kind==='hostile'&&encounter)downSuspect(encounter,actors.indexOf(hit));
    }
    const destination = cover ? new Vector3(cover.x,cover.y,cover.z) : endpoint;
    lastShot={blocked:!!cover,point:destination.asArray(),marked:!!intent};
    for(const [index,a] of actors.entries())if(a.downAt<0&&a.actor.isEnabled()){const distance=Math.hypot(a.actor.position.x-destination.x,a.actor.position.z-destination.z);alertReaction(a.reaction,a.kind,distance);if(a.kind==='hostile')armEscape(a.escape,index%2,a.reaction.distance,distance);}
    const direction = destination.subtract(camera.position).normalize();
    const origin = camera.position.add(direction.scale(1.4)).add(camera.getDirection(Vector3.Right()).scale(0.18)).add(new Vector3(0, -0.14, 0));
    effects.fire(origin,destination,hit?'flesh':destination.y<.4?'ground':cover?'concrete':'metal',destination.y<.4?Vector3.Up():new Vector3(0,0,-1));
    shotLife = 0.18;
    shotCount++;
    ui.classList.remove('ow-fired');
    void ui.offsetWidth;
    ui.classList.add('ow-fired');
    audio.unlock(); audio.noise(0.15, 0.4, 2000); audio.blip(95, 0.12, { slideTo: 35, gain: 0.18 });
    feedback.textContent = cover ? 'Concrete blocks the shot · wait for a clear sightline' : outcome === 'hostile' ? 'Hostile stopped · +40' : outcome === 'civilian' ? 'Civilian hit · −50' : 'Miss · −5';
    statusClock = 1;
    if (run.phase !== 'active') finish();
  }

  function pointer(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    const next = { x: clamp((event.clientX - rect.left) / rect.width), y: clamp((event.clientY - rect.top) / rect.height) };
    if (wasScoped && event.pointerType !== 'touch') {
      pan(next.x - pointerPosition.x, next.y - pointerPosition.y);
      aim = { x: 0.5, y: 0.5 };
    } else aim = next;
    pointerPosition = next;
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
    frameSeconds=elapsed;renderFrame++;
    idle += elapsed;
    shotLife = Math.max(0, shotLife - elapsed);
    effects.update(elapsed);
    if (shotLife === 0) ui.classList.remove('ow-fired');
    camera.fov = (wasScoped ? SCOPED_FOV : UNSCOPED_FOV) + shotLife * 0.1;
    if (run?.phase === 'active') {
      movementTime += elapsed;
      const cooldown = run.cooldown;
      advance(run, elapsed);
      for(const index of advanceEncounter(encounter!,elapsed)){
        const a=actors[index]!;a.downAt=-1;a.cooldown=0;a.respawns=encounter!.slots[index]!.generation-1;a.reaction=newReaction();a.escape=newEscapePlan();a.trail=[];a.covered=false;
      }
      run.cooldown = Math.max(0, cooldown - elapsed);
      if (run.phase !== 'active') finish();
    }
    const active = run?.phase === 'active';
    const time = run ? movementTime : idle % 12;
    city.moveTraffic(time);
    const dx = (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * dt * 0.42;
    const dy = (Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))) * dt * 0.42;
    if (wasScoped) { if (dx || dy) pan(dx, dy); aim = { x: 0.5, y: 0.5 }; }
    else { aim.x = clamp(aim.x + dx); aim.y = clamp(aim.y + dy); }
    cross.style.left = `${aim.x * 100}%`;
    cross.style.top = `${aim.y * 100}%`;
    const transform = camera.getViewMatrix().multiply(camera.getProjectionMatrix());

    for (const [i, a] of actors.entries()) {
      if (a.cooldown > 0) {
        a.cooldown -= elapsed;
        if (a.cooldown <= 0) a.respawns++;
      }
      const slot=a.kind==='hostile'?encounter?.slots[i]:undefined;
      if(a.kind==='hostile'&&((slot&&slot.phase==='waiting')||(!encounter&&i>=2))){a.actor.setEnabled(false);a.shadow.setEnabled(false);a.active=false;a.marker.hidden=true;continue;}
      a.actor.setEnabled(true);
      if (a.downAt >= 0) {
        a.person.fall(idle - a.downAt);
        a.marker.hidden = true;
        a.active = false;
        continue;
      }
      const path = a.kind === 'hostile' ? escapeRoutes[i%2]! : sidewalkRoutes[(i - HOSTILE_SLOTS) % sidewalkRoutes.length]!;
      const speed=a.kind==='hostile'?escapeSpeed:0.85+(i%4)*.1;
      if(active)advanceReaction(a.reaction,elapsed,speed,a.kind==='hostile'?PURSUIT_COVER[i%2]!.at:undefined);
      const distance=run?a.reaction.distance:(a.kind==='hostile'?time*speed:(i-HOSTILE_SLOTS)*6.7+time*speed);
      if(active&&a.kind==='hostile')chooseEscape(a.escape,i%2,a.reaction);
      const position = a.kind==='hostile'?escapePosition(i%2,distance,a.escape):along(path,distance);
      const crouched=a.reaction.coverTime>0;
      const fleeing=a.kind==='hostile'||a.reaction.panic>0;
      a.person.play(crouched?'crouch_idle':fleeing?'run':'walk',crouched?1:fleeing?(a.kind==='hostile'?speed:speed*3)/2.9:speed/1.6);
      if (active && a.kind === 'hostile' && a.cooldown === 0 && position.escaped) {
        if(escapeSuspect(encounter!,i)){run!.phase='failed';finish();}
        else{run!.score=Math.max(0,run!.score-5);a.active=false;a.actor.setEnabled(false);a.shadow.setEnabled(false);a.marker.hidden=true;feedback.textContent='Suspect escaped · −5 · more incoming';continue;}
      }
      a.actor.position.set(position.x, 0.12, position.z);
      a.actor.rotation.y = crouched ? Math.atan2(camera.position.x-position.x,camera.position.z-position.z) : position.yaw;
      a.shadow.position.set(position.x, 0.14, position.z);
      a.shadow.setEnabled(a.cooldown <= 0);
      projectBounds(a, transform);
      a.marker.hidden = !active || !a.active || a.covered || a.kind === 'civilian';
      a.marker.style.left = `${a.x * 100}%`;
      a.marker.style.top = `${a.top * 100}%`;
      if(!a.marker.hidden){
        // The coarse-pointer icon is translated up by 74% of its height; retain its painted centre.
        a.trail.push({x:a.x,y:a.top-(.74-.5)*TOUCH_MARKER_SIZE/canvas.clientHeight,frame:renderFrame,time:performance.now()});
      }
      a.trail=a.trail.filter(p=>p.frame>=renderFrame-2&&performance.now()-p.time<=1500);
    }
    if (active && (statusClock += elapsed) > 0.18) {
      const { mode, score, casualties, hits, cooldown, time } = run!;
      hud.setStats({ Score: score, Hostiles: mode === 'free' ? `${hits} · ${encounter!.escaped} escaped` : `${hits}/${run!.goal}`, Civilians: `${casualties}/3`,
        Time: mode === 'free' ? `∞ · ${Math.floor(time)}s` : Math.max(0, Math.ceil(run!.limit - time)), Status: cooldown > 0 ? 'Wait' : actors.some(a=>a.downAt<0&&a.reaction.coverTime>0)?'In cover':'Ready' });
      statusClock = 0;
    }
    scene.render();
  });

  await scene.whenReadyAsync();
  await new Promise<void>(resolve=>scene.onAfterRenderObservable.addOnce(()=>resolve()));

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
      return { city:params.has('inspect')?city.bounds():undefined,encounter:encounter&&{goal:encounter.goal,spawned:encounter.spawned,escaped:encounter.escaped,slots:encounter.slots.map(s=>({...s}))}, frameSeconds, lastShot, crowd:actors.map((a,id)=>({id,kind:a.kind,down:a.downAt>=0,covered:a.covered,animation:a.person.current,world:{x:a.actor.position.x,z:a.actor.position.z},reaction:{...a.reaction},escape:a.kind==='hostile'?{...a.escape}:undefined,weapon:a.weapon?.state()})), sightDirection: aimRay(aim.x, aim.y).direction.asArray(), aim: { ...aim }, camera: { pitch: camera.rotation.x, yaw: camera.rotation.y, position: camera.position.asArray() }, effects: effects.state(), zoomed: zoomed || zoomHeld, shotCount, shotVisible: shotLife > 0, fallen: actors.filter(a => a.downAt >= 0).map(a => ({kind:a.kind, x:a.actor.position.x,z:a.actor.position.z, tilt:a.actor.rotation.x, hipHeight:a.person.root.getChildTransformNodes(false).find(n=>n.name==='Bip01_Pelvis')?.getAbsolutePosition().y})), phase: run?.phase ?? 'menu', run: run && { ...run }, credits: profile.credits, equipped: profile.equipped,
        actors: actors.filter(a => a.active).map(({ kind, x, y, top, bottom, covered, actor, person }) => ({ kind, x, y, top, bottom, covered, world: { x: actor.position.x, z: actor.position.z }, animation: person.current, pose: person.root.getChildTransformNodes(false).find(n => n.name === 'Bip01_R_Calf')?.rotationQuaternion?.asArray() })) };
    },
  };
};
