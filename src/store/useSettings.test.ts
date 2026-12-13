import { expect, it, vi, afterEach } from 'vitest';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});
async function load(value: string) {
  let saved = value;
  vi.stubGlobal('window', {
    localStorage: {
      getItem: () => saved,
      setItem: (_: string, v: string) => {
        saved = v;
      },
    },
  });
  const { useSettings } = await import('./useSettings');
  return { state: useSettings.getState(), saved };
}
it('migrates valid legacy settings while dropping bad entries', async () => {
  const good = { id: 'ok', name: 'Ocean', phases: [{ kind: 'exhale', seconds: 5 }] };
  const { state, saved } = await load(
    JSON.stringify({
      version: 0,
      state: {
        selectedPatternId: 'bad',
        volume: 2,
        audioCues: true,
        theme: 'light',
        sessionLengthMin: -1,
        customPatterns: [
          null,
          {},
          good,
          good,
          { ...good, id: 'bad', phases: [null] },
          { ...good, id: 'box' },
          { ...good, id: 'invalid', phases: [{ kind: 'other', seconds: 1 }] },
        ],
      },
    }),
  );
  expect(state).toMatchObject({
    selectedPatternId: 'box',
    audioCues: true,
    volume: 0.6,
    theme: 'light',
    sessionLengthMin: null,
  });
  expect(state.customPatterns).toMatchObject([good]);
  expect(JSON.parse(saved).version).toBe(1);
});
it('uses safe defaults for broken JSON', async () => {
  const { state } = await load('{');
  expect(state.selectedPatternId).toBe('box');
  expect(state.customPatterns).toEqual([]);
});
