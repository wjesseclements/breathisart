import { expect, it } from 'vitest';
import { BUILT_IN_PATTERNS } from '../engine/patterns';
import { notes, findings, sources } from './researchContent';
it('gives every built-in pattern and research summary a supporting source', () => {
  expect(Object.keys(notes).sort()).toEqual(BUILT_IN_PATTERNS.map((p) => p.id).sort());
  for (const { refs } of [...Object.values(notes), ...findings]) {
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) expect(new URL(sources[ref][1]).protocol).toBe('https:');
  }
});
