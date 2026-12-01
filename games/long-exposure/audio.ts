/** Tiny WebAudio synth for Long Exposure. The AudioContext is created lazily after the first user input. */
export interface Sfx {
  unlock(): void;
  open(): void;
  close(): void;
  catchMeteor(points: number): void;
  whoosh(fire: boolean): void;
  warn(): void;
  car(): void;
  flash(): void;
  ruined(): void;
  plate(bonus: boolean): void;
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
      // crickets: a high tone chopped by a fast square LFO, very quiet
      const o = ctx.createOscillator();
      o.frequency.value = 4300;
      const g = ctx.createGain();
      g.gain.value = 0.006;
      const lfo = ctx.createOscillator();
      lfo.type = 'square';
      lfo.frequency.value = 13;
      const lg = ctx.createGain();
      lg.gain.value = 0.006;
      lfo.connect(lg).connect(g.gain);
      o.connect(g).connect(master);
      o.start();
      lfo.start();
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

  const noise = (t0: number, dur: number, vol: number, f0: number, f1: number, shape: 'down' | 'bell' = 'down') => {
    const c = ensure();
    if (!c || !master) return;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const k = i / d.length;
      d[i] = (Math.random() * 2 - 1) * (shape === 'down' ? 1 - k : Math.sin(Math.PI * k));
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(f0, c.currentTime + t0);
    f.frequency.exponentialRampToValueAtTime(f1, c.currentTime + t0 + dur);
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
    open() { tone('square', 1800, 900, 0, 0.04, 0.07); noise(0, 0.06, 0.12, 3000, 2000); },
    close() { tone('square', 900, 1500, 0, 0.05, 0.07); noise(0.03, 0.08, 0.1, 2500, 3500); },
    catchMeteor(points) {
      const f = 660 + Math.min(600, points * 1.5);
      tone('triangle', f, f * 1.5, 0, 0.18, 0.12);
      tone('sine', f * 2, f * 2, 0.06, 0.2, 0.05);
    },
    whoosh(fire) { noise(0, fire ? 1.4 : 0.5, fire ? 0.18 : 0.05, 6000, 900); },
    warn() { for (let i = 0; i < 3; i++) tone('square', 880, 880, i * 0.28, 0.12, 0.08); },
    car() { noise(0, 2.6, 0.2, 120, 400, 'bell'); },
    flash() { noise(0, 0.3, 0.2, 5000, 400); },
    ruined() { tone('sawtooth', 220, 70, 0, 0.5, 0.14); },
    plate(bonus) {
      tone('triangle', 523, 523, 0, 0.12, 0.12);
      tone('triangle', 659, 659, 0.1, 0.12, 0.12);
      tone('triangle', 784, 784, 0.2, 0.2, 0.12);
      if (bonus) tone('triangle', 1047, 1047, 0.32, 0.35, 0.14);
    },
    start() { tone('triangle', 330, 330, 0, 0.1, 0.12); tone('triangle', 495, 495, 0.1, 0.1, 0.12); tone('triangle', 660, 660, 0.2, 0.25, 0.12); },
    over() { tone('triangle', 400, 380, 0, 0.3, 0.14); tone('triangle', 300, 280, 0.3, 0.3, 0.14); tone('triangle', 200, 120, 0.6, 0.7, 0.14); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.7;
      return muted;
    },
  };
}
