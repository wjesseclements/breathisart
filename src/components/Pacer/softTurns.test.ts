import { expect, it } from 'vitest';
import { BUILT_IN_PATTERNS } from '../../engine/patterns';
import { phaseProgressMaps } from './pacerMath';

it('uses 750 ms on each side of both direct reversals, including cycle wrap', () => {
  const maps = phaseProgressMaps([
    { kind: 'inhale', seconds: 4 },
    { kind: 'exhale', seconds: 4 },
  ]);
  for (const map of maps) {
    expect(map(0.75 / 4)).toBeCloseTo(0.375 / 3.25, 10);
    expect(map(0.1)).toBeLessThan(0.1);
    expect(map(0.9)).toBeGreaterThan(0.9);
    expect(map(0.5)).toBe(0.5);
  }
});
it('leaves holds and consecutive inhales alone', () => {
  const maps = phaseProgressMaps([
    { kind: 'hold', seconds: 1 },
    { kind: 'inhale', seconds: 3 },
    { kind: 'inhale', seconds: 1.5 },
    { kind: 'exhale', seconds: 6 },
  ]);
  expect(maps[0](0.2)).toBe(0.2);
  expect(maps[1](0.2)).toBe(0.2);
  expect(maps[2](0.1)).toBeCloseTo(0.15 / 1.125);
  expect(maps[3](0.1)).toBeLessThan(0.1);
});
it('keeps all endpoints and advances continuously even with short phases', () => {
  for (const phases of [
    ...BUILT_IN_PATTERNS.map((p) => p.phases),
    [
      { kind: 'inhale', seconds: 0.5 },
      { kind: 'exhale', seconds: 1 },
    ] as const,
  ]) {
    for (const map of phaseProgressMaps(phases)) {
      expect(map(0)).toBe(0);
      expect(map(1)).toBe(1);
      for (let i = 1; i <= 100; i++) expect(map(i / 100)).toBeGreaterThan(map((i - 1) / 100));
    }
  }
});
