import { ensureAudio, playCue, stopAudio } from '../engine/audio';
import { useSettings } from '../store/useSettings';
import { focusRing } from './ui';

/** 44px, the minimum comfortable touch target, and the shape the `···` set.
 *  Width is set per button: the settings one animates its own away. */
const cornerButton = `grid h-11 place-items-center rounded-full text-ink-faint ${focusRing}`;

/* TODO(slice 20): light/dark pair has no exact token — slate-800 / slate-300
   (the hover pair straddles two token levels: ink-strong and ink) */
const cornerHover = 'hover:text-slate-800 dark:hover:text-slate-300';

/**
 * The same 1.6 stroke and 20px box as the speaker's arcs, so the two corners
 * read as one set. It replaced the word "End": a word on the left and a glyph
 * on the right made the corners look like different kinds of thing, and a word
 * at that size pulls the eye during a session, which is the one screen where
 * nothing should compete with the orb.
 *
 * A close mark rather than a stop square or a back arrow. Leaving a full-screen
 * thing by its corner × is the convention people already have, and it is not
 * destructive here — End runs the graceful close and hands back the summary.
 */
function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    >
      <path d="M6.5 6.5l11 11" />
      <path d="M17.5 6.5l-11 11" />
    </svg>
  );
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" />
      {on ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M15.2 9.2a4 4 0 0 1 0 5.6" />
          <path d="M17.8 6.8a7.5 7.5 0 0 1 0 10.4" />
        </g>
      ) : (
        <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M15.5 10l4.5 4" />
          <path d="M20 10l-4.5 4" />
        </g>
      )}
    </svg>
  );
}

export function SoundButton({ inSession, dock = false }: { inSession: boolean; dock?: boolean }) {
  const audioCues = useSettings((s) => s.audioCues);
  const setAudioCues = useSettings((s) => s.setAudioCues);
  const volume = useSettings((s) => s.volume);

  /**
   * `ensureAudio` always, because iOS only lets an AudioContext start inside a
   * user gesture and this tap is the only gesture we are guaranteed — without
   * it the first real cue of the session can be the one that silently fails.
   *
   * The confirmation cue only when nothing is running. Idle, it tells you what
   * you just switched on. Mid-session it would be a stray tone out of rhythm
   * with the breath, and the next phase cue arrives within seconds anyway and
   * confirms it better than a beep could.
   */
  const toggleTones = () => {
    const next = !audioCues;
    setAudioCues(next);
    if (!next) {
      stopAudio();
      return;
    }
    ensureAudio();
    if (!inSession) playCue('inhale', volume);
  };

  return (
    <button
      type="button"
      onClick={toggleTones}
      aria-label="Session sounds"
      aria-pressed={audioCues}
      className={dock ? `speaker ${focusRing}` : `${cornerButton} ${cornerHover} w-11`}
    >
      <SpeakerIcon on={audioCues} />
    </button>
  );
}
export function CornerControls({
  running,
  idle,
  inSession,
  onOpenSettings,
  onEnd,
}: {
  running: boolean;
  idle: boolean;
  /** leading / running / paused — not `closing`, where End has already happened. */
  inSession: boolean;
  onOpenSettings: () => void;
  onEnd: () => void;
}) {
  return (
    <>
      <div className="fixed right-[max(1.25rem,env(safe-area-inset-right))] top-[calc(1.25rem+env(safe-area-inset-top))] z-30 flex items-center">
        {!running && <SoundButton inSession={inSession} />}

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          aria-hidden={!idle}
          tabIndex={idle ? undefined : -1}
          className={`${cornerButton} ${cornerHover} overflow-hidden transition-[width,opacity,margin] duration-500 ${
            idle ? 'ml-1 w-11 opacity-100' : 'pointer-events-none ml-0 w-0 opacity-0'
          }`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-current">
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </button>
      </div>

      {inSession && (
        <button
          type="button"
          onClick={onEnd}
          aria-label="End session"
          className={`${focusRing} fixed left-[max(1.25rem,env(safe-area-inset-left))] top-[calc(1.25rem+env(safe-area-inset-top))] z-30 grid h-11 w-11 place-items-center rounded-full text-ink-faint hover:text-ink`}
        >
          <CloseIcon />
        </button>
      )}
    </>
  );
}
