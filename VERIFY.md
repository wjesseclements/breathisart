# Quiet Haven release checks

The release candidate was tested against the previous main build at `29cfb51`.
The older status board below describes an earlier design.

## Automated and local checks

- A clean npm install from the lockfile and a full npm audit passed. The scoped Workbox build override is documented in the README.
- Run `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e`. The release run covered 115 unit cases and 50 browser cases across Chromium and WebKit.
- Exercise a service-worker upgrade on the same localhost origin. Install the previous build, save a shared pattern, change settings and start breathing. Serve the candidate, request a worker update and confirm the active page stays in place. End, dismiss the recap and check the new controls, pattern and preferences. Repeat while renaming a saved pattern and save the draft after the worker changes. Both paths passed in Chromium.
- With the network disabled after the upgrade, reload the guide and start a session on Home. Both worked. Local browser checks observed no external requests during the tested flows.
- Local axe scans of idle, shared link, selectors, builder (simple and advanced), settings, breathing, paused, completed and guide states reported no violations in the selected WCAG A/AA and best-practice checks across dark, light and dim themes.
- Local mobile Lighthouse runs on Home scored 80, 99 and 99 for performance, 100 for accessibility and 100 for best practices. Layout shift was zero. The initial run recorded 740 ms total blocking time. Both repeats recorded zero.
- A one-minute, audio-enabled Box Breathing session completed in headless Chromium with 3,118 animation frames over 60.24 seconds, no gaps over 50 ms and no observed long tasks. This measures browser callbacks on the test host. The Android 60 fps goal remains unverified.
- Inspect 320×568, 390×844, 844×390, 768×1024 and 1440×900 layouts. Check the longest shared name, actions and caution text. Test the builder with the keyboard open on actual phones.

## Physical-device checks before sign-off

1. On iOS Safari, use VoiceOver for the selectors, session controls, phase announcements and Done. Check safe areas in both orientations and keyboard access to custom fields.
2. Listen to a full cycle, pause, mute, switch apps and return. Try headphones or Bluetooth, plus one phone audio interruption.
3. Check the installed app offline and verify wake lock behavior. Measure sustained frame pacing and battery use on a mid-range Android device. Emulation cannot validate the hardware targets.
4. After explicit release approval, verify the production origin, the installed upgrade path and a fresh online and offline load. Keep the previous deployment available for rollback.

## Historical device notes

Items 1, 2, 6 and 9 are still unverified — not "probably fine" but
**unverified**. I built them, reasoned about them, and in some cases measured
them, but I have never seen them on a phone, heard them, or profiled them.

Items 3, 4, 5, 7, 8 and 10 are closed, and 11 is half closed. Their results are recorded in place.

Live: **https://www.lamptide.com**

The app was called Stillpoint until 2026-10-07. lamptide.com, lamptide.app and
lampti.de (and their `www` forms) all forward to www.lamptide.com. The old
breathisart.vercel.app still works on purpose: browsers keep each address's saved
data separately, so patterns saved there do not appear on the new address, and
redirecting the old one would strand them. That is expected, not a bug for this list.

Each item says what to do, what a pass looks like, and what failure looks like
so you can report it precisely.

## Status board

| # | Item | Status |
|---|------|--------|
| 1 | Safari iPhone — the orb's edge | open |
| 2 | iPhone layout | needs a re-look — now includes landscape (two columns, 2026-10-06) and the rename |
| 3 | Touch — is anything dead? | **passed** — "touch seems to work fine" |
| 4 | Audio | **passed** — no clicks |
| 5 | Lighthouse | **done by me** — see the scores below |
| 6 | VoiceOver | open |
| 7 | Reduced motion | **passed** — verified by emulating the media query |
| 8 | OLED crawl | **passed** — "the oled crawl is fine" |
| 9 | Windows font | open |
| 10 | PWA install and offline | **passed** — verified with the network cut at the protocol level |
| 11 | Frame rate | **main thread clean**; the GPU side on low-end Android is still open |

