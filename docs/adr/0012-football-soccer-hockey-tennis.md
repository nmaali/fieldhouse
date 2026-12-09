---
title: "0012: Football, soccer, hockey and tennis on the frozen adapter"
---

## Status

Accepted

## Context

ADR 0003 started with MLB and NBA and named tennis, a sport with no teams, as the later stress test. ADR 0009 froze `SportAdapter<State>` and said new sports (NFL, soccer, hockey) must fit it or argue for a change in a new ADR. This ADR records adding American football, soccer, hockey and tennis.

## Decision

`@fieldhouse/sports` ships four more adapters, `football`, `soccer`, `hockey` and `tennis` (plus `createTennis({ bestOf })`). None changes the interface: no member, field or type was added, removed or retyped, and `adapter-freeze.test-d.ts` is unchanged.

How each sport fits:

- **Ids are sport names**, not league names: `football`, `soccer`, `hockey`, `tennis` (ADR 0008). `mlb` and `nba` keep their ids.
- **Football** is shaped like basketball: quarters, a countdown clock, the play clock as `shotClock`. Possession, down and distance, the ball's spot (seen from the offense: "OWN 25", "OPP 35"), the red zone and timeouts are side items.
- **Soccer**'s clock counts up across halves, as broadcasts show it (the second half starts at 45:00). `formatPeriod` reads a half as over only once the clock stops past its 45 minutes, so added time stays in the half. Penalty shootout kicks get their own `PEN` column and stay out of the goal total. Cards are side items; added time is a game item. Draws are results.
- **Hockey** has three 20-minute periods and overtimes. A shootout adds an `SO` column; once decided, its winner gets one goal on the total. Shots on goal are a `ScoreExtra`. The power play is a side item; strength (e.g. 4v5) a game item.
- **Tennis** uses sets as periods (`regulation` is best of 3 or 5), games per set as the line score, and sets won as the total. It has no clock. `extraName` is empty, since a match never goes past its sets. The server, each side's call (15, 30, 40, AD, or tiebreak points), and break point are side items; deuce and tiebreak are game items.

**Tennis sides are players.** The core `Game` has `home` and `away` `Team`s, so a tennis player (or doubles pair) is passed as a `Team`, with the given name as `city` and the family name as `name`. Components then name them as usual ("Mira Talloway: Serving"). `@fieldhouse/league` ships invented players this way.

Each sport gets semantic color tokens (`--fh-sports-football-*`, `-soccer-*`, `-hockey-*`, `-tennis-*`) and one sport-named fan pack component in its own folder (ADR 0010): `DownAndDistance`, `CardTally`, `PowerPlayIndicator`, `ServeIndicator`. Each reads its situation item by key, like `BonusIndicator`. `tools/sport-rules.ts` now also rejects the new ids and the new sports' words outside sport folders.

## Rationale

- Four sports with different shapes (clock up, clock down, no clock; a draw; a shootout that changes the total; no teams) all fit the frozen interface through state, `situation` and `formatScore`. That supports ADR 0009's bet that the shape is right.
- Mapping players onto `Team` avoids a breaking change to the core `Game` type for one sport. The fields line up well enough for display and screen-reader text.

## Consequences

- Every phase 2 core component renders the new sports: `apps/playground/test/more-sports-gate.test.tsx` and `more-sports-a11y.test.tsx` cover live, stale, final and spoiler-hidden, light and dark, with axe.
- The new sports are not yet in the full phase 3 gate (`all-components.tsx`), which needs players, box scores, plays, standings, form and fantasy fixtures for each. That is follow-up work.
- `Team.city` holds a tennis player's given name. Code that treats `city` as a place, such as a "teams in this city" filter, would be wrong for tennis.
- Hockey's power-play time and the soccer clock are as of the latest update. Components don't tick the power play.

## Alternatives Considered

- **Use league abbreviations as ids** (`nfl`, `nhl`). Rejected: they name real leagues (ADR 0008), and the adapters describe the sport, not one league's rules.
- **A `Competitor` type for tennis.** Cleaner naming, but a breaking change to `Game` and every component that reads `home` and `away`, for one sport.
- **Count shootout and penalty kicks in the total.** Simpler, but wrong: a hockey shootout adds one goal, and soccer penalties add none.

## Review Trigger

- A sport needs a required adapter member or a component that branches on sport (ADR 0009).
- Doubles, or a sport with more than two sides (golf, racing), needs more than `home` and `away`.
- The tennis `Team` mapping causes bugs in apps; then propose a `Competitor` type.
