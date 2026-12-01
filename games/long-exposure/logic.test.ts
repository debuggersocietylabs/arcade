import { describe, expect, it } from 'vitest';
import {
  createState, step, spawnThroughFrame, multiplier, MAX_EXPOSURE, NIGHT_LEN, START_PLATES, KEEPER_SCORE,
  FRAME_W, inFrame, type State,
} from './logic';

const still = { dyaw: 0, dpitch: 0 };
const playing = (seed = 1): State => { const s = createState(seed); s.phase = 'playing'; s.nextMeteor = 1e9; s.nextFlare = 1e9; return s; };
const run = (s: State, secs: number, shutter: boolean, aim = still) => { for (let i = 0; i < secs * 60; i++) step(s, 1 / 60, aim, shutter); };

describe('long exposure rules', () => {
  it('does nothing before the start', () => {
    const s = createState(1);
    step(s, 1, still, true);
    expect(s.time).toBe(0);
  });

  it('multiplier grows with catches per plate', () => {
    expect(multiplier(1)).toBe(1);
    expect(multiplier(3)).toBe(2);
  });

  it('catches only meteors that cross the frame while the shutter is open', () => {
    const closed = playing();
    spawnThroughFrame(closed);
    run(closed, 1, false);
    expect(closed.total).toBe(0);

    const s = playing();
    spawnThroughFrame(s);
    run(s, 0.5, true);
    run(s, 1, false);
    expect(s.total).toBe(1);
    expect(s.score).toBe(100);
    expect(s.plates).toBe(START_PLATES - 1);
  });

  it('scores a combo for several meteors on one plate', () => {
    const s = playing();
    spawnThroughFrame(s, 2); spawnThroughFrame(s, 1);
    run(s, 0.4, true);
    run(s, 1, false);
    expect(s.score).toBe(Math.round(300 * multiplier(2)));
  });

  it('smeared catches are worth less', () => {
    const s = playing();
    spawnThroughFrame(s);
    run(s, 0.3, true, { dyaw: 0, dpitch: 30 });
    const c = s.events.filter((e) => e.type === 'catch');
    for (const e of c) expect(e.type === 'catch' && e.smeared && e.points).toBe(40);
  });

  it('holding through a flash ruins only one plate', () => {
    const s = playing();
    s.flare = { stage: 'on', t: 0, dir: 1 };
    run(s, 1, true);
    expect(s.plates).toBe(START_PLATES - 1);
  });

  it('a headlight flash ruins an open plate', () => {
    const s = playing();
    s.flare = { stage: 'on', t: 0, dir: 1 };
    spawnThroughFrame(s);
    run(s, 0.1, true);
    expect(s.events.some((e) => e.type === 'ruined')).toBe(true);
    expect(s.score).toBe(0);
    expect(s.plates).toBe(START_PLATES - 1);
  });

  it('closing before the flash is safe, and a flare warns first', () => {
    const s = playing();
    s.nextFlare = 0;
    step(s, 0.02, still, false);
    expect(s.flare?.stage).toBe('warn');
    expect(s.events.some((e) => e.type === 'warn')).toBe(true);
    run(s, 1.0, true); // exposing during the warning is fine
    expect(s.flare?.stage).toBe('warn');
    expect(s.plates).toBeLessThanOrEqual(START_PLATES);
  });

  it('exposure is capped', () => {
    const s = playing();
    run(s, MAX_EXPOSURE + 0.3, true);
    expect(s.shots).toBe(1);
    expect(s.events.some((e) => e.type === 'blank')).toBe(true);
  });

  it('great plates award a bonus plate', () => {
    const s = playing();
    spawnThroughFrame(s, 4); spawnThroughFrame(s, 4);
    run(s, 0.5, true);
    run(s, 0.2, false);
    expect(s.score).toBeGreaterThanOrEqual(KEEPER_SCORE);
    expect(s.plates).toBe(START_PLATES);
  });

  it('dawn ends the night, running out of film ends it too', () => {
    const idle = playing();
    run(idle, NIGHT_LEN + 1, false);
    expect(idle.phase).toBe('over');
    const wasteful = playing();
    for (let i = 0; i < START_PLATES; i++) { run(wasteful, 0.3, true); run(wasteful, 0.1, false); }
    expect(wasteful.phase).toBe('over');
  });

  it('frame test uses the viewfinder half-width', () => {
    const s = playing();
    expect(inFrame(s, { yaw: s.yaw + FRAME_W - 0.1, pitch: s.pitch })).toBe(true);
    expect(inFrame(s, { yaw: s.yaw + FRAME_W + 0.1, pitch: s.pitch })).toBe(false);
  });

  it('is deterministic per seed and a patient bot scores', () => {
    const play = (seed: number) => {
      const s = createState(seed); s.phase = 'playing';
      for (let i = 0; i < 150 * 60 && s.phase === 'playing'; i++) {
        // expose 2.5 s when no flare is imminent, then rest
        const cyc = (i / 60) % 5;
        const safe = !s.flare && s.nextFlare > 3.2;
        step(s, 1 / 60, still, cyc < 2.5 && safe);
      }
      return s.score;
    };
    expect(play(5)).toBe(play(5));
    expect([1, 2, 3, 4, 5, 6].filter((n) => play(n) > 0).length).toBeGreaterThanOrEqual(5);
  });

  it('greedy long exposures during flares are punished', () => {
    const s = createState(9); s.phase = 'playing';
    let ruined = 0;
    for (let i = 0; i < 100 * 60 && s.phase === 'playing'; i++) {
      step(s, 1 / 60, still, i % 420 < 400);
      ruined += s.events.filter((e) => e.type === 'ruined').length;
      s.events.length = 0;
    }
    expect(ruined).toBeGreaterThan(0);
  });
});