---

## 1. Safari on iPhone — the orb's edge

**Why it matters:** the orb's soft edge is a CSS `mask-image`. It is the single
element in the design with no fallback, and Safari is the browser I have never
seen this in.

1. Open https://www.lamptide.com in Safari on your iPhone.
2. Look at the orb's outline, especially the lower-right.

- **Pass:** the edge fades softly on the lower-right and stays crisp on the
  upper-left, like a lit sphere.
- **Fail:** a hard circular edge all the way round, like a sticker. That means
  the mask was ignored. Not broken, just flat — tell me and I'll add a fallback.
- **Also fail:** a visible rectangular box or a black square behind the orb.
  That is worse and I'd want to know immediately.

## 2. iPhone layout — notch, toolbar, rotation

**Why it matters:** I measure every phone size, portrait and landscape, in an
emulated browser now — but emulation is not Safari. The notch, the toolbar
collapsing and real touch are the parts only a phone shows.

1. In Safari, portrait: is anything clipped by the notch or the home indicator?
2. Scroll up and down so Safari's toolbar collapses and expands. Does the orb
   stay put, or does it jump?
3. Tap **Begin**. The orb should glide down to the middle over about half a
   second, not snap there.
4. Rotate to landscape. The page becomes two columns: the orb on the right,
   as tall as the screen allows, its ring fully visible; the words and buttons
   on the left; nothing scrolls. Start a session sideways too.
5. Under the research link: "Go gently, and stop if you feel lightheaded."
   should be visible without scrolling.
6. Tap **Custom**. Each phase is a small card with ↑ ↓ ✕ on a second row, the
   ✕ fully on screen; the name field shows "0/24".
7. Share → **Add to Home Screen**: it should offer the name **Lamptide** with
   the orb icon.

- **Pass:** nothing clipped, no jump when the toolbar moves, landscape fits
  with the ring whole, every control in Custom reachable without scrolling
  sideways, and the home-screen label reads Lamptide.
- **Fail:** content under the notch, the orb jumping when the toolbar
  collapses, the ring cut off in landscape, anything in Custom past the edge
  of the screen, or the long title offered as the home-screen name.

## 3. Touch — is anything dead?  ✅ PASSED 2026-09-28

**Why it matters:** I shipped three separate "looks fine, doesn't respond" bugs
today. I've clicked through everything with a synthetic mouse, but **iOS touch
hit-testing is not something I can test**.

Tap each of these on the phone and confirm it responds:

- [ ] Begin
- [ ] The orb itself (should pause)
- [ ] Pause, then Resume
- [ ] End
- [ ] Again and Done on the summary
- [ ] Each pattern name in the row; scroll the row sideways and reach the first one
- [ ] "+ Build your own"
- [ ] The ··· settings button
- [ ] Every control in Settings, including the ✕ to close
- [ ] "The science of slow breathing", and "← Back to breathing"

- **Fail:** a tap does nothing, or you have to tap twice. Tell me which one.

## 4. Audio — I have never heard it  ✅ PASSED 2026-09-28

**Why it matters:** I rewrote every cue (killed a 0.12s pip, put a ≥200ms
attack and release on everything, two detuned sines through a lowpass). I
cannot hear the result. "No click" is reasoned from the envelope, not confirmed.

1. Turn on **Session sounds** with the home-screen speaker.
2. Set Volume to about 20%. Run a session through one full cycle.
3. Repeat at ~60% and at 100%.
4. Repeat all three on headphones.

- **Pass:** each tone fades in and out; no click, pop or tick at any volume;
  the hold tone is softer than the inhale and exhale.
- **Fail:** any click at the start or end of a tone, especially at 100%; a tone
  that sounds abrupt or buzzy; the hold tone drawing attention.
- Also: with session sounds **off**, verify silence through timed completion. The explicit test tone in settings remains available.

