---
title: Figma Library
---

## Purpose

Where the Fieldhouse design library lives in Figma, how it maps to the code, and when to update it. The code is the source of truth; the library mirrors it for design work.

File: [Fieldhouse Library](https://www.figma.com/design/ntHVtKioM12Rnx0SPNqeCZ)

## Keeping It in Sync

- A pull request that changes how a component looks, adds a component, or adds a token updates the library too, and says so in its description.
- Build from the code, not by eye: token values from `packages/tokens/tokens.css`, spacing and type from the component CSS, surfaces from the adapters' `markings` through `projectSurface` (ADR 0014).
- Demo content uses the fictional league only (ADR 0008). Fieldhouse ships no logos or photos; crests and avatars use their fallbacks.

## Variables

Every variable carries its CSS custom property as WEB code syntax (`var(--…)`), so Dev Mode shows the name to use in code.

| Collection | Modes | Covers | CSS |
|---|---|---|---|
| Color | Light, Dark | Radix slate (`gray/*`, `gray/a*`) and indigo (`accent/*`), panel and page background, focus ring, every `--fh-sports-*` color including the surface tokens | `--gray-*`, `--accent-*`, `--color-panel-solid`, `--color-background`, `--focus-8`, `--fh-sports-*` |
| Team | Home, Away | A team's `9`, `11`, `a4` and contrast steps, with two fictional teams as demo values | `--accent-*` inside a `data-side` scope (ADR 0005) |
| Layout | Value | Radix space 1–9, radius 1–6 and full, card radius, crest size | `--space-*`, `--radius-*`, `--fh-radius-card` |
| Density | Default, Glance, Analyst | Row height, cell padding, gap, font size | `--fh-density-*` |

Set the Team and Density modes on a frame or instance, as `data-side` and `data-density` do in code.

Text styles follow Radix's type scale (`Text/1`–`3`, `Heading/4`–`9`) plus `Label/Status`, `Score/*` and `Clock/*`. Inter stands in for `system-ui`, Barlow Condensed for the score face and Roboto Mono for `ui-monospace`.

## Pages

| Page | Components | Package |
|---|---|---|
| Foundations | Color swatches (Light and Dark), type specimens | `@fieldhouse/tokens` |
| LiveBadge, GameClock & PeriodIndicator, TeamCrest, Scorebug, MatchCard, LineScore, StatTable, SpoilerShield, Ticker | One page each (GameClock and PeriodIndicator share one) | `@fieldhouse/themes` |
| MatchupScore; Baseball (CountIndicator, Diamond, AtBat); Basketball (GameClockDisplay, BonusIndicator, RunCallout); Player (PlayerCard, ProjectionCell, PlayerListRow, PlayerAvatar); FormGuide & Standings; BoxScore & PlayByPlay | Grouped by sport or by subject | `@fieldhouse/fan` |
| Surfaces | SurfaceView for all six sports, its marker shapes, and LiveSurface moments | `@fieldhouse/fan`, drawn from `@fieldhouse/sports` markings |

Component descriptions name the code component and its main props. Variant properties follow the code's data attributes where there is one (`Status`, `Freshness`, `Layout`, `View`).

## Not Yet in the Library

- FixtureList, GameWidget, LiveShotChart, RosterBuilder.
- The football, soccer, hockey and tennis indicators (DownAndDistance, CardTally, PowerPlayIndicator, ServeIndicator). Their tokens are in.
- The Radix base components (Button, Card, Dialog and the rest), which Radix publishes in its own Figma kit.
