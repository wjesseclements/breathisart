import { expect, it } from 'vitest';
import { createBreathEngine } from './breathEngine';
import { BUILT_IN_PATTERNS, type BreathPattern } from './patterns';
const fast: BreathPattern = {
  ...BUILT_IN_PATTERNS[0],
  phases: [
    { kind: 'inhale', seconds: 0.5 },
    { kind: 'exhale', seconds: 0.5 },
  ],
};
it.each([30, 60, 120])('closes short phases at %i FPS with an offset', (fps) => {
  const engine = createBreathEngine(fast, { limitSeconds: 180 });
  engine.start(0);
  for (let i = 0; i < 180 * fps; i++) engine.tick(5 + (i * 1000) / fps);
  expect(engine.tick(180005)).toMatchObject({
    status: 'closing',
    elapsed: 180,
    cycles: 180,
    timedOut: true,
  });
  expect(engine.tick(183000)).toMatchObject({ status: 'idle', elapsed: 180, cycles: 180 });
});
it.each([
  ['box', 188, 11],
  ['calm', 180, 18],
  ['478', 190, 10],
  ['coherent', 187, 17],
  ['sigh', 189, 18],
] as const)('ends %s at the first qualifying exhale after a large gap', (id, elapsed, cycles) => {
  const pattern = BUILT_IN_PATTERNS.find((p) => p.id === id)!;
  const engine = createBreathEngine(pattern, { limitSeconds: 180, leadInSeconds: 3 });
  engine.start(0);
  for (const now of [12, 38, 419, 90000, 182990]) expect(engine.tick(now).timedOut).toBe(false);
  expect(engine.tick(300000)).toMatchObject({ status: 'closing', elapsed, cycles });
});
it('uses cycle end without exhales and excludes paused time', () => {
  const engine = createBreathEngine(
    {
      ...fast,
      phases: [
        { kind: 'inhale', seconds: 4 },
        { kind: 'hold', seconds: 2 },
      ],
    },
    { limitSeconds: 5 },
  );
  engine.start(0);
  engine.pause(4900);
  engine.resume(9000);
  expect(engine.tick(10099).status).toBe('running');
  expect(engine.tick(10100)).toMatchObject({ status: 'closing', elapsed: 6, cycles: 1 });
});
it('a pause arriving at the timer boundary cannot override completion', () => {
  const engine = createBreathEngine(fast, { limitSeconds: 1 });
  engine.start(0);
  expect(engine.pause(1001)).toMatchObject({ status: 'closing', elapsed: 1 });
});