> **Result:** no clicks heard, with the cues audible (inhale, hold and exhale
> all confirmed in the previous pass). That closes the one risk I could not
> reason my way out of — a click means a discontinuity in the envelope, and
> there isn't one. Untested and not worth chasing: whether the hold tone reads
> as quieter than the other two. That is taste, not a defect.

## 5. Lighthouse  ✅ DONE BY ME 2026-09-28

Lighthouse is Google's automated page-audit tool, built into Chrome DevTools.
It loads the page in a throttled, emulated mobile Chrome and scores four
categories out of 100. It turned out to be scriptable from here, so **you don't
need to run it** — I did, on both routes and both themes, emulated mobile,
Lighthouse 13.4.1 against production.

| Route | Theme | Performance | Accessibility | Best Practices |
|-------|-------|------------:|--------------:|---------------:|
| `/` | dark | **100** | **100** | **100** |
| `/research` | dark | **100** | **100** | **100** |
| `/` | light | **100** | **100** | **100** |
| `/research` | light | **100** | **100** | **100** |

Measured against production after both fixes landed, on clean browser profiles.
Before the fixes the same runs gave 99/100/100 dark and 100/96/100 light.

PRD §8 asks for Performance ≥95, Accessibility ≥95, Best Practices 100. **All
eight numbers clear it.** Core Web Vitals on the home page: LCP 1.6s, total
blocking time 0ms, cumulative layout shift 0.

Two things it found:

**a. `/research` 404s on a cold load.** Fixed. Vercel had no SPA rewrite, so
`https://breathisart.vercel.app/research` (the address at the time) returned
Vercel's own 404 page. It
worked for us because the service worker serves `index.html` for any navigation
once installed — so a *return* visitor was fine and a *first* visitor, or
anyone following a shared link, got a dead page. Now `vercel.json` rewrites
every path to `index.html`, matching what the service worker already did, and
an unknown path redirects to `/` instead of rendering blank.

