/**
 * Tiny WebAudio synth for games (no asset files). The AudioContext is created lazily on the first user gesture
 * (browsers block it earlier). Everything is a no-op when WebAudio is missing, so tests and old browsers are safe.
 * Mute state persists in localStorage under `arcade:muted`.
 */
const MUTE_KEY = 'arcade:muted';

export interface Voice { set(freq: number, gain: number): void; stop(): void }
export interface Audio {
  /** Create/resume the context. Call from a key/pointer handler. */
  unlock(): void;
  muted(): boolean;
  setMuted(m: boolean): void;
  /** One-shot tone with a frequency sweep. */
  blip(freq: number, dur?: number, opts?: { type?: OscillatorType; gain?: number; slideTo?: number; delay?: number }): void;
  /** One-shot filtered noise burst (crash, splash). */
  noise(dur: number, gain?: number, cutoff?: number): void;
  /** Continuous oscillator (engine, horn). Returns a handle to retune and stop it. */
  voice(type: OscillatorType, cutoff?: number): Voice;
  /** Continuous noise bed (rain, wind, tyre squeal when band-passed). */
  bed(cutoff: number, q?: number): Voice;
  dispose(): void;
}

export function createAudio(): Audio {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* storage blocked */ }
  let noiseBuf: AudioBuffer | null = null;
  const voices = new Set<Voice>();

  const ensure = (): AudioContext | null => {
    if (ctx) return ctx;
    const Ctor = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    } catch { ctx = null; }
    return ctx;
  };
  const noiseBuffer = (c: AudioContext) => {
    if (noiseBuf) return noiseBuf;
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  };

  const api: Audio = {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') void c.resume();
    },
    muted: () => muted,
    setMuted(m) {
      muted = m;
      try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* ignore */ }
      if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.03);
    },
    blip(freq, dur = 0.15, opts = {}) {
      const c = ctx; if (!c || !master || muted) return;
      const t = c.currentTime + (opts.delay ?? 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = opts.type ?? 'square';
      o.frequency.setValueAtTime(freq, t);
      if (opts.slideTo) o.frequency.exponentialRampToValueAtTime(opts.slideTo, t + dur);
      g.gain.setValueAtTime(opts.gain ?? 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur, gain = 0.3, cutoff = 1200) {
      const c = ctx; if (!c || !master || muted) return;
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = noiseBuffer(c);
      f.type = 'lowpass'; f.frequency.value = cutoff;
      g.gain.setValueAtTime(gain, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(); src.stop(c.currentTime + dur + 0.02);
    },
    voice(type, cutoff = 900) {
      const c = ensure();
      if (!c || !master) return { set() {}, stop() {} };
      const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = type; f.type = 'lowpass'; f.frequency.value = cutoff; g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(master); o.start();
      const v: Voice = {
        set(freq, gain) {
          o.frequency.setTargetAtTime(freq, c.currentTime, 0.05);
          g.gain.setTargetAtTime(gain, c.currentTime, 0.05);
        },
        stop() { try { o.stop(); } catch { /* already stopped */ } g.disconnect(); voices.delete(v); },
      };
      voices.add(v);
      return v;
    },
    bed(cutoff, q = 0.7) {
      const c = ensure();
      if (!c || !master) return { set() {}, stop() {} };
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = noiseBuffer(c); src.loop = true;
      f.type = 'bandpass'; f.frequency.value = cutoff; f.Q.value = q; g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(master); src.start();
      const v: Voice = {
        set(freq, gain) {
          f.frequency.setTargetAtTime(freq, c.currentTime, 0.1);
          g.gain.setTargetAtTime(gain, c.currentTime, 0.1);
        },
        stop() { try { src.stop(); } catch { /* ignore */ } g.disconnect(); voices.delete(v); },
      };
      voices.add(v);
      return v;
    },
    dispose() {
      for (const v of [...voices]) v.stop();
      if (ctx) void ctx.close().catch(() => undefined);
      ctx = null; master = null;
    },
  };
  return api;
}
