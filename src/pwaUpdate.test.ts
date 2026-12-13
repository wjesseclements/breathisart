import { expect, it, vi, afterEach } from 'vitest';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});
it.each([true, false])(
  'defers updates through active work and ignores first install (existing worker %s)',
  async (existing) => {
    const worker = Object.assign(new EventTarget(), { controller: existing ? {} : null });
    const reload = vi.fn();
    vi.stubGlobal('navigator', { serviceWorker: worker });
    vi.stubGlobal('window', { location: { reload } });
    const { watchForServiceWorkerUpdate, setSessionActive } = await import('./pwaUpdate');
    watchForServiceWorkerUpdate();
    setSessionActive(true);
    worker.dispatchEvent(new Event('controllerchange'));
    expect(reload).not.toHaveBeenCalled();
    setSessionActive(false);
    setSessionActive(false);
    expect(reload).toHaveBeenCalledTimes(existing ? 1 : 0);
  },
);
