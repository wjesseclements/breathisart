import { shouldSummarize } from '../../engine/breathEngine';
import { useEffect } from 'react';
import { playPhase, stopAudio } from '../../engine/audio';
import type { Phase } from '../../engine/patterns';
import { useSettings } from '../../store/useSettings';
import { phaseLevelRanges, phaseProgressMaps } from './pacerMath';
import type { BreathSession } from './useBreathSession';

// Haptics announce each boundary once. Sound can rejoin a phase on resume
// or unmute, using the same normalized progress as the orb.
export function usePhaseCues(
  { onFrame }: BreathSession,
  phases: readonly Phase[],
  preview?: boolean,
) {
  useEffect(() => {
    const ranges = phaseLevelRanges(phases);
    const progressMaps = phaseProgressMaps(phases);
    let leading = false,
      pulse = '',
      played = '',
      active = false;
    const unsubscribe = onFrame((snap) => {
      const { status, cycles, phaseIndex, phase, t } = snap;
      if (status !== 'running') {
        if (active || (status === 'leading' && !leading)) {
          stopAudio(status === 'closing' && shouldSummarize(snap) ? 0.3 : 0.045);
        }
        leading = status === 'leading';
        active = false;
        played = '';
        if (status === 'idle') pulse = '';
        return;
      }
      if (!active) stopAudio();
      active = true;
      const { audioCues: enabled, volume, haptics } = useSettings.getState();
      const audioCues = preview ?? enabled;
      const id = cycles + ':' + phaseIndex;
      if (pulse !== id) {
        pulse = id;
        if (preview === undefined && haptics && 'vibrate' in navigator) navigator.vibrate(20);
      }
      if (!audioCues || volume === 0) {
        if (played) stopAudio();
        played = '';
      } else if (played !== id) {
        played = id;
        playPhase(
          phase.kind,
          volume,
          phase.seconds,
          ranges[phaseIndex],
          t,
          progressMaps[phaseIndex],
        );
      }
    });
    return () => {
      unsubscribe();
      stopAudio();
    };
  }, [onFrame, phases, preview]);
}
