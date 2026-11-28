/** Tiny WebAudio synth for Echo Bat. The AudioContext is created lazily after the first user input. */
export interface Sfx {
  unlock(): void;
  ping(): void;
  empty(): void;
  moth(): void;
  hit(): void;
  start(): void;
  over(): void;
  toggleMute(): boolean;
}

export function createSfx(): Sfx {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;

  const ensure = (): AudioContext | null => {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.7;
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

  const noise = (t0: number, dur: number, vol: number, cutoff: number) => {
    const c = ensure();
    if (!c || !master) return;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(master);
    src.start(c.currentTime + t0);
  };

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') void c.resume();
    },
    ping() {
      tone('sine', 1800, 650, 0, 0.22, 0.2);
      tone('sine', 1500, 600, 0.26, 0.2, 0.08);
      tone('sine', 1300, 560, 0.52, 0.2, 0.04);
    },
    empty() {
      tone('square', 180, 120, 0, 0.08, 0.06);
    },
    moth() {
      tone('triangle', 660, 660, 0, 0.1, 0.16);
      tone('triangle', 990, 990, 0.08, 0.16, 0.16);
    },
    hit() {
      noise(0, 0.35, 0.5, 500);
      tone('sine', 140, 45, 0, 0.3, 0.35);
    },
    start() {
      tone('triangle', 330, 330, 0, 0.1, 0.12);
      tone('triangle', 495, 495, 0.09, 0.1, 0.12);
      tone('triangle', 660, 660, 0.18, 0.2, 0.12);
    },
    over() {
      tone('triangle', 400, 380, 0, 0.25, 0.15);
      tone('triangle', 300, 280, 0.25, 0.25, 0.15);
      tone('triangle', 200, 120, 0.5, 0.6, 0.15);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.7;
      return muted;
    },
  };
}
