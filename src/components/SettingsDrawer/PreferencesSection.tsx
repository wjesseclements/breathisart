import { type ReactNode, type CSSProperties, useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ensureAudio, playCue, stopAudio } from '../../engine/audio';
import { useSettings } from '../../store/useSettings';
import { useIsDarkTheme } from '../Pacer/useIsDarkTheme';
function Toggle({
  label,
  value,
  set,
}: {
  label: string;
  value: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <label className="prow">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={value}
        onChange={(e) => set(e.target.checked)}
      />
    </label>
  );
}
function Slider({ label, value, set }: { label: string; value: number; set: (v: number) => void }) {
  return (
    <label className="prow slider">
      {label}
      <input
        aria-label={label}
        aria-valuetext={Math.round(value * 100) + ' percent'}
        style={{ '--pct': value * 100 + '%' } as CSSProperties}
        type="range"
        min="0"
        max="1"
        step=".05"
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
      <small>{Math.round(value * 100)}%</small>
    </label>
  );
}
function SoundscapeIcon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      width="52"
      height="24"
      viewBox="0 0 52 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    >
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          opacity={1 - i * 0.25}
          transform={'translate(0 ' + i * 4 + ')'}
          d={
            name === 'Shore'
              ? 'M2 8Q8 2 14 8T26 8T38 8T50 8'
              : name === 'Air'
                ? 'M4 10Q16 13 25 7T48 5'
                : 'M5 12L16 3L27 12L36 5L47 12'
          }
        />
      ))}
    </svg>
  );
}
function Choices<T extends string | number>({
  label,
  value,
  items,
  set,
}: {
  label: string;
  value: T;
  items: [T, string][];
  set: (v: T) => void;
}) {
  return (
    <div
      className={'pchoices ' + (label === 'Soundscape' ? 'sound' : '')}
      role="group"
      aria-label={label}
    >
      {items.map(([v, name]) => (
        <button key={v} aria-pressed={v === value} onClick={() => set(v)}>
          {label === 'Soundscape' && <SoundscapeIcon name={name} />}
          {name}
        </button>
      ))}
    </div>
  );
}
export function PreferencesSection({
  children,
  patternId,
}: {
  children: ReactNode;
  patternId: string;
}) {
  const s = useSettings(),
    dark = useIsDarkTheme();
  const [expanded, expand] = useState(0),
    [playing, play] = useState(false),
    [manage, show] = useState(false);
  const timer = useRef(0);
  function stop() {
    clearTimeout(timer.current);
    stopAudio();
    play(false);
  }
  function preview() {
    stop();
    if (!s.volume) return;
    ensureAudio();
    playCue('inhale', s.volume);
    play(true);
    timer.current = window.setTimeout(() => play(false), 3000);
  }
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      stopAudio();
    },
    [],
  );
  const count = s.customPatterns.length;
  const sections: [string, string, ReactNode][] = [
    [
      'Sound & touch',
      s.texture + ' · ' + (s.audioCues ? Math.round(s.volume * 100) + '%' : 'Sound off'),
      <>
        <Toggle
          label="Session sounds"
          value={s.audioCues}
          set={(v) => {
            if (!v) stop();
            s.setAudioCues(v);
          }}
        />
        <div className="prow">
          Soundscape
          <button
            className="listen"
            aria-label={playing ? 'Stop preview' : 'Preview sound'}
            disabled={!s.volume}
            onClick={playing ? stop : preview}
          >
            {playing ? 'Ⅱ  Stop' : s.volume ? '▷  Preview' : 'Volume off'}
          </button>
        </div>
        <Choices
          label="Soundscape"
          value={s.texture}
          set={(v) => {
            s.setTexture(v);
            preview();
          }}
          items={[
            ['Shore', 'Shore'],
            ['Air', 'Air'],
            ['Grove', 'Grove'],
          ]}
        />
        <Slider
          label="Volume"
          value={s.volume}
          set={(v) => {
            stop();
            s.setVolume(v);
          }}
        />
        <Slider
          label="Breath tone"
          value={s.breathTone}
          set={(v) => {
            stop();
            s.setBreathTone(v);
          }}
        />
        <Toggle label="Resonance on holds" value={s.holdResonance} set={s.setHoldResonance} />
        {'vibrate' in navigator && (
          <Toggle label="Vibrate on phase change" value={s.haptics} set={s.setHaptics} />
        )}
      </>,
    ],
    [
      'Appearance',
      s.theme[0].toUpperCase() +
        s.theme.slice(1) +
        (dark && s.dim ? ' · Dimmed' : '') +
        (s.motionPreference === 'reduced' ? ' · Reduced motion' : ''),
      <>
        <Choices
          label="Theme"
          value={s.theme}
          set={s.setTheme}
          items={[
            ['dark', 'Dark'],
            ['light', 'Light'],
            ['system', 'System'],
          ]}
        />
        {dark && <Toggle label="Dim in dark mode" value={s.dim} set={s.setDim} />}
        <Toggle label="Countdown numbers" value={s.showCountdown} set={s.setShowCountdown} />
        <div className="prow">Motion</div>
        <Choices
          label="Motion"
          value={s.motionPreference}
          set={s.setMotionPreference}
          items={[
            ['system', 'Follow system'],
            ['reduced', 'Reduce motion'],
          ]}
        />
      </>,
    ],
    [
      'Breathing',
      (s.leadInSeconds ? s.leadInSeconds + ' sec countdown' : 'No countdown') +
        ' · ' +
        count +
        ' saved',
      <>
        <div className="prow">Start countdown</div>
        <Choices
          label="Start countdown"
          value={s.leadInSeconds}
          set={s.setLeadIn}
          items={[
            [0, 'Off'],
            [3, '3 sec'],
            [5, '5 sec'],
          ]}
        />
        <p className="note">Physiological Sigh starts right away.</p>
        <Toggle label="Screen reader cues" value={s.spokenCues} set={s.setSpokenCues} />
        <button className="prow" aria-expanded={manage} onClick={() => show(!manage)}>
          Manage patterns{' '}
          <span>
            {count} saved {manage ? '−' : '+'}
          </span>
        </button>
        {manage && children}
      </>,
    ],
  ];
  return (
    <>
      {sections.map(([title, summary, body], i) => (
        <section key={title} className={'prefgroup ' + (expanded === i ? 'opened' : '')}>
          <button
            className="pool"
            aria-expanded={expanded === i}
            onClick={(e) => {
              const section = e.currentTarget.parentElement;
              stop();
              expand(expanded === i ? -1 : i);
              requestAnimationFrame(() => {
                const pane = section?.closest('.prefs');
                if (section && pane && pane.scrollHeight > pane.clientHeight)
                  section.scrollIntoView({ block: 'start' });
              });
            }}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            >
              <path
                d={
                  [
                    'M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4',
                    'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
                    'M2 9q5-6 10 0t10 0M2 15q5-6 10 0t10 0',
                  ][i]
                }
              />
            </svg>
            <span>
              {title}
              <small>{summary}</small>
            </span>
            <b aria-hidden="true">{expanded === i ? '−' : '+'}</b>
          </button>
          <div className="groupbody">{body}</div>
        </section>
      ))}
      <div className="pfoot">
        <Link to="/research" state={{ search: window.location.search, patternId }}>
          Research
        </Link>
        <details>
          <summary>Privacy</summary>
          <p>Preferences and patterns stay in this browser. No account, ads or analytics.</p>
        </details>
      </div>
    </>
  );
}
