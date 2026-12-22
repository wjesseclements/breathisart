import { type RefObject } from 'react';
import { CLOSE_SECONDS, shouldSummarize, type EngineSnapshot } from '../../engine/breathEngine';
import type { Phase } from '../../engine/patterns';
import { easeBreath, breathLevel, phaseLevelRanges, phaseProgressMaps } from './pacerMath';
import { createTide } from './tide';
import { paintOpal } from './paintOpal';

// The engine alone advances the scene. A paused frame is retained across theme changes.
export function createOrbPainter(
  phases: readonly Phase[],
  reduced: boolean,
  canvas: RefObject<HTMLCanvasElement>,
  ring: RefObject<SVGCircleElement>,
  room?: RefObject<HTMLDivElement>,
) {
  const ranges = phaseLevelRanges(phases);
  const progressMaps = phaseProgressMaps(phases);
  const period = phases.reduce((sum, p) => sum + p.seconds, 0);
  let water = createTide(ranges[0].start);
  let last = 0,
    prevClose = 0;
  return (snap: EngineSnapshot | null) => {
    const c = canvas.current?.getContext('2d');
    if (!c) return;
    const index = snap?.phaseIndex ?? 0,
      t = progressMaps[index](snap?.t ?? 0);
    const phase = phases[index],
      range = ranges[index];
    const elapsed = snap?.elapsed ?? 0,
      closing = snap?.closeProgress ?? 0;
    const reset = !snap || snap.status === 'idle';
    if (reset || elapsed < last) water = createTide(ranges[0].start);
    // Let the water coast after breathing stops, then hold still before the recap.
    const rest = easeBreath(Math.min(1, closing / 0.8));
    if (!reduced && snap && closing > prevClose && shouldSummarize(snap)) {
      water.advance(
        (closing - prevClose) * CLOSE_SECONDS,
        ranges[0].start,
        0,
        (elapsed + closing * CLOSE_SECONDS) / period,
      );
    }
    const fill = breathLevel(ranges, index, t) * (1 - rest) + rest * ranges[0].start;
    const delta = elapsed - last;
    if (!reduced && delta > 0) {
      const force =
        (range.end - range.start) * Math.cos(Math.PI * t) * Math.min(2, 16 / phase.seconds ** 2);
      water.advance(delta, fill, force, elapsed / period);
    }
    if (!snap || delta !== 0 || prevClose !== closing || snap.status === 'idle')
      paintOpal(c, fill, water, reduced, rest);
    last = elapsed;
    prevClose = closing;
    if (room?.current) room.current.style.opacity = String(reduced ? 0 : 0.12 + 0.45 * fill);
    if (ring.current) {
      const sweep = phase.kind === 'hold' ? t : easeBreath(t);
      ring.current.style.strokeDashoffset = String(
        100 * (phase.kind === 'exhale' ? sweep : 1 - sweep),
      );
      ring.current.style.opacity = String(
        0.6 * Math.min(1, (Math.min(t, 1 - t) * phase.seconds) / 0.3),
      );
    }
  };
}
