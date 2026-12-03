import {advanceFrame} from './frame';
import {newFootInput,pressFootKey,releaseFootKey,aimHeld,resetFootInput} from './desktop-controls';
import {restartAfterDeath} from './law';
import {createStatusView} from './status-view';
import { aimFromCamera } from './aim';
import { createAimView } from './aim-view';
import { createTrainingView, trainingBarrierPlacements } from './training-view';
import { TRAINING_TARGETS, TRAINING_YARD } from './training';
import { setLoadingMessage } from './loading';
import { createStoresView } from './stores-view';
import { purchase, deliverVehicle, STORES, type OfferId } from './stores';
import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Axis } from '@babylonjs/core/Maths/math.axis';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { SpotLight } from '@babylonjs/core/Lights/spotLight';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Scene } from '@babylonjs/core/scene';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { createScene, emissiveMaterial, litMaterial } from '@shared/engine';
import { createInput } from '@shared/input';
import { createAudio, type Voice } from '@shared/audio';
import { loadModel } from '@shared/models';
import { addCreditsLink, assetUrl } from '@shared/library';
import { FEMALE_SKINS, MALE_SKINS, OFFICER_SKINS, PLAYER_SKIN, equipHand, loadPeople, type Actor } from './people';
import { Rng } from '@shared/rng';
import { getHighScore, submitHighScore } from '@shared/storage';
import type { GameContext, GameFactory, GameInstance } from '@shared/types';
import {
  BLOCK, BLOCKS, HALF, PITCH, ROAD, VEHICLE_SPECS, WORLD_LIMIT, blockCenter, controlledVehicle, createState, focus, interact,
  nearestEnterable, resolveBuildings, roadLine, type Controls, type VehicleKind,
} from './logic';
import { clockText, lightingAt } from './daynight';
import { JOB_INFO } from './missions';
import { SIDEWALK_R } from './traffic';
import { hijack } from './hijack';
import { buildCityMesh, createFacade, modelBounds, thinInstanceModel } from './art';
import { createUi } from './ui';
import { createSkyDome } from './skydome';
import { Z_MIN } from './layout';
import { CONTAINER_COLORS, harborLayout, QUAY_START, WATER_DEPTH } from './harbor';
import { createLawView } from './lawview';
import { addHeat, cycleWeapon, fire, startReload, switchWeapon, giveWeapon, WEAPONS, WEAPON_ORDER, stars as starsNow } from './law';
import { loadSave, writeSave } from './save';
import { PAINT_COST, SHOP_RADIUS, tryPaint } from './shop';
import { GARAGE_RADIUS, buyUpgrade, inGarage, type UpgradeKind, UPGRADE_INFO } from './garage';
import { SIGNAL_COLOR, signalFor } from './lights';
import { Color3 as C3 } from '@babylonjs/core/Maths/math.color';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';

import treesUrl from './assets/nature/trees.glb?url';
import treesTallUrl from './assets/nature/trees-tall.glb?url';
import lightUrl from './assets/props/streetlight.glb?url';
import bushUrl from './assets/props/bush.glb?url';
import dumpsterUrl from './assets/props/dumpster.glb?url';
import fountainUrl from './assets/props/fountain.glb?url';
import towerUrl from './assets/props/water-tower.glb?url';
import coinUrl from './assets/props/coin.glb?url';
import garageUrl from './assets/buildings/garage.glb?url';
const lib = (name: string, map = 'color') => assetUrl(`textures/${name}/${map}.jpg`);

const SLUG = 'harbor-city';
const BUILDING_TINTS = ['#e4ebf5', '#f3dccb', '#d3dbe8', '#e6dff2', '#c7dad8', '#f0e4b8'];

/** glTF model scale + ground offset per vehicle kind (native models are tiny). */
const CAR_MODEL: Record<VehicleKind, { url: string; scale: number; lift: number; yaw: number }> = {
  sedan: { url: assetUrl('vehicles/fairheaven-sedan.glb'), scale: 1, lift: 0, yaw: -Math.PI / 2 },
  hatch: { url: assetUrl('vehicles/kiri-hatchback.glb'), scale: 1, lift: 0, yaw: -Math.PI / 2 },
  wagon: { url: assetUrl('vehicles/fairheaven-wagon.glb'), scale: 1, lift: 0, yaw: -Math.PI / 2 },
  taxi: { url: assetUrl('vehicles/fairheaven-taxi.glb'), scale: 1, lift: 0, yaw: -Math.PI / 2 },
  truck: { url: assetUrl('vehicles/lct-van.glb'), scale: 1, lift: 0, yaw: -Math.PI / 2 },
  bike: { url: assetUrl('vehicles/classic-motorcycle.glb'), scale: 1, lift: 0, yaw: 0 },
};

interface CarView { holder: TransformNode; wheels: TransformNode[]; blob: Mesh; body: AbstractMesh[]; painted: boolean }

