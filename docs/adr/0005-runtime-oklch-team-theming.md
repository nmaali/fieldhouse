---
title: "0005: Runtime OKLCH team theming with contrast clamping"
---

## Status

Accepted

## Context

Sports apps are themed per team, often with two teams on screen. Brand colors are frequently unusable as-is for accessible UI.

## Decision

Team themes are generated at runtime (with an optional build-time path) from one or two brand colors into a 12-step ramp matching the Radix scale, authored in OKLCH. Lightness and chroma are clamped so text steps pass WCAG AA in light and dark mode. Matchups scope `--home-*` and `--away-*` tokens via `data-side`; when the two teams' step-9 colors are too close, away falls back to its secondary color, then to neutral. The clash check also runs under color-vision-deficiency simulation.

## Rationale

Apps support many teams without shipping their colors; OKLCH keeps ramps perceptually even across hues.

## Consequences

- The kit ships no real team colors; the fictional league provides hard test cases.
- The exact clash threshold is set by testing in phase 1 (starting point: OKLab distance about 0.15 plus a lightness gap).

## Performance budget

Measured in issue #7. Method: `pnpm --filter @fieldhouse/playground bench:device` runs `createTeamTheme` for every fictional-league team in headless Chrome with DevTools CPU throttling at 4x (Lighthouse's "mid-tier mobile" setting), after a JIT warm-up, 10 runs per team. A full theme is light and dark, primary and secondary. `pnpm --filter @fieldhouse/tokens bench` gives unthrottled numbers for quick comparisons.

| Case (4x throttle, Chrome, Apple M1 Max host, Dec 2026) | Measured |
| --- | --- |
| Full theme, median of 30 teams | 5.0–5.5 ms |
| Full theme, worst team (two saturated colors) | 9.5–11.4 ms |
| One color, median | 2.8–3.0 ms |

The 5 ms starting budget held for one color but not for a full two-color theme, so the budget is revised to:

- **Under 12 ms** for a full two-color team theme, worst case.
- **Under 5 ms** for a single color.

A theme is built once per team and then reused, so this is a one-off cost that fits within a single frame, and two teams for a matchup cost no more than about a frame and a half on the slowest team pair. Apps that theme many teams at once (standings, a full league list) should use the build-time path or build themes lazily.

The solver's binary search uses 16 steps instead of 24 (about 40% faster; 2 of 3,696 league hex values moved by at most 4/255) and computes contrast without a hex-string round trip. The remaining time is mostly culori's gamut mapping; computing luminance analytically during the search is the next lever if the budget tightens.

## Alternatives Considered

- Precomputed palettes per team — requires real team data and doesn't scale.
- HSL ramps — uneven perceived lightness across hues.

## Review Trigger

Clamping produces ramps teams find off-brand, or runtime generation exceeds the performance budget above on low-end devices.
