/** Tiny WebAudio synth for Pulse Pup. The AudioContext is created lazily after the first user input. */
export interface Sfx {
  unlock(): void;
  pulse(mode: 'pull' | 'push', on: boolean): void;
  deliver(combo: number, gold: boolean): void;
  splash(): void;
  clear(): void;
  start(): void;
  over(): void;
  toggleMute(): boolean;
}

export function createSfx(): Sfx {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;
  let hum: { o: OscillatorNode; g: GainNode } | null = null;

  const ensure = (): AudioContext | null => {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.6;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  };

  const tone = (type: OscillatorType, f0: number, f1: number, t0: number, dur: number, vol: number) => {
    const c = ensure();
    if (!c || !master) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, c.currentTime + t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), c.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol, c.currentTime + t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g).connect(master);
    o.start(c.currentTime + t0);
    o.stop(c.currentTime + t0 + dur + 0.05);
  };

  const stopHum = () => {
    if (!hum || !ctx) return;
    const { o, g } = hum;
    g.gain.cancelScheduledValues(ctx.currentTime);
    g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
    o.stop(ctx.currentTime + 0.2);
    hum = null;
  };

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') void c.resume();
    },
    pulse(mode, on) {
      stopHum();
      if (!on) return;
      const c = ensure();
      if (!c || !master) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = mode === 'pull' ? 220 : 340;
      o.frequency.linearRampToValueAtTime(mode === 'pull' ? 330 : 200, c.currentTime + 0.6);
      g.gain.value = 0.0001;
      g.gain.setTargetAtTime(0.07, c.currentTime, 0.03);
      o.connect(g).connect(master);
      o.start();
      hum = { o, g };
    },
    deliver(combo, gold) {
      const f = 520 * Math.pow(1.0595, Math.min(10, combo) * 2);
      tone('triangle', f, f * 1.02, 0, 0.14, 0.17);
      tone('sine', f * 2, f * 2, 0.06, 0.16, 0.08);
      if (gold) tone('sine', f * 3, f * 3, 0.12, 0.22, 0.1);
    },
    splash() {
      tone('sine', 500, 90, 0, 0.25, 0.22);
      tone('square', 120, 60, 0, 0.12, 0.05);
    },
    clear() {
      [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, i * 0.09, 0.2, 0.14));
    },
    start() {
      tone('triangle', 330, 330, 0, 0.1, 0.12);
      tone('triangle', 495, 495, 0.09, 0.1, 0.12);
      tone('triangle', 660, 660, 0.18, 0.2, 0.12);
    },
    over() {
      stopHum();
      tone('triangle', 400, 380, 0, 0.25, 0.15);
      tone('triangle', 300, 280, 0.25, 0.25, 0.15);
      tone('triangle', 200, 120, 0.5, 0.6, 0.15);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.6;
      return muted;
    },
  };
}
