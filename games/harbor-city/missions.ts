import { Rng } from '@shared/rng';
import { BLOCKS, roadLine } from './logic';

/** Jobs: drive to a job board, take the gig, reach the waypoint(s) before the clock runs out. Pure rules. */

export type JobKind = 'courier' | 'express' | 'tour' | 'fare' | 'race';
export const JOB_INFO: Record<JobKind, { label: string; stops: number; pace: number; slack: number; pay: number; legMin: number; legMax: number; stopBonus: number }> = {
  courier: { label: 'Parcel delivery', stops: 1, pace: 9, slack: 22, pay: 0.9, legMin: 90, legMax: 340, stopBonus: 0 },
  express: { label: 'Express rush', stops: 1, pace: 14, slack: 12, pay: 1.7, legMin: 90, legMax: 340, stopBonus: 0 },
  tour: { label: 'City tour', stops: 3, pace: 10, slack: 30, pay: 1.2, legMin: 90, legMax: 340, stopBonus: 0 },
  fare: { label: 'Taxi fare', stops: 2, pace: 11, slack: 20, pay: 1.4, legMin: 90, legMax: 340, stopBonus: 0 },
  race: { label: 'Checkpoint race', stops: 5, pace: 17, slack: 10, pay: 2.1, legMin: 55, legMax: 170, stopBonus: 3 },
};

export interface JobSpot { id: number; x: number; z: number; kind: JobKind; cooldown: number }
export interface Waypoint { x: number; z: number }
export interface Mission {
  kind: JobKind; spotId: number; waypoints: Waypoint[]; index: number;
  timeLeft: number; timeTotal: number; payout: number; crashesAtStart: number;
}
export interface MissionState {
  spots: JobSpot[];
  active: Mission | null;
  deliveries: number;
  failures: number;
  earned: number;
  /** Latest result message for the HUD toast. */
  toast: { text: string; ok: boolean; at: number } | null;
}

export const SPOT_RADIUS = 4;
export const WAYPOINT_RADIUS = 5;
export const CRASH_PENALTY = 2.5;
export const rankOf = (deliveries: number) => 1 + Math.floor(Math.sqrt(deliveries));

const junction = (rng: Rng) => ({ x: roadLine(rng.int(0, BLOCKS)), z: roadLine(rng.int(0, BLOCKS)) });

export function createMissions(rng: Rng): MissionState {
  const kinds: JobKind[] = ['courier', 'race', 'express', 'tour', 'courier', 'fare', 'race', 'fare', 'express'];
  const spots: JobSpot[] = [];
  let tries = 0;
  while (spots.length < kinds.length && tries++ < 200) {
    const j = junction(rng);
    const p = { x: j.x + 4, z: j.z + 4 }; // just off the junction centre, on the road
    if (Math.hypot(p.x, p.z) < 12) continue; // keep clear of the spawn
    if (spots.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 80)) continue;
    spots.push({ id: spots.length + 1, x: p.x, z: p.z, kind: kinds[spots.length]!, cooldown: 0 });
  }
  return { spots, active: null, deliveries: 0, failures: 0, earned: 0, toast: null };
}

const dist = (a: Waypoint, b: Waypoint) => Math.hypot(a.x - b.x, a.z - b.z);

export function startMission(m: MissionState, spot: JobSpot, rng: Rng, crashes: number, now: number): Mission {
  const info = JOB_INFO[spot.kind];
  const waypoints: Waypoint[] = [];
  let from: Waypoint = spot;
  for (let n = 0; n < info.stops; n++) {
    let w = junction(rng), guard = 0;
    while ((dist(w, from) < info.legMin || dist(w, from) > info.legMax) && guard++ < 80) w = junction(rng);
    waypoints.push(w);
    from = w;
  }
  let total = 0;
  from = spot;
  for (const w of waypoints) { total += dist(w, from); from = w; }
  const timeTotal = Math.round(total / info.pace + info.slack);
  const base = Math.round((40 + total * info.pay * 0.35) / 5) * 5;
  const payout = Math.round(base * (1 + 0.1 * (rankOf(m.deliveries) - 1)));
  const mission: Mission = { kind: spot.kind, spotId: spot.id, waypoints, index: 0, timeLeft: timeTotal, timeTotal, payout, crashesAtStart: crashes };
  m.active = mission;
  m.toast = { text: `${info.label} started!`, ok: true, at: now };
  return mission;
}

/** Advance the job system. Returns cash earned this step (0 if none). */
export function stepMissions(m: MissionState, rng: Rng, dt: number, f: Waypoint, crashes: number, now: number): number {
  for (const s of m.spots) s.cooldown = Math.max(0, s.cooldown - dt);
  const a = m.active;
  if (!a) {
    for (const s of m.spots) {
      if (s.cooldown === 0 && dist(s, f) < SPOT_RADIUS) { startMission(m, s, rng, crashes, now); break; }
    }
    return 0;
  }
  // Each crash during a job costs time.
  const crashed = crashes - a.crashesAtStart;
  if (crashed > 0) { a.timeLeft -= crashed * CRASH_PENALTY; a.crashesAtStart = crashes; }
  a.timeLeft -= dt;
  const spot = m.spots.find((s) => s.id === a.spotId);
  if (a.timeLeft <= 0) {
    m.active = null;
    m.failures++;
    if (spot) spot.cooldown = 10;
    m.toast = { text: 'Out of time, job failed', ok: false, at: now };
    return 0;
  }
  if (dist(a.waypoints[a.index]!, f) < WAYPOINT_RADIUS) {
    a.index++;
    if (a.index >= a.waypoints.length) {
      const bonus = Math.round(a.timeLeft * 2);
      const pay = a.payout + bonus;
      m.active = null;
      m.deliveries++;
      m.earned += pay;
      if (spot) spot.cooldown = 12;
      m.toast = { text: `Delivered! +$${pay} (time bonus $${bonus})`, ok: true, at: now };
      return pay;
    }
    const info = JOB_INFO[a.kind];
    if (info.stopBonus > 0) a.timeLeft += info.stopBonus;
    m.toast = { text: `Checkpoint ${a.index}/${a.waypoints.length}${info.stopBonus > 0 ? ` +${info.stopBonus}s` : ''}`, ok: true, at: now };
  }
  return 0;
}
