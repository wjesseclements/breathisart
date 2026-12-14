import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSessionLifecycle } from './useSessionLifecycle';
import { useSessionVisibility } from './useSessionVisibility';
import { useSessionHUD } from './useSessionHUD';
import { useSharedPattern } from './useSharedPattern';
import { Background } from '../components/Background';
import { CornerControls } from '../components/CornerControls';
import { OnboardingHint } from '../components/OnboardingHint';
import { Pacer } from '../components/Pacer/Pacer';
import { usePhaseCues } from '../components/Pacer/usePhaseCues';
import { useWakeLock } from '../components/Pacer/useWakeLock';
import { PatternPicker } from '../components/PatternPicker/PatternPicker';
import { SessionHUD } from '../components/SessionHUD/SessionHUD';
import { SessionProgress } from '../components/SessionHUD/SessionProgress';
import { SessionSummary } from '../components/SessionHUD/SessionSummary';
import { usePrefersReducedMotion } from '../components/Pacer/usePrefersReducedMotion';
import { useKeyboardHint } from '../components/Pacer/useKeyboardHint';
import { CustomPatternsSection } from '../components/SettingsDrawer/CustomPatternsSection';
import { PatternBuilder } from '../components/SettingsDrawer/PatternBuilder';
import { PreferencesSection } from '../components/SettingsDrawer/PreferencesSection';
import { SettingsDrawer } from '../components/SettingsDrawer/SettingsDrawer';
import { SharedPatternBanner } from '../components/SharedPatternBanner';
import { focusRingOffset4, primaryButton } from '../components/ui';
import type { BreathPattern } from '../engine/patterns';
import { usePageTitle } from '../components/usePageTitle';
import { useSettings } from '../store/useSettings';
import { setSessionActive } from '../pwaUpdate';

type DrawerView = null | { kind: 'menu' } | { kind: 'builder'; pattern: BreathPattern | null };