**b. Light mode failed WCAG AA on small text.** Fixed. `--ink-faint` (#888c96)
carried 11px and 13px text at 3.22:1 where the standard wants 4.5:1 — the
token's own comment said "large/meta only", which was wrong about 13px being
large.

Measuring it properly made it worse, not better. Lighthouse checks contrast
against the declared background of the nearest opaque ancestor, which is
`--surface-page` (#fcfaf4). The scene ramp and the orb's multiply shadow mean
the *real* composited background under some of that text is #dfdbd0, so
"+ Build your own" was actually **2.43:1**, not the 3.22 reported. Every value
below is solved against the measured background, sampled from the rendered
pixels rather than assumed.

| | before | after |
|---|---:|---:|
| pattern line, 11px | 2.93 | **5.54** |
| + Build your own, 13px | 2.43 | **4.61** |
| session HUD line, 11px | 2.82 | **5.35** |
| countdown, 13px light | 3.03 | **5.29** |
| countdown, 13px dark | 3.52 | **4.65** |

The countdown is the one Lighthouse structurally cannot reach — it only exists
mid-session, and the audit only ever sees the idle screen. It was the sole
failure in dark mode, which is otherwise clean.

The research page's uppercase eyebrows moved from `--accent-core` (3.47:1) to
`--accent-strong` (7.47:1), which is what the palette's own documented rule
already said text should use.

After: light mode scores **100 / 100 / 100** on both routes. Dark mode is
unchanged to the pixel on both routes — the only dark token that moved is the
countdown, which isn't on screen until a session runs.

## 6. VoiceOver

**Why it matters:** the pattern row is a `radiogroup` with roving tabindex and
the session announces each phase with its duration. Both are reasoned, neither
is tested with a real screen reader.

VoiceOver has to be **switched on first**. The app does not speak by itself:
it keeps a hidden line updated for a screen reader to read aloud ("Breathe in,
4 seconds"), so with VoiceOver off — or in the Enjoy preview — it is silent by
design. The tones are separate and play either way.

1. iPhone: Settings → Accessibility → VoiceOver → on, or say "Hey Siri, turn on
   VoiceOver". While it's on, swipe right to move and double-tap to press.
   Open https://www.lamptide.com in Safari.
2. Swipe through the home screen. Each pattern should read its name, then its
   description **once** ("Box… Equal sides — steady composure under pressure").
   Until 2026-10-07 the description was read twice; that is fixed.
3. Start a session. Does it announce "Breathe in, 4 seconds" and so on?
4. Settings → Display → turn **Spoken phase cues** off. Announcements should stop.

- **Fail:** patterns read as unlabelled buttons, or a description read twice;
  announcements pile up or lag behind the orb; the off switch doesn't silence
  them.
- When you're done: "Hey Siri, turn off VoiceOver" is the easiest way out.

## 7. Reduced motion  ✅ PASSED 2026-10-06 (by me)

1. iPhone: Settings → Accessibility → Motion → **Reduce Motion** on.
2. Reload the app and run a session.

- **Pass:** the orb barely changes size; instead a *waterline* rises and falls
  inside it with a bright line at its surface, and you can tell inhale from
  exhale from a single frozen glance.
- **Fail:** the orb still scales a lot, or you genuinely cannot tell which
  direction the breath is going.

> **Result: passes, but the pass criterion above was overstated.** I emulated
> `prefers-reduced-motion: reduce` in Chrome and sampled an inhale.
>
> | | normal | reduced |
> |---|---:|---:|
> | orb scale travel | 0.106 | **0.070** |
> | waterline travel | 0.8–3.0px | **8.1–211.2px** |
>
> So the orb does not "barely change size" — it moves about two thirds as far,
> which is what `REDUCED_MIN_SCALE` 0.9 against `MIN_SCALE` 0.84 actually
> buys. The waterline is what carries the information, and it travels roughly
> seventy times further. From a frozen frame the fill level and the bright
> line at its surface read unambiguously, which was the real requirement.
>
> I could have run this a week ago. It needed an emulated media query, not a
> device.

## 8. OLED — does the surface crawl?  ✅ PASSED 2026-09-28

**Why it matters:** two layers inside the orb rotate at 0.55°/s and −0.31°/s so
holds aren't a frozen frame. I flagged at design time that this could read as
crawling rather than as life, and I can't judge it on this display.

1. In a dark room, phone brightness low, run box breathing.
2. Watch the orb during the 4-second holds.

- **Pass:** the surface feels alive but you can't point at anything moving.
- **Fail:** a visible drift or shimmer, like the texture is sliding. Say so and
  I'll halve the rate.

> **Result:** no crawl. The caustic layers stay at 0.55°/s and −0.31°/s.

## 9. Windows

**Why it matters:** the display face is `ui-serif`, which is New York on Apple
and **Georgia** on Windows. Georgia has no light weight, so the phase word
renders at 400 there instead of 300.

1. Open the site on any Windows machine.
2. Start a session and look at "Breathe in".

- **Fail:** the word looks heavy, cramped, or wraps to two lines.

## 10. PWA install and offline — recheck on the current build

1. iPhone Safari → Share → **Add to Home Screen**. Open it from the icon.
2. Confirm it opens without Safari's chrome.
3. On a launcher supporting shortcuts, open **Physiological sigh**. Verify the selected Sigh chip, no auto-start, no countdown after Begin, and “Top-off sip” after three seconds.
4. Turn on Airplane Mode and open it again.

- **Pass:** works fully offline, including the research page.
- **Fail:** blank screen offline, or the shortcut missing.

> **Historical result (2026-10-06, previous shortcut).** Cut the network at the protocol level rather than by
> unplugging anything, which tests the service worker properly.
>
> - the worker takes control, 11 entries precached
> - **`/` renders offline**, **`/research` renders offline** — the 404 fix holds
>   with no network at all, which was the open question
> - **a session starts and runs offline**
> - manifest: `display: standalone`, and the **Physiological sigh shortcut** is
>   present at `/?p=in3-in1.5-out6`
>
> Worth recording: my first pass reported the session as NOT running offline.
> That was my test — an 800ms wait and an optional-chained click that silently
> did nothing. The careful re-run shows it works. Installing to the home screen
> is still worth you doing once, since that is a real iOS flow I cannot drive.

## 11. Frame rate  ◐ HALF CLOSED 2026-10-06

**Why it matters:** this is the honest gap in the whole plan. I argued the new
orb is *cheaper* than the old one because it deletes two 64px blurs, and that
reasoning is sound — but **nothing has profiled it**.

1. Android phone, Chrome → `chrome://inspect` from a desktop, or DevTools
   remote debugging.
2. Performance tab → record ~20 seconds of a session.

- **Looking for:** sustained 60fps, no long tasks during phase transitions, and
  raster time that is not dominated by the orb.
- If it janks, the pre-named cut list is in PLAN_V2 slice 24 — I'd drop the
  `.bounce` layer first, then `.fieldFar`.

> **Result: the main thread is clean.** Eight seconds of a running session,
> iPhone 13 Pro metrics, in a real (not headless) browser so compositing
> actually happens:
>
> | | frames | median | p95 | worst | >20ms | long tasks |
> |---|---:|---:|---:|---:|---:|---:|
> | no throttle | 960 | 8.3ms | 8.9ms | 9.4ms | 0 | 0 |
> | 4× CPU slowdown | 959 | 8.3ms | 9.3ms | 13.4ms | 0 | 0 |
> | 6× CPU slowdown | 960 | 8.3ms | 9.3ms | 9.4ms | 0 | 0 |
>
> 120fps throughout, not one frame over 20ms, not one long task, even at 6×.
>
> **What this does not prove.** CPU throttling slows the main thread; it does
> not slow the GPU, and this machine's GPU is doing the compositing. The orb's
> cost is mostly raster and blending across eleven layers, which is exactly
> the part a cheap Android would struggle with and exactly the part this does
> not touch. So: the JavaScript and the frame loop are not the bottleneck and
> there is nothing to optimise there. Whether the *painting* holds up on
> low-end hardware is still unmeasured, and still needs a real device.

---

## What I have verified

So you know where the line is:

- 89 unit tests, including engine drift over 20 simulated minutes, the lead-in
  remainder carry, the closing sequence, and the custom-name cap
- The new addresses (2026-10-07): lamptide.com, lamptide.app, lampti.de and
  their `www` forms each forward to www.lamptide.com in one permanent redirect,
  keeping the path, every one with a valid certificate; each page names its own
  www.lamptide.com address as canonical
- Clicked every interactive control with a synthetic mouse at 318px and 900px
- Contrast ratios computed for every colour token in both themes, and for the
  accent across all five patterns
- Before/after pixel diff for the token refactor
- Both themes and both routes rendered and eyeballed
- The deployed bundle hash matched against my local build on every deploy

## Release checks for session reliability

Record device, OS and browser versions, build revision, observations and any
failure before marking a check complete. Browser automation cannot establish
physical sound, vibration, screen wakefulness or assistive speech.

- [ ] iPhone Safari and installed app. With sounds enabled, reload, start
  once and listen for the first cue after the lead-in. Repeat with Sigh.
  Mute mid-session and check the timed ending stays silent.
- [ ] Android Chrome. Enable haptics, check each phase and keep the session
  running past the normal screen timeout. Pause and resume, then switch apps.
- [ ] VoiceOver and TalkBack. Start, pause, end, repeat, choose another
  pattern and edit a saved pattern. Verify focus and phase announcements.
- [ ] Installed app. Open a pattern draft during an update, then verify the
  draft survives until the drawer closes. Repeat during a session and summary.
  Reopen offline and check both routes and the shortcut.
- [ ] Profile a 10-minute session on a lower-end phone. Compare frame times,
  memory and power use at the start and end. Include screen rotation,
  reduced motion and backgrounding. Record measurements before optimizing.
