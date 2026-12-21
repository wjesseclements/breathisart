import { type CSSProperties, useState, useEffect, useMemo } from 'react';
import type { BreathPattern } from '../engine/patterns';
import { phaseProgressMaps, phaseLevelRanges, breathLevel } from '../components/Pacer/pacerMath';
import { usePrefersReducedMotion } from '../components/Pacer/usePrefersReducedMotion';
import { sources, type Source } from './researchContent';
const colors = ['#72d6c4', '#edbc84', '#8baded', '#caace7'];
export function Cite({ id }: { id: Source }) {
  return (
    <a href={sources[id][1]} target="_blank" rel="noreferrer">
      {sources[id][0]} ↗
    </a>
  );
}
export function Ring({ p }: { p: BreathPattern }) {
  const total = p.phases.reduce((a, v) => a + v.seconds, 0);
  return (
    <svg className="diagram" aria-hidden="true" viewBox="0 0 48 48">
      {p.phases.map((v, i) => (
        <circle
          key={i}
          cx="24"
          cy="24"
          r="19"
          fill="none"
          stroke={
            colors[
              v.kind === 'inhale' ? (i === 0 ? 0 : 1) : v.kind === 'exhale' ? 2 : i === 1 ? 1 : 3
            ]
          }
          strokeWidth="4"
          strokeLinecap="round"
          pathLength="100"
          strokeDasharray={(100 * v.seconds) / total - 5 + ' 100'}
          transform={
            'rotate(' +
            (-81 + (360 * p.phases.slice(0, i).reduce((a, s) => a + s.seconds, 0)) / total) +
            ' 24 24)'
          }
        />
      ))}
    </svg>
  );
}
export function Sea() {
  return (
    <svg className="sea" viewBox="0 0 640 116" aria-hidden="true">
      <defs>
        <radialGradient id="dawn">
          <stop stopColor="#ffe1b7" stopOpacity=".5" />
          <stop offset="1" stopColor="#edbd94" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="406" cy="60" r="50" fill="url(#dawn)" />
      <circle cx="406" cy="53" r="20" fill="var(--sun)" />
      {Array.from({ length: 23 }, (_, i) => (
        <path
          key={i}
          d={
            'M0 ' +
            (58 + i * 1.5) +
            ' Q95 ' +
            (17 + i * 4) +
            ' 213 ' +
            (62 + i * 2) +
            ' T435 ' +
            (67 + i) +
            ' T640 ' +
            (33 + i * 3)
          }
          fill="none"
          stroke="currentColor"
          opacity={0.6 - i * 0.022}
        />
      ))}
    </svg>
  );
}
// A schematic respiratory variation, not measured or predicted heart rate.
const pulse = (u: number) => 0.5 + 0.42 * Math.sin(u * Math.PI * 2);
export function Demo({ p, heart = false }: { p: BreathPattern; heart?: boolean }) {
  const reduced = usePrefersReducedMotion(),
    [t, set] = useState(0.28),
    [running, run] = useState(false);
  const phases = p.phases,
    total = phases.reduce((a, v) => a + v.seconds, 0);
  const { point, curve, rateCurve } = useMemo(() => {
    const maps = phaseProgressMaps(phases),
      ranges = phaseLevelRanges(phases);
    function point(u: number) {
      let x = u * total;
      for (let i = 0; i < phases.length; i++) {
        const d = phases[i].seconds;
        if (x < d || i === phases.length - 1) return [breathLevel(ranges, i, maps[i](x / d)), i];
        x -= d;
      }
      throw Error('Missing cycle');
    }
    const path = (fn: (u: number) => number) =>
      Array.from({ length: 201 }, (_, j) => (j ? 'L' : 'M') + j * 2 + ' ' + fn(j / 200)).join(' ');
    return {
      point,
      curve: path((u) => 88 - point(u)[0] * 64),
      rateCurve: heart ? path((u) => 175 - pulse(u) * 55) : '',
    };
  }, [phases, total, heart]);
  const [level, i] = point(t);
  useEffect(() => {
    if (!running || reduced) return;
    let id: number;
    const start = performance.now();
    function frame(now: number) {
      const v = (now - start) / (1000 * total);
      set(Math.max(0, Math.min(1, v)));
      if (v < 1) id = requestAnimationFrame(frame);
      else run(false);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [running, reduced, total]);
  return (
    <div className="plot">
      <div className="spread">
        <b>{heart ? 'Breath & heart rate' : 'One cycle'}</b>
        <span>{total} sec</span>
      </div>
      <svg
        viewBox={'-8 0 416 ' + (heart ? 185 : 109)}
        aria-label={
          heart
            ? 'Illustrative breath level and heart rate over one cycle'
            : 'Breath level during one cycle'
        }
        role="img"
      >
        <defs>
          <linearGradient id={heart ? 'heart' : 'tide'} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".3" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((j) => (
          <path
            key={j}
            d={'M' + j * 100 + ' 10v' + (heart ? 165 : 85)}
            stroke="currentColor"
            strokeDasharray="2 5"
            opacity=".25"
          />
        ))}
        <path fill={heart ? 'url(#heart)' : 'url(#tide)'} d={curve + 'L400 102H0Z'} />
        <path d={curve} stroke="currentColor" strokeWidth="2" fill="none" />
        {heart && (
          <>
            <path d={rateCurve} stroke="var(--sun)" strokeWidth="2" fill="none" />
            <circle cx={400 * t} cy={175 - pulse(t) * 55} r="5" fill="var(--sun)" />
          </>
        )}
        <path d={'M' + 400 * t + ' 8v' + (heart ? 170 : 88)} stroke="currentColor" opacity=".6" />
        <circle cx={400 * t} cy={88 - level * 64} r="5" fill="currentColor" />
      </svg>
      <input
        type="range"
        min="0"
        max="1000"
        style={{ '--position': t * 100 + '%' } as CSSProperties}
        value={Math.round(t * 1000)}
        aria-label={heart ? 'Explore breath and heart rate' : 'Explore ' + p.name}
        aria-valuetext={
          (phases[i].label || phases[i].kind) + ' ' + (t * total).toFixed(1) + ' seconds'
        }
        onChange={(e) => {
          run(false);
          set(+e.target.value / 1000);
        }}
      />
      <div className="spread">
        <span>
          {phases[i].label || phases[i].kind} · {(t * total).toFixed(1)} s
        </span>
        {!reduced && (
          <button
            aria-label={running ? 'Stop animation' : 'Play one cycle'}
            onClick={() => {
              if (!running) set(0);
              run(!running);
            }}
          >
            {running ? 'Stop' : '▷  Play one cycle'}
          </button>
        )}
      </div>
      {heart && (
        <small>
          Top · Breath level · Bottom · Relative heart rate
          <br />
          Coherent Breathing example. The curves are illustrative. Lamptide uses no sensors.
        </small>
      )}
    </div>
  );
}