export default function Home() {
  const { pattern, sharedPattern, sharedInvalid, saveShared, clearShared, choose } =
    useSharedPattern();
  const { session, summary, setSummary, sessionLengthMin, finishing } =
    useSessionLifecycle(pattern);
  const { status, start, stop, close: endSession } = session;
  const resumedFromAway = useSessionVisibility(session);
  const hud = useSessionHUD(status);
  const idle = status === 'idle';
  // Not during `closing`: End has already happened, and offering it again
  // would be a second press with nothing to act on.
  const cornerEndVisible = status === 'leading' || status === 'running' || status === 'paused';

  // The room's cast-light layer. `Home` owns it because it is the only common
  // ancestor of the pacer (which paints it, from its own frame loop) and the
  // background (which renders it). Slightly impure, and worth it: it is what
  // makes the scene respond to the orb rather than sit behind it.
  const roomLightRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const showKeyHint = useKeyboardHint();

  const [drawer, setDrawer] = useState<DrawerView>(null);

  const drawerOpen = drawer !== null;
  useEffect(() => {
    setSessionActive(!idle || drawerOpen || !!summary);
  }, [idle, drawerOpen, summary]);
  useEffect(() => () => setSessionActive(false), []);
  const lastStatus = useRef(status);
  useEffect(() => {
    if (lastStatus.current === 'idle' && !idle)
      document
        .querySelector<HTMLButtonElement>('button[data-status]')
        ?.focus({ preventScroll: true });
    lastStatus.current = status;
  }, [idle, status]);
  useWakeLock(status === 'running');
  usePhaseCues(session, pattern.phases);
  usePageTitle('Lamptide — a quiet light to breathe by', '/');

  // Starting the first session is the onboarding's natural end.
  const dismissOnboarding = useSettings((s) => s.dismissOnboarding);
  useEffect(() => {
    if (status === 'running') dismissOnboarding();
  }, [status, dismissOnboarding]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (drawerOpen) setDrawer(null);
      else if (status === 'closing')
        stop(); // second press skips the close
      else if (!idle) endSession();
      else setSummary(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, idle, status, endSession, stop, setSummary]);

  return (
    <>
      <main className="relative grid min-h-[100svh] grid-cols-[minmax(0,1fr)] grid-rows-[1fr_auto] overflow-x-hidden px-6 land:overflow-hidden land:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] land:grid-rows-[minmax(0.75rem,1fr)_auto_auto_auto_minmax(0.5rem,1fr)] land:pl-[max(1.5rem,env(safe-area-inset-left))] land:pr-[max(1.5rem,env(safe-area-inset-right))] land:[--orb-x:calc(100%_-_1.5rem_-_(100%_-_3rem)_*_2_/_9)]">
        <h1 className="sr-only">Lamptide — a quiet light to breathe by</h1>
        <Background roomLightRef={roomLightRef} />
        <SessionProgress
          session={session}
          limitSeconds={sessionLengthMin === null ? null : sessionLengthMin * 60}
          reducedMotion={reducedMotion}
        />

        <CornerControls
          idle={idle}
          inSession={cornerEndVisible}
          onOpenSettings={() => setDrawer({ kind: 'menu' })}
          onEnd={endSession}
        />

        {/*
        HERO -- centred in row 1.
        Sized so it FITS rather than overflows. On an iPhone the small viewport
        is ~641px; the footer reserves ~162px, leaving ~479px. At the previous
        44svh orb with 36px gaps the hero wanted 560px, so `justify-center`
        split the 81px overflow and pushed the orb up behind Safari's URL bar.
        32svh plus tighter gaps below `sm` brings it to ~453px.
      */}
        <div className="flex w-full min-w-0 flex-col items-center justify-center gap-4 py-4 [justify-content:safe_center] sm:gap-9 sm:py-6 short:gap-3 short:py-2 land:contents">
          <Pacer
            pattern={pattern}
            session={session}
            roomLightRef={roomLightRef}
            showTitle={summary === null}
          />

          {/* A 1x1 grid so the four states crossfade in place rather than
            jump-cutting. `min-h` because only ONE state is mounted at a time:
            without it the slot shrinks from the 58px Begin pill to the 37px
            HUD row, and the centred hero above it slides up ~56px the moment
            a session starts. Tied to the primary button, the tallest state. */}
          <div className="grid min-h-16 grid-cols-1 grid-rows-1 place-items-center land:mt-2 land:[grid-area:3/1]">
            <div className="[grid-area:1/1]">
              {summary !== null && idle ? (
                <SessionSummary
                  patternName={summary.pattern.name}
                  time={summary.time}
                  cycles={summary.cycles}
                  onAgain={() => {
                    setSummary(null);
                    start();
                  }}
                  onDone={() => setSummary(null)}
                />
              ) : idle ? (
                <button type="button" onClick={start} className={primaryButton}>
                  Begin
                </button>
              ) : (
                <SessionHUD
                  resumedFromAway={resumedFromAway}
                  session={session}
                  pattern={pattern}
                  limitSeconds={sessionLengthMin === null ? null : sessionLengthMin * 60}
                  finishing={finishing}
                  visible={status === 'paused' || !hud.hidden}
                  onEnd={endSession}
                />
              )}
            </div>
          </div>
        </div>

        <div
          aria-hidden={!idle}
          {...(!idle ? { inert: '' } : {})}
          /* Tighter below `sm`. Raising every target to 44px added ~47px to this
           row, and on a 390x641 small viewport the page already overflowed by
           51 before that — the pattern picker sat just below the fold. The
           gaps give it back; the targets keep their size. */
          className={`flex w-full min-w-0 flex-col items-center gap-3 overflow-x-hidden pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-[opacity,max-height] duration-500 sm:gap-5 sm:pb-[calc(1rem+env(safe-area-inset-bottom))] land:mt-2 land:gap-1.5 land:pb-0 land:[grid-area:4/1] ${
            idle
              ? 'max-h-[32rem] overflow-y-auto opacity-100'
              : 'pointer-events-none max-h-0 overflow-y-hidden opacity-0'
          }`}
        >
          {showKeyHint && (
            <p className="text-label uppercase text-ink-faint">
              Space to start · Esc to end · ← → pattern
            </p>
          )}
          <OnboardingHint />
          {(sharedPattern !== null || sharedInvalid) && (
            <SharedPatternBanner
              pattern={sharedPattern}
              onSave={saveShared}
              onDismiss={clearShared}
            />
          )}
          <PatternPicker
            selectedId={pattern.id}
            selectPattern={choose}
            enabled={idle && !drawerOpen}
            onOpenBuilder={(p) => setDrawer({ kind: 'builder', pattern: p })}
          />
          {/* The link and the caution are one group with no gap between them:
              the link's 44px box already leaves 12px of air under its text,
              and a flex gap on top of that cost height a phone does not have. */}
          <div className="flex flex-col items-center">
            {/* Not `linkText`: the accent treatment made the least important
                element on the screen the brightest thing on it, louder than the
                pattern names and louder than Begin. The underline stays, so
                colour is not the only cue and WCAG 1.4.1 is still satisfied
                without shouting. */}
            <Link
              to="/research"
              className={`inline-flex min-h-11 items-center rounded text-meta text-ink-muted underline decoration-[rgb(var(--ink-faint)/0.5)] underline-offset-4 transition-colors hover:text-ink hover:decoration-[rgb(var(--ink-muted))] ${focusRingOffset4}`}
            >
              The science of slow breathing
            </Link>
            {/* The standing caution (PRD §5). It replaced a tip that appeared
                once, for 4-7-8 only: holds and long exhales can do this in any
                pattern, and a notice dismissed once protected nobody the second
                time. Quiet, one line, never a popup — but `ink-muted`, not
                `ink-faint`: at the foot of the light theme, where the floor of
                the room is darkest, faint measured 4.18:1 against a 4.5 floor,
                and a safety line is the last thing that should fail it. Its ~16px came out of
                the gaps (below `sm`: hero 24->16, orb to words 40->32, bottom
                padding 16->12; above it, bottom padding 32->16): portrait had
                2px to spare on a 390x641 iPhone, so a line could not simply be
                added. */}
            <p className="text-balance text-center text-meta leading-tight text-ink-muted">
              Go gently, and stop if you feel lightheaded.
            </p>
          </div>
        </div>
      </main>

      {/*
       * OUTSIDE <main>, and that is load-bearing. The drawer marks `<main>`
       * `inert` while it is open so the page behind it is unreachable by
       * keyboard. When the drawer was a child of <main> that inert applied to
       * the drawer itself: every control inside it went dead, including Close,
       * with no way out.
       */}
      <SettingsDrawer
        open={drawerOpen}
        onClose={() => setDrawer(null)}
        title={
          drawer?.kind === 'builder'
            ? drawer.pattern
              ? 'Edit pattern'
              : 'New pattern'
            : 'Settings'
        }
      >
        {drawer?.kind === 'menu' && (
          <div className="flex flex-col gap-8">
            <PreferencesSection />
            <CustomPatternsSection
              onNew={() => setDrawer({ kind: 'builder', pattern: null })}
              onEdit={(p) => setDrawer({ kind: 'builder', pattern: p })}
            />
          </div>
        )}
        {drawer?.kind === 'builder' && (
          <PatternBuilder
            key={drawer.pattern?.id ?? 'new'}
            initial={drawer.pattern}
            onBack={() => setDrawer({ kind: 'menu' })}
            onDone={() => setDrawer(null)}
          />
        )}
      </SettingsDrawer>
    </>
  );
}
