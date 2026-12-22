import type { BreathPattern } from '../engine/patterns';
import { focusRing } from './ui';

const smallButton = `min-h-11 shrink-0 rounded-full border border-line px-4 py-1 text-xs text-ink-muted transition-colors hover:border-accent hover:text-ink-max ${focusRing}`;

interface SharedPatternBannerProps {
  /** Decoded shared pattern, or null when the link was invalid. */
  pattern: BreathPattern | null;
  onSave: () => void;
  onDismiss: () => void;
}

/** Shown when the page loads with a `?p=` pattern in the URL (PRD §7). */
export function SharedPatternBanner({ pattern, onSave, onDismiss }: SharedPatternBannerProps) {
  return (
    <div
      role="status"
      className="shared-actions flex flex-wrap justify-center items-center gap-2 text-sm text-ink"
    >
      {pattern ? (
        <>
          <span className="sr-only">Shared pattern {pattern.name}</span>
          <button type="button" onClick={onSave} className={smallButton}>
            Save this pattern
          </button>
          <button type="button" onClick={onDismiss} className={smallButton}>
            Dismiss
          </button>
        </>
      ) : (
        <>
          <p>That shared pattern link isn’t valid.</p>
          <button type="button" onClick={onDismiss} className={smallButton}>
            Dismiss
          </button>
        </>
      )}
    </div>
  );
}
