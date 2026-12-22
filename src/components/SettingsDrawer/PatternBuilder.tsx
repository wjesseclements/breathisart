import {
  useImperativeHandle,
  useState,
  useRef,
  useEffect,
  type MutableRefObject,
  useLayoutEffect,
} from 'react';
import {
  BUILT_IN_PATTERNS,
  describePhases,
  newPatternId,
  validatePhases,
} from '../../engine/patterns';
import { useSettings } from '../../store/useSettings';
import type { Phase, BreathPattern } from '../../engine/patterns';
import { MiniPreview } from './MiniPreview';
import { PhaseRow } from './PhaseRow';
import './builder.css';
const kinds: Phase['kind'][] = ['inhale', 'hold', 'exhale', 'hold'];
const labels = ['Inhale', 'Hold in', 'Exhale', 'Hold out'];
const standard = [4, 0, 6, 0];
const form = (values: number[]): Phase[] =>
  values.map((seconds, i) => ({ kind: kinds[i], seconds })).filter((p) => p.seconds > 0);
function unpack(phases: Phase[]) {
  const vals = [0, 0, 0, 0];
  let cursor = 0;
  for (const p of phases) {
    const i = kinds.indexOf(p.kind, cursor);
    if (i < 0) return null;
    vals[i] = p.seconds;
    cursor = i + 1;
  }
  return vals[0] && vals[2] ? vals : null;
}
function Step({
  i,
  value,
  set,
  active,
  pick,
}: {
  i: number;
  value: number;
  set: (v: number) => void;
  active: boolean;
  pick: (v: number) => void;
}) {
  const min = i % 2 ? 0 : 0.5;
  const ref = useRef(value),
    timer = useRef(0),
    repeat = useRef(false);
  useLayoutEffect(() => {
    ref.current = value;
  }, [value]);
  function stop() {
    clearTimeout(timer.current);
  }
  useEffect(() => stop, []);
  const change = (v: number) => set(Math.max(min, Math.min(60, v)));
  function button(d: number) {
    return (
      <button
        aria-label={(d < 0 ? 'Shorten ' : 'Lengthen ') + labels[i]}
        disabled={d < 0 ? value <= min : value >= 60}
        onPointerDown={(e) => {
          if (e.button) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          repeat.current = false;
          function tick() {
            repeat.current = true;
            change(ref.current + d);
            if (ref.current + d > min && ref.current + d < 60)
              timer.current = setTimeout(tick, 130);
          }
          timer.current = setTimeout(tick, 450);
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onLostPointerCapture={stop}
        onClick={(e) => {
          if (!repeat.current || !e.detail) change(value + d);
          repeat.current = false;
        }}
      >
        {d < 0 ? '−' : '+'}
      </button>
    );
  }
  return (
    <div
      onFocus={() => pick(i)}
      onPointerDown={() => pick(i)}
      className={'step k' + i + (active ? ' marked' : '') + (value ? '' : ' off')}
    >
      <span>{labels[i]}</span>
      {button(-0.5)}
      <label>
        <input
          type="number"
          inputMode="decimal"
          min={min}
          max={60}
          step=".5"
          aria-label={labels[i] + ' seconds'}
          key={value}
          defaultValue={value || ''}
          placeholder="Off"
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Escape') {
              // Commit the field before a subsequent Escape can dismiss the draft.
              e.stopPropagation();
              e.currentTarget.blur();
            }
          }}
          onBlur={(e) => {
            const n = e.target.valueAsNumber;
            const v = Number.isFinite(n) ? Math.max(min, Math.min(60, n)) : value;
            e.target.value = String(v || '');
            change(v);
          }}
        />
        {value > 0 && <small>s</small>}
      </label>
      {button(0.5)}
    </div>
  );
}
export function PatternBuilder({
  initial,
  onDone,
  exitBuilder,
}: {
  initial: BreathPattern | null;
  onDone: () => void;
  exitBuilder: MutableRefObject<null | (() => void)>;
}) {
  const s = useSettings();
  const [name, rename] = useState(initial?.name || ''),
    [phases, update] = useState(initial?.phases || form(standard)),
    [advanced, advancedSet] = useState(!unpack(phases)),
    [sel, pick] = useState(0);
  const [full, tryIt] = useState(false),
    [paused, pause] = useState(false),
    [sound, listen] = useState(false),
    [confirm, ask] = useState(''),
    [error, warn] = useState(false);
  const [original] = useState(() => JSON.stringify(phases)),
    dirty = original !== JSON.stringify(phases) || name !== (initial?.name || '');
  const simple = unpack(phases),
    basic = advanced ? null : simple;
  const errors = validatePhases(phases),
    valid = !errors.length,
    total = phases.reduce((a, p) => a + p.seconds, 0);
  const input = useRef<HTMLInputElement>(null),
    picker = useRef<HTMLDialogElement>(null);
  const tryButton = useRef<HTMLButtonElement>(null);
  const wasFull = useRef(false);
  const back = () => {
    tryIt(false);
    listen(false);
  };
  useImperativeHandle(exitBuilder, () => () => {
    if (confirm) ask('');
    else if (full) back();
    else if (dirty) ask('Discard');
    else onDone();
  });
  useLayoutEffect(() => {
    document.querySelector('.prefs')?.scrollTo(0, 0);
    if (full)
      document.querySelector<HTMLButtonElement>('.builder .return')?.focus({ preventScroll: true });
    else if (confirm) document.querySelector<HTMLButtonElement>('.question button')?.focus();
    else if (wasFull.current) tryButton.current?.focus();
    wasFull.current = full;
  }, [full, confirm]);
  function load(id: string) {
    const p = BUILT_IN_PATTERNS.find((v) => v.id === id);
    if (!p) return;
    update(p.phases.map((v) => ({ ...v })));
    advancedSet(!unpack(p.phases));
    pick(0);
  }
  function save() {
    if (!name.trim()) {
      warn(true);
      input.current?.focus();
      return;
    }
    const id = initial?.id || newPatternId();
    s.saveCustomPattern({
      name: name.trim(),
      phases,
      id,
      tagline: describePhases(phases),
      builtIn: false,
    });
    s.selectPattern(id);
    onDone();
  }
  const step = (i: number) =>
    simple && (
      <Step
        active={sel === i}
        pick={pick}
        key={i}
        i={i}
        value={simple[i]}
        set={(v) => {
          if (v !== simple[i]) update(form(simple.map((x, j) => (j === i ? v : x))));
        }}
      />
    );
  return (
    <div className={'builder ' + (full ? 'trying' : '')}>
      {confirm && (
        <div className="question">
          <h3>{confirm === 'Delete' ? 'Delete this pattern?' : 'Discard your changes?'}</h3>
          <button onClick={() => ask('')}>Keep editing</button>
          <button
            onClick={() => {
              if (confirm === 'Delete' && initial) s.deleteCustomPattern(initial.id);
              onDone();
            }}
          >
            {confirm}
          </button>
        </div>
      )}
      <div hidden={!!confirm}>
        <div hidden={full}>
          <div className="source">
            <button
              className="template-trigger"
              aria-haspopup="dialog"
              onClick={() => picker.current?.showModal()}
            >
              Start from{' '}
              <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
                <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
            <dialog
              className="panel templates"
              aria-label="Start from"
              ref={picker}
              onClick={(e) => {
                if (e.target === picker.current) picker.current?.close();
              }}
            >
              <div>
                <header>
                  Start from
                  <button aria-label="Close patterns" onClick={() => picker.current?.close()}>
                    ×
                  </button>
                </header>
                {BUILT_IN_PATTERNS.map((p) => (
                  <button
                    key={p.id}
                    className="option"
                    onClick={() => {
                      picker.current?.close();
                      load(p.id);
                    }}
                  >
                    <span>
                      {p.name}
                      <small>{describePhases(p.phases)}</small>
                    </span>
                    <span aria-hidden="true">›</span>
                  </button>
                ))}
              </div>
            </dialog>
            <span>{valid ? (60 / total).toFixed(1).replace(/\.0$/, '') + ' cycles/min' : ''}</span>
          </div>
        </div>
        {valid ? (
          <MiniPreview
            key={full ? 'full' : 'mini'}
            phases={phases}
            full={full}
            selected={sel}
            pick={pick}
            simple={basic}
            paused={paused || !!confirm}
            setPaused={pause}
            sound={sound && !confirm}
            setSound={listen}
          />
        ) : (
          <p role="alert">{errors[0]}</p>
        )}
        {full && (
          <button className="return" onClick={back}>
            Return to editor
          </button>
        )}
        <div hidden={full}>
          {basic ? (
            <div className="simple">{labels.map((_, i) => step(i))}</div>
          ) : (
            <>
              {phases.map((p, i) => (
                <div className={'adv ' + (sel === i ? 'chosen' : '')} key={i}>
                  <PhaseRow
                    phase={p}
                    index={i}
                    count={phases.length}
                    onChange={(patch) => {
                      pick(i);
                      update(
                        phases.map((a, j) =>
                          i === j
                            ? { ...a, ...patch, ...(patch.kind ? { label: undefined } : {}) }
                            : a,
                        ),
                      );
                    }}
                    onRemove={() => {
                      pick(0);
                      update(phases.filter((_, j) => j !== i));
                    }}
                    onMove={(dir) => {
                      const t = phases.slice();
                      t.splice(i + dir, 0, ...t.splice(i, 1));
                      pick(i + dir);
                      update(t);
                    }}
                  />
                </div>
              ))}
              <button onClick={() => update([...phases, { kind: 'hold', seconds: 2 }])}>
                ＋ Add phase
              </button>
            </>
          )}
          <button
            className="advanced"
            disabled={advanced && !simple}
            onClick={() => advancedSet(!advanced)}
          >
            {advanced ? (simple ? 'Simple controls' : 'Custom sequence') : 'Advanced sequence'}{' '}
            {advanced ? '' : '›'}
          </button>
          <label className="naming">
            Pattern name
            <input
              ref={input}
              value={name}
              maxLength={24}
              placeholder="e.g. Evening wind-down"
              onChange={(e) => {
                rename(e.target.value);
                warn(false);
              }}
            />
          </label>
          {error && <p role="alert">Choose a name to save this pattern.</p>}
          {initial && <button onClick={() => ask('Delete')}>Delete pattern</button>}
          <div className="actions">
            <button
              ref={tryButton}
              disabled={!valid}
              onClick={() => {
                pause(false);
                tryIt(true);
              }}
            >
              Try pattern
            </button>
            <button disabled={!valid} onClick={save}>
              {initial ? 'Save changes' : 'Save pattern'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
