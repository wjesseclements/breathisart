import { useEffect, useRef, useState } from 'react';
import type { BreathSession } from '../components/Pacer/useBreathSession';
export function useSessionVisibility(session: BreathSession) {
  const { status, pause, stop } = session;
  const AWAY_LIMIT_MS = 2 * 60 * 1000;
  const awayAtRef = useRef<number | null>(null);
  const [resumedFromAway, setResumedFromAway] = useState(false);
  useEffect(() => {
    if (!resumedFromAway) return;
    const id = window.setTimeout(() => setResumedFromAway(false), 4500);
    return () => window.clearTimeout(id);
  }, [resumedFromAway]);
  /**
   * Backgrounding auto-pauses (PRD §3) — but returning to a frozen orb with no
   * explanation reads as a crash. Coming back inside a couple of minutes shows
   * a quiet line saying what happened; after that the session is over in any
   * meaningful sense, so it closes itself rather than pretending to wait.
   */
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        // The closing sequence is driven by rAF, and rAF does not run while
        // the page is hidden -- so backgrounding mid-close would strand the
        // session in `closing` forever, with Escape the only way out. There is
        // nothing to animate for someone who is not looking: finish it now.
        if (status === 'closing') {
          stop();
          return;
        }
        if (status === 'running' || status === 'leading') {
          setResumedFromAway(false);
          awayAtRef.current = Date.now();
          pause();
        }
        return;
      }
      const awayFor = awayAtRef.current === null ? 0 : Date.now() - awayAtRef.current;
      awayAtRef.current = null;
      if (awayFor === 0) return;
      if (awayFor > AWAY_LIMIT_MS) stop();
      else setResumedFromAway(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [pause, stop, status, AWAY_LIMIT_MS]);

  return status === 'paused' && resumedFromAway;
}
