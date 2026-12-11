---
title: Figma Library
---

## Purpose

Where the Fieldhouse design library lives in Figma, how it maps to the code, and when to update it. The code is the source of truth; the library mirrors it for design work.

File: [Fieldhouse Library](https://www.figma.com/design/ntHVtKioM12Rnx0SPNqeCZ)

## Keeping It in Sync

- A pull request that changes how a component looks, adds a component, or adds a token updates the library too, and says so in its description.
- Build from the code, not by eye: token values from `packages/tokens/tokens.css`, spacing and type from the component CSS, surfaces from the adapters' `markings` through `projectSurface` (ADR 0014).
- Surfaces are generated, not drawn: project each adapter's `markings` with `projectSurface`, add SurfaceView's 3% pad, scale to 480px wide, and import the result as vectors (fills and strokes bound to the surface variables, the far-edge fade as a mask). Markers in LiveSurface sit at the same projected points, sized as SurfaceView sizes them. Regenerate when an adapter's markings change.
- Demo content uses the fictional league only (ADR 0008). Fieldhouse ships no logos or photos; crests and avatars use their fallbacks.

## Variables

Color comes in two tiers, and components only ever bind to the second.

**Primitives** hold the raw values, in one mode, scoped to nothing so they stay out of the property pickers:

- Radix's scales as `@radix-ui/colors` ships them, with light and dark as separate scales: `slate/1`–`12` and `slate/a1`–`a12`, `slate-dark/…`, and the same for `indigo`; solid steps for `red`, `amber`, `orange`, `green`, `blue`, `violet` and `gray`. Each carries its Radix property (`var(--red-11)`) as WEB code syntax.
- `white`.
- Values Fieldhouse tunes off a Radix step, named for that step: `amber/11-tuned`, `orange/11-tuned`, `green/11-tuned` and `blue/11-tuned` are darkened to clear 4.5:1 on the panel in light mode; `gray/9-tuned` and `gray-dark/9-tuned` are the surface line, set to reach 3:1 and no more.
- `demo-team/*`: the two fictional demo teams' generated steps (Tidewater Ferrymen and Cinder Hill Smelters). Real team ramps are generated at runtime (ADR 0005).

**Semantic** collections hold what components bind to. Every value is an alias of a primitive, per mode; none is a raw color. Each carries its CSS custom property as WEB code syntax, so Dev Mode shows the name to use in code.

| Collection | Modes | Covers | Aliases | CSS |
|---|---|---|---|---|
| Color | Light, Dark | `gray/*` and `gray/a*`, `accent/*`, panel and page background, focus ring, `status/live`, every `sports/*` color including the surface tokens | Light to `slate`, `indigo`, `red/11`…; Dark to `slate-dark`, `indigo-dark`, `red-dark/11`… | `--gray-*`, `--accent-*`, `--color-panel-solid`, `--color-background`, `--focus-8`, `--fh-color-status-live`, `--fh-sports-*` |
| Team | Home, Away | A team's `9`, `11`, `a4` and contrast steps | `demo-team/tidewater/*` (Home), `demo-team/cinder-hill/*` (Away) | `--accent-*` inside a `data-side` scope (ADR 0005) |

To add a color, add or reuse the primitive first, then point a semantic variable at it in each mode. A value that matches no Radix step goes in as a tuned primitive with a note on why.

Non-color variables:

| Collection | Modes | Covers | CSS |
|---|---|---|---|
| Layout | Value | Radix space 1–9, radius 1–6 and full, card radius, crest size | `--space-*`, `--radius-*`, `--fh-radius-card` |
| Density | Default, Glance, Analyst | Row height, cell padding, gap, font size | `--fh-density-*` |

Set the Team and Density modes on a frame or instance, as `data-side` and `data-density` do in code.

Text styles follow Radix's type scale (`Text/1`–`3`, `Heading/4`–`9`) plus `Label/Status`, `Score/*` (`Score/9` is the split Scorebug's 60px score) and `Clock/*`. Inter stands in for `system-ui`, Barlow Condensed for the score face and Roboto Mono for `ui-monospace`.

## Pages

| Page | Components | Package |
|---|---|---|
| Foundations | Primitive scales, semantic color swatches (Light and Dark), type specimens | `@fieldhouse/tokens` |
| LiveBadge, GameClock & PeriodIndicator, TeamCrest, Scorebug, MatchCard, LineScore, StatTable, SpoilerShield, Ticker | One page each (GameClock and PeriodIndicator share one) | `@fieldhouse/themes` |
| MatchupScore; Baseball (CountIndicator, Diamond, AtBat); Basketball (GameClockDisplay, BonusIndicator, RunCallout); Player (PlayerCard, ProjectionCell, PlayerListRow, PlayerAvatar); FormGuide & Standings; BoxScore & PlayByPlay | Grouped by sport or by subject | `@fieldhouse/fan` |
| Surfaces (SurfaceView, LiveSurface) | SurfaceView for all six sports, SurfaceView / Marker (shape and color), and one LiveSurface moment per sport plus a stale one | `@fieldhouse/fan`, drawn from `@fieldhouse/sports` markings |

Component descriptions name the code component and its main props. Variant properties follow the code's data attributes where there is one (`Status`, `Freshness`, `Layout`, `View`, `Sport`).

## Not Yet in the Library

- FixtureList, GameWidget, LiveShotChart, RosterBuilder.
- The football, soccer, hockey and tennis indicators (DownAndDistance, CardTally, PowerPlayIndicator, ServeIndicator). Their tokens are in.
- The Radix base components (Button, Card, Dialog and the rest), which Radix publishes in its own Figma kit.
