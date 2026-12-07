---
title: "0008: IP and compliance posture"
---

## Status

Accepted

## Context

The kit is public and targets MLB/NBA apps, fantasy and eventually betting operators. League trademarks, player likeness, data licensing and gambling regulation all apply to that space.

## Decision

- No real league, team or player names, logos, colors or images anywhere in the repo. Demos and fixtures use a fictional league of 30 teams.
- No bundled data feeds, scrapers or real sample data.
- `TeamCrest` and team themes accept only app-supplied assets.
- **Bring your own data.** Apps connect their own licensed sources (official league feeds, Sportradar, SportsDataIO and similar) for names, rosters, logos and live data. The kit never depends on unofficial or scraped APIs.
- **The fictional league is a swappable default.** Components accept team, player and game data through public types defined in the core (`Team` first). `@fieldhouse/league` is only one value of those types, so an app replaces it by passing its own data, with no component changes and no forked code.
- Where an asset is missing, components fall back to something generated from the data they have: a monogram crest from the team code and colors, the theme from `createTeamTheme`.
- A typed data-provider interface may follow; any adapters for real providers ship as separate packages that take the app's own key and license, never in the core.
- Markets components never claim compliance; legally required content is operator-supplied slots. The markets pack ships separately with an operator-responsibility note.
- Core and fan pack are MIT. A commercial license for analyst/markets is undecided.
- A legal review happens before the markets pack ships.

## Rationale

A UI library is not a gambling operator; the risk is in implied promises and bundled IP, which this posture avoids.

## Consequences

- Reviews reject any real league IP in code, tests, stories or docs.
- The fictional league doubles as the team-theming test fixture.
- Components and packs never import `@fieldhouse/league`; only tests, stories and the playground do. A lint rule should enforce this once components exist.
- Every team, player or game field a component reads must be in the public types, so real data can fill it.

## Alternatives Considered

- Demo with real teams — more appealing, but legally risky for a public project.
- Bundle an open or unofficial data source (MLB Stats API, stats.nba.com, TheSportsDB) — free and convenient, but their terms restrict commercial use, they can break without notice, and hosting a logo grants no right to it. Every app built on the kit would inherit that risk.

## Review Trigger

Legal review findings, a licensing deal with a league or data provider, or a change in the license model.
