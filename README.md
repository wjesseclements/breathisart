# Lamptide

*A quiet light to breathe by.* (Formerly "Stillpoint".)

A breath-pacing web app: an animated orb paces inhale/hold/exhale through built-in or custom breathing patterns, with a research page summarizing the evidence. Static bundle — no backend, no accounts, no analytics.

- Product spec: [PRD.md](./PRD.md)
- Build plan: [PLAN.md](./PLAN.md)
- Working conventions: [CLAUDE.md](./CLAUDE.md)

## Quiet Haven

Use the Tidal Cove selectors below the orb to choose a pattern and confirm a
duration. Tidal Studio edits local patterns and previews their phases. The
Quiet Guide at `/research` can select a pattern without starting it.

The Lantern dock fades after ten seconds of inactivity. A background tap
reveals it. The orb toggles pause, and the corner close button ends the session.
Settings open from the idle screen.

## Develop

Use Node 22 as in CI. The lockfile includes a scoped `glob` override for
`workbox-build`. Revisit it when Workbox adopts an updated version and
verify precaching and offline upgrades before removing it.


```sh
npm ci
npm run dev      # local dev server
npm run test     # Vitest
npm run lint     # ESLint + Prettier check
npm run build    # production build
```

## Session behavior

Begin, the orb and Space are explicit start actions. A built-in link such as
`/?pattern=sigh` selects the original pattern, including its instructions and
lead-in. Shared custom links use `?p=` and optional `n`. Opening a link never
starts a session.

The engine counts active time only. Timed sessions finish at the first exhale
end at or after the target, or the next cycle boundary for patterns without
an exhale. A trailing hold does not count as a completed cycle until it ends.
The speaker controls the continuous soundscape and breath tone. The settings test
tone is a separate explicit action.

Home composes dedicated hooks in `src/pages`. Shared links, session lifecycle,
visibility and HUD transitions each have their own hook. The engine owns all
phase boundaries. Only UI timers belong in the hooks. Updates wait until the
session, summary and drawer are closed. Settings use version 1 of the existing
`stillpoint:settings` entry so legacy installations keep valid patterns.

A countdown cancellation goes straight home. Before five active seconds,
ending manually skips the recap unless a full cycle has finished. Otherwise
Afterglow settles the orb for 3.5 seconds, then displays time, pattern and
completed cycles. Tap to skip the animation. Reduced motion goes straight to
the summary. Done restores focus to Begin. Repeat uses the existing settings.

## Browser checks

Run `npx playwright install chromium webkit` after installing dependencies.
Then run `npm run test:e2e` to build and test the production preview on port
4187. CI runs both projects. Browser checks use isolated profiles and a
simulated clock for long sessions. See VERIFY.md for hardware checks.

## Tidal Opal and Undertow

The canvas samples the engine's active time. The water has a one-second
history and fixed limits on slosh relative to the tide (15% of diameter,
22% of diameter per second). Reduced motion keeps the surface and scale
still. The progress ring and text remain available.

Sound is opt-in. Shore, Air and Grove are synthesized locally. The breath tone
tracks the same phase ranges as the orb, including consecutive inhales.
Timed completion fades the mix. Pause and mute stop its sources.
