import { Rhythm } from './Rhythm';
import './selectors.css';
import { useEffect, useRef, useState } from 'react';
import { BUILT_IN_PATTERNS, describePhases, type BreathPattern } from '../engine/patterns';
import { useSettings } from '../store/useSettings';
export function useIdleControls(
  pattern: BreathPattern,
  choose: (id: string) => void,
  enabled: boolean,
  builder: (edit: BreathPattern | null) => void,
) {
  const [sheet, open] = useState(''),
    [minutes, setMinutes] = useState('5');
  const dialog = useRef<HTMLDialogElement>(null);
  const s = useSettings();
  const list = [...BUILT_IN_PATTERNS, ...s.customPatterns];
  const pos = list.findIndex((p) => p.id === pattern.id);
  const move = (d: number) => choose(list[(pos + d + list.length) % list.length].id);
  const close = () => {
    dialog.current?.close();
    open('');
  };
  const [unlimited, setUnlimited] = useState(true);
  const duration = s.sessionLengthMin;
  useEffect(() => {
    if (sheet) {
      dialog.current?.showModal();
      dialog.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
      if (sheet === 'Duration' && !dialog.current?.querySelector('[aria-pressed=true]'))
        dialog.current?.querySelector('input')?.focus();
    }
  }, [sheet]);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (!enabled || sheet || e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        move(e.key === 'ArrowRight' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  });
  function select(id: string) {
    choose(id);
    close();
  }
  function time(m: number | null) {
    s.setSessionLength(m);
    close();
  }
  const chevron = (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
    >
      <path d="m3 6 5 5 5-5" />
    </svg>
  );
  const trigger = (
    <button
      className="timer"
      aria-haspopup="dialog"
      onClick={() => {
        setMinutes(String(duration || 5));
        setUnlimited(duration === null);
        open('Duration');
      }}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
      >
        <circle cx="10" cy="10" r="7.6" />
        <path d="M10 5v5l3.5 2" />
      </svg>
      {duration ? duration + ' min' : 'Open-ended'}
      {chevron}
    </button>
  );
  const picker = (
    <div className="picker">
      <div className="choice">
        <div className="identity">
          <button className="name" aria-haspopup="dialog" onClick={() => open('Breathing pattern')}>
            {pattern.name}
            {chevron}
          </button>
          <div className="times">{describePhases(pattern.phases)}</div>
        </div>
      </div>
      {trigger}
    </div>
  );

  const pat = sheet === 'Breathing pattern';
  const presets = [3, 5, 10];
  const length = unlimited ? null : Number(minutes);
  const custom = length !== null && !presets.includes(length);
  const valid = length === null || (Number.isInteger(length) && length >= 1 && length <= 180);
  function chooseTime(value: number | null) {
    setUnlimited(value === null);
    if (value !== null) setMinutes(String(value));
  }
  function adjust(value: number) {
    chooseTime(Math.max(1, Math.min(180, Math.round(value))));
  }
  function edit(value: BreathPattern | null) {
    close();
    builder(value);
  }
  const panel = (
    <dialog
      ref={dialog}
      className={pat ? 'selector' : 'selector durationPicker'}
      aria-label={sheet}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <section>
        <header>
          <h2>{sheet}</h2>
          <button aria-label="Close" onClick={close}>
            ×
          </button>
        </header>
        <div className="options" key={sheet}>
          {pat ? (
            <div className="catalog">
              {list.map((p) => (
                <button
                  className="entryPick"
                  key={p.id}
                  aria-pressed={p.id === pattern.id}
                  onClick={() => select(p.id)}
                >
                  <Rhythm p={p} />
                  <span>
                    <b>{p.name}</b>
                    <small>{describePhases(p.phases)}</small>
                    {p.builtIn && <em>{p.tagline}</em>}
                  </span>
                  {p.id === pattern.id && <i aria-hidden="true">✓</i>}
                </button>
              ))}
            </div>
          ) : (
            <>
              <button
                className="infinity"
                aria-pressed={length === null}
                onClick={() => chooseTime(null)}
              >
                <strong aria-hidden="true">∞</strong>
                <span>
                  <b>Open-ended</b>
                  <small>Finish whenever you like</small>
                </span>
              </button>
              <div className="presets">
                {presets.map((m) => (
                  <button key={m} aria-pressed={length === m} onClick={() => chooseTime(m)}>
                    <b>{m}</b> min
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (valid) time(length);
                }}
              >
                <label htmlFor="customTime">
                  Custom time <small>1–180 minutes</small>
                </label>
                <div className={'adjust ' + (custom ? 'on' : '')}>
                  <button
                    type="button"
                    aria-label="One minute less"
                    onClick={() => adjust(Number(minutes) - 1)}
                  >
                    −
                  </button>
                  <input
                    id="customTime"
                    aria-label="Minutes"
                    type="number"
                    inputMode="numeric"
                    required
                    min="1"
                    max="180"
                    value={minutes}
                    onFocus={(e) => e.target.select()}
                    onClick={() => setUnlimited(false)}
                    onChange={(e) => {
                      setMinutes(e.target.value);
                      setUnlimited(false);
                    }}
                  />
                  <button
                    type="button"
                    aria-label="One minute more"
                    onClick={() => adjust(Number(minutes) + 1)}
                  >
                    ＋
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
        <footer>
          {pat ? (
            <>
              <button className="new" onClick={() => edit(null)}>
                ＋ New pattern
              </button>
              {!pattern.builtIn && pos >= 0 && (
                <button
                  className="new"
                  aria-label={'Edit ' + pattern.name}
                  onClick={() => edit(pattern)}
                >
                  Edit
                </button>
              )}
            </>
          ) : (
            <button disabled={!valid} className="commit" onClick={() => time(length)}>
              Set duration
            </button>
          )}
        </footer>
      </section>
    </dialog>
  );
  return { picker, panel, sheet };
}
