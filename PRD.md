# Product Requirements Document — "Lamptide"

**Name:** Lamptide — renamed from the working name "Stillpoint" in October 2026, which at least four
other breathing and meditation apps already use and which had no matching domain left.
**Tagline:** "A quiet light to breathe by." It goes wherever the name is shown in full: the page
title, the install prompt, link previews and the share image. The home-screen label is just "Lamptide".
**Search description:** "Slow breathing, paced by light", followed by the pattern list.

A breath-pacing web app. Visitors land on a full-screen animated pacer, pick a breathing pattern, and breathe along. A small menu opens settings (custom patterns, audio, theme) and links to a research page summarizing the evidence for breathwork.

**Status:** v1.0 spec, ready for implementation
**Owner:** Jesse
**Builder:** Claude Code

---

## 1. Goals & Non-Goals

### Goals
- A visitor with zero instructions can start breathing along within 3 seconds of page load.
- The pacer visual is the product. It must feel calm, smooth (60fps), and premium.
- Support the well-known evidence-backed protocols out of the box, plus fully custom patterns.
- Educate: an honest, citation-backed research page (no wellness hype).
- Fast, free to host, works offline, works great on a phone.

### Non-Goals (v1)
- No accounts, no backend, no analytics requiring consent banners.
- No native apps (PWA covers mobile).
- No guided audio meditations / voiceovers.
- No health claims beyond what the cited research supports.

---

## 2. Tech Stack & Architecture

| Layer | Choice | Why |
|---|---|---|
| Framework | Vite + React 18 + TypeScript | Fast dev loop, Claude Code works very well with it |
| Styling | Tailwind CSS | Rapid iteration, consistent design tokens |
| Animation | Framer Motion for UI transitions; **requestAnimationFrame + SVG/CSS transforms for the pacer itself** | The pacer must be driven by a single rAF clock, not chained CSS animations, so phases never drift |
| State | Zustand (or React context if simpler) | Tiny, no boilerplate |
| Persistence | localStorage | Custom patterns, settings, last-used pattern |
| Routing | React Router (two routes: `/` and `/research`) | Minimal |
| PWA | vite-plugin-pwa | Offline support, installable |
| Hosting | Vercel (default) or AWS S3 + CloudFront (alternative — see §9) | Static export, free tier |

**No backend. The entire app is a static bundle.**

### Project structure (target)
```
src/
  components/
    Pacer/            # the animated visual + phase engine
    PatternPicker/    # horizontal chips / bottom sheet
    SettingsDrawer/   # slide-in menu
    SessionHUD/       # elapsed time, cycle count, end-session
  engine/
    breathEngine.ts   # rAF clock, phase state machine
    patterns.ts       # built-in pattern definitions + schema
    audio.ts          # WebAudio cue synthesis
  pages/
    Home.tsx
    Research.tsx
  store/
    useSettings.ts
public/
  manifest, icons
```

---

## 3. The Breath Engine (core logic)

### Pattern schema
A pattern is an **ordered array of phases**, not fixed inhale/hold/exhale/hold fields. This is required because the physiological sigh has two inhales, and future patterns may have arbitrary structures.

```ts
type PhaseKind = "inhale" | "hold" | "exhale";

interface Phase {
  kind: PhaseKind;
  seconds: number;        // 0.5–60, supports decimals (5.5s coherent breathing)
  label?: string;         // override, e.g. "Second sip" for sigh top-off
}

interface BreathPattern {
  id: string;
  name: string;
  tagline: string;        // one-line description shown in picker
  phases: Phase[];
  cycleSuggestion?: string; // e.g. "Try 5 minutes"
  builtIn: boolean;
}
```

### Built-in patterns
| Name | Phases | Notes |
|---|---|---|
| **Box Breathing** | in 4 → hold 4 → out 4 → hold 4 | Classic Navy SEAL pattern |
| **4-7-8 (Relaxing Breath)** | in 4 → hold 7 → out 8 | Dr. Weil's protocol; suggest starting with 2–4 cycles. Its lightheadedness caution is the general one on the home screen (§5), not a 4-7-8 popup |
| **Coherent Breathing** | in 5.5 → out 5.5 | ~5.5 breaths/min, HRV-oriented |
| **Extended Exhale (Calm)** | in 4 → out 6 | Gentle starter; exhale-emphasis |
| **Physiological Sigh** | in 3 → in 1.5 (label "Top-off sip") → out 6 | Double inhale through nose, long exhale through mouth |
| **Custom…** | user-defined | Opens pattern builder |

