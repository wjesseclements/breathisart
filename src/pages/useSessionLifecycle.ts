import { useState, useEffect, useRef } from 'react';
import type { BreathPattern } from '../engine/patterns';
import { useBreathSession } from '../components/Pacer/useBreathSession';
import { formatSummary } from '../components/SessionHUD/sessionFormat';
import { playCue } from '../engine/audio';
import { useSettings } from '../store/useSettings';

interface Summary {
  pattern: BreathPattern;
  time: string;
  cycles: number;
}
export function useSessionLifecycle(pattern: BreathPattern) {
  const lead = useSettings((s) => s.leadInSeconds);
  const sessionLengthMin = useSettings((s) => s.sessionLengthMin);
  const limit = sessionLengthMin === null ? null : sessionLengthMin * 60;
  const session = useBreathSession(pattern, lead, limit);
  const { status, onFrame } = session;
  const [summary, setSummary] = useState<Summary | null>(null);
  if (summary && (summary.pattern !== pattern || status !== 'idle')) setSummary(null);
  const previous = useRef('idle');
  useEffect(
    () =>
      onFrame((snap) => {
        const last = previous.current;
        previous.current = snap.status;
        if (snap.status === 'closing' && last !== 'closing' && snap.timedOut) {
          const { audioCues, volume } = useSettings.getState();
          if (audioCues) playCue('chime', volume);
        }
        if (snap.status === 'idle' && last !== 'idle') {
          setSummary({ pattern, time: formatSummary(snap.elapsed), cycles: snap.cycles });
        }
      }),
    [onFrame, pattern],
  );
  return {
    session,
    summary,
    setSummary,
    sessionLengthMin,
    finishing: limit !== null && session.elapsedSeconds >= limit - 20,
  };
}
