import{FREIGHT_YARDS}from'./freight';
import { TRAINING_YARD } from './training';
import { QUAY_START } from './harbor';
import { WORLD_LIMIT, Z_MIN } from './layout';
import { BLOCK, BLOCKS, HALF, ROAD, blockCenter, type State } from './logic';
import { JOB_INFO, rankOf } from './missions';
import { clockText } from './daynight';
import { STORES } from './stores';
import { MAX_LEVEL, UPGRADE_INFO, inGarage, nextCost, type UpgradeKind } from './garage';
import type { Controls } from './logic';

const CSS = `
.hc-map{position:absolute;left:14px;bottom:14px;width:164px;height:164px;border-radius:50%;border:3px solid #fffb;background:#0b0f18;overflow:hidden;pointer-events:none;box-shadow:0 4px 18px #0008}
.hc-map canvas{width:100%;height:100%;display:block}
.hc-map .n{position:absolute;top:4px;left:50%;transform:translateX(-50%);font:700 12px system-ui;color:#fff;text-shadow:0 0 3px #000}
.hc-job{position:absolute;top:56px;left:50%;transform:translateX(-50%);min-width:240px;max-width:92vw;padding:8px 14px;border-radius:12px;background:#000b;border:1px solid #fff3;text-align:center;pointer-events:none;font:600 14px system-ui}
.hc-job progress{display:block;width:100%;height:6px;margin-top:7px;accent-color:#65cfc0}
.hc-job[hidden],.hc-toast[hidden]{display:none}
.hc-job b{display:block;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#ffd166}
.hc-job .t{font-size:26px;font-variant-numeric:tabular-nums}.hc-job .t.low{color:#ff6b6b}
.hc-toast{position:absolute;top:32%;left:50%;transform:translateX(-50%);padding:10px 20px;border-radius:12px;background:#000c;font:700 20px system-ui;pointer-events:none;border:2px solid #7dff8a}
.hc-toast.bad{border-color:#ff6b6b}
.hc-mute{position:absolute;top:14px;left:112px;width:38px;height:38px;border-radius:10px;border:1px solid #fff3;background:#000a;color:#fff;font-size:18px;cursor:pointer;z-index:5}
.hc-garage{position:absolute;right:14px;top:50%;transform:translateY(-50%);width:230px;padding:10px;border-radius:14px;background:#000d;border:2px solid #4cc9f0;font:600 13px system-ui;color:#fff;z-index:6}
.hc-garage[hidden]{display:none}
.hc-garage h4{margin:0 0 6px;font:800 14px system-ui;letter-spacing:.08em;color:#4cc9f0}
.hc-garage button{display:block;width:100%;margin:6px 0 0;padding:8px;border-radius:10px;border:1px solid #fff4;background:#1d3b4a;color:#fff;font:700 13px system-ui;text-align:left;cursor:pointer}
.hc-garage button:disabled{opacity:.5;cursor:default}
.hc-garage small{display:block;font-weight:500;opacity:.8}
.hc-touch{position:absolute;inset:0;pointer-events:none;touch-action:none;user-select:none;-webkit-user-select:none}
.hc-touch>*{pointer-events:auto}
.hc-stick{position:absolute;left:22px;bottom:22px;width:140px;height:140px;border-radius:50%;background:#fff2;border:2px solid #fff5}
.hc-stick i{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px;border-radius:50%;background:#fffb}
.hc-btn{position:absolute;width:76px;height:76px;border-radius:50%;background:#ffffff30;border:2px solid #fff6;color:#fff;font:700 15px system-ui;display:grid;place-items:center}
.hc-btn.on{background:#ffd16688}
@media (max-width:640px){.hc-map{width:104px;height:104px;left:10px;bottom:auto;top:112px}.hc-job{top:60px;min-width:0;width:calc(100vw - 20px);font-size:12px;padding:5px 10px}.hc-job .t{font-size:18px}.hud-stats{top:8px!important;right:8px!important;gap:4px!important}.hud-stats span{padding:3px 7px!important;font-size:15px!important}.hc-toast{top:34%;font-size:16px;max-width:90vw;text-align:center}}
.hc-touchmode .hud-hint{bottom:210px!important}
`;

export interface Ui {
  update(s: State, hint: { speed: number }): void;
  dispose(): void;
  touchControls(): Partial<Controls> | null;
  touchEnabled: boolean;
}

