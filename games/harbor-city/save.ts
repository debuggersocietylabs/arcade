/** Persisted progress (localStorage). Pure helpers + guarded storage so tests and private windows are safe. */
export const SAVE_KEY = 'arcade:harbor-city:save';

export interface Save { v: 1; cash: number; deliveries: number; earned: number; paint: Record<string, string> }
export const emptySave = (): Save => ({ v: 1, cash: 0, deliveries: 0, earned: 0, paint: {} });

export function parseSave(raw: string | null): Save {
  if (!raw) return emptySave();
  try {
    const j = JSON.parse(raw) as Partial<Save>;
    const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0);
    const paint: Record<string, string> = {};
    if (j.paint && typeof j.paint === 'object') {
      for (const [k, v] of Object.entries(j.paint)) if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) paint[k] = v;
    }
    return { v: 1, cash: num(j.cash), deliveries: num(j.deliveries), earned: num(j.earned), paint };
  } catch { return emptySave(); }
}

export function loadSave(): Save {
  try { return parseSave(localStorage.getItem(SAVE_KEY)); } catch { return emptySave(); }
}
export function writeSave(s: Save): void {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
