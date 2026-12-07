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
- Markets components never claim compliance; legally required content is operator-supplied slots. The markets pack ships separately with an operator-responsibility note.
- Core and fan pack are MIT. A commercial license for analyst/markets is undecided.
- A legal review happens before the markets pack ships.

## Rationale

A UI library is not a gambling operator; the risk is in implied promises and bundled IP, which this posture avoids.

## Consequences

- Reviews reject any real league IP in code, tests, stories or docs.
- The fictional league doubles as the team-theming test fixture.

## Alternatives Considered

- Demo with real teams — more appealing, but legally risky for a public project.

## Review Trigger

Legal review findings, a licensing deal with a league or data provider, or a change in the license model.
