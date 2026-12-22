import { useRef, useEffect, useMemo } from 'react';
import type { Phase } from '../../engine/patterns';
import type { EngineSnapshot } from '../../engine/breathEngine';
import { phaseWord } from '../Pacer/pacerMath';
import { createOrbPainter } from '../Pacer/createOrbPainter';
import { useBreathSession } from '../Pacer/useBreathSession';
import { usePhaseCues } from '../Pacer/usePhaseCues';
import { usePrefersReducedMotion } from '../Pacer/usePrefersReducedMotion';
import { ensureAudio } from '../../engine/audio';
export function MiniPreview({
  phases,
  full,
  selected,
  pick,
  simple,
  paused,
  setPaused,
  sound,
  setSound,
}: {
  phases: Phase[];
  full: boolean;
  selected: number;
  pick: (i: number) => void;
  simple: number[] | null;
  paused: boolean;
  setPaused: (v: boolean) => void;
  sound: boolean;
  setSound: (v: boolean) => void;
}) {
  const pattern = useMemo(
    () => ({ id: 'draft', name: 'Draft', tagline: '', phases, builtIn: false }),
    [phases],
  );
  const session = useBreathSession(pattern, 0),
    reduced = usePrefersReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null),
    ring = useRef<SVGCircleElement>(null),
    hand = useRef<SVGGElement>(null);
  const duration = phases.reduce((total, p) => total + p.seconds, 0);
  const offsets = useMemo(() => {
    const starts: number[] = [];
    let elapsed = 0;
    for (const phase of phases) {
      starts.push(elapsed);
      elapsed += phase.seconds;
    }
    return starts;
  }, [phases]);
  const { onFrame } = session;
  usePhaseCues(session, phases, sound);
  useEffect(() => {
    const paint = createOrbPainter(phases, reduced, canvas, ring);
    function draw(s: EngineSnapshot) {
      paint(s);
      const i = s.phaseIndex,
        t = s.t,
        x = (offsets[i] + t * phases[i].seconds) / duration;
      if (hand.current) hand.current.setAttribute('transform', 'rotate(' + 360 * x + ' 90 90)');
    }
    paint(null);
    return onFrame(draw);
  }, [phases, reduced, onFrame, offsets, duration, full]);
  const { start, pause, resume } = session;
  useEffect(() => {
    start();
  }, [start]);
  useEffect(() => {
    if (paused) pause();
    else resume();
  }, [pause, resume, paused]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        pause();
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [pause, setPaused]);
  function toggle() {
    setPaused(!paused);
  }
  const orb = (
    <div className="draftOrb">
      <canvas ref={canvas} width={full ? 920 : 480} height={full ? 920 : 480} />
      <svg viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r="48"
          pathLength="100"
          fill="none"
          stroke="currentColor"
          strokeWidth=".7"
          strokeDasharray="100"
          transform="rotate(-90 50 50)"
          ref={ring}
        />
      </svg>
    </div>
  );
  return (
    <div className={'demo ' + (full ? 'big' : 'mini')}>
      {full ? (
        orb
      ) : (
        <div className="dial" role="group" aria-label="Cycle timeline">
          {orb}
          <svg viewBox="0 0 180 180">
            {phases.map((p, i) => {
              const index = simple
                ? simple.map((v, j) => (v ? j : -1)).filter((j) => j >= 0)[i]
                : i;
              const length = (100 * p.seconds) / duration;
              const selectPhase = (focusField: boolean) => {
                pick(index);
                const row = document.querySelectorAll(simple ? '.builder .step' : '.builder .adv')[
                  index
                ];
                if (focusField) row?.querySelector<HTMLElement>('input,select')?.focus();
                row?.scrollIntoView({ block: 'nearest' });
              };
              return (
                <circle
                  key={i}
                  cx="90"
                  cy="90"
                  r="78"
                  pathLength="100"
                  strokeDasharray={Math.max(0.12, length - Math.min(1.3, length * 0.2)) + ' 100'}
                  transform={'rotate(' + ((offsets[i] * 360) / duration - 90) + ' 90 90)'}
                  stroke={['#6be1cf', '#dfbb91', '#8bb5fd', '#c9abeb'][index % 4]}
                  strokeWidth={index === selected ? 13 : 8}
                  fill="none"
                  opacity={index === selected ? 1 : 0.65}
                  role="button"
                  aria-label={`Edit phase ${i + 1}, ${phaseWord(p)}, ${p.seconds} seconds`}
                  tabIndex={0}
                  onClick={() => selectPhase(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectPhase(true);
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                />
              );
            })}
            {!reduced && (
              <g ref={hand} pointerEvents="none">
                <circle cx="90" cy="12" r="4" fill="white" stroke="#294862" />
              </g>
            )}
          </svg>
        </div>
      )}
      <div className="live">
        <button onClick={toggle} aria-label={paused ? 'Play preview' : 'Pause preview'}>
          {paused ? '▷' : 'Ⅱ'}
        </button>
        <span>
          {paused ? 'Paused' : phaseWord(session.phase)} ·{' '}
          {duration.toFixed(2).replace(/\.?0+$/, '')} s cycle
        </span>
        <button
          aria-pressed={sound}
          onClick={() => {
            if (!sound) ensureAudio();
            setSound(!sound);
          }}
        >
          Sound {sound ? 'on' : 'off'}
        </button>
      </div>
    </div>
  );
}