### Engine rules
- One `requestAnimationFrame` loop owns time. Each frame computes `elapsedInPhase / phase.seconds` → progress `t ∈ [0,1]` and hands it to the renderer. Never use `setTimeout` chains or CSS `animation-duration` sequencing for phase timing.
- Phase transitions fire exactly when accumulated time crosses the boundary (carry remainder into next phase so long sessions don't drift).
- Pause/resume must freeze and restore phase progress exactly.
- Track and expose: elapsed session time, completed cycles, current phase, current `t`.
- Use the **Screen Wake Lock API** during an active session (with feature detection) so phones don't sleep mid-breath.
- Handle `visibilitychange`: when the tab is backgrounded, pause the visual but keep the clock honest on return (or auto-pause the session — auto-pause is the v1 behavior).

---

## 4. The Pacer Visual (hero of the app)

### Concept
A centered orb/ring that **expands on inhale, holds steady (with a subtle shimmer or slow rotation) on hold, and contracts on exhale**. Surrounding it:
- A thin **progress ring** that sweeps once per phase (shows exactly how much of this phase remains).
- The phase word ("Breathe in", "Hold", "Breathe out") cross-fading in large, low-contrast type.
- A subtle countdown number (optional, toggleable — some users find numbers stressful).

### Motion quality requirements
- Scale the orb with an **easing curve that mimics breath**: ease-in-out sinusoidal (`0.5 - 0.5*cos(πt)`), not linear and not springy. Inhale and exhale should feel organic, never mechanical.
- Animate **only `transform` and `opacity`** (GPU-composited). No layout-triggering properties. Target 60fps on a mid-range phone.
- Layered depth: soft radial gradient orb + 2–3 blurred halo layers expanding at slightly different rates (parallax breathing effect).
- Idle state (before pressing start): the orb drifts in a very slow ambient float so the page never feels dead.
- **`prefers-reduced-motion`**: replace scaling with a gentle opacity/color crossfade and rely on the progress ring + text. This is mandatory, not nice-to-have.

### Aesthetic direction
- Dark-first design: deep navy/charcoal background, orb in a soft gradient (teal→indigo, or a per-pattern accent hue). Light theme available.
- Generous whitespace, one display typeface for the phase word (e.g., a humanist sans at light weight), everything else quiet.
- Background: a barely-perceptible animated gradient or grain so the scene feels alive. Optional starfield/aurora toggle is a stretch goal, not v1.

---

## 5. UX Flows

### Home (`/`)
1. Load → pacer idle, last-used pattern preloaded (localStorage), single prominent "Begin" affordance (tapping the orb itself also starts).
2. Pattern chips (horizontally scrollable on mobile) directly under the orb: Box, 4-7-8, Coherent, Calm, Sigh, Custom.
3. During session: chips fade away, a minimal HUD appears (elapsed time, cycle count, pause, end). Tap anywhere to reveal controls if hidden.
4. End session → gentle summary ("6 min · 32 cycles") with "Again" and "Done".
5. A standing safety line on the idle screen, under the research link, for every pattern: **"Go gently, and stop if you feel lightheaded."** It replaced a one-time tip shown only for 4-7-8. Holds and long exhales can cause lightheadedness in any pattern, not just one, and a notice shown once and dismissed protected nobody the second time. Quiet type, one line on a phone, never a popup. The full caution stays on the research page (§6.4).

### Settings drawer (hamburger or "···" icon, top corner, low-contrast)
- **Custom patterns**: builder UI — add/remove/reorder phases, set kind + seconds (steppers + direct input), live mini-preview of the orb running the pattern, name it (up to 24 characters), save. Saved patterns appear in the picker with an edit/delete affordance. The cap exists because the name becomes a picker chip and the title above Begin: a realistic 24-character name fits both on a 360px phone without wrapping.
- **Session length**: open-ended (default), or timed (3/5/10 min or custom) ending on the first exhale boundary at or after the target, or the cycle boundary when there are no exhales. Show “Finish this breath” during the overrun. Play a completion chime only when session sounds are enabled.
- **Audio cues**: off (default) / soft tones. Synthesize with WebAudio (rising tone on inhale start, falling on exhale start, soft tick on hold) — no audio files needed. Volume slider.
- **Haptics** (mobile, where supported): gentle vibration pulse at phase changes via `navigator.vibrate`.
- **Visual options**: show/hide countdown numbers, theme (dark/light/system), reduced-motion override.
- **Link: "The science of slow breathing" → `/research`**
- **Link: About / disclaimer**

### Research page (`/research`)
Long-form, readable (max-width ~65ch), same visual language. Content in §6. Each summary card: claim → what the study actually did → what it found → citation link. A back-to-breathing button floats persistently.

---

## 6. Research page content — Quiet Guide

The approved copy and citation links live together in `src/pages/researchContent.ts`. Review the wording and these evidence boundaries together. The app itself has not been tested in the cited studies.

### 6.1 Evidence

- Lead with modest average differences in reported stress and the inconclusive comparison of two paced groups. Fincham’s 2023 review used 12 trials (785 adults) for stress, 20 for anxiety and 18 for depressive symptoms. Most stress trials had moderate risk of bias. Keep outcomes separate.
- Fincham’s 400-person trial compared about 5½ with 12 breaths/minute, around ten minutes daily for four weeks. Both groups improved. No statistically significant between-group stress difference. This does not prove equivalence or establish benefit over no practice.
- Balban’s 28-day trial measured changes in positive mood after five-minute practices. Small groups limit comparisons. No promise of lasting relief.
- Distinguish the 47-student pilot of one-minute practices from a single sigh. Distinguish subjective sleep reports from inconclusive device and sleep lab measures (nine studies, 457 participants). The newer healthy-adult review pooled 12 studies (1,521 participants) across mental health outcomes, not a single protocol or long-term effect.

### 6.2 Physiology

Heart rate often rises on inhalation and falls on exhalation. Slow breathing can increase beat interval variability. Neither the illustration nor heart rate variability measures how calm an individual feels. Cite the expert terminology paper and Laborde review. Diagrams are illustrative, sensor-free, optional and manually explorable with reduced motion.

### 6.3 Techniques

Show the app’s timings separately from evidence. Box breathing trials vary. The cited 4-7-8 physiology study did not test sleep onset. Preserve the coherent breathing null result. Extended Exhale has no established optimal ratio (100-person, 12-week ratio comparison). Cyclic sighing evidence concerns repeated practice. Never rank techniques or prescribe a dose.

### 6.4 Safety and disclaimer

Keep the educational disclaimer, gentle practice and stop guidance, clinician precaution before holds for pregnancy or relevant conditions, and separately labelled US crisis support with call, text and web links.

### 6.5 Further reading

Include the Zaccaro physiology review and Morgan adult stress and anxiety review alongside linked study summaries. No claim that a particular paper is the latest.

Not cited, and why: **Goessl, Curtiss & Hofmann 2017, *Psychological Medicine*** is a
meta-analysis of HRV *biofeedback* for stress and anxiety with a large effect
(between-groups Hedges' g = 0.83, 24 studies). It is tempting precisely because
the number is bigger than anything else on this page — and it is evidence for a
sensor-driven intervention this app does not implement. Adding it would invite
a reader to credit Lamptide with an effect size it has not earned.

---

## 7. Additional features (the "anything else" list)

**In v1:**
- PWA / offline (the whole point of a calming tool is it works on a plane).
- Keyboard accessible: space = start/pause, esc = end, arrow keys cycle patterns. Full ARIA labeling; announce phase changes via a polite `aria-live` region for screen-reader users.
- Shareable pattern URLs: encode a custom pattern in the query string (`/?p=in4-h7-out8`) so users can share patterns without a backend. A shared name (`&n=`) is cut to the same 24-character cap on arrival.
- First-visit micro-onboarding: one dismissible line — "Follow the orb. In as it grows, out as it settles."
- Open Graph/meta tags + favicon set so shared links look polished.

**v1.5 / backlog (document in repo, don't build yet):**
- Streak/history (localStorage only), ambient soundscapes, Apple Watch-style haptic patterns, multi-language, additional home-screen shortcuts. The existing physiological sigh shortcut opens the built-in pattern and waits for Begin, then skips the countdown.

---

## 8. Quality bars / acceptance criteria

- Lighthouse: ≥95 performance, ≥95 accessibility, 100 best-practices on mobile.
- Pacer holds 60fps on a mid-range Android (no main-thread jank during phase transitions).
- Zero timing drift over a 20-minute session (assert in a unit test on the engine's accumulator logic).
- Engine has unit tests (Vitest): phase sequencing, pause/resume restoration, remainder carry, custom pattern validation (reject 0s phases, cap at 60s).
- Works with JS-driven reduced-motion mode; verify with OS-level setting.
- No console errors; no layout shift on load (CLS ~0).

---

## 9. Deployment

**Default: Vercel.** Connect the GitHub repo → framework preset "Vite" → every push to `main` deploys; PRs get preview URLs. Zero config beyond build command `npm run build`, output `dist/`.

**Alternative (AWS-native):** S3 static hosting + CloudFront + ACM cert + Route 53, deployed via a GitHub Actions workflow (`aws s3 sync dist/ s3://bucket --delete` + CloudFront invalidation) with OIDC role assumption instead of long-lived keys. More moving parts; choose it if you want the project on your own AWS account.

Either way: custom domain, HTTPS enforced, immutable cache headers on hashed assets, short cache on `index.html`.
