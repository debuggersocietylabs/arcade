/** Tiny WebAudio synth for Plaza Rinse. The AudioContext is created lazily after the first user input. */
export interface Sfx {
  unlock(): void;
  /** Continuous water hiss: call every frame with whether the nozzle is delivering water and how hard (0..1). */
  spray(on: boolean): void;
  complaint(): void;
  dry(): void;
  wet(): void;
  mess(): void;
  start(): void;
  win(): void;
  over(): void;
  toggleMute(): boolean;
}

export function createSfx(): Sfx {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let hiss: GainNode | null = null;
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
      // water hiss: looped white noise through a band-pass filter, gated by `hiss`
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 2600;
      f.Q.value = 0.6;
      hiss = ctx.createGain();
      hiss.gain.value = 0;
      src.connect(f).connect(hiss).connect(master);
      src.start();
    } catch { ctx = null; }
    return ctx;
  };

  const tone = (freq: number, dur: number, type: OscillatorType, vol: number, delay = 0, slideTo?: number) => {
    const c = ensure();
    if (!c || !master) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  };

  return {
    unlock() { ensure(); void ctx?.resume(); },
    spray(on) {
      if (!ctx || !hiss) return;
      hiss.gain.setTargetAtTime(on ? 0.16 : 0, ctx.currentTime, 0.05);
    },
    complaint() { tone(420, 0.35, 'sawtooth', 0.14, 0, 150); tone(300, 0.3, 'square', 0.07, 0.08, 120); },
    dry() { tone(180, 0.25, 'square', 0.1, 0, 90); },
    wet() { tone(520, 0.1, 'triangle', 0.08); tone(780, 0.14, 'triangle', 0.08, 0.08); },
    mess() { tone(260, 0.12, 'square', 0.08); tone(260, 0.12, 'square', 0.08, 0.2); },
    start() { [392, 523, 659].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, i * 0.08)); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, i * 0.12)); },
    over() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.09, i * 0.16)); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.7;
      return muted;
    },
  };
}
