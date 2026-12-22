import '../haven.css';
import './session.css';
import { SharedPatternBanner } from '../components/SharedPatternBanner';
import { setSessionActive } from '../pwaUpdate';
import { useIdleControls } from './useIdleControls';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSessionLifecycle } from './useSessionLifecycle';
import { useSessionVisibility } from './useSessionVisibility';
import { useSessionHUD } from './useSessionHUD';
import { useSharedPattern } from './useSharedPattern';
import { Background } from '../components/Background';
import { CornerControls } from '../components/CornerControls';
import { Pacer } from '../components/Pacer/Pacer';
import { usePhaseCues } from '../components/Pacer/usePhaseCues';
import { useWakeLock } from '../components/Pacer/useWakeLock';
import { SessionHUD } from '../components/SessionHUD/SessionHUD';
import { SessionProgress } from '../components/SessionHUD/SessionProgress';
import { SessionSummary } from '../components/SessionHUD/SessionSummary';
import { usePrefersReducedMotion } from '../components/Pacer/usePrefersReducedMotion';
import { CustomPatternsSection } from '../components/SettingsDrawer/CustomPatternsSection';
import { PatternBuilder } from '../components/SettingsDrawer/PatternBuilder';
import { PreferencesSection } from '../components/SettingsDrawer/PreferencesSection';
import { SettingsDrawer } from '../components/SettingsDrawer/SettingsDrawer';
import type { BreathPattern } from '../engine/patterns';
import { usePageTitle } from '../components/usePageTitle';
import { useSettings } from '../store/useSettings';

type DrawerView = null | { kind: 'menu' } | { kind: 'builder'; pattern: BreathPattern | null };

export default function Home() {
  const { pattern, sharedPattern, sharedInvalid, saveShared, clearShared, choose } =
    useSharedPattern();
  const { session, summary, setSummary, sessionLengthMin } = useSessionLifecycle(pattern);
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

  const [drawer, setDrawer] = useState<DrawerView>(null);

  const exitBuilder = useRef<null | (() => void)>(null);
  const dismissDrawer = () => {
    if (exitBuilder.current) exitBuilder.current();
    else setDrawer(null);
  };
  const drawerOpen = drawer !== null;
  const controls = useIdleControls(pattern, choose, idle && !summary && !drawerOpen, (edit) =>
    setDrawer({ kind: 'builder', pattern: edit }),
  );
  useEffect(() => {
    setSessionActive(!idle || drawerOpen || !!summary || !!controls.sheet);
  }, [idle, drawerOpen, summary, controls.sheet]);
  useEffect(() => () => setSessionActive(false), []);
  const ready = idle && !summary;
  const beginRef = useRef<HTMLButtonElement>(null);
  const wasReady = useRef(ready);
  useEffect(() => {
    if (ready && !wasReady.current) beginRef.current?.focus({ preventScroll: true });
    wasReady.current = ready;
  }, [ready]);
  useEffect(() => {
    if (status === 'closing' && reducedMotion) stop();
  }, [status, reducedMotion, stop]);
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
      if (document.querySelector('dialog[open]')) return;
      if (e.key !== 'Escape') return;
      if (drawerOpen) dismissDrawer();
      else if (status === 'closing') {
        stop();
        setSummary(null);
      } else if (!idle) endSession();
      else setSummary(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, idle, status, endSession, stop, setSummary]);

  return (
    <>
      <main
        className={
          'scene Haven ' +
          (session.briefClose ? 'brief ' : '') +
          status +
          ' ' +
          (ready ? 'ready' : idle ? 'summary' : 'active') +
          (reducedMotion ? ' reduced' : '')
        }
      >
        <div className="light" aria-hidden="true" />
        {status === 'closing' && (
          <button className="skipFinish" aria-label="Skip closing animation" onClick={stop} />
        )}
        {ready && <div className="mark">Lamptide</div>}
        <h1 className="sr-only">Lamptide — a quiet light to breathe by</h1>
        <Background roomLightRef={roomLightRef} />
        <SessionProgress
          session={session}
          limitSeconds={sessionLengthMin === null ? null : sessionLengthMin * 60}
          reducedMotion={reducedMotion}
        />

        {(ready || cornerEndVisible) && (
          <CornerControls
            running={status === 'running'}
            idle={idle}
            inSession={cornerEndVisible}
            onOpenSettings={() => setDrawer({ kind: 'menu' })}
            onEnd={endSession}
          />
        )}

        <div className="hero">
          <Pacer
            picker={controls.picker}
            pattern={pattern}
            session={session}
            roomLightRef={roomLightRef}
            showTitle={summary === null}
          />

          <div className="action">
            <div>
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
                <div className="beginrow">
                  <button type="button" ref={beginRef} onClick={start} className="begin">
                    Begin
                  </button>
                </div>
              ) : (
                <SessionHUD
                  resumedFromAway={resumedFromAway}
                  session={session}
                  pattern={pattern}
                  limitSeconds={sessionLengthMin === null ? null : sessionLengthMin * 60}
                  visible={status === 'paused' || !hud.hidden}
                />
              )}
            </div>
          </div>
        </div>

        {ready && (
          <footer>
            {(sharedPattern || sharedInvalid) && (
              <SharedPatternBanner
                pattern={sharedPattern}
                onSave={saveShared}
                onDismiss={clearShared}
              />
            )}
            <Link to="/research" state={{ search: window.location.search, patternId: pattern.id }}>
              The science of slow breathing
            </Link>
            <p>Go gently. Stop if you feel lightheaded.</p>
          </footer>
        )}
      </main>
      {controls.panel}
      <SettingsDrawer
        open={drawerOpen}
        onClose={dismissDrawer}
        title={
          drawer?.kind === 'builder'
            ? drawer.pattern
              ? 'Edit pattern'
              : 'New pattern'
            : 'Settings'
        }
      >
        {drawer?.kind === 'menu' && (
          <PreferencesSection patternId={pattern.id}>
            <CustomPatternsSection
              onNew={() => setDrawer({ kind: 'builder', pattern: null })}
              onEdit={(p) => setDrawer({ kind: 'builder', pattern: p })}
            />
          </PreferencesSection>
        )}
        {drawer?.kind === 'builder' && (
          <PatternBuilder
            key={drawer.pattern?.id ?? 'new'}
            initial={drawer.pattern}
            exitBuilder={exitBuilder}
            onDone={() => setDrawer(null)}
          />
        )}
      </SettingsDrawer>
    </>
  );
}
