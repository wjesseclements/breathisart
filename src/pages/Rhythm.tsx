import type { BreathPattern } from '../engine/patterns';
export function Rhythm({ p }: { p: BreathPattern }) {
  const total = p.phases.reduce((a, b) => a + b.seconds, 0);

  return (
    <div className="rhythm" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        {p.phases.map((v, j) => {
          const part = (v.seconds / total) * 100,
            start =
              (100 * p.phases.slice(0, j).reduce((sum, phase) => sum + phase.seconds, 0)) / total;
          const gap = Math.min(part * 0.25, 2.4);
          return (
            <circle
              key={j}
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke={'var(--' + v.kind + ')'}
              strokeWidth={6}
              pathLength="100"
              strokeDasharray={part - gap + ' 100'}
              strokeDashoffset={-start - gap / 2}
              transform="rotate(-90 50 50)"
            />
          );
        })}
      </svg>
    </div>
  );
}
