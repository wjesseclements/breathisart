import { it, expect } from 'vitest';
import { createTide, MAX_HEIGHT, MAX_SPEED } from './tide';
import { BUILT_IN_PATTERNS } from '../../engine/patterns';
import { breathLevel, phaseLevelRanges } from './pacerMath';
import { pitchAt, envelope } from '../../engine/undertow';
it('limits the crest separately from the tide during repeated rapid reversals', () => {
  const water = createTide(0);
  let height = 0,
    speed = 0;
  for (let frame = 0; frame < 900; frame++) {
    const t = frame / 60;
    const old = water.wave(60, 1);
    water.advance(1 / 60, 0.5 - 0.5 * Math.cos(t * 2.1), 2 * Math.cos(t * 2.1), t / 3);
    const value = water.wave(60, 1);
    speed = Math.max(speed, Math.abs(value - old) * 60);
    height = Math.max(height, Math.abs(value));
  }
  expect(height).toBeGreaterThan(0.15);
  expect(height).toBeLessThanOrEqual(MAX_HEIGHT);
  expect(speed).toBeCloseTo(MAX_SPEED);
});
it.each(BUILT_IN_PATTERNS)('pitch follows the actual orb range for $name', ({ phases }) => {
  const ranges = phaseLevelRanges(phases);
  ranges.forEach(({ start, end }, index) => {
    for (const t of [0, 0.25, 0.5, 0.75, 1])
      expect(pitchAt(start, end, t)).toBeCloseTo(220 * 1.5 ** breathLevel(ranges, index, t));
  });
});
it('overlaps the next boundary and ends at silence', () => {
  for (const d of [0.5, 1, 4, 60])
    for (const hold of [true, false]) {
      expect(envelope(0, d, hold, true)).toBe(0);
      expect(envelope(d, d, hold, true)).toBeGreaterThan(0);
      expect(envelope(d + 1, d, hold, true)).toBe(0);
    }
});

it.each([24, 30, 60, 90, 120, 144])(
  'keeps both edges bounded at %i FPS and freezes on pause',
  (fps) => {
    const tide = createTide(0);
    const last = new Float64Array(122);
    let peak = 0,
      speed = 0;
    for (let frame = 0; frame < fps * 9; frame++) {
      const t = frame / fps;
      tide.advance(1 / fps, 0.5 - 0.5 * Math.cos(t * 2.1), 2 * Math.cos(t * 2.1), t / 3);
      for (let i = 0; i < 122; i++) {
        const value = tide.wave(i % 61, i < 61 ? -1 : 1);
        peak = Math.max(peak, Math.abs(value));
        speed = Math.max(speed, Math.abs(value - last[i]) * fps);
        last[i] = value;
      }
    }
    expect(peak).toBeLessThanOrEqual(MAX_HEIGHT);
    expect(speed).toBeLessThanOrEqual(MAX_SPEED + 1e-8);
    const before = tide.level;
    tide.advance(0, 1, 1, 0);
    expect(tide.level).toBe(before);
    expect(tide.wave(60, 1)).toBe(last[121]);
  },
);
it.each([0.5, 1, 1.5, 4, 8, 60])(
  'settles after a %s second phase without diverging on a stalled frame',
  (duration) => {
    const tide = createTide(0);
    for (let i = 0; i < duration * 60; i++) tide.advance(1 / 60, i / (duration * 60), 1, 0);
    tide.advance(3600, 1, 0, 0);
    for (let i = 0; i < 600; i++) tide.advance(1 / 60, 1, 0, 0);
    expect(tide.level).toBeCloseTo(0.41, 3);
  },
);
it('raises the tide on emptying and lowers it on filling', () => {
  const tide = createTide(0);
  const high = tide.level;
  for (let i = 0; i < 240; i++) tide.advance(1 / 60, 1, 0, 0);
  expect(tide.level).toBeGreaterThan(high);
  for (let i = 0; i < 240; i++) tide.advance(1 / 60, 0, 0, 0);
  expect(tide.level).toBeCloseTo(high, 2);
});
