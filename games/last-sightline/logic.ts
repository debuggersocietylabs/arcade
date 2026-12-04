export const missions = {
  shift: { title: 'Shift Change', description: 'Stop 5 hostiles before the shift ends.', goal: 2, seconds: 40, speed: 0.75, reward: 60 },
  freight: { title: 'Night Freight', description: 'Stop 8 faster hostiles in a crowded yard.', goal: 8, seconds: 48, speed: 1.15, reward: 100 },
  blackout: { title: 'Blackout', description: 'Stop 10 hostiles on a tighter clock.', goal: 10, seconds: 38, speed: 1.5, reward: 150 },
  free: { title: 'Free Play', description: 'Infinite suspects. One civilian killed or three suspects escaped ends the run.', goal: Infinity, seconds: Infinity, speed: 1, reward: 0 },
} as const;

export type Mode = keyof typeof missions;
export const weapons = {
  scout: { name: 'Scout', cost: 0, cooldown: 0.8 },
  relay: { name: 'Relay', cost: 100, cooldown: 0.53 },
  vega: { name: 'Vega', cost: 220, cooldown: 0.34 },
} as const;

export type Weapon = keyof typeof weapons;
export type Target = 'hostile' | 'civilian';
export type Outcome = Target | 'miss' | 'cooldown';
export type Phase = 'active' | 'cleared' | 'failed' | 'ended';

export interface Profile {
  version: 1;
  credits: number;
  owned: Weapon[];
  equipped: Weapon;
  optic: boolean;
}

export interface Run {
  mode: Mode;
  phase: Phase;
  score: number;
  hits: number;
  casualties: number;
  time: number;
  cooldown: number;
  weapon: Weapon;
  goal:number;
  limit:number;
}

export function readProfile(value: unknown): Profile {
  const fallback: Profile = { version: 1, credits: 0, owned: ['scout'], equipped: 'scout', optic: false };
  if (typeof value !== 'object' || value === null) return fallback;
  const saved = value as Partial<Profile>;
  if (saved.version !== 1) return fallback;
  const owned = (Object.keys(weapons) as Weapon[]).filter((id) => id === 'scout' || (Array.isArray(saved.owned) && saved.owned.includes(id)));
  return {
    version: 1,
    credits: Number.isSafeInteger(saved.credits) ? Math.max(0, saved.credits!) : 0,
    owned,
    equipped: saved.equipped && owned.includes(saved.equipped) ? saved.equipped : 'scout',
    optic: saved.optic === true,
  };
}

export function buy(profile: Profile, item: Weapon | 'optic'): boolean {
  if (item === 'optic') {
    if (profile.optic || profile.credits < 80) return false;
    profile.optic = true;
    profile.credits -= 80;
    return true;
  }
  const weapon = weapons[item];
  if (!profile.owned.includes(item)) {
    if (profile.credits < weapon.cost) return false;
    profile.credits -= weapon.cost;
    profile.owned.push(item);
  }
  profile.equipped = item;
  return true;
}

export function begin(mode: Mode, weapon: Weapon,goal?:number): Run {
  const desired=goal??missions[mode].goal;
  const target=Number.isFinite(desired)?Math.max(2,Math.min(20,Math.floor(desired))):Infinity;
  return { mode, phase: 'active', score: 0, hits: 0, casualties: 0, time: 0, cooldown: 0, weapon,goal:target,limit:mode==='free'?Infinity:goal===undefined?missions[mode].seconds:Math.max(missions[mode].seconds,target*10) };
}

export function advance(run: Run, seconds: number): void {
  if (run.phase !== 'active') return;
  run.time += seconds;
  run.cooldown = Math.max(0, run.cooldown - seconds);
  if (run.time >= run.limit) run.phase = 'failed';
}

export function fire(run: Run, target?: Target): Outcome {
  if (run.phase !== 'active' || run.cooldown > 0) return 'cooldown';
  run.cooldown = weapons[run.weapon].cooldown;
  switch (target) {
    case 'hostile':
      run.score += 40;
      if (++run.hits >= run.goal) run.phase = 'cleared';
      return target;
    case 'civilian':
      run.score = Math.max(0, run.score - 50);
      if (++run.casualties >= 1) run.phase = 'failed';
      return target;
    default:
      run.score = Math.max(0, run.score - 5);
      return 'miss';
  }
}

export function reward(run: Run): number {
  if (run.phase === 'active') return 0;
  return Math.floor(run.score / 4) + (run.phase === 'cleared' ? missions[run.mode].reward : 0);
}

export interface TargetBounds {
  active: boolean;
  x: number;
  top: number;
  bottom: number;
}

/** Pick the closest visible target at the reticle. Touch has a larger hit box than a mouse. */
export function pickTarget<T extends TargetBounds>(
  actors: readonly T[], aim: { x: number; y: number }, width: number, height: number, touch: boolean,
): T | undefined {
  if (width <= 0 || height <= 0) return;
  const verticalPadding = touch ? 8 / height : 0;
  return actors.filter(a => a.active
      && Math.abs(a.x - aim.x) <= Math.max((touch ? 16 : 5) / width, (a.bottom - a.top) * 0.27 * height / width)
      && aim.y >= a.top - verticalPadding && aim.y <= a.bottom + verticalPadding)
    .sort((a, b) => Math.abs(a.x - aim.x) - Math.abs(b.x - aim.x) || b.bottom - a.bottom)[0];
}
