import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import type { KeyboardEvent, ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { focusRing } from '../ui';
import { usePrefersReducedMotion } from '../Pacer/usePrefersReducedMotion';

interface SettingsDrawerProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

import './settings.css';
const FOCUSABLE =
  'button, summary, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** Slide-in settings panel. Framer Motion is UI chrome only — never breath timing. */
export function SettingsDrawer({ open, title, onClose, children }: SettingsDrawerProps) {
  // Honors the in-app motion override as well as the OS setting.

  const down = useRef(0);
  const reducedMotion = usePrefersReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);

  // Keep Tab cycling inside the dialog (aria-modal hides the background
  // from screen readers but not from the keyboard).
  const trapFocus = (e: KeyboardEvent<HTMLElement>) => {
    if (panelRef.current?.querySelector('dialog[open]')) return;
    if (e.key !== 'Tab' || !panelRef.current) return;
    const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.tabIndex >= 0 && !el.hasAttribute('disabled') && el.getClientRects().length > 0,
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (
      e.shiftKey &&
      (document.activeElement === first || document.activeElement === panelRef.current)
    ) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  // Lock the page behind the drawer. Without this the background scrolls under
  // it on touch, and `aria-modal` hides the background from screen readers but
  // not from the keyboard.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    const { body } = document;
    const prev = body.style.overflow;
    body.style.overflow = 'hidden';
    const root = document.getElementById('root');
    const main = root?.querySelector('main');
    main?.setAttribute('inert', '');
    return () => {
      body.style.overflow = prev;
      main?.removeAttribute('inert');
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [open]);

  // Focus the panel itself, not the close button: landing on Close announces
  // "close" as the first thing in a panel the user just chose to open.
  useEffect(() => {
    if (open) panelRef.current?.focus();
    if (open) panelRef.current?.querySelector('.prefs')?.scrollTo(0, 0);
  }, [open, title]);

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="settings-veil"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label={title}
              onKeyDown={trapFocus}
              tabIndex={-1}
              className={'settings-panel' + (reducedMotion ? ' still' : '')}
              initial={{ opacity: 0, y: reducedMotion ? 0 : 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : 28 }}
              transition={{ type: 'tween', duration: 0.3, ease: 'easeOut' }}
            >
              <div
                className="phead"
                onTouchStart={(e) => (down.current = e.touches[0].clientY)}
                onTouchEnd={(e) => {
                  if (e.changedTouches[0].clientY - down.current > 60) onClose();
                }}
              >
                <h2 className="font-display text-lg font-light text-ink-display">{title}</h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close settings"
                  className={`grid h-11 w-11 place-items-center rounded-full text-ink-muted transition-colors hover:text-ink-max ${focusRing}`}
                >
                  ✕
                </button>
              </div>
              <div className="prefs">{children}</div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
