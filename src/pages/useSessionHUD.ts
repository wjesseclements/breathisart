import { useState, useEffect } from 'react';
import type { EngineStatus } from '../engine/breathEngine';
const HUD_HIDE_DELAY_MS = 10000;
export function useSessionHUD(status: EngineStatus) {
  // While running, the HUD fades out after a few seconds; tapping anywhere
  // or pressing any key brings it back. Pausing always shows it.
  const [hud, setHud] = useState({ status, hidden: false });
  if (hud.status !== status) setHud({ status, hidden: false });
  useEffect(() => {
    if (status !== 'running') return;
    const hide = () => setHud((h) => ({ ...h, hidden: true }));
    let timer = window.setTimeout(hide, HUD_HIDE_DELAY_MS);
    const reveal = () => {
      setHud((h) => (h.hidden ? { ...h, hidden: false } : h));
      window.clearTimeout(timer);
      timer = window.setTimeout(hide, HUD_HIDE_DELAY_MS);
    };
    // Wait for the click target to be resolved so a touch cannot activate a newly revealed button.
    window.addEventListener('click', reveal, true);
    window.addEventListener('keydown', reveal);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', reveal, true);
      window.removeEventListener('keydown', reveal);
    };
  }, [status]);
  return hud;
}