export const createGame: GameFactory = async ({ engine, canvas, hud }: GameContext): Promise<GameInstance> => {
  const params = new URLSearchParams(location.search);
  const renderer = String(engine.getGlInfo().renderer ?? '');
  const lowQuality = params.get('quality') === 'low' || (params.get('quality') !== 'high' && /swiftshader|llvmpipe|software/i.test(renderer));
  if (lowQuality) engine.setHardwareScalingLevel(2); // render at half resolution without a GPU
  const scene = createScene(engine, '#9fd0ff');
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogStart = 90;
  scene.fogEnd = 340;

  const hemi = new HemisphericLight('sky', new Vector3(0, 1, 0), scene);
  hemi.groundColor = new Color3(0.42, 0.4, 0.38);
  const sun = new DirectionalLight('sun', new Vector3(-0.5, -1, -0.35), scene);
  const headlights = new SpotLight('headlights', Vector3.Zero(), Vector3.Forward(), 0.9, 6, scene);
  headlights.intensity = 0;
  headlights.diffuse = new Color3(1, 0.95, 0.8);
  const skyDome = createSkyDome(scene);
  const glow = lowQuality ? null : new GlowLayer('glow', scene, { blurKernelSize: 24 });
  if (glow) glow.intensity = 0.5;

  const camera = new UniversalCamera('cam', new Vector3(0, 5, -8), scene);
  camera.minZ = 0.3;
  camera.maxZ = 700;
  camera.fov = 0.9;

  const seedParam = Number(params.get('seed'));
  const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 1;
  const state = createState(seed);
  const hourParam = params.get('time');
  if (hourParam !== null && Number.isFinite(Number(hourParam))) state.world.hour = Number(hourParam);

  // Persisted progress: cash, jobs done and car paint survive reloads.
  const save = loadSave();
  state.cash = save.cash;
  for (const weapon of save.ownedWeapons) giveWeapon(state.world.law,weapon);
  if(save.arsenal) {
    const law=state.world.law;
    for(const id of WEAPON_ORDER) if(law.owned[id] && save.arsenal[id]) law.stash[id]={...save.arsenal[id]!};
    if(save.equipped && law.owned[save.equipped]) law.weapon=save.equipped;
    const slot=save.arsenal[law.weapon];
    if(slot) {law.ammo=slot.ammo;law.reserve=slot.reserve;}
  }
  for (const kind of save.ownedVehicles) if(deliverVehicle(state,kind)) state.ownedVehicles.push(kind);
  state.world.missions.deliveries = save.deliveries;
  state.world.missions.earned = save.earned;
  state.upgrades = { ...save.upgrades };
  const forceRain = params.get('rain');
  if (forceRain !== null && Number.isFinite(Number(forceRain))) state.world.rainOverride = Math.max(0, Math.min(1, Number(forceRain)));

  setLoadingMessage('Loading people, vehicles and street details…');

  // ---------------- models ----------------
  const kinds = Object.keys(CAR_MODEL) as VehicleKind[];
  const pedCount = lowQuality ? 8 : 30;
  const pedSkins = Array.from({ length: pedCount }, (_, i) => (i % 3 === 2 ? FEMALE_SKINS[(i / 3 | 0) % FEMALE_SKINS.length]! : MALE_SKINS[(i - (i / 3 | 0)) % MALE_SKINS.length]!));
  const [people, carList, policeModel, pistolModel, smgModel, shotgunModel, batModel, pierModel, buoyModel, trees, treesTall, lamp, bush, dumpster, fountain, tower, coin, garageModel, libBench, libHydrant, libTrash, libBox, libBarrier] = (await Promise.all([
    loadPeople(scene, [PLAYER_SKIN, ...OFFICER_SKINS, ...new Set(pedSkins)], lowQuality),
    // Low quality (and machines without a GPU) uses the low-detail vehicles: far fewer triangles and draw calls.
    Promise.all(kinds.map((k) => loadModel(scene, lowQuality ? CAR_MODEL[k].url.replace(/\.glb$/, '.lod.glb') : CAR_MODEL[k].url))),
    loadModel(scene, assetUrl(`vehicles/fairheaven-police${lowQuality ? '.lod' : ''}.glb`)),
    loadModel(scene, assetUrl('weapons/service-pistol.glb')),
    loadModel(scene, assetUrl('weapons/compact-smg.glb')),
    loadModel(scene, assetUrl('weapons/shotgun.glb')),
    loadModel(scene, assetUrl('weapons/baseball-bat.glb')),
    loadModel(scene, assetUrl('props/modular-wooden-pier.glb')),
    loadModel(scene, assetUrl('props/ocean-buoy.glb')),
    ...[treesUrl, treesTallUrl, lightUrl, bushUrl, dumpsterUrl, fountainUrl, towerUrl, coinUrl, garageUrl].map((u) => loadModel(scene, u)),
    ...['props/painted-wooden-bench.glb', 'props/fire-hydrant.glb', 'props/metal-trash-can.glb', 'props/utility-box-01.glb', 'props/concrete-road-barrier.glb'].map((f) => loadModel(scene, assetUrl(f))),
  ] as unknown[])) as [Awaited<ReturnType<typeof loadPeople>>, AssetContainer[], ...AssetContainer[]];
  if (!people) throw new Error('people failed to load');
  const carModels: Record<string, AssetContainer> = Object.fromEntries(kinds.map((k, i) => [k, carList[i]!]));

  // ---------------- ground, roads, sidewalks ----------------
  const tex = (url: string, u: number, v: number) => {
    const t = new Texture(url, scene);
    t.uScale = u; t.vScale = v; t.anisotropicFilteringLevel = lowQuality ? 1 : 8;
    return t;
  };
  const span = HALF * 2 + ROAD * 3;
  const ground = MeshBuilder.CreateGround('ground', { width: span + 400, height: span + 400 }, scene);
  const asphalt = litMaterial(scene, 'asphalt', '#ffffff', 0);
  asphalt.diffuseTexture = tex(lib('road-asphalt'), (span + 400) / 8, (span + 400) / 8);
  asphalt.bumpTexture = tex(lib('road-asphalt', 'normal'), (span + 400) / 8, (span + 400) / 8);
  asphalt.diffuseColor = new Color3(0.8, 0.8, 0.8);
  ground.material = asphalt;
  const lineMat = emissiveMaterial(scene, 'lane', '#f3e9a6');
  const whiteMat = emissiveMaterial(scene, 'zebra', '#a9acb4');

  const thin = (proto: Mesh, matrices: Matrix[]) => {
    for (const m of matrices) proto.thinInstanceAdd(m, false);
    proto.thinInstanceBufferUpdated('matrix'); // without this, late-created sets can fail to upload
    proto.thinInstanceRefreshBoundingInfo(true);
    proto.alwaysSelectAsActiveMesh = true;
    proto.freezeWorldMatrix();
    return proto;
  };

  const sidewalkBlocks: Matrix[] = [], parkBlocks: Matrix[] = [];
  const parkKeys = new Set(state.parks.map((p) => `${p.x},${p.z}`));
  for (let i = 0; i < BLOCKS; i++) {
    for (let k = 0; k < BLOCKS; k++) {
      const x = blockCenter(i), z = blockCenter(k);
      (parkKeys.has(`${x},${z}`) ? parkBlocks : sidewalkBlocks).push(Matrix.Translation(x, 0.1, z));
    }
  }
  const sidewalkProto = MeshBuilder.CreateBox('sidewalk', { width: BLOCK, height: 0.2, depth: BLOCK }, scene);
  const paving = litMaterial(scene, 'paving', '#ffffff', 0);
  paving.diffuseTexture = tex(lib('sidewalk-paving'), 5, 5);
  paving.bumpTexture = tex(lib('sidewalk-paving', 'normal'), 5, 5);
  sidewalkProto.material = paving;
  thin(sidewalkProto, sidewalkBlocks);
  const parkProto = MeshBuilder.CreateBox('park', { width: BLOCK, height: 0.2, depth: BLOCK }, scene);
  const grass = litMaterial(scene, 'grass', '#ffffff', 0);
  grass.diffuseTexture = tex(lib('grass'), 5, 5);
  grass.bumpTexture = tex(lib('grass', 'normal'), 5, 5);
  parkProto.material = grass;
  thin(parkProto, parkBlocks);

  // Dashed centre lines (skipping intersections) and zebra crossings at every junction.
  const dashZ: Matrix[] = [], dashX: Matrix[] = [], zebraZ: Matrix[] = [], zebraX: Matrix[] = [];
  for (let j = 0; j <= BLOCKS; j++) {
    const line = roadLine(j);
    for (let t = -HALF; t <= HALF; t += 8) {
      const nearCross = Array.from({ length: BLOCKS + 1 }, (_, q) => Math.abs(t - roadLine(q))).some((d) => d < ROAD / 2 + 1);
      if (nearCross) continue;
      dashZ.push(Matrix.Translation(line, 0.03, t));
      dashX.push(Matrix.Translation(t, 0.03, line));
    }
    for (let q = 0; q <= BLOCKS; q++) {
      const cx = line, cz = roadLine(q);
      for (let s = -4.9; s <= 5; s += 1.4) {
        for (const side of [-1, 1]) {
          zebraZ.push(Matrix.Translation(cx + s, 0.035, cz + side * 8.4)); // crossing the N-S road
          zebraX.push(Matrix.Translation(cx + side * 8.4, 0.035, cz + s)); // crossing the E-W road
        }
      }
    }
  }
  const mk = (name: string, w: number, d: number, mat: typeof lineMat) => {
    const m = MeshBuilder.CreateBox(name, { width: w, height: 0.02, depth: d }, scene);
    m.material = mat;
    return m;
  };
  thin(mk('dashZ', 0.3, 3, lineMat), dashZ);
  thin(mk('dashX', 3, 0.3, lineMat), dashX);
  thin(mk('zebraZ', 0.7, 2.6, whiteMat), zebraZ);
  thin(mk('zebraX', 2.6, 0.7, whiteMat), zebraX);

  // ---------------- buildings (one merged mesh with lit windows) ----------------
  const facade = createFacade(scene, seed);
  // Downtown towers: library models in high quality; low quality (software GL) keeps cheap procedural facades.
  const towerSlabs = lowQuality ? state.towers.map((t) => ({ x: t.x, z: t.z, w: t.w, d: t.d, h: t.h, tint: 2 })) : [];
  const city = buildCityMesh(scene, [...state.buildings.filter((b) => !b.prop), ...towerSlabs], BUILDING_TINTS);
  city.material = facade.material;
  const towerMats: PBRMaterial[] = [];
  if (!lowQuality) {
    setLoadingMessage('Raising the downtown towers…');
    const pack = await loadModel(scene, assetUrl('buildings/downtown-towers.glb'));
    pack.addAllToScene();
    const roots = new Map(pack.transformNodes.filter((n) => n.name.startsWith('tower-')).map((n) => [n.name.slice(6), n]));
    for (const r of roots.values()) r.setEnabled(false);
    state.towers.forEach((t, n) => {
      const src = roots.get(t.model);
      if (!src) return;
      const copy = src.clone(`tower${n}`, null)!;
      copy.setEnabled(true);
      copy.getChildMeshes().forEach((m) => m.setEnabled(true));
      copy.position.set(t.x, 0, t.z);
      copy.rotationQuaternion = null;
      copy.rotation.set(0, t.yaw, 0);
      copy.scaling.setAll(t.scale);
    });
    for (const m of pack.materials) { const pm = m as PBRMaterial; if (pm.albedoTexture) { pm.emissiveTexture = pm.albedoTexture; towerMats.push(pm); } }
  }
  const tallest = state.buildings.filter((b) => !b.prop && b.z > -HALF).sort((a, b) => b.h - a.h).slice(0, 7);
  thinInstanceModel(tower!, scene, tallest.map((b) => Matrix.Scaling(7, 7, 7).multiply(Matrix.Translation(b.x, b.h, b.z))));

  // Edge barriers.
  const barrierMat = emissiveMaterial(scene, 'barrier', '#ff9f43');
  for (const [x, z, w, d] of [
    [0, WORLD_LIMIT + 1, WORLD_LIMIT * 2 + 2, 0.6], [WORLD_LIMIT + 1, Z_MIN / 2 + WORLD_LIMIT / 2, 0.6, WORLD_LIMIT - Z_MIN + 2],
    [-WORLD_LIMIT - 1, Z_MIN / 2 + WORLD_LIMIT / 2, 0.6, WORLD_LIMIT - Z_MIN + 2],
  ] as const) {
    const b = MeshBuilder.CreateBox('edge', { width: w, height: 1, depth: d }, scene);
    b.material = barrierMat;
    b.position.set(x, 0.5, z);
  }


  // ---------------- harbor district: quay, water, warehouses, containers, cranes, piers ----------------
  const harbor = harborLayout(seed);
  {
    const quayDepth = QUAY_START - Z_MIN, quayW = WORLD_LIMIT * 2 + 24;
    const quayMat = litMaterial(scene, 'quay', '#ffffff', 0);
    quayMat.diffuseTexture = tex(lib('concrete'), quayW / 9, quayDepth / 9);
    quayMat.bumpTexture = tex(lib('concrete', 'normal'), quayW / 9, quayDepth / 9);
    quayMat.diffuseColor = new Color3(0.5, 0.5, 0.52);
    const quay = MeshBuilder.CreateBox('quay', { width: quayW, height: 0.2, depth: quayDepth }, scene);
    quay.position.set(0, 0.1, (QUAY_START + Z_MIN) / 2);
    quay.material = quayMat;
    quay.isPickable = false;
    const water = litMaterial(scene, 'water', '#1d5873', 0.9);
    water.specularPower = 80;
    water.alpha = 0.93;
    const sea = MeshBuilder.CreateGround('sea', { width: 1600, height: WATER_DEPTH + 300 }, scene);
    sea.position.set(0, 0.05, Z_MIN - (WATER_DEPTH + 300) / 2);
    sea.material = water;
    sea.isPickable = false;
    const kerbMat = litMaterial(scene, 'kerb', '#59606b', 0.05);
    const kerb = MeshBuilder.CreateBox('kerb', { width: quayW, height: 0.7, depth: 1.4 }, scene);
    kerb.position.set(0, 0.35, Z_MIN + 0.6);
    kerb.material = kerbMat;
    kerb.isPickable = false;
    scene.onBeforeRenderObservable.add(() => {
      const k = 0.5 + Math.sin(state.time * 0.7) * 0.5;
      water.diffuseColor.set(0.1 + 0.03 * k, 0.34 + 0.04 * k, 0.45 + 0.05 * k);
    });
    // Containers: one thin-instanced box per colour, metal texture tinted.
    const metal = tex(lib('metal-plate'), 3, 1);
    CONTAINER_COLORS.forEach((hex, ci) => {
      const mats = harbor.containers.filter((c) => c.color === ci)
        .map((c) => Matrix.Translation(c.x, 0.2 + c.y + c.h / 2, c.z));
      if (!mats.length) return;
      const proto = MeshBuilder.CreateBox(`container${ci}`, { width: 12.2, height: 2.6, depth: 2.5 }, scene);
      const m = litMaterial(scene, `container${ci}`, hex, 0.25);
      m.diffuseTexture = metal;
      m.diffuseColor = Color3.FromHexString(hex);
      m.emissiveColor = Color3.FromHexString(hex).scale(0.42);
      proto.material = m;
      thin(proto, mats);
    });
    // Gantry cranes (procedural, steel orange) reaching over the water.
    const craneMat = litMaterial(scene, 'crane', '#d9822b', 0.2);
    for (const c of harbor.cranes) {
      const part = (w: number, h: number, d: number, x: number, y: number, z: number) => {
        const b = MeshBuilder.CreateBox('crane', { width: w, height: h, depth: d }, scene);
        b.position.set(c.x + x, y, c.z + z); b.material = craneMat; b.isPickable = false;
      };
      for (const lx of [-9, 9]) part(1.6, 24, 1.6, lx, 12, 0);
      part(22, 1.8, 2.6, 0, 24.5, 0); // girder across the legs
      part(2.6, 1.8, 46, 0, 25.5, -14); // boom reaching over the ship berth
      part(1.0, 8, 1.0, 0, 21, -26); // trolley hook
    }
    // Wooden piers and moored buoys.
    thinInstanceModel(pierModel!, scene, harbor.piers.map((p) => Matrix.Scaling(1.7, 1.7, 1.7).multiply(Matrix.Translation(p.x, 1.1, p.z - 14))));
    thinInstanceModel(buoyModel!, scene, harbor.buoys.map((b) => Matrix.Scaling(1.4, 1.4, 1.4).multiply(Matrix.Translation(b.x, 0.9, b.z))));
  }

  // ---------------- scenery: parks, props, street lights ----------------
  const srng = new Rng(seed + 555);
  const parkTiles: Matrix[] = [], parkTilesTall: Matrix[] = [], fountains: Matrix[] = [];
  for (const p of state.parks) {
    const tile = 10;
    for (let a = 0; a < 4; a++) {
      for (let b = 0; b < 4; b++) {
        if ((a === 1 || a === 2) && (b === 1 || b === 2)) continue; // plaza in the middle
        const m = Matrix.RotationY((srng.int(0, 3) * Math.PI) / 2).multiply(Matrix.Scaling(tile, tile, tile))
          .multiply(Matrix.Translation(p.x - 15 + a * tile, 0.2, p.z - 15 + b * tile));
        (srng.next() < 0.5 ? parkTiles : parkTilesTall).push(m);
      }
    }
    fountains.push(Matrix.Scaling(11, 11, 11).multiply(Matrix.Translation(p.x, 0.2, p.z)));
  }
  thinInstanceModel(trees!, scene, parkTiles);
  thinInstanceModel(treesTall!, scene, parkTilesTall);
  thinInstanceModel(fountain!, scene, fountains);

  const LIB_LAMP_YAW = 0;
  const props: Record<'bench' | 'hydrant' | 'bush' | 'trash' | 'dumpster' | 'box' | 'barrier', Matrix[]> = { bench: [], hydrant: [], bush: [], trash: [], dumpster: [], box: [], barrier: [] };
  // Library props are scaled to a real-world height and grounded/centred from their bounds.
  // Low quality (software WebGL) skips them: they are 5-13k triangles each and would repeat on every block.
  const libPlace = (arr: Matrix[], c: AssetContainer, height: number, x: number, z: number, yaw: number) => {
    if (lowQuality) return;
    const b = modelBounds(c), sc = height / Math.max(0.01, b.max[1] - b.min[1]);
    arr.push(Matrix.Translation(-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2).multiply(Matrix.Scaling(sc, sc, sc)).multiply(Matrix.RotationY(yaw)).multiply(Matrix.Translation(x, 0.2, z)));
  };
  const libLamp = lowQuality ? null : await loadModel(scene, assetUrl('props/street-lamp-01.glb'));
  const libLampMats: Matrix[] = [];
  const lampMats: Matrix[] = [], lampGlow: Matrix[] = [], poolMats: Matrix[] = [];
  const edge = BLOCK / 2 - 0.9;
  for (let i = 0; i < BLOCKS; i++) {
    for (let k = 0; k < BLOCKS; k++) {
      const cx = blockCenter(i), cz = blockCenter(k);
      const isPark = parkKeys.has(`${cx},${cz}`);
      // Street lights on two opposite corners of each block, leaning over the road.
      for (const s of [1, -1]) {
        const lx = cx + s * edge, lz = cz + s * edge;
        const yaw = Math.atan2(-s, -s) + Math.PI * 0.5; // arm points away from the block centre (checked visually)
        if (libLamp) {
          const b = modelBounds(libLamp), k = 7.2 / Math.max(0.01, b.max[1] - b.min[1]);
          libLampMats.push(Matrix.Translation(-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2).multiply(Matrix.Scaling(k, k, k)).multiply(Matrix.RotationY(yaw + LIB_LAMP_YAW)).multiply(Matrix.Translation(lx, 0.2, lz)));
          lampGlow.push(Matrix.Translation(lx, 6.75, lz));
        } else {
          lampMats.push(Matrix.RotationY(yaw).multiply(Matrix.Scaling(6.5, 6.5, 6.5)).multiply(Matrix.Translation(lx, 0.2, lz)));
          lampGlow.push(Matrix.Translation(lx + s * 1.2, 6.15, lz + s * 1.2));
        }
        poolMats.push(Matrix.Translation(lx + s * 2.2, 0.23, lz + s * 2.2));
      }
      const pick = (arr: Matrix[], x: number, z: number, yaw: number, sc: number) =>
        arr.push(Matrix.RotationY(yaw).multiply(Matrix.Scaling(sc, sc, sc)).multiply(Matrix.Translation(x, 0.2, z)));
      const r = SIDEWALK_R + 0.6;
      for (const [x, z, yaw] of [[r, 8, Math.PI / 2], [-8, r, 0], [-r, -9, -Math.PI / 2], [10, -r, Math.PI]] as const) {
        if (isPark) continue;
        const roll = srng.next();
        const at = (dx: number, dz: number) => [cx + x + dx, cz + z + dz] as const;
        if (roll < 0.25) libPlace(props.bench, libBench!, 0.9, ...at(0, 0), yaw);
        else if (roll < 0.4) pick(props.bush, ...at(0, 0), yaw, 5);
        else if (roll < 0.5) pick(props.dumpster, ...at(0, 0), yaw, 5);
        else if (roll < 0.65) libPlace(props.trash, libTrash!, 0.95, ...at(0, 0), yaw);
        else if (roll < 0.78) libPlace(props.box, libBox!, 1.1, ...at(0, 0), yaw);
        else if (roll < 0.84) libPlace(props.barrier, libBarrier!, 0.85, ...at(0, 0), yaw);
      }
      libPlace(props.hydrant, libHydrant!, 0.8, cx + edge - 1.5, cz - edge, 0);
    }
  }
  thinInstanceModel(libBench!, scene, props.bench);
  thinInstanceModel(libHydrant!, scene, props.hydrant);
  thinInstanceModel(libBox!, scene, props.box);
  props.barrier.push(...trainingBarrierPlacements(libBarrier!));
  thinInstanceModel(libBarrier!, scene, props.barrier);
  thinInstanceModel(bush!, scene, props.bush);
  thinInstanceModel(libTrash!, scene, props.trash);
  thinInstanceModel(dumpster!, scene, props.dumpster);
  if (libLamp) thinInstanceModel(libLamp, scene, libLampMats); else thinInstanceModel(lamp!, scene, lampMats);
  const lampHeadMat = emissiveMaterial(scene, 'lamphead', '#ffe9a8');
  const lampHead = MeshBuilder.CreateSphere('lamphead', { diameter: 0.7, segments: 6 }, scene);
  lampHead.material = lampHeadMat;
  thin(lampHead, lampGlow);
  const poolMat = emissiveMaterial(scene, 'pool', '#ffd98a');
  poolMat.alpha = 0;
  const pool = MeshBuilder.CreateDisc('pool', { radius: 5.5, tessellation: 20 }, scene);
  pool.rotation.x = Math.PI / 2;
  pool.bakeCurrentTransformIntoVertices();
  pool.material = poolMat;
  thin(pool, poolMats);

  // ---------------- vehicles ----------------
  const blobMat = litMaterial(scene, 'blob', '#000000', 0);
  blobMat.alpha = 0.38;
  blobMat.disableLighting = true;
  const makeCar = (name: string, kind: VehicleKind): CarView => {
    const cfg = CAR_MODEL[kind];
    const entries = carModels[kind]!.instantiateModelsToScene((n) => `${name}_${n}`, false);
    const holder = new TransformNode(name, scene);
    const model = entries.rootNodes[0] as TransformNode;
    model.parent = holder;
    model.scaling.scaleInPlace(cfg.scale);
    model.position.y = cfg.lift * cfg.scale;
    model.rotationQuaternion = null;
    model.rotation.y = cfg.yaw;
    const wheels: TransformNode[] = [];
    const blob = MeshBuilder.CreateDisc(`${name}_blob`, { radius: 1.5, tessellation: 12 }, scene);
    blob.rotation.x = Math.PI / 2;
    blob.scaling.set(1.1, kind === 'bike' ? 1.3 : 1.9, 1);
    blob.bakeCurrentTransformIntoVertices();
    blob.position.y = 0.04;
    blob.material = blobMat;
    blob.parent = holder;
    const body = holder.getChildMeshes().filter((m) => m !== blob && /body|boby/i.test(m.material?.name ?? ''));
    return { holder, wheels, blob, body, painted: false };
  };
  const spin = (n: TransformNode, angle: number) => {
    const q = n.rotationQuaternion ?? Quaternion.FromEulerAngles(n.rotation.x, n.rotation.y, n.rotation.z);
    n.rotationQuaternion = q.multiply(Quaternion.RotationAxis(Axis.X, angle));
  };
  const carViews = new Map<number, CarView>(state.vehicles.map((v) => [v.id, makeCar(`car${v.id}`, v.kind)]));
  const paintCar = (view: CarView, hex: string) => {
    const col = C3.FromHexString(hex);
    for (const m of view.body) {
      if (!view.painted && m.material) m.material = m.material.clone(`${m.name}_paint`) as typeof m.material;
      const mat = m.material as PBRMaterial | null;
      if (mat) { mat.albedoColor = col; mat.emissiveColor = col.scale(0.04); }
    }
    view.painted = true;
  };
  for (const v of state.vehicles) {
    const hex = save.paint[`${seed}:${v.id}`];
    if (hex) paintCar(carViews.get(v.id)!, hex);
  }
  const trafficViews = state.world.traffic.map((t) => makeCar(`ai${t.id}`, t.kind));

  // ---------------- paint shop booth ----------------
  const shopP = state.world.shop;
  const shopMat = emissiveMaterial(scene, 'shopfloor', '#ff4fd8');
  shopMat.alpha = 0.55;
  const shopFloor = MeshBuilder.CreateDisc('shopfloor', { radius: 4.6, tessellation: 28 }, scene);
  shopFloor.rotation.x = Math.PI / 2;
  shopFloor.position.set(shopP.x, 0.06, shopP.z);
  shopFloor.material = shopMat;
  const postMat = litMaterial(scene, 'shoppost', '#3a3f55', 0.1);
  const roofMat = litMaterial(scene, 'shoproof', '#ff4fd8', 0.2);
  const signMat = emissiveMaterial(scene, 'shopsign', '#ffe3fa');
  const shopParts: Mesh[] = [];
  for (const [dx, dz] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]] as const) {
    const post = MeshBuilder.CreateBox('shoppost', { width: 0.4, height: 7, depth: 0.4 }, scene);
    post.position.set(shopP.x + dx, 3.5, shopP.z + dz);
    post.material = postMat;
    shopParts.push(post);
  }
  const roof = MeshBuilder.CreateBox('shoproof', { width: 8.6, height: 0.5, depth: 8.6 }, scene);
  roof.position.set(shopP.x, 7.2, shopP.z);
  roof.material = roofMat;
  const sign = MeshBuilder.CreateBox('shopsign', { width: 5.4, height: 0.9, depth: 0.2 }, scene);
  sign.position.set(shopP.x, 8.1, shopP.z - 4.4);
  sign.material = signMat;
  shopParts.push(roof, sign);
  for (const m of [shopFloor, ...shopParts]) m.isPickable = false;
  const signTex = new DynamicTexture('shopsigntex', { width: 256, height: 48 }, scene, false);
  {
    const c2 = signTex.getContext() as CanvasRenderingContext2D;
    c2.fillStyle = '#ffe3fa'; c2.fillRect(0, 0, 256, 48);
    c2.fillStyle = '#c2189f'; c2.font = '700 30px system-ui'; c2.textAlign = 'center'; c2.textBaseline = 'middle';
    c2.fillText('PAINT SHOP', 128, 26);
    signTex.update();
    signMat.emissiveTexture = signTex;
    signMat.emissiveColor = new Color3(1, 1, 1);
  }

  // ---------------- garage: CC0 garage building behind a blue pull-in pad ----------------
  const gP = state.world.garage;
  {
    const ge = garageModel!.instantiateModelsToScene((n) => `garage_${n}`, false);
    const groot = ge.rootNodes[0] as TransformNode;
    groot.scaling.scaleInPlace(9);
    groot.position.set(gP.x - 9.5, 0.2, gP.z);
    groot.rotationQuaternion = null;
    groot.rotation.y = Math.PI / 2; // door faces the avenue (east)
    for (const m of groot.getChildMeshes()) m.isPickable = false;
    const padMat = emissiveMaterial(scene, 'garagepad', '#4cc9f0');
    padMat.alpha = 0.5;
    const pad = MeshBuilder.CreateDisc('garagepad', { radius: GARAGE_RADIUS - 1.4, tessellation: 28 }, scene);
    pad.rotation.x = Math.PI / 2;
    pad.position.set(gP.x, 0.06, gP.z);
    pad.material = padMat;
    pad.isPickable = false;
    const gsignMat = emissiveMaterial(scene, 'garagesign', '#e6f9ff');
    const gsign = MeshBuilder.CreateBox('garagesign', { width: 5.4, height: 1, depth: 0.2 }, scene);
    gsign.position.set(gP.x - 3.8, 7.4, gP.z);
    gsign.rotation.y = Math.PI / 2;
    gsign.material = gsignMat;
    const gtex = new DynamicTexture('garagesigntex', { width: 256, height: 48 }, scene, false);
    const g2 = gtex.getContext() as CanvasRenderingContext2D;
    g2.fillStyle = '#e6f9ff'; g2.fillRect(0, 0, 256, 48);
    g2.fillStyle = '#126a8a'; g2.font = '700 30px system-ui'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillText('GARAGE · TUNE-UP', 128, 26);
    gtex.update();
    gsignMat.emissiveTexture = gtex;
    gsignMat.emissiveColor = new Color3(1, 1, 1);
    gsign.isPickable = false;
    scene.onBeforeRenderObservable.add(() => { padMat.alpha = 0.4 + Math.sin(state.time * 3 + 1) * 0.15; });
  }

  // ---------------- traffic lights: four poles per junction, one shared signal per axis ----------------
  const tlPoles: Matrix[] = [], tlLampZ: Matrix[] = [], tlLampX: Matrix[] = [];
  for (let a = 0; a <= BLOCKS; a++) {
    for (let b = 0; b <= BLOCKS; b++) {
      const jx = roadLine(a), jz = roadLine(b);
      const place = (dx: number, dz: number, lamps: Matrix[]) => {
        tlPoles.push(Matrix.Translation(jx + dx, 2.9, jz + dz));
        lamps.push(Matrix.Translation(jx + dx - Math.sign(dx) * 0.2, 5.5, jz + dz - Math.sign(dz) * 0.2));
      };
      place(7.4, -7.4, tlLampZ); place(-7.4, 7.4, tlLampZ); // north/south traffic ('z')
      place(-7.4, -7.4, tlLampX); place(7.4, 7.4, tlLampX); // east/west traffic ('x')
    }
  }
  const tlPoleMat = litMaterial(scene, 'tlpole', '#2f3441', 0.1);
  const tlPole = MeshBuilder.CreateBox('tlpole', { width: 0.25, height: 5.8, depth: 0.25 }, scene);
  tlPole.material = tlPoleMat;
  thin(tlPole, tlPoles);
  const mkLamp = (name: string, mats: Matrix[]) => {
    const m = MeshBuilder.CreateBox(name, { width: 0.5, height: 1.1, depth: 0.5 }, scene);
    const mat = emissiveMaterial(scene, name, '#33ff77');
    mat.disableLighting = true;
    m.material = mat;
    thin(m, mats);
    return mat;
  };
  const tlMatZ = mkLamp('tlz', tlLampZ), tlMatX = mkLamp('tlx', tlLampX);

  // ---------------- sky: drifting clouds and night stars ----------------
  const cloudMat = emissiveMaterial(scene, 'cloud', '#ffffff');
  cloudMat.disableLighting = true;
  cloudMat.alpha = 0.9;
  const cloudProto = MeshBuilder.CreateSphere('cloud', { diameter: 1, segments: 6 }, scene);
  cloudProto.material = cloudMat;
  const cloudMats: Matrix[] = [];
  const crng = new Rng(seed + 9001);
  for (let i = 0; i < 20; i++) {
    const ang = crng.next() * Math.PI * 2, rad = 160 + crng.next() * 380, y = 85 + crng.next() * 55;
    const cx = Math.cos(ang) * rad, cz = Math.sin(ang) * rad, sc = 0.7 + crng.next() * 0.9;
    for (let k = 0; k < 4; k++) {
      cloudMats.push(Matrix.Scaling((34 + crng.next() * 26) * sc, (9 + crng.next() * 5) * sc, (22 + crng.next() * 12) * sc)
        .multiply(Matrix.Translation(cx + (k - 1.5) * 22 * sc, y + crng.next() * 4, cz + (crng.next() - 0.5) * 12)));
    }
  }
  thin(cloudProto, cloudMats);
  cloudProto.isPickable = false;
  cloudProto.applyFog = false;
  glow?.addExcludedMesh(cloudProto);
  const starMat = emissiveMaterial(scene, 'stars', '#ffffff');
  starMat.disableLighting = true;
  starMat.alpha = 0;
  starMat.disableDepthWrite = true;
  const starProto = MeshBuilder.CreateBox('star', { size: 1.6 }, scene);
  starProto.material = starMat;
  const starMats: Matrix[] = [];
  const strng = new Rng(seed + 31337);
  for (let i = 0; i < 420; i++) {
    const az = strng.next() * Math.PI * 2, el = 0.08 + Math.acos(1 - strng.next()) * 0.95; // upper hemisphere, more near the zenith
    const r = 520, c = Math.cos(el);
    starMats.push(Matrix.Scaling(0.7 + strng.next(), 0.7 + strng.next(), 1).multiply(Matrix.Translation(Math.cos(az) * c * r, Math.sin(el) * r, Math.sin(az) * c * r)));
  }
  thin(starProto, starMats);
  starProto.infiniteDistance = true;
  starProto.applyFog = false;
  starProto.isPickable = false;
  glow?.addExcludedMesh(starProto);
  // Lightning: strikes while it rains hard (bolt mesh + flash + delayed thunder).
  let flash = 0, strikeIn = 6 + Math.random() * 6, thunderIn = -1;
  let bolt: Mesh | null = null, boltLife = 0;
  const boltMat = emissiveMaterial(scene, 'bolt', '#f3f6ff');
  boltMat.disableLighting = true;
  boltMat.disableDepthWrite = true;
  const strike = () => {
    flash = 1;
    thunderIn = 0.5 + Math.random() * 1.8;
    const az = camHeading + (Math.random() - 0.5) * 1.8, d = 180 + Math.random() * 120;
    const bx = camera.position.x + Math.sin(az) * d, bz = camera.position.z + Math.cos(az) * d;
    const pts: Vector3[] = [];
    let x = bx, z = bz;
    for (let y = 130; y >= 0; y -= 13) { pts.push(new Vector3(x, y, z)); x += (Math.random() - 0.5) * 16; z += (Math.random() - 0.5) * 16; }
    bolt?.dispose();
    bolt = MeshBuilder.CreateTube('bolt', { path: pts, radius: 0.9, tessellation: 4 }, scene);
    bolt.material = boltMat;
    bolt.isPickable = false;
    glow?.addExcludedMesh(bolt);
    boltLife = 0.22;
  };

  // ---------------- rain + tyre smoke ----------------
  const RAIN_MAX = lowQuality ? 240 : 800;
  const rainBuf = new Float32Array(RAIN_MAX * 16);
  const drops = Array.from({ length: RAIN_MAX }, (_, i) => ({ x: ((i * 7919) % 100) / 100 * 44 - 22, y: ((i * 104729) % 100) / 100 * 22, z: ((i * 15485863) % 100) / 100 * 44 - 22, v: 22 + (i % 7) * 2 }));
  for (let i = 0; i < RAIN_MAX; i++) { rainBuf[i * 16] = rainBuf[i * 16 + 5] = rainBuf[i * 16 + 10] = rainBuf[i * 16 + 15] = 1; }
  const rainMat = emissiveMaterial(scene, 'rain', '#bcd6ff');
  rainMat.alpha = 0.32;
  rainMat.disableDepthWrite = true;
  const rainMesh = MeshBuilder.CreateBox('rain', { width: 0.03, height: 1.0, depth: 0.03 }, scene);
  rainMesh.material = rainMat;
  rainMesh.isPickable = false;
  rainMesh.alwaysSelectAsActiveMesh = true;
  rainMesh.thinInstanceSetBuffer('matrix', rainBuf, 16, false);
  rainMesh.thinInstanceCount = 0;
  rainMesh.setEnabled(false);
  glow?.addExcludedMesh(rainMesh);
  const puffMat = litMaterial(scene, 'puff', '#d8d8de', 0);
  puffMat.alpha = 0.4;
  puffMat.disableLighting = true;
  puffMat.emissiveColor = new Color3(0.8, 0.8, 0.84);
  const puffProto = MeshBuilder.CreateSphere('puff', { diameter: 1, segments: 5 }, scene);
  puffProto.material = puffMat;
  puffProto.setEnabled(false);
  const puffs = Array.from({ length: 28 }, (_, i) => ({ m: puffProto.createInstance(`puff${i}`), age: 9, vy: 0 }));
  puffs.forEach((p) => p.m.setEnabled(false));
  let puffNext = 0, puffTimer = 0;
  const emitPuff = (x: number, z: number, big: number) => {
    const p = puffs[puffNext++ % puffs.length]!;
    p.age = 0; p.vy = 0.6 + Math.random() * 0.5;
    p.m.position.set(x + (Math.random() - 0.5) * 0.8, 0.3, z + (Math.random() - 0.5) * 0.8);
    p.m.scaling.setAll(big);
    p.m.setEnabled(true);
  };

  // ---------------- audio (WebAudio synth, starts on the first key/tap) ----------------
  const audio = createAudio();
  let engineV: Voice | null = null, hornV: Voice | null = null, skidV: Voice | null = null, rainV: Voice | null = null, cityV: Voice | null = null;
  const startAudio = () => {
    audio.unlock();
    if (engineV) return;
    engineV = audio.voice('sawtooth', 500);
    hornV = audio.voice('square', 1400);
    skidV = audio.bed(1900, 2.5);
    rainV = audio.bed(5200, 0.5);
    cityV = audio.bed(170, 0.8);
  };
  let hornHeld = false;
  const muteBtn = document.createElement('button');
  muteBtn.className = 'hc-mute';
  const refreshMute = () => { muteBtn.textContent = audio.muted() ? '🔇' : '🔊'; muteBtn.title = 'Sound on/off (M)'; };
  muteBtn.addEventListener('click', (e) => { startAudio(); audio.setMuted(!audio.muted()); refreshMute(); (e.currentTarget as HTMLElement).blur(); });
  refreshMute();
  canvas.parentElement!.append(muteBtn);
  const credits = addCreditsLink(canvas.parentElement!);
  const footInput=newFootInput();
  const statusView=createStatusView(canvas.parentElement!);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLElement && e.target.closest('button, input, textarea, select, a, [contenteditable]')) return;
    startAudio();
    if(deathScreen)return;
    if(state.mode==='foot'){pressFootKey(footInput,e.code,performance.now(),e.repeat);if(e.code.startsWith('Shift'))positionCamera(0,{throttle:0,steer:0});}
    if (e.code === 'KeyH') hornHeld = true;
    else if ((e.code === 'Digit1' || e.code === 'Digit2') && !e.repeat && state.mode === 'driving') buy(e.code === 'Digit1' ? 'engine' : 'tires');
    else if (/^Digit[1-4]$/.test(e.code) && !e.repeat) switchWeapon(state.world.law, WEAPON_ORDER[Number(e.code.slice(5)) - 1]!);
    else if (e.code === 'KeyQ' && !e.repeat) cycleWeapon(state.world.law, 1);
    else if (e.code === 'KeyV' && !e.repeat) { dismissIntro(); positionCamera(0,{throttle:0,steer:0}); }
    else if (e.code === 'KeyX') { fireHeld = true; if(!e.repeat)triggerShot(); }
    else if (e.code === 'Space') { spaceHeld = true; if(!e.repeat && !deathScreen)triggerShot(); }
    else if (e.code === 'KeyR' && !e.repeat) startReload(state.world.law);
    else if (e.code === 'KeyM' && !e.repeat) { audio.setMuted(!audio.muted()); refreshMute(); }
  };
  const onKeyUp = (e: KeyboardEvent) => { releaseFootKey(footInput,e.code); if (e.code === 'KeyH') hornHeld = false; else if (e.code === 'KeyX') fireHeld = false; else if (e.code === 'Space') spaceHeld = false; };
  const flushSave = () => {
    const key = state.world.law.weapon+'|'+state.world.law.ammo+'|'+state.world.law.reserve+'|'+JSON.stringify(state.world.law.owned)+'|'+state.ownedVehicles.join(',')+'|'+`${state.cash}|${state.world.missions.deliveries}|${state.world.missions.earned}|${JSON.stringify(save.paint)}|${state.upgrades.engine}${state.upgrades.tires}`;
    if (key === lastSavedKey) return;
    lastSavedKey = key;
    save.cash = state.cash; save.deliveries = state.world.missions.deliveries; save.earned = state.world.missions.earned;
    save.upgrades = { ...state.upgrades };
    save.arsenal = Object.fromEntries(WEAPON_ORDER.filter(id=>state.world.law.owned[id]).map(id=>[id,id===state.world.law.weapon?{ammo:state.world.law.ammo,reserve:state.world.law.reserve}:{...state.world.law.stash[id]}]));
    save.equipped=state.world.law.weapon;
    save.ownedWeapons = WEAPON_ORDER.filter(id => state.world.law.owned[id]);
    save.ownedVehicles = [...state.ownedVehicles];
    writeSave(save);
  };
  window.addEventListener('pagehide', flushSave);
  const onPointer = () => startAudio();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  const onCombatBlur = () => { fireHeld = false; spaceHeld = false; resetFootInput(footInput); dragId = -1; aimView.update(false,false,false,null); };
  window.addEventListener('blur', onCombatBlur);
  window.addEventListener('pointerdown', onPointer);
  const ENGINE_BASE: Record<VehicleKind, number> = { sedan: 52, hatch: 62, wagon: 46, taxi: 50, truck: 34, bike: 88 };
  let wasInShop = false, lastCrashes = 0, lastToastAt = -1, lastPickups = 0, saveAt = 0, lastSavedKey = '';

  // ---------------- pedestrians (library humans, animated) ----------------
  const PED_YAW = 0;
  const corpseFlag = new Set<number>();
  const peds: Actor[] = pedSkins.map((skin, i) => {
    const a = people.spawn(skin, `ped${i}`);
    a.play('walk', 0.9 + (i % 5) * 0.08);
    return a;
  });

  // ---------------- police officers on foot ----------------
  const officerActors: Actor[] = Array.from({ length: lowQuality ? 5 : 8 }, (_, i) => {
    const a = people.spawn(OFFICER_SKINS[i % 2]!, `officer${i}`);
    a.play('idle'); equipHand(a, pistolModel!); a.root.setEnabled(false);
    return a;
  });

  // ---------------- player ----------------
  const player = people.spawn(PLAYER_SKIN, 'player');
  const playerRoot = player.root;
  // Keep authored locomotion below the chest while retaining the compatible firearm hold above it.
  const aimWalk = player.anims.walk!.clone('aim_walk', target => target, true)!;
  const upper = /Spine|Neck|Head|Clavicle|UpperArm|Forearm|Hand|Finger/i;
  for (const track of [...aimWalk.targetedAnimations]) if (upper.test(track.target.name)) aimWalk.removeTargetedAnimation(track.animation);
  for (const track of player.anims.pistol_aim!.targetedAnimations) if (upper.test(track.target.name)) aimWalk.addTargetedAnimation(track.animation.clone(), track.target);
  aimWalk.normalize(player.anims.walk!.from, player.anims.walk!.to); player.anims.aim_walk = aimWalk;
  const trainingView = createTrainingView(scene, state);
  const playAnim = (name: string) => player.play(name, name === 'walk' || name.startsWith('aim_walk') ? 1.25 : name==='sprint_action'?1.65:1);
  playAnim('idle');
  const playerBlob = MeshBuilder.CreateDisc('pblob', { radius: 0.7, tessellation: 10 }, scene);
  playerBlob.rotation.x = Math.PI / 2;
  playerBlob.bakeCurrentTransformIntoVertices();
  playerBlob.material = blobMat;
  playerBlob.parent = playerRoot;
  playerBlob.position.y = 0.04;

  const lawView = createLawView(scene, state, policeModel!, { pistol: pistolModel!, smg: smgModel!, shotgun: shotgunModel!, bat: batModel! }, player, (m) => glow?.addExcludedMesh(m));
  let fireHeld = false, spaceHeld = false, sirenT = 0, lastStars = 0, lastTargetPing = -1;
  let visualTime = 0;
  const collapseStarted = new WeakMap<Actor, number>();
  const collapse = (actor: Actor) => {
    if (actor.current !== 'fallen') collapseStarted.set(actor, visualTime);
    actor.fall(visualTime - (collapseStarted.get(actor) ?? visualTime));
  };
  const toast = (text: string, ok = true) => { state.world.missions.toast = { text, ok, at: state.time }; };

  // ---------------- pickups, beacons ----------------
  const coinSrc = coin!.meshes.find((m) => m.getTotalVertices() > 0) as Mesh;
  coinSrc.parent = null;
  coinSrc.bakeTransformIntoVertices(Matrix.Scaling(2.6, 2.6, 2.6).multiply(Matrix.Translation(0, -0.55, 0)));
  scene.addMesh(coinSrc);
  coinSrc.setEnabled(false);
  const pickupMeshes = state.pickups.map((p) => {
    const m = coinSrc.createInstance(`cash${p.id}`);
    m.position.set(p.x, 0.9, p.z);
    return m;
  });
  const weaponPickupViews = state.weaponPickups.map((p) => {
    const n = lawView.makePickup(p.weapon);
    n.position.set(p.x, 0.9, p.z);
    const ring = MeshBuilder.CreateTorus(`wring${p.id}`, { diameter: 1.9, thickness: 0.1, tessellation: 20 }, scene);
    ring.material = emissiveMaterial(scene, `wring-mat${p.id}`, '#ff8a3d'); ring.position.set(p.x, 0.15, p.z); ring.isPickable = false;
    return { n, ring };
  });
  const kitMat = emissiveMaterial(scene, 'kit', '#f4f4f4'), crossMat = emissiveMaterial(scene, 'kit-cross', '#e02424'), vestMat = emissiveMaterial(scene, 'vest', '#2f5fa8');
  const supplyViews = state.supplies.map((p) => {
    const n = new TransformNode(`supply${p.id}`, scene);
    const isKit = p.kind === 'health';
    const body = MeshBuilder.CreateBox(`supply-body${p.id}`, isKit ? { width: 0.6, height: 0.42, depth: 0.3 } : { width: 0.55, height: 0.65, depth: 0.22 }, scene);
    body.material = isKit ? kitMat : vestMat; body.parent = n; body.isPickable = false;
    if (isKit) {
      for (const [w, h] of [[0.34, 0.1], [0.1, 0.3]] as const) {
        const c = MeshBuilder.CreateBox(`supply-x${p.id}`, { width: w, height: h, depth: 0.34 }, scene);
        c.material = crossMat; c.parent = n; c.isPickable = false;
      }
    }
    n.position.set(p.x, 0.9, p.z);
    const ring = MeshBuilder.CreateTorus(`sring${p.id}`, { diameter: 1.6, thickness: 0.1, tessellation: 20 }, scene);
    ring.material = emissiveMaterial(scene, `sring-mat${p.id}`, isKit ? '#ff4d4d' : '#4da3ff'); ring.position.set(p.x, 0.15, p.z); ring.isPickable = false;
    return { n, ring };
  });
  const beaconMat = emissiveMaterial(scene, 'beacon', '#ffd166');
  beaconMat.alpha = 0.28;
  beaconMat.disableDepthWrite = true;
  const goalMat = emissiveMaterial(scene, 'goal', '#3ddc84');
  goalMat.alpha = 0.32;
  goalMat.disableDepthWrite = true;
  const mkBeacon = (name: string, mat: typeof beaconMat, r: number) => {
    const m = MeshBuilder.CreateCylinder(name, { diameter: r * 2, height: 50, tessellation: 20, cap: 0 }, scene);
    m.material = mat;
    m.position.y = 25;
    m.isPickable = false;
    return m;
  };
  const spotBeacons = state.world.missions.spots.map((sp) => {
    const m = mkBeacon(`spot${sp.id}`, beaconMat, 3.4);
    m.position.x = sp.x; m.position.z = sp.z;
    return m;
  });
  const goalBeacon = mkBeacon('goal', goalMat, 4.6);
  for (const m of [...spotBeacons, goalBeacon]) glow?.addExcludedMesh(m);
  goalBeacon.setEnabled(false);

  // Sun disc that follows the sky.
  const sunMat = emissiveMaterial(scene, 'sundisc', '#fff3b0');
  sunMat.disableLighting = true;
  const sunDisc = MeshBuilder.CreateSphere('sundisc', { diameter: 34, segments: 8 }, scene);
  sunDisc.material = sunMat;
  sunDisc.infiniteDistance = true;
  sunDisc.applyFog = false;
  glow?.addExcludedMesh(sunDisc);

  // ---------------- input ----------------
  let introVisible = true;
  const dismissIntro = () => {
    if (introVisible) {
      introVisible = false;
      hud.showOverlay(null);
    }
  };
  const doInteract = () => {
    if(deathScreen)return;
    dismissIntro();
    if (!interact(state)) hijack(state);
  };
  const buy = (k: UpgradeKind) => {
    const drv = controlledVehicle(state);
    if (!drv || !inGarage(state.world.garage, drv)) return;
    const r = buyUpgrade(state.upgrades, k, state.cash);
    if (r.ok) {
      state.cash -= r.cost;
      state.world.missions.toast = { text: `${UPGRADE_INFO[k].label} upgraded to level ${state.upgrades[k]}! -$${r.cost}`, ok: true, at: state.time };
      audio.blip(520, 0.1, { type: 'square', gain: 0.12 });
      audio.blip(780, 0.12, { type: 'square', delay: 0.09, gain: 0.12 });
      audio.blip(1040, 0.2, { type: 'triangle', delay: 0.18, gain: 0.16 });
    } else {
      state.world.missions.toast = { text: r.reason === 'max' ? `${UPGRADE_INFO[k].label} is maxed out` : 'Not enough cash', ok: false, at: state.time };
    }
  };
  const ui = createUi(canvas.parentElement!, state, doInteract, params.get('touch') === '1', buy, () => cycleWeapon(state.world.law, 1), () => triggerShot());
  const input = createInput(canvas, (cmd) => {
    if(deathScreen)return;
    if (cmd === 'interact') doInteract();
    else if (cmd === 'tap' && !ui.touchEnabled) doInteract(); // with the touch overlay, ENTER is a button
    else dismissIntro();
  });
  const storesView = createStoresView(scene,canvas.parentElement!,state,garageModel!, (id:OfferId) => {
    const result=purchase(state,id);
    state.world.missions.toast={text:result.message,ok:result.ok,at:state.time};
    if (result.ok) flushSave();
  });
  let touchFireWas = false;
  let deathScreen = false, deathElapsed = 0;
  let deathPosition = { ...state.player };
  const readControls = (): Controls => {
    const t = ui.touchControls();
    const c: Controls = {
      throttle: (input.isDown('up') || (state.mode==='foot'&&footInput.running) ? 1 : 0) - (input.isDown('down') ? 1 : 0),
      steer: (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0),
      handbrake: input.isDown('action'),
      run: footInput.running,
    };
    if (state.mode === 'foot') c.camHeading = camHeading;
    if (t) {
      if (t.fire) fireHeld = true; else if (touchFireWas) fireHeld = false;
      touchFireWas = !!t.fire;
      if (t.throttle) c.throttle = t.throttle;
      if (t.steer) c.steer = t.steer;
      c.handbrake ||= !!t.handbrake;
      c.run ||= !!t.run;
    }
    return c;
  };

  // ---------------- loop ----------------
  let camHeading = 0;
  let aimPitch = 0.12;
  const isAiming = () => aimHeld(footInput) && state.mode === 'foot' && !deathScreen && state.world.law.weapon !== 'bat';
  const aimView = createAimView(canvas.parentElement!, ui.touchEnabled, () => { footInput.aimToggle = !footInput.aimToggle; dismissIntro(); canvas.focus(); positionCamera(0,{throttle:0,steer:0}); });
  const chest = playerRoot.getChildTransformNodes(false).find(n => /Spine2$/i.test(n.name));
  let chestBase: Quaternion | undefined;
  scene.onBeforeAnimationsObservable.add(() => { if(chestBase && chest?.rotationQuaternion)chest.rotationQuaternion.copyFrom(chestBase);chestBase=undefined; });
  scene.onAfterAnimationsObservable.add(() => {
    if(!isAiming() || !chest?.rotationQuaternion)return;
    chestBase=chest.rotationQuaternion.clone();
    const parentMatrix=(chest.parent as TransformNode).computeWorldMatrix(true);
    const right=new Vector3(Math.cos(state.player.heading),0,-Math.sin(state.player.heading));
    const localAxis=Vector3.TransformNormal(right,parentMatrix.clone().invert()).normalize();
    const delta=Quaternion.RotationAxis(localAxis,aimPitch*(parentMatrix.determinant()<0?-1:1));
    chest.rotationQuaternion.copyFrom(delta.multiply(chestBase));
  });
  let aimInfo: ReturnType<typeof aimFromCamera> | null = null;
  let lastShot: {hit:string;point:number[]}|null = null;
  const aimingPoint = () => {
    camera.getViewMatrix(true);camera.getProjectionMatrix(true);
    const ray = camera.getForwardRay(70);
    return aimFromCamera(state,camera.position,ray.direction,WEAPONS[state.world.law.weapon].range);
  };
  let debugCam: number[] | null = null; // test hook: 'dcam:x,y,z,tx,ty,tz' pins the camera for screenshots
  function triggerShot() {
    if(deathScreen || state.mode!=='foot')return;
    dismissIntro();positionCamera(0,{throttle:0,steer:0});
    const aim=isAiming()?aimingPoint():null;
    if(!aim?.cameraBlocked)fire(state,state.player.heading,aim?.point);
  }
  // Drag (mouse or finger) on the view to orbit the camera: persistent on foot, eases back behind the car when driving.
  let orbitYaw = 0, orbitLift = 0, orbitIdle = 99, dragId = -1, lastPX = 0, lastPY = 0;
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'touch' && e.button !== 0) return;
    dragId = e.pointerId; lastPX = e.clientX; lastPY = e.clientY;
    if (e.pointerType !== 'touch' && state.mode === 'foot' && !deathScreen) { dismissIntro(); canvas.focus(); positionCamera(0, {throttle:0,steer:0}); }
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== dragId) return;
    const dx=e.clientX-lastPX,dy=e.clientY-lastPY;lastPX=e.clientX;lastPY=e.clientY;
    if (isAiming()) { camHeading += dx*0.0035; aimPitch = Math.max(-0.6,Math.min(0.65,aimPitch+dy*0.0035)); positionCamera(0,{throttle:0,steer:0}); }
    else { if(state.mode==='foot')camHeading+=dx*0.008;else orbitYaw+=dx*0.008;orbitLift=Math.max(-0.15,Math.min(0.55,orbitLift-dy*0.006)); }
    orbitIdle=0;
  };
  const onUp = (e: PointerEvent) => { if(e.pointerId===dragId){dragId=-1;} };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  let best = getHighScore(SLUG);
  const angleLerp = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  const camXZ = { x: 0, z: 0 };
  const sunDirV = new Vector3();
  let frame = 0;

  const placeCar = (view: CarView, x: number, z: number, heading: number, speed: number, dt: number) => {
    view.holder.position.set(x, 0, z);
    view.holder.rotation.y = heading;
    if (Math.abs(speed) > 0.2) for (const w of view.wheels) spin(w, (speed * dt) / 0.35 / 4.5 * 1.0);
  };

  function positionCamera(dt:number,_c:{throttle:number;steer:number}) {
    const driving=controlledVehicle(state), f=focus(state);
    if(isAiming()) {
      const forward={x:Math.sin(camHeading),z:Math.cos(camHeading)},right={x:Math.cos(camHeading),z:-Math.sin(camHeading)};
      camXZ.x=f.x-forward.x*3+right.x*0.7;camXZ.z=f.z-forward.z*3+right.z*0.7;
      resolveBuildings(state.buildings.filter(b=>(b.y??0)+b.h>1.55),camXZ,0.35);
      camera.position.set(camXZ.x,1.9,camXZ.z);
      camera.setTarget(camera.position.add(new Vector3(forward.x*Math.cos(aimPitch),-Math.sin(aimPitch),forward.z*Math.cos(aimPitch)).scale(100)));
      camera.fov=0.78;camera.getViewMatrix(true);camera.getProjectionMatrix(true);
      return;
    }
    // Chase camera, pushed out of buildings so it never sits inside a wall.
    // In a car the camera trails the heading; on foot it only swings round when you walk straight ahead,
    // so left/right/back move relative to the screen instead of spinning the view.
    if (driving) camHeading = angleLerp(camHeading, f.heading, 1 - Math.exp(-dt * 3.5));
    // On foot the view is authoritative: locomotion turns towards it, never pulls it back.
    const speed = driving ? Math.abs(driving.speed) : 0;
    const dist = driving ? (driving.kind === 'truck' ? 12.5 : 10) + speed * 0.12 : 6.5;
    const height = (driving ? 4.6 + speed * 0.04 : 3.2) + Math.max(0, orbitLift) * -1.5;
    orbitIdle += dt;
    if (driving && orbitIdle > 1.5 && dragId < 0) { orbitYaw *= Math.exp(-dt * 2); orbitLift *= Math.exp(-dt * 2); }
    if (!driving) orbitYaw = 0;
    const ch = camHeading + orbitYaw;
    const wantedX = f.x - Math.sin(ch) * dist, wantedZ = f.z - Math.cos(ch) * dist;
    camXZ.x = wantedX; camXZ.z = wantedZ;
    if (resolveBuildings(state.buildings, camXZ, 1.6)) {
      // Slide along the wall but stay within reach of the target.
      const dx = camXZ.x - f.x, dz = camXZ.z - f.z, d = Math.hypot(dx, dz);
      if (d > dist) { camXZ.x = f.x + (dx / d) * dist; camXZ.z = f.z + (dz / d) * dist; }
    }
    const k = 1 - Math.exp(-dt * 8);
    camera.position.x += (camXZ.x - camera.position.x) * k;
    camera.position.y += (height - camera.position.y) * k;
    camera.position.z += (camXZ.z - camera.position.z) * k;
    camera.setTarget(new Vector3(f.x + Math.sin(ch) * 3, (driving ? 1.4 : 1.6) + orbitLift * 20, f.z + Math.cos(ch) * 3));
    camera.fov = 0.9 + Math.min(speed / 32, 1) * 0.2;
    if (debugCam) { camera.position.set(debugCam[0]!, debugCam[1]!, debugCam[2]!); camera.setTarget(new Vector3(debugCam[3]!, debugCam[4]!, debugCam[5]!)); }

  }

  engine.runRenderLoop(() => {
    const frameSeconds = Math.min(1, engine.getDeltaTime() / 1000);
    const dt = Math.min(frameSeconds, 0.05);
    visualTime += frameSeconds;
    frame++;
    storesView.update();
    const c = readControls();
    if (introVisible && (c.throttle !== 0 || c.steer !== 0)) dismissIntro();
    if (isAiming()) c.run = false;
    if (!deathScreen) advanceFrame(state, frameSeconds, c);
    else {deathElapsed += frameSeconds;if(deathElapsed>=3.5){restartAfterDeath(state);deathScreen=false;spaceHeld=fireHeld=false;resetFootInput(footInput);camHeading=state.player.heading;statusView.setWasted(false);hud.showOverlay(null);}}
    if (state.mode !== 'foot' || deathScreen) resetFootInput(footInput);
    positionCamera(dt,c);
    aimInfo = isAiming() ? aimingPoint() : null;
    if (aimInfo && !aimInfo.cameraBlocked) state.player.heading = Math.atan2(aimInfo.point.x-state.player.x,aimInfo.point.z-state.player.z);
    const w = state.world;
    const nearYard = Math.hypot(state.player.x-TRAINING_YARD.x,state.player.z-TRAINING_YARD.z)<35;
    aimView.update(isAiming(),state.mode!=='foot'||deathScreen||w.law.weapon==='bat',!!aimInfo?.blocked,nearYard?state.targetHits.reduce((a,b)=>a+b,0):null);
    trainingView.update(frameSeconds);
    if (!deathScreen && !aimInfo?.cameraBlocked && (fireHeld || (state.mode === 'foot' && spaceHeld))) { dismissIntro(); fire(state, state.player.heading, aimInfo?.point); }
    for (const ev of w.law.events) {
      if (ev.t === 'shot') {
        lastShot = {hit:ev.hit,point:[ev.hx,ev.hy??1.1,ev.hz]};
        if(ev.hit==='target'&&lastTargetPing!==state.time){lastTargetPing=state.time;audio.blip(1620,0.14,{type:'sine',slideTo:1260,gain:0.12});}
        if (state.mode === 'foot' && (!isAiming() || Math.hypot(c.throttle,c.steer)<0.1)) { if(ev.weapon!=='bat')player.action('pistol_fire'); }
        if (ev.weapon !== 'bat') lawView.shot(ev.ox, ev.oz, ev.hx, ev.hz, ev.oy, ev.hy);
        if (ev.weapon === 'bat') { audio.noise(0.08, 0.25, 700); if (ev.hit !== 'miss') audio.blip(140, 0.1, { type: 'square', slideTo: 60, gain: 0.2 }); }
        else if (ev.weapon === 'shotgun') { audio.noise(0.3, 0.8, 1500); audio.blip(110, 0.2, { type: 'square', slideTo: 40, gain: 0.3 }); }
        else if (ev.weapon === 'smg') { audio.noise(0.07, 0.4, 3200); audio.blip(260, 0.06, { type: 'square', slideTo: 80, gain: 0.16 }); }
        else { audio.noise(0.14, 0.55, 2600); audio.blip(190, 0.11, { type: 'square', slideTo: 55, gain: 0.22 }); }
      } else if (ev.t === 'click') audio.blip(900, 0.04, { type: 'square', gain: 0.1 });
      else if (ev.t === 'reload') { if (state.mode === 'foot') player.action('pistol_reload'); audio.blip(300, 0.06, { type: 'square', gain: 0.1 }); audio.blip(450, 0.08, { type: 'square', delay: 0.9, gain: 0.1 }); toast('Reloading…', true); }
      else if (ev.t === 'copShot') { const index = [...w.law.officers,...w.patrol.officers].findIndex(o=>Math.hypot(o.x-ev.ox,o.z-ev.oz)<0.5); officerActors[index]?.action('pistol_fire'); lawView.shot(ev.ox, ev.oz, ev.hx, ev.hz, undefined, undefined, false); audio.noise(0.12, 0.4, 2400); }
      else if (ev.t === 'officerDown') { toast('Officer down! +$60', true); audio.blip(200, 0.25, { type: 'sawtooth', slideTo: 90, gain: 0.12 }); }
      else if (ev.t === 'copDown') { toast('Cruiser disabled! +$120', true); audio.noise(0.5, 0.45, 500); }
      else if (ev.t === 'pedDown') audio.blip(200, 0.25, { type: 'sawtooth', slideTo: 90, gain: 0.12 });
      else if (ev.t === 'busted') { toast('BUSTED! You paid the fine and walked free', false); audio.blip(220, 0.5, { type: 'sawtooth', slideTo: 90, gain: 0.2 }); }
      else if (ev.t === 'wasted') {
        deathScreen = true; deathElapsed = 0; deathPosition = { ...focus(state) };
        resetFootInput(footInput);spaceHeld=fireHeld=false;statusView.setWasted(true);
        toast('WASTED! Hospital bills paid', false); audio.blip(160, 0.8, { type: 'sawtooth', slideTo: 50, gain: 0.22 }); }
      else if (ev.t === 'stars') { if (ev.stars > lastStars) { toast(`Wanted level ${ev.stars}!`, false); audio.blip(880, 0.12, { type: 'square', gain: 0.12 }); audio.blip(660, 0.18, { type: 'square', delay: 0.12, gain: 0.12 }); } else if (ev.stars === 0) toast('Wanted level cleared', true); lastStars = ev.stars; }
      else if (ev.t === 'pickup') { toast(`${WEAPONS[ev.weapon].name} picked up`, true); audio.blip(520, 0.08, { type: 'square', gain: 0.12 }); audio.blip(780, 0.1, { type: 'square', delay: 0.08, gain: 0.12 }); }
      else if (ev.t === 'switch') audio.blip(420, 0.05, { type: 'square', gain: 0.08 });
      else if (ev.t === 'supply') { toast(ev.kind === 'health' ? 'First aid: +60 health' : 'Body armour: +60', true); audio.blip(660, 0.08, { type: 'sine', gain: 0.14 }); audio.blip(990, 0.12, { type: 'sine', delay: 0.08, gain: 0.14 }); }
      else if (ev.t === 'hurt') audio.noise(0.1, 0.3, 900);
    }
    w.law.events.length = 0;
    lawView.update(frameSeconds, state.mode === 'foot', aimInfo?.point);
    const wst = starsNow(w.law);
    sirenT -= dt;
    if (wst > 0 && sirenT <= 0 && w.law.cops.some((q) => q.hp > 0 && Math.hypot(q.x - state.player.x, q.z - state.player.z) < 110)) {
      sirenT = 0.55;
      audio.blip(Math.floor(state.time / 0.55) % 2 ? 700 : 940, 0.5, { type: 'triangle', gain: 0.05 });
    }

    // Day / night.
    const L = lightingAt(w.hour);
    scene.clearColor.set(L.sky[0], L.sky[1], L.sky[2], 1);
    scene.fogColor.set(L.sky[0], L.sky[1], L.sky[2]);
    hemi.intensity = L.ambient;
    hemi.groundColor.set(0.42 * L.ambient + 0.1, 0.4 * L.ambient + 0.1, 0.38 * L.ambient + 0.12);
    sunDirV.set(L.sunDir[0], L.sunDir[1], L.sunDir[2]);
    sun.direction.copyFrom(sunDirV);
    sun.intensity = L.sunIntensity;
    sunDisc.position.copyFrom(sunDirV).scaleInPlace(-500);
    sunMat.emissiveColor.set(1, 0.95 - L.night * 0.2, 0.7 + L.night * 0.3).scaleInPlace(L.night > 0.8 ? 0.0 : 1);
    facade.setNight(L.night);
    for (const m of towerMats) m.emissiveColor.setAll(0.05 + L.night * 0.4); // lit windows at night
    lampHeadMat.emissiveColor.set(1, 0.9, 0.65).scaleInPlace(0.25 + L.night * 0.75);
    poolMat.alpha = Math.max(0, L.night - 0.3) * 0.13;
    const rain = w.rain;
    skyDome.update(L, rain * 0.9, camera.position.x, camera.position.z);
    if (rain > 0.01) {
      // Overcast: pull the sky towards grey, dim the sun, shorten the view.
      const grey = (L.sky[0] + L.sky[1] + L.sky[2]) / 3 * 0.8;
      scene.clearColor.set(L.sky[0] + (grey - L.sky[0]) * rain * 0.7, L.sky[1] + (grey - L.sky[1]) * rain * 0.7, L.sky[2] + (grey - L.sky[2]) * rain * 0.6, 1);
      scene.fogColor.set(scene.clearColor.r, scene.clearColor.g, scene.clearColor.b);
      sun.intensity = L.sunIntensity * (1 - 0.55 * rain);
      hemi.intensity = L.ambient * (1 - 0.15 * rain);
      sunDisc.setEnabled(rain < 0.6);
    } else sunDisc.setEnabled(true);
    scene.fogEnd = 340 - L.night * 90 - rain * 140;
    scene.fogStart = 90 - rain * 50;
    // Wet tarmac: darker with a sheen the sun and lamps reflect off.
    asphalt.diffuseColor.set(0.72 - 0.3 * rain, 0.76 - 0.3 * rain, 0.84 - 0.26 * rain);
    asphalt.specularColor.set(0.05 + 0.55 * rain, 0.05 + 0.55 * rain, 0.06 + 0.6 * rain);
    asphalt.specularPower = 90;
    // Rain streaks live in a box around the camera.
    const nDrops = Math.round(RAIN_MAX * Math.min(1, rain * 1.3));
    if (nDrops > 4) {
      rainMesh.setEnabled(true);
      rainMat.alpha = 0.25 + 0.3 * rain;
      const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
      for (let i = 0; i < nDrops; i++) {
        const d = drops[i]!;
        d.y -= d.v * dt;
        if (d.y < -2) d.y += 24;
        rainBuf[i * 16 + 12] = cx + d.x;
        rainBuf[i * 16 + 13] = Math.max(0.1, cy - 2 + d.y);
        rainBuf[i * 16 + 14] = cz + d.z;
      }
      rainMesh.thinInstanceCount = nDrops;
      rainMesh.thinInstanceBufferUpdated('matrix');
      rainMesh.thinInstanceRefreshBoundingInfo(false);
    } else rainMesh.setEnabled(false);

    // Clouds drift round the city and take the light of the sky; stars fade in at night.
    cloudProto.rotation.y = state.time * 0.004;
    const cl = 0.35 + 0.65 * Math.min(1, L.sunIntensity * 0.9 + L.ambient * 0.25) * (1 - L.night * 0.8);
    const dim = 1 - rain * 0.45;
    cloudMat.emissiveColor.set(cl * dim * (1 + (1 - L.night) * 0.04), cl * dim, Math.min(1, cl * dim + L.night * 0.12 + 0.05));
    cloudMat.alpha = 0.55 + rain * 0.4;
    starMat.alpha = Math.max(0, L.night - 0.35) * 1.4 * (1 - rain);
    // Traffic lights.
    const sz = SIGNAL_COLOR[signalFor('z', state.time)], sx = SIGNAL_COLOR[signalFor('x', state.time)];
    tlMatZ.emissiveColor.set(sz[0], sz[1], sz[2]);
    tlMatX.emissiveColor.set(sx[0], sx[1], sx[2]);
    // Lightning.
    if (rain > 0.55) {
      strikeIn -= dt;
      if (strikeIn <= 0) { strike(); strikeIn = 7 + Math.random() * 12; }
    }
    if (thunderIn >= 0) {
      thunderIn -= dt;
      if (thunderIn < 0) { audio.noise(1.6, 0.5, 220); audio.blip(60, 1.2, { type: 'sawtooth', slideTo: 35, gain: 0.2 }); }
    }
    if (flash > 0) {
      flash = Math.max(0, flash - dt * 3.2);
      const f2 = flash * (0.6 + 0.4 * Math.sin(state.time * 60));
      hemi.intensity += f2 * 1.1;
      scene.clearColor.set(Math.min(1, scene.clearColor.r + f2 * 0.5), Math.min(1, scene.clearColor.g + f2 * 0.5), Math.min(1, scene.clearColor.b + f2 * 0.55), 1);
    }
    if (bolt) { boltLife -= dt; if (boltLife <= 0) { bolt.dispose(); bolt = null; } }

    // Vehicles (parked / driven).
    for (const v of state.vehicles) {
      let view = carViews.get(v.id);
      if (!view) { view = makeCar(`car${v.id}`, v.kind); carViews.set(v.id, view); } // hijacked traffic car
      placeCar(view, v.x, v.z, v.heading, v.speed, dt);
    }
    w.traffic.forEach((t, i) => placeCar(trafficViews[i]!, t.x, t.z, t.heading, t.speed, dt));
    const driving = controlledVehicle(state);
    const f = focus(state);

    // Player (hidden while driving).
    playerRoot.setEnabled(deathScreen || !driving || driving.kind === 'bike');
    playerRoot.position.set(state.player.x, 0.2, state.player.z);
    playerRoot.rotation.y = state.player.heading + PED_YAW;
    playerRoot.rotation.z = 0;
    if (deathScreen) {
      playerRoot.position.set(deathPosition.x, 0.2, deathPosition.z);
      playerRoot.rotation.y = deathPosition.heading;
      player.fall(deathElapsed);
    }
    else if (driving?.kind === 'bike') {
      playerRoot.position.set(driving.x, 0.35, driving.z - Math.cos(driving.heading) * 0.15);
      playerRoot.rotation.y = driving.heading;
      playerRoot.rotation.z = -c.steer * Math.min(0.17, Math.abs(driving.speed) * 0.012);
      playAnim('drive');
    }
    else if (isAiming()) playAnim(Math.hypot(c.throttle,c.steer)>0.1?'aim_walk':'pistol_aim');
    else playAnim(Math.hypot(c.throttle, c.steer) > 0.1 && !driving ? (c.run ? 'sprint_action' : 'walk') : state.world.law.weapon === 'bat' ? 'idle' : 'pistol_aim');

    // Officers on foot: run, stand and shoot, or lie where they fell.
    const visibleOfficers = [...w.law.officers,...w.patrol.officers];
    officerActors.forEach((a, i) => {
      const o = visibleOfficers[i];
      a.root.setEnabled(!!o);
      if (!o) return;
      if (o.hp <= 0) { a.root.position.set(o.x, 0.2, o.z); a.root.rotation.y = o.heading; collapse(a); return; }
      a.root.rotation.x = 0;
      a.root.position.set(o.x, 0.2, o.z);
      a.root.rotation.y = o.heading;
      a.play(o.moving ? 'sprint_action' : 'pistol_aim');
    });

    // Pedestrians: the first N walk with real animation; far ones are hidden and paused.
    for (let i = 0; i < peds.length; i++) {
      const p = w.peds[i]!, a = peds[i]!;
      const near = Math.hypot(p.x - f.x, p.z - f.z) < 120;
      const diedAt = w.law.dead[p.id];
      const lying = diedAt !== undefined;
      a.root.setEnabled(near && (!lying || state.time - diedAt! < 25));
      if (!near) continue;
      if (lying) {
        // Sample the authored collapse at the impact point, then hold its final pose.
        a.root.position.set(p.x, 0.2, p.z);
        a.root.rotation.y = p.heading + PED_YAW;
        collapse(a);
        corpseFlag.add(i);
        continue;
      }
      if (corpseFlag.delete(i)) { a.root.rotation.x = 0; a.anims[a.current]?.restart(); }
      a.root.position.set(p.x, 0.2, p.z);
      a.root.rotation.y = p.heading + PED_YAW;
      a.play(p.speed > 0 ? 'walk' : 'idle', p.speed > 0 ? p.speed / 1.6 : 1);
    }

    // Pickups and beacons.
    state.pickups.forEach((p, i) => {
      const m = pickupMeshes[i]!;
      m.setEnabled(!p.taken);
      m.rotation.y = state.time * 2.5;
      m.position.y = 1.1 + Math.sin(state.time * 3 + i) * 0.15;
    });
    state.weaponPickups.forEach((p, i) => {
      const v = weaponPickupViews[i]!;
      v.n.setEnabled(!p.taken); v.ring.setEnabled(!p.taken);
      v.n.rotation.y = state.time * 1.8; v.n.position.y = 1.0 + Math.sin(state.time * 2.4 + i) * 0.12;
    });
    state.supplies.forEach((p, i) => {
      const v = supplyViews[i]!;
      v.n.setEnabled(!p.taken); v.ring.setEnabled(!p.taken);
      v.n.rotation.y = state.time * 1.6; v.n.position.y = 0.95 + Math.sin(state.time * 2.2 + i) * 0.1;
    });
    const mis = w.missions;
    mis.spots.forEach((sp, i) => spotBeacons[i]!.setEnabled(!mis.active && sp.cooldown === 0));
    if (mis.active) {
      const t = mis.active.waypoints[mis.active.index]!;
      goalBeacon.setEnabled(true);
      goalBeacon.position.x = t.x; goalBeacon.position.z = t.z;
      goalBeacon.scaling.x = goalBeacon.scaling.z = 1 + Math.sin(state.time * 4) * 0.08;
    } else goalBeacon.setEnabled(false);

    const speed = driving ? Math.abs(driving.speed) : 0;

    // Headlights for the player's vehicle after dark.
    if (driving && L.night > 0.25) {
      headlights.position.set(driving.x + Math.sin(driving.heading) * 2.2, 1.0, driving.z + Math.cos(driving.heading) * 2.2);
      headlights.direction.set(Math.sin(driving.heading), -0.12, Math.cos(driving.heading));
      headlights.intensity = L.night * 1.0;
    } else headlights.intensity = 0;

    // Paint shop: roll in to respray the car you are driving.
    const inShop = !!driving && Math.hypot(driving.x - w.shop.x, driving.z - w.shop.z) < SHOP_RADIUS;
    if (driving && inShop && !wasInShop) {
      const pr = tryPaint(w.shop, driving, state.cash, save.paint[`${seed}:${driving.id}`]);
      if (pr.ok) {
        state.cash -= pr.cost;
        save.paint[`${seed}:${driving.id}`] = pr.color;
        paintCar(carViews.get(driving.id)!, pr.color);
        w.shop.cooldown = 3;
        w.missions.toast = { text: `Fresh paint! -$${pr.cost}`, ok: true, at: state.time };
        audio.blip(660, 0.12, { type: 'triangle' });
        audio.blip(990, 0.2, { type: 'triangle', delay: 0.1 });
      } else if (pr.reason === 'cash' && w.shop.cooldown === 0) {
        w.shop.cooldown = 4;
        w.missions.toast = { text: `Paint shop: you need $${PAINT_COST}`, ok: false, at: state.time };
      }
    }
    wasInShop = inShop; // one respray per visit: drive out and back in for another colour
    shopMat.alpha = 0.4 + Math.sin(state.time * 3) * 0.15;

    // Tyre smoke: handbrake turns and hard cornering leave puffs behind.
    puffTimer -= dt;
    if (driving && puffTimer <= 0 && Math.abs(driving.speed) > 7 && (c.handbrake || (Math.abs(c.steer) > 0.6 && Math.abs(driving.speed) > 20))) {
      puffTimer = 0.07;
      emitPuff(driving.x - Math.sin(driving.heading) * 1.8, driving.z - Math.cos(driving.heading) * 1.8, 0.9);
    }
    for (const p of puffs) {
      if (p.age >= 1.1) continue;
      p.age += dt;
      if (p.age >= 1.1) { p.m.setEnabled(false); continue; }
      p.m.position.y += p.vy * dt;
      p.m.scaling.setAll(0.9 + p.age * 2.2);
    }

    // Sound.
    if (engineV) {
      const spd = driving ? Math.abs(driving.speed) : 0;
      const base = driving ? ENGINE_BASE[driving.kind] : 40;
      engineV.set(base + spd * (driving?.kind === 'bike' ? 4.2 : 3.2) + Math.abs(c.throttle) * 8, driving ? 0.05 + Math.abs(c.throttle) * 0.05 : 0);
      hornV!.set(driving?.kind === 'truck' ? 220 : 392, hornHeld ? 0.1 : 0);
      const sliding = driving && ((c.handbrake && spd > 6) || (Math.abs(c.steer) > 0.6 && spd > 21)) ? 1 : 0;
      skidV!.set(1500 + spd * 20, sliding * 0.05);
      rainV!.set(4200 + rain * 2500, rain * 0.1);
      cityV!.set(150 + L.night * 20, 0.035 + w.traffic.length * 0.0005);
    }
    if (state.crashes > lastCrashes) {
      audio.noise(0.25, 0.4, 700);
      audio.blip(110, 0.2, { type: 'sawtooth', slideTo: 50, gain: 0.25 });
    }
    lastCrashes = state.crashes;
    const taken = state.pickups.reduce((n, p) => n + (p.taken ? 1 : 0), 0);
    if (taken > lastPickups) audio.blip(880, 0.12, { type: 'square', slideTo: 1320, gain: 0.12 });
    lastPickups = taken;
    const tst = w.missions.toast;
    if (tst && tst.at !== lastToastAt) {
      lastToastAt = tst.at;
      if (/Delivered/.test(tst.text)) [523, 659, 784, 1047].forEach((f2, i) => audio.blip(f2, 0.18, { type: 'triangle', delay: i * 0.09, gain: 0.18 }));
      else if (/started/.test(tst.text)) { audio.blip(440, 0.1, { type: 'triangle' }); audio.blip(660, 0.14, { type: 'triangle', delay: 0.1 }); }
      else if (/Checkpoint/.test(tst.text)) audio.blip(784, 0.12, { type: 'triangle', gain: 0.18 });
      else if (!tst.ok) audio.blip(300, 0.35, { type: 'sawtooth', slideTo: 150, gain: 0.15 });
    }

    // Persist progress (cash, jobs, paint) at most once a second, and only when something changed.
    if (performance.now() - saveAt > 1000) {
      saveAt = performance.now();
      flushSave();
    }

    // HUD.
    if (state.cash > best) best = submitHighScore(SLUG, state.cash);
    statusView.update({cash:state.cash,best,time:clockText(w.hour),weather:rain>.6?'RAIN':rain>.15?'SHOWERS':'',stars:wst,health:deathScreen?0:w.law.health,armor:w.law.armor,weapon:WEAPONS[w.law.weapon].name,ammo:WEAPONS[w.law.weapon].melee?'MELEE':w.law.reload>0?'RELOADING':`${w.law.ammo} / ${w.law.reserve}`,speed:driving?Math.round(Math.abs(driving.speed)*3.6):null,running:footInput.running});
    if (driving) hud.setHint(Math.abs(driving.speed) > 10 ? null : `${ui.touchEnabled ? 'ENTER' : 'E'}: exit ${VEHICLE_SPECS[driving.kind].label.toLowerCase()}`);
    else {
      const near = nearestEnterable(state);
      hud.setHint(near ? `${ui.touchEnabled ? 'ENTER' : 'E'}: drive ${VEHICLE_SPECS[near.kind].label.toLowerCase()}` : null);
    }
    if (frame % 2 === 0) ui.update(state, { speed });

    scene.render();
  });

  hud.showOverlay({
    title: 'HARBOR CITY',
    lines: ui.touchEnabled
      ? ['Left stick: walk & drive · ENTER: get in/out of a car', 'AIM: toggle sight · drag view: look · FIRE: shoot', 'Drive to a yellow marker to take a delivery job', 'Touch the stick to start']
      : ['WASD / arrows: move & drive · double-W: toggle autorun · S: stop', 'Drag: look · Hold Shift / V: aim · Space: fire on foot / handbrake driving · E: enter / exit · Q or 1-4: weapon · R: reload', 'Harbor Training Yard: south quay, behind the warehouses · Press any key'],
  });

  setLoadingMessage('Preparing lighting and the first frame…');
  await scene.whenReadyAsync();
  await new Promise<void>((resolve) => scene.onAfterRenderObservable.addOnce(() => resolve()));

  return {
    dispose() {
      engine.stopRenderLoop();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onCombatBlur);
      window.removeEventListener('pointerdown', onPointer);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('pagehide', flushSave);
      aimView.dispose();
      muteBtn.remove();
      credits.remove();statusView.dispose();
      audio.dispose();
      input.dispose();
      ui.dispose();
      storesView.dispose();
      scene.dispose();
      hud.dispose();
    },
    getState: () => {
      const a = state.world.missions.active;
      const dv = controlledVehicle(state);
      return {
        aim: {active:isAiming(),heading:camHeading,pitch:aimPitch,point:aimInfo?.point,blocked:aimInfo?.blocked,camera:camera.position.asArray(),direction:camera.getForwardRay().direction.asArray()},
        training: { ...TRAINING_YARD, targets: TRAINING_TARGETS.map(t=>({...t,hits:state.targetHits[t.id]})) }, lastShot,
        patrol: {cars:state.world.patrol.cars.map(c=>({x:c.x,z:c.z})),officers:state.world.patrol.officers.map(o=>({x:o.x,z:o.z}))},
        stores: STORES, ownedVehicles:[...state.ownedVehicles],
        weaponPickups: state.weaponPickups.map(p => ({weapon:p.weapon,x:p.x,z:p.z,taken:p.taken})),
        supplies: state.supplies.map((k) => ({ kind: k.kind, x: k.x, z: k.z, taken: k.taken })),
        towers: state.towers.map((t) => ({ model: t.model, x: t.x, z: t.z, h: Math.round(t.h) })),
        time: state.time, mode: state.mode, cash: state.cash, crashes: state.crashes, x: focus(state).x, z: focus(state).z,
        heading: focus(state).heading, speed: dv?.speed ?? 0, canEnter: nearestEnterable(state) !== undefined,
        vehicle: dv?.kind ?? null, hour: state.world.hour, quality: lowQuality ? 'low' : 'high',
        traffic: state.world.traffic.length, hijacks: state.world.hijacks ?? 0, peds: state.world.peds.length,
        vehicles: state.vehicles.map((v) => ({ id: v.id, kind: v.kind, x: v.x, z: v.z })),
        mission: a ? { kind: a.kind, label: JOB_INFO[a.kind].label, timeLeft: a.timeLeft, index: a.index, stops: a.waypoints.length, target: a.waypoints[a.index] } : null,
        deliveries: state.world.missions.deliveries, failures: state.world.missions.failures,
        spots: state.world.missions.spots.map((s) => ({ x: s.x, z: s.z, kind: s.kind })),
        rain: state.world.rain, muted: audio.muted(), shop: { x: state.world.shop.x, z: state.world.shop.z },
        paintedCars: Object.keys(save.paint).length, upgrades: state.upgrades, garage: { x: state.world.garage.x, z: state.world.garage.z },
        running:footInput.running, deathElapsed, deathScreen, law: { heat: state.world.law.heat, stars: starsNow(state.world.law), health: state.world.law.health, armor: state.world.law.armor, weapon: state.world.law.weapon, cooldown: state.world.law.cooldown, reload: state.world.law.reload, owned: { ...state.world.law.owned }, ammo: state.world.law.ammo, reserve: state.world.law.reserve, cops: state.world.law.cops.map((q) => ({ x: q.x, z: q.z, hp: q.hp })), officers: state.world.law.officers.map((q) => ({ x: q.x, z: q.z, hp: q.hp })), kills: state.world.law.kills, busted: state.world.law.busted, wasted: state.world.law.wasted },
        heldWeapon: lawView.weaponState(),
        rider: { calf: playerRoot.getChildTransformNodes(false).find(n=>n.name==='Bip01_R_Calf')?.rotationQuaternion?.asArray(), visible: playerRoot.isEnabled(), animation: player.current, hipHeight: playerRoot.getChildTransformNodes(false).find(n=>n.name==='Bip01_Pelvis')?.getAbsolutePosition().y, x: playerRoot.position.x, z: playerRoot.position.z },
        fallenPeds: state.world.peds.slice(0, peds.length).flatMap((q, i) => state.world.law.dead[q.id] === undefined ? [] : [{id:q.id,x:q.x,z:q.z,tilt:peds[i]!.root.rotation.x}]),
        peds3: state.world.peds.slice(0, 12).map((q) => ({ id: q.id, x: q.x, z: q.z })),
        signal: { x: signalFor('x', state.time), z: signalFor('z', state.time) }, orbit: orbitYaw, pitch: orbitLift, soundOn: engineV !== null,
      };
    },
    command(name) {
      if (name === 'interact') doInteract();
      else if (name.startsWith('tp:')) {
        const [x, z] = name.slice(3).split(',').map(Number);
        const v = controlledVehicle(state);
        const t = v ?? state.player;
        t.x = x!; t.z = z!;
        if (v) { state.player.x = x!; state.player.z = z!; }
      } else if (name.startsWith('hour:')) state.world.hour = Number(name.slice(5));
      else if (name === 'hide-intro') dismissIntro();
      else if (name.startsWith('rain:')) { state.world.rainOverride = Math.max(0, Math.min(1, Number(name.slice(5)))); state.world.rain = state.world.rainOverride; }
      else if (name.startsWith('hp:')) state.world.law.health = Number(name.slice(3));
      else if (name.startsWith('cash:')) state.cash = Number(name.slice(5));
      else if (name === 'buy:engine' || name === 'buy:tires') buy(name.slice(4) as UpgradeKind);
      else if (name === 'strike') strike();
      else if (name === 'jack') { // test hook: stand beside traffic car 0 (stopped) and hijack it
        const c0 = state.world.traffic[0]!;
        c0.speed = 0; state.mode = 'foot'; state.vehicleId = null;
        state.player.x = c0.x + 1.5; state.player.z = c0.z;
        doInteract();
      }
      else if (name.startsWith('heat:')) addHeat(state.world.law, Number(name.slice(5)));
      else if (name === 'officer') { const l = state.world.law; l.officers.push({ id: l.nextCopId++, x: state.player.x + 9, z: state.player.z + 9, heading: 0, hp: 60, cooldown: 1, moving: true, female: false, downAt: 0 }); }
      else if (name === 'copnear') { const l = state.world.law; l.cops.push({ id: l.nextCopId++, x: state.player.x + 14, z: state.player.z + 10, heading: -Math.PI / 2, speed: 0, hp: 100, wreck: 0, cooldown: 0 }); }
      else if (name.startsWith('dcam:')) debugCam = name.slice(5).split(',').map(Number);
      else if (name.startsWith('cam:')) camHeading = Number(name.slice(4));
      else if (name === 'fire') fire(state, state.player.heading);
      else if (name.startsWith('give:')) { for (const id of WEAPON_ORDER) if (id === name.slice(5)) { const l = state.world.law; l.owned[id] = true; l.stash[id] = { ammo: WEAPONS[id].mag, reserve: 40 }; switchWeapon(l, id); } }
      else if (name === 'reload') startReload(state.world.law);
      else if (name.startsWith('face:')) state.player.heading = Number(name.slice(5));
    },
  };
};

// Keep PITCH referenced for tree-shaking-safe future tuning of block spacing.
void PITCH;
