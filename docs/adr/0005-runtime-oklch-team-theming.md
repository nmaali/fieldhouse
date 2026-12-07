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

## Alternatives Considered

- Precomputed palettes per team — requires real team data and doesn't scale.
- HSL ramps — uneven perceived lightness across hues.

## Review Trigger

Clamping produces ramps teams find off-brand, or runtime generation is too slow on low-end devices.
