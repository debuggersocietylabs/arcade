/** Tiny WebAudio synth for Snowdrift Shift. The AudioContext is created lazily after the first user input. */
export interface Sfx {
  unlock(): void;
  /** Continuous engine hum; speed 0..1, load 0..1 (how much snow is being pushed). */
  engine(speed: number, load: number, on: boolean): void;
  clear(mass: number): void;
  merge(mass: number): void;
  gust(): void;
  start(): void;
  over(): void;
  toggleMute(): boolean;
}

export function createSfx(): Sfx {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let hum: OscillatorNode | null = null;
  let humGain: GainNode | null = null;
  let humFilter: BiquadFilterNode | null = null;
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
      hum = ctx.createOscillator();
      hum.type = 'sawtooth';
      hum.frequency.value = 55;
      humFilter = ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 220;
      humGain = ctx.createGain();
      humGain.gain.value = 0;
      hum.connect(humFilter).connect(humGain).connect(master);
      hum.start();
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
    engine(speed, load, on) {
      if (!ctx || !hum || !humGain || !humFilter) return;
      const t = ctx.currentTime;
      hum.frequency.setTargetAtTime(48 + speed * 40 + load * 10, t, 0.1);
      humFilter.frequency.setTargetAtTime(180 + speed * 200, t, 0.1);
      humGain.gain.setTargetAtTime(on ? 0.05 + speed * 0.05 + load * 0.04 : 0, t, 0.15);
    },
    clear(mass) {
      const f = 520 * Math.pow(1.0595, Math.min(12, mass) );
      noise(0, 0.2, 0.12, 3000);
      tone('triangle', f, f * 1.02, 0.02, 0.14, 0.14);
      tone('sine', f * 1.5, f * 1.5, 0.08, 0.18, 0.08);
    },
    merge(mass) {
      tone('sine', 150 - Math.min(60, mass * 4), 70, 0, 0.12, 0.12);
    },
    gust() {
      noise(0, 0.9, 0.18, 1400);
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
