---
title: "0013: Entrants, neutral venues and the new sports' league data"
---

## Status

Accepted. Amends ADR 0012.

## Context

ADR 0012 added football, soccer, hockey and tennis, and passed a tennis player as a core `Team` with the given name in `city`. It left three gaps:

- Eight components wrote every matchup as "Away at Home". A tennis match ("Ardsley at Quennell") or a cup final at a neutral ground reads wrong.
- Code could not tell a tennis player from a team, so `city` looked like a place, there were no `Player` records for tennis, and doubles had nowhere to go.
- The new sports weren't in the full fan-pack gate. Their league tables also needed columns the core types couldn't carry: hockey's overtime losses (a point each) and soccer's goals for and against.

ADR 0012 rejected a breaking `Competitor` type. This ADR closes the gaps with optional fields only.

## Decision

**Entrants.** `Team` gains two optional fields:

- `kind?: "team" | "individual" | "pair"`. Absent means `"team"`.
- `members?: readonly string[]`, the player ids of an individual or pair.

A tennis entrant is a `Team` of kind `"individual"` whose one member is a `Player` with `teamId` set to the entrant. Player-based components (BoxScore, PlayerCard) then work for tennis unchanged. PlayerCard leaves out a team that is the player themself, and an empty position.

**Neutral venues.** `Game` gains `neutral?: boolean`.

**Matchup wording.** `@fieldhouse/core` exports `formatMatchup(game, style)`, `hasHost(game)` and `entrantName(team)`. A matchup reads "at" only when both sides are teams and the game isn't neutral; otherwise "vs". Every component that named a matchup, and `formatNotification`, now uses it.

**League tables and form.** `StandingsRow` gains optional `otLosses`, `goalsFor` and `goalsAgainst`. The points rule takes an optional `otLoss` value (default: the loss value). Overtime losses count as games played and as losses for winning percentage and games back. `Standings` shows OTL, GF, GA and GD columns only when rows carry them. `TeamResult` gains `extra?: boolean`, for a result decided past regulation (the name follows `PeriodPosition.extra`); `FormGuide` writes such a loss as "OTL" and says "after regulation". Shared components may not use sport words such as "overtime" (ADR 0010), so their labels say "after regulation".

**Fixtures.** `@fieldhouse/league` ships rosters, box scores, plays, standings, form and fantasy fixtures for football, soccer and hockey, shots for soccer and hockey, and players, match stats, plays and form for tennis. All six sports now run through `all-components.tsx`, the full gate and the axe check. Tennis has no league table or fantasy lineups, so those components are left out for it.

## Rationale

- Every change is an optional field or a new export, so no app or component breaks. That is the same bar ADR 0009 sets for the adapter.
- `kind` answers the question components actually ask ("does this side have a home?") without branching on a sport id.
- Putting matchup wording in one core helper stops the eight copies from drifting.
- League tables differ by competition, not only by sport, so the extra columns follow the data rather than the sport.

## Consequences

- `Team.city` is still a given name for an individual. `kind` now says so, and code that treats `city` as a place should check it.
- Components outside the matchup helper still join `city` and `name` themselves. That is right for teams and individuals. A pair whose `city` is empty would read with a leading space until those sites use `entrantName`.
- `apps/playground/test/more-sports-gate.test.tsx` is now a subset of the full gate. It stays as a focused check on the sport-named components.
- Standings ranking still breaks ties by wins, then input order. Real tiebreakers (goal difference, head to head) stay the app's job.

## Alternatives Considered

- **A `Competitor` type.** Rejected again for the reasons in ADR 0012.
- **Per-sport matchup wording in the adapter.** Neutral venues happen in every sport, so it belongs on the game, not the sport.
- **Fold overtime losses into `losses`.** Loses the point hockey tables award for them.

## Review Trigger

- Doubles ship and a pair needs naming rules beyond `city` and `name`.
- A competition needs standings columns beyond these (bonus points, head-to-head records).
