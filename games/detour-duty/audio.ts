/** WebAudio synth for Detour Duty. The AudioContext is created lazily after the first user input. */
export interface Sfx {
  unlock(): void;
  cone(placed: boolean): void;
  pass(big: boolean): void;
  save(): void;
  crash(): void;
  horn(): void;
  siren(on: boolean): void;
  start(): void;
  over(): void;
  toggleMute(): boolean;
}

export function createSfx(): Sfx {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;
  let sirenOsc: OscillatorNode | null = null;
  let sirenGain: GainNode | null = null;

  const ensure = (): AudioContext | null => {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.6;
      master.connect(ctx.destination);
      sirenOsc = ctx.createOscillator();
      sirenOsc.type = 'triangle';
      sirenGain = ctx.createGain();
      sirenGain.gain.value = 0;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 1.4; lfoGain.gain.value = 180;
      sirenOsc.frequency.value = 800;
      lfo.connect(lfoGain).connect(sirenOsc.frequency);
      sirenOsc.connect(sirenGain).connect(master);
      sirenOsc.start(); lfo.start();
    } catch { ctx = null; }
    return ctx;
  };

  const tone = (freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) => {
    const c = ensure(); if (!c || !master) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
  };
  const noise = (dur: number, vol: number, freq: number) => {
    const c = ensure(); if (!c || !master) return;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(master); src.start();
  };

  return {
    unlock() { const c = ensure(); if (c && c.state === 'suspended') void c.resume(); },
    cone(placed) { tone(placed ? 330 : 220, 0.09, 'square', 0.12, placed ? 200 : 330); noise(0.06, 0.2, 900); },
    pass(big) { tone(big ? 880 : 660, 0.08, 'sine', 0.08); },
    save() { tone(660, 0.09, 'triangle', 0.14); tone(990, 0.14, 'triangle', 0.14, undefined, 0.07); },
    crash() { noise(0.5, 0.7, 700); tone(110, 0.4, 'sawtooth', 0.3, 40); },
    horn() { tone(370, 0.22, 'sawtooth', 0.07); tone(466, 0.22, 'sawtooth', 0.07); },
    siren(on) { const c = ensure(); if (c && sirenGain) sirenGain.gain.setTargetAtTime(on && !muted ? 0.05 : 0, c.currentTime, 0.1); },
    start() { tone(392, 0.12, 'triangle', 0.15); tone(523, 0.12, 'triangle', 0.15, undefined, 0.1); tone(784, 0.2, 'triangle', 0.15, undefined, 0.2); },
    over() { tone(330, 0.3, 'sawtooth', 0.2, 110); tone(220, 0.5, 'sawtooth', 0.2, 70, 0.25); },
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.6; return muted; },
  };
}
