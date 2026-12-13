import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { BreathPattern } from '../engine/patterns';
import {
  BUILT_IN_PATTERNS,
  clampPatternName,
  describePhases,
  newPatternId,
  resolvePattern,
} from '../engine/patterns';
import { decodePhases } from '../engine/shareUrl';
import { useSettings } from '../store/useSettings';

export function useSharedPattern() {
  const selectedId = useSettings((s) => s.selectedPatternId);
  const customPatterns = useSettings((s) => s.customPatterns);
  const saveCustomPattern = useSettings((s) => s.saveCustomPattern);
  const selectPattern = useSettings((s) => s.selectPattern);

  // Shared pattern URLs (PRD §7): ?p=in4-h7-out8&n=Name. A valid shared
  // pattern takes over the pacer until saved or dismissed.
  const [searchParams, setSearchParams] = useSearchParams();
  const sharedParam = searchParams.get('p');
  const sharedName = searchParams.get('n');
  const sharedPattern = useMemo<BreathPattern | null>(() => {
    if (sharedParam === null) return null;
    const phases = decodePhases(sharedParam);
    if (!phases) return null;
    return {
      id: '__shared__',
      // Clamped: a link can carry any name, and nothing else bounds it.
      name: clampPatternName(sharedName ?? '') || 'Shared pattern',
      tagline: describePhases(phases),
      phases,
      builtIn: false,
    };
  }, [sharedParam, sharedName]);
  const sharedInvalid = sharedParam !== null && sharedPattern === null;

  const clearShared = useCallback(() => setSearchParams({}, { replace: true }), [setSearchParams]);
  const saveShared = useCallback(() => {
    if (!sharedPattern) return;
    const saved = { ...sharedPattern, id: newPatternId() };
    saveCustomPattern(saved);
    selectPattern(saved.id);
    clearShared();
  }, [sharedPattern, saveCustomPattern, selectPattern, clearShared]);

  const shortcut = BUILT_IN_PATTERNS.find((p) => p.id === searchParams.get('pattern'));
  const choose = useCallback(
    (id: string) => {
      selectPattern(id);
      if (sharedParam !== null || shortcut) clearShared();
    },
    [selectPattern, sharedParam, shortcut, clearShared],
  );
  const prevSelectedRef = useRef(selectedId);
  useEffect(() => {
    if (prevSelectedRef.current === selectedId) return;
    prevSelectedRef.current = selectedId;
    if (sharedParam !== null || shortcut) clearShared();
  }, [selectedId, sharedParam, shortcut, clearShared]);

  const pattern =
    sharedPattern ?? shortcut ?? resolvePattern(selectedId, customPatterns) ?? BUILT_IN_PATTERNS[0];
  return { pattern, sharedPattern, sharedInvalid, clearShared, saveShared, choose };
}