export function createUi(parent: HTMLElement, state: State, onInteract: () => void, forceTouch: boolean, onBuy: (k: UpgradeKind) => void = () => {}, onWeapon: () => void = () => {}, onFire: () => void = () => {}): Ui {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);

  // ---- static map layer: blocks, parks and roads drawn once ----
  const SC = 2; // px per world unit on the cached layer
  const span = HALF * 2 + ROAD * 2;
  const base = document.createElement('canvas');
  base.width = base.height = Math.ceil(span * SC);
  const b = base.getContext('2d')!;
  const toPx = (v: number) => (v + span / 2) * SC;
  b.fillStyle = '#4b505c'; b.fillRect(0, 0, base.width, base.height);
  const parks = new Set(state.parks.map((p) => `${p.x},${p.z}`));
  for (let i = 0; i < BLOCKS; i++) {
    for (let k = 0; k < BLOCKS; k++) {
      const x = blockCenter(i), z = blockCenter(k);
      b.fillStyle = parks.has(`${x},${z}`) ? '#3f8f4a' : '#8d93a3';
      b.fillRect(toPx(x - BLOCK / 2), toPx(-(z + BLOCK / 2)), BLOCK * SC, BLOCK * SC);
    }
  }
  b.fillStyle = '#5f6577';
  for (const bl of state.buildings) b.fillRect(toPx(bl.x - bl.w / 2), toPx(-(bl.z + bl.d / 2)), bl.w * SC, bl.d * SC);

  const wrap = document.createElement('div');
  wrap.className = 'hc-map';
  const cv = document.createElement('canvas');
  const SIZE = 164 * 2;
  cv.width = cv.height = SIZE;
  const n = document.createElement('div');
  n.className = 'n';
  n.textContent = 'N';
  wrap.append(cv);

  const job = document.createElement('div');
  job.className = 'hc-job';
  job.hidden = true;
  const toast = document.createElement('div');
  toast.className = 'hc-toast';
  toast.hidden = true;
  const garagePanel = document.createElement('div');
  garagePanel.className = 'hc-garage';
  garagePanel.hidden = true;
  parent.append(wrap, job, toast, garagePanel);
  let garageKey = '';
  const kinds: UpgradeKind[] = ['engine', 'tires'];
  const ctx = cv.getContext('2d')!;

  // ---- touch overlay ----
  const isTouch = forceTouch || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  const tc = { throttle: 0, steer: 0, handbrake: false, run: false, fire: false };
  let touchRoot: HTMLDivElement | null = null;
  if (isTouch) {
    touchRoot = document.createElement('div');
    touchRoot.className = 'hc-touch';
    parent.classList.add('hc-touchmode');
    const stick = document.createElement('div');
    stick.className = 'hc-stick';
    const knob = document.createElement('i');
    stick.append(knob);
    let pid = -1;
    const move = (e: PointerEvent) => {
      const r = stick.getBoundingClientRect();
      let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      tc.steer = Math.abs(dx) < 0.15 ? 0 : dx;
      tc.throttle = Math.abs(dy) < 0.15 ? 0 : -dy;
      tc.run = dy < -0.92;
      knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`;
    };
    stick.addEventListener('pointerdown', (e) => { pid = e.pointerId; try { stick.setPointerCapture(pid); } catch { /* synthetic pointer */ } move(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === pid) move(e); });
    const release = (e: PointerEvent) => {
      if (e.pointerId !== pid) return;
      pid = -1; tc.steer = 0; tc.throttle = 0; tc.run = false; knob.style.transform = '';
    };
    stick.addEventListener('pointerup', release);
    stick.addEventListener('pointercancel', release);
    const button = (label: string, right: number, bottom: number, down: () => void, up?: () => void) => {
      const el = document.createElement('div');
      el.className = 'hc-btn';
      el.textContent = label;
      el.style.right = `${right}px`;
      el.style.bottom = `${bottom}px`;
      el.addEventListener('pointerdown', (e) => { el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } down(); e.preventDefault(); });
      const off = () => { el.classList.remove('on'); up?.(); };
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      touchRoot!.append(el);
    };
    button('ENTER', 22, 110, onInteract);
    button('FIRE', 22, 200, () => { tc.fire = true; onFire(); }, () => { tc.fire = false; });
    button('GUN', 108, 200, onWeapon);
    button('BRAKE', 108, 28, () => { tc.handbrake = true; }, () => { tc.handbrake = false; });
    touchRoot.append(stick);
    parent.append(touchRoot);
    // Keep the map clear of the stick on phones.
    wrap.style.pointerEvents = 'none';
  }

  let toastShown = -1;
  return {
    touchEnabled: isTouch,
    touchControls: () => (isTouch ? tc : null),
    update(s) {
      const f = s.mode === 'driving' ? s.vehicles.find((v) => v.id === s.vehicleId)! : s.player;
      const w = s.world;
      // Map: heading-up, 150 world units across.
      const view = 150, k = SIZE / view;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0b0f18';
      ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.translate(SIZE / 2, SIZE / 2);
      ctx.rotate(-f.heading);
      ctx.scale(k / SC, k / SC);
      ctx.translate(-toPx(f.x), -toPx(-f.z));
      ctx.fillStyle='#3f494d';ctx.fillRect(toPx(-WORLD_LIMIT),toPx(-QUAY_START),WORLD_LIMIT*2*SC,(QUAY_START-Z_MIN)*SC);
      ctx.fillStyle='#1d5873';ctx.fillRect(toPx(-WORLD_LIMIT),toPx(-Z_MIN),WORLD_LIMIT*2*SC,80*SC);
      ctx.drawImage(base, 0, 0);
      const dot = (x: number, z: number, r: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(toPx(x), toPx(-z), r * SC, 0, Math.PI * 2);
        ctx.fill();
      };
      for (const c of w.traffic) dot(c.x, c.z, 1.6, '#e8e8f0');
      const blink = Math.floor(s.time * 4) % 2;
      for (const c of w.law.cops) dot(c.x, c.z, 2.4, c.hp <= 0 ? '#555' : blink ? '#ff3b3b' : '#4a7bff');
      for (const v of s.vehicles) if (!v.occupied) dot(v.x, v.z, 1.8, '#ffb347');
      for (const p of s.pickups) if (!p.taken) dot(p.x, p.z, 1.2, '#7dff8a');
      const yardDx=TRAINING_YARD.x-f.x,yardDz=TRAINING_YARD.z-f.z,yardD=Math.hypot(yardDx,yardDz),yardScale=yardD>view/2-8?(view/2-8)/yardD:1;
      const yardX=f.x+yardDx*yardScale,yardZ=f.z+yardDz*yardScale;
      dot(yardX,yardZ,2,'#e6eeee');ctx.strokeStyle='#e6eeee';ctx.lineWidth=1.2*SC;ctx.beginPath();ctx.arc(toPx(yardX),toPx(-yardZ),5*SC,0,Math.PI*2);ctx.stroke();
      dot(STORES.weapons.x,STORES.weapons.z,3.8,'#e6b46b');
      dot(STORES.vehicles.x,STORES.vehicles.z,3.8,'#72d6bc');
      dot(w.shop.x, w.shop.z, 3.6, '#ff4fd8');
      dot(w.garage.x, w.garage.z, 3.6, '#4cc9f0');
      if (!w.missions.active) for (const sp of w.missions.spots) if (sp.cooldown === 0) dot(sp.x, sp.z, 4, '#ffd166');
      const freight=w.freight;
      const yard=FREIGHT_YARDS[freight.phase==='carrying'||freight.phase==='unloading'?1:0];
      const assigned=s.vehicles.find(v=>v.id===freight.vehicleId),needsVehicle=freight.phase!=='idle'&&(s.mode!=='driving'||s.vehicleId!==freight.vehicleId);
      const target=needsVehicle&&assigned?{...assigned,name:'Your cargo vehicle'}:yard;
      const freightD=Math.hypot(target.x-f.x,target.z-f.z),freightScale=Math.min(1,(view/2-8)/(freightD||1));
      dot(f.x+(target.x-f.x)*freightScale,f.z+(target.z-f.z)*freightScale,4,'#65cfc0');
      const a = w.missions.active;
      if (a) {
        const t = a.waypoints[a.index]!;
        // Clamp far targets to the map edge so there is always a direction to follow.
        const dx = t.x - f.x, dz = t.z - f.z, d = Math.hypot(dx, dz), lim = view / 2 - 6;
        const cl = d > lim ? lim / d : 1;
        dot(f.x + dx * cl, f.z + dz * cl, 4.5, '#3ddc84');
        ctx.strokeStyle = '#3ddc84'; ctx.lineWidth = 1.5 * SC;
        ctx.beginPath(); ctx.arc(toPx(f.x + dx * cl), toPx(-(f.z + dz * cl)), 7 * SC, 0, Math.PI * 2); ctx.stroke();
      }
      // Player arrow (always pointing up in heading-up mode).
      ctx.setTransform(1, 0, 0, 1, SIZE / 2, SIZE / 2);
      ctx.fillStyle = '#ff5e57'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, 10); ctx.lineTo(0, 5); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill(); ctx.stroke();

      // Mission panel.
      if(freight.phase!=='idle'){
        const percent=Math.round(freight.progress/3*100);
        job.innerHTML=`<b>Harbor cargo · ${freight.condition.toFixed(0)}% intact</b>${target.name} · ${Math.round(freightD)} m · ${Math.ceil(freight.remaining)}s<br>${needsVehicle?'Return to the assigned cargo vehicle':freight.phase==='loading'||freight.phase==='unloading'?`${freight.phase==='loading'?'Loading':'Unloading'} ${percent}% · hold the brake inside the bay`:'Follow the teal marker · stop inside the receiving bay'}${freight.phase==='loading'||freight.phase==='unloading'?`<progress aria-label="Cargo handling" max="3" value="${freight.progress}"></progress>`:''}`;
      } else if (a) {
        const t = a.waypoints[a.index]!;
        const d = Math.round(Math.hypot(t.x - f.x, t.z - f.z));
        job.hidden = false;
        const low = a.timeLeft < 10;
        job.innerHTML = `<b>${JOB_INFO[a.kind].label}${a.waypoints.length > 1 ? ` · stop ${a.index + 1}/${a.waypoints.length}` : ''}</b><span class="t${low ? ' low' : ''}">${Math.max(0, a.timeLeft).toFixed(0)}s</span> · ${d} m · $${a.payout}`;
      } else {
        job.hidden = false;
        job.innerHTML = `<b>Rank ${rankOf(w.missions.deliveries)} courier · ${w.missions.deliveries} jobs</b>Drive to a <span style="color:#ffd166">yellow marker</span> for a job · <span style="color:#ff4fd8">pink</span> = paint ($60) · <span style="color:#4cc9f0">blue</span> = garage · Arms & Motors stores south of spawn<br>White bullseye: Training Yard · ${Math.round(Math.hypot(TRAINING_YARD.x-f.x,TRAINING_YARD.z-f.z))} m · Teal: harbor cargo · ${Math.round(freightD)} m`;
      }
      // Garage panel: roll in slowly to buy upgrades (keys 1 / 2 or tap).
      const drv = s.mode === 'driving' ? s.vehicles.find((v) => v.id === s.vehicleId) : undefined;
      const here = !!drv && inGarage(w.garage, drv);
      const key = here ? `${s.cash}|${s.upgrades.engine}|${s.upgrades.tires}` : '';
      if (key !== garageKey) {
        garageKey = key;
        garagePanel.hidden = !here;
        if (here) {
          garagePanel.innerHTML = '<h4>GARAGE</h4>';
          kinds.forEach((k, i) => {
            const cost = nextCost(s.upgrades, k);
            const lvl = s.upgrades[k];
            const btn = document.createElement('button');
            btn.disabled = cost === null || s.cash < cost;
            btn.innerHTML = `${i + 1}. ${UPGRADE_INFO[k].label} ${'●'.repeat(lvl)}${'○'.repeat(MAX_LEVEL - lvl)} · ${cost === null ? 'MAX' : '$' + cost}<small>${UPGRADE_INFO[k].blurb}</small>`;
            btn.addEventListener('click', () => onBuy(k));
            garagePanel.append(btn);
          });
        }
      }
      const tt = w.missions.toast;
      if (tt && s.time - tt.at < 3 && toastShown !== tt.at) {
        toastShown = tt.at;
        toast.textContent = tt.text;
        toast.className = `hc-toast${tt.ok ? '' : ' bad'}`;
        toast.hidden = false;
      }
      if (toastShown >= 0 && s.time - toastShown > 3) toast.hidden = true;
    },
    dispose() {
      wrap.remove(); job.remove(); toast.remove(); garagePanel.remove(); touchRoot?.remove(); style.remove();
    },
  };
}

export { clockText };
