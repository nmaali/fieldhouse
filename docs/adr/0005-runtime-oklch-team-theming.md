---
title: "0005: Runtime OKLCH team theming with contrast clamping"
---

## Status

Accepted

## Context

Sports apps are themed per team, often with two teams on screen. Brand colors are frequently unusable as-is for accessible UI.

## Decision

Team themes are generated at runtime (with an optional build-time path) from one or two brand colors into a 12-step ramp matching the Radix scale, authored in OKLCH. Lightness and chroma are clamped so text steps pass WCAG AA in light and dark mode. Matchups scope `--home-*` and `--away-*` tokens via `data-side` (`toMatchupCss` writes both sets, and inside `data-side` Radix's `--accent-*` tokens point at that side); when the two teams' step-9 colors are too close, away falls back to its secondary color, then to neutral. The clash check also runs under color-vision-deficiency simulation.

Team themes plug into Radix Themes as ordinary Radix colors, not a parallel color system (issue #9). `toAccentCss(name, theme)` writes a `--{name}-*` palette (steps, alpha steps, contrast, surface, indicator, track; light, dark and Display P3) and the `[data-accent-color="{name}"]` rule that points `--accent-*` at it, the same shape as Radix's own `amber` or `indigo`. The fork adds `team`, `home` and `away` to its accent color names (see `packages/themes/DIVERGED.md`), so `<Theme accentColor="team">`, `<Button color="home">` or a `data-side` wrapper all work.

## Rationale

Apps support many teams without shipping their colors; OKLCH keeps ramps perceptually even across hues.

## Consequences

- The kit ships no real team colors; the fictional league provides hard test cases.
- The clash rule is tuned against the fictional league (see "Clash rule" below).

## Clash rule

Settled in issue #8. `createMatchup(home, away)` compares the two step-9 colors in light and in dark mode, each seen three ways: typical vision, and simulated deuteranopia and protanopia (culori's deficiency filters at full severity).

- **Threshold:** the colors clash when their OKLab distance is under **0.15** in any of those views (`CLASH_THRESHOLD`). The starting idea of a separate lightness gap turned out to be unnecessary: the color-blindness views already collapse hue differences, so pairs that differ only in hue are caught there.
- **Fallback order:** away keeps its primary; on a clash it switches to its secondary; if that clashes too, or it has none, it uses a neutral. There are two neutral ramps, a dark slate (`#2b2f36`) and a light gray (`#a4a7b1`), and away gets the first one that doesn't clash with home. One neutral isn't enough: dark homes, reds that read as dark brown with protanopia, and (since dark solids rise to 2:1) mid-lightness homes clash with the slate. The light gray replaced an earlier mid gray (`#8b8d98`), which left 21 pairings unresolved once dark solids were lifted.
- **Home always wears its primary.**
- **League result (all 870 ordered pairings, the phase 1 gate):** away keeps its primary in 582, uses its secondary in 218, and falls back to a neutral in 70 (17 slate, 53 light gray). Every matchup is clash-free and both sides meet the contrast guarantees. (Before dark solids were lifted: 620 / 203 / 47.)
- **Headroom:** the closest home is 0.173 from its neutral, so the threshold has room up to about 0.17.
- **Trade-off:** checking at full color-blindness severity moves away off its primary in about 33% of league matchups. That is the cost of guaranteeing home and away stay distinguishable for red-green color-blind fans; revisit the severity if teams find it too eager.

## Dark-mode solids

Step 9 keeps the brand color unless it is too close to the background. The minimum is **1.3:1 in light mode and 2:1 in dark mode**. At 1.3:1 in dark mode, near-black and navy solids (Ironridge Forge `#141414` became `#2a2a2a`) almost vanished on the dark page and looked flatter than their own 3:1 step-8 borders. Compared side by side: 2:1 reads as a filled button and keeps navy navy; 2.5:1 and 3:1 turn near-black into mid gray and add more clashes (away off its primary in 40% and 42% of matchups). 7 of the 30 league primaries are lifted in dark mode at 2:1, up from 5. Speed is unchanged (worst team 9.9 ms at 4x throttle).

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
