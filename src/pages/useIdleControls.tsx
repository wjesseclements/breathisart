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
  const duration = s.sessionLengthMin;
  useEffect(() => {
    if (sheet) {
      dialog.current?.showModal();
      dialog.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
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
  const panel = (
    <dialog
      ref={dialog}
      className="panel"
      aria-label={sheet}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div>
        <header>
          {sheet}
          <button aria-label="Close" onClick={close}>
            ×
          </button>
        </header>
        {sheet === 'Breathing pattern' && (
          <>
            {!pattern.builtIn && pos >= 0 && (
              <button
                className="option"
                onClick={() => {
                  close();
                  builder(pattern);
                }}
              >
                Edit {pattern.name}
              </button>
            )}
            {list.map((p) => (
              <button
                className="option"
                key={p.id}
                aria-pressed={pattern.id === p.id}
                onClick={() => select(p.id)}
              >
                <span>
                  {p.name}
                  <small>{describePhases(p.phases)}</small>
                  {p.builtIn && <small>{p.tagline}</small>}
                </span>
              </button>
            ))}
            <button
              className="option"
              onClick={() => {
                close();
                builder(null);
              }}
            >
              ＋ New pattern
            </button>
          </>
        )}
        {sheet === 'Duration' && (
          <>
            {[null, 3, 5, 10].map((m) => (
              <button
                className="option"
                key={String(m)}
                aria-pressed={duration === m}
                onClick={() => time(m)}
              >
                {m ? m + ' minutes' : 'Open-ended'}
              </button>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                time(Number(minutes));
              }}
            >
              <label>
                Minutes
                <input
                  required
                  min="1"
                  max="180"
                  type="number"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                />
              </label>
              <button>Apply</button>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
  return { picker, panel, sheet };
}
