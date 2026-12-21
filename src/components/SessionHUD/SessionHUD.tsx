import type { BreathPattern } from '../../engine/patterns';
import type { BreathSession } from '../Pacer/useBreathSession';
import { SoundButton } from '../CornerControls';
import { formatClock, formatRemaining } from './sessionFormat';

interface SessionHUDProps {
  session: BreathSession;
  pattern: BreathPattern;
  /** Total seconds for a timed session, or null when open-ended. */
  limitSeconds: number | null;
  /** Just came back from a backgrounded tab — say so rather than sitting frozen. */
  resumedFromAway: boolean;
  visible: boolean;
}

export function SessionHUD({
  session,
  pattern,
  limitSeconds,
  resumedFromAway,
  visible,
}: SessionHUDProps) {
  const { status, toggle } = session;
  const time =
    limitSeconds === null
      ? formatClock(session.elapsedSeconds) + ' elapsed'
      : session.elapsedSeconds >= limitSeconds
        ? 'Finishing'
        : formatRemaining(limitSeconds - session.elapsedSeconds);
  if (status === 'closing') return null;
  if (status === 'leading')
    return (
      <button className="skipBeat" onClick={toggle}>
        Skip
      </button>
    );
  if (status === 'paused')
    return (
      <div className="resting">
        <span role="status">{resumedFromAway ? 'Paused while you were away' : pattern.name}</span>
        <small>{time}</small>
        <button autoFocus className="continue" onClick={toggle}>
          <Glyph resume />
          Resume
        </button>
      </div>
    );

  return (
    <div className={'transport dock' + (visible ? '' : ' away')}>
      <span className="watch">{time}</span>
      <button className="holdButton" aria-label="Pause" onClick={toggle}>
        <Glyph resume={false} />
      </button>
      <SoundButton inSession dock />
    </div>
  );
}
function Glyph({ resume }: { resume: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="currentColor">
      {resume ? (
        <path d="M6 4Q6 2 8 3L21 11Q23 12 21 13L8 21Q6 22 6 20Z" />
      ) : (
        <>
          <rect x="5" y="4" width="5" height="16" rx="2" />
          <rect x="14" y="4" width="5" height="16" rx="2" />
        </>
      )}
    </svg>
  );
}
