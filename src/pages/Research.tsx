import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BUILT_IN_PATTERNS as patterns, describePhases } from '../engine/patterns';
import { useSettings } from '../store/useSettings';
import { usePageTitle } from '../components/usePageTitle';
import { SAFETY_POINTS, CRISIS_LINE, notes, findings, introduction } from './researchContent';
import { Cite, Sea, Demo, Ring } from './researchParts';
import './reading.css';

export default function Research() {
  usePageTitle('The science of slow breathing — Lamptide', '/research');
  const selected = useSettings((s) => s.selectedPatternId),
    navigate = useNavigate();
  const context = useLocation().state as { search?: string; patternId?: string } | null;
  const [expanded, expand] = useState(-1);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  function home(id?: string) {
    if (id) useSettings.getState().selectPattern(id);
    navigate({ pathname: '/', search: id ? '' : (context?.search ?? '') });
    window.scrollTo(0, 0);
  }
  const jump = (id: string) => {
    const el = document.getElementById(id);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView();
  };
  function detail(i: number) {
    const p = patterns[i];
    const { title, copy, evidence, refs } = notes[p.id];
    return (
      <div className="readingNote">
        <h3>{title}</h3>
        <p>{copy}</p>
        <Demo p={p} />
        <p>{evidence}</p>
        <div className="spread">
          <div className="refs">
            {refs.map((id) => (
              <Cite key={id} id={id} />
            ))}
          </div>
          <button className="choose" onClick={() => home(p.id)}>
            Select pattern
          </button>
        </div>
      </div>
    );
  }
  const lab = (
    <section id="body" tabIndex={-1}>
      <h2>How breathing and heart rate move together</h2>
      <p>
        Your heart often speeds up a little as you breathe in and slows as you breathe out.
        Researchers call this natural variation respiratory sinus arrhythmia.
      </p>
      <Demo heart p={patterns[2]} />
      <p>
        Slow breathing can increase the variation in time between heartbeats. A change in this
        measure alone cannot tell you how calm someone feels.
      </p>
      <div className="refs">
        <Cite id="heart" />
        <Cite id="variability" />
      </div>
    </section>
  );
  return (
    <div className="read guide">
      <a className="sr-only focus:not-sr-only" href="#patterns">
        Skip to patterns
      </a>
      <nav aria-label="Research">
        <div className="spread">
          <button onClick={() => home()}>← Back to breathing</button>
          <span className="brand">Lamptide</span>
        </div>
      </nav>
      <main id="guide-top" tabIndex={-1}>
        <header>
          <div className="edition">Research</div>
          <h1>The science of slow breathing</h1>
          <Sea />
          <p>
            {introduction}{' '}
            <button
              className="sourceJump"
              onClick={() => jump('studies')}
              aria-label="See supporting studies"
            >
              [1, 2]
            </button>
          </p>
          <div className="links">
            {[
              ['patterns', 'Patterns'],
              ['body', 'Physiology'],
              ['studies', 'Studies'],
              ['safety', 'Safety'],
            ].map(([id, text]) => (
              <button key={id} onClick={() => jump(id)}>
                {text}
              </button>
            ))}
          </div>
        </header>
        <section id="patterns" tabIndex={-1}>
          <h2>Explore the five patterns</h2>
          {patterns.map((v, i) => (
            <article key={v.id}>
              <button
                className="entry"
                aria-controls={'notes-' + v.id}
                aria-expanded={expanded === i}
                onClick={(e) => {
                  const row = e.currentTarget;
                  const opening = expanded !== i;
                  expand(opening ? i : -1);
                  if (opening)
                    requestAnimationFrame(() => {
                      if (
                        row.getBoundingClientRect().top < 70 ||
                        row.getBoundingClientRect().bottom > innerHeight - 180
                      )
                        row.scrollIntoView({ block: 'start' });
                    });
                }}
              >
                <Ring p={v} />
                <span>
                  {v.name}
                  {v.id === (context?.patternId ?? selected) && (
                    <small className="selected">Selected</small>
                  )}
                  <small>{describePhases(v.phases)} · seconds</small>
                </span>
                <b aria-hidden="true">{expanded === i ? '−' : '＋'}</b>
              </button>
              <div id={'notes-' + v.id} hidden={expanded !== i}>
                {expanded === i && detail(i)}
              </div>
            </article>
          ))}
        </section>
        {lab}
        <section id="studies" tabIndex={-1}>
          <h2>What the studies found</h2>
          {findings.map(({ title, copy, refs }, i) => (
            <details key={i}>
              <summary>
                <span>
                  <small className="number">0{i + 1}</small> {title}
                </span>
              </summary>
              <p>{copy}</p>
              {refs.map((id) => (
                <Cite key={id} id={id} />
              ))}
            </details>
          ))}
          <p className="muted">
            These studies examined breathing practices. They did not evaluate Lamptide.
          </p>
          <h3>Further reading</h3>
          <div className="refs">
            <Cite id="mechanisms" />
            <Cite id="adult" />
          </div>
        </section>
        <section tabIndex={-1} id="safety">
          <h2>Safety & support</h2>
          <p>Let your breath move gently, without forcing it.</p>
          {SAFETY_POINTS.map((s) => (
            <p key={s}>{s}</p>
          ))}
          <div className="refs">
            <Cite id="gentle" />
            <Cite id="stop" />
          </div>
          <hr />
          <p>{CRISIS_LINE.text}</p>
          <div className="refs">
            <a href="tel:988">Call 988</a>
            <a href="sms:988">Text 988</a>
            <a href={CRISIS_LINE.url} target="_blank" rel="noreferrer">
              988 Lifeline ↗
            </a>
          </div>
        </section>
        <footer className="spread">
          <button onClick={() => home()}>← Back to breathing</button>
          <button onClick={() => jump('guide-top')}>Top ↑</button>
        </footer>
      </main>
    </div>
  );
}
