---
title: "0009: Freeze the SportAdapter interface after MLB and NBA"
---

## Status

Accepted

## Context

ADR 0004 put every sport rule behind `SportAdapter<State>` and named the interface the riskiest design in phase 2. The phase 2 PRD (#12) asked for it to be fitted to two opposite sports before most components were built on it, expected one revision, and required an ADR to freeze it at the gate.

MLB and NBA are now both implemented (#19, #20). Every phase 2 core component renders both: `Scorebug`, `MatchCard`, `LineScore`, `LiveBadge`, `PeriodIndicator`, `TeamCrest`, `StatTable` and `SpoilerShield`, along with the `GameClock` and `VirtualTable` primitives. None of them contains sport ids, sport branching or sport vocabulary. Two checks enforce this:

- `packages/themes/test/sport-agnostic.test.tsx` scans the components for sport rules.
- `apps/playground/test/gate.test.tsx` renders every component for both sports in the live, stale, final and spoiler-hidden states, in light and dark mode and at every density.

### What changed while fitting MLB and NBA

ADR 0004 listed `periods`, `clock`, `formatScore`, `formatPeriod`, `situation`, `positions`, `surface` and `statCatalog`. The first version (#19, MLB) also had `id`, `period()` and `ScoreParts.totalLabel`. Fitting the rest changed it in two rounds.

**Fitting NBA (#20):**

- `readClock(state): ClockReading | null` was added. `clock` (a `ClockModel`) describes the sport's clock; it can't say what the clock reads now, whether it is running or what the shot clock shows. `GameClock` needs all three to tick between updates and to stop on stoppages. Clockless sports return `null`.
- `ScoreParts.columns` was added: a heading for each `byPeriod` column ("1"–"9", "10"; "1"–"4", "OT", "2OT"). Overtime columns can't be derived from a period count without knowing the sport.
- `SituationItem.side?: Side` was added. Basketball's fouls, timeouts, bonus and possession belong to one team, while baseball's count and outs belong to the game. Components place side items in that team's row.

**Building the components (#30):**

- `ScoreParts.columnNames`, `ScoreParts.totalName` and `ScoreExtra.name` were added. Line score headings are abbreviations ("1", "OT", "R", "H"), and a screen reader needs the full name ("1st inning", "Overtime", "Runs", "Hits"). Components can't produce these without sport knowledge.

Nothing was removed or renamed. Everything else held without change: `period()`, `formatPeriod()`, `situation()`'s item shape (key, label, value, description, playerId), `positions`, `surface` and `statCatalog` with `formatStat`.

## Decision

The `SportAdapter<State>` interface in `packages/sports/src/adapter.ts`, as of this ADR, is frozen. That covers every member and every type it returns.

From here on:

- Adding an **optional** member, or an optional field on a returned type, is a minor change. It needs a changeset and a note in this ADR's log below.
- Adding a required member, or removing, renaming or retyping one, is a breaking change. It needs a new ADR that supersedes this one.
- `packages/sports/test/adapter-freeze.test-d.ts` pins the member and field names, so any change to the shape fails type tests until someone updates it on purpose.

## Rationale

- Two sports with opposite shapes now pass through one interface: clockless and innings-based against clocked and timed, game-level situation against team-level situation.
- Phase 3 packs (Diamond, BoxScore, PlayByPlay) and the phase 4 native renderer will build on the adapter. A stable contract stops each of them from forcing changes into every adapter and component.
- Fitting the second sport and then building the components caught real gaps (live clock, column headings, accessible names). Every fix was additive, which suggests the shape is right rather than lucky.

## Consequences

- New sports (NFL, soccer, hockey) must fit the frozen interface or argue for a change in a new ADR. That's deliberate friction.
- The phase 3 fan pack's components may need richer data (a play-by-play feed, drive charts). Those belong in new, optional adapter members or in pack-level interfaces, not in changes to these members.
- Components keep the rule that they never branch on a sport. The gate checks stay in CI.

## Alternatives Considered

- **Keep the interface open until phase 3.** It would be cheaper to change now, but the packs and native work would then build on a moving target, and that cost multiplies across renderers.
- **Freeze only the members ADR 0004 listed.** That leaves `readClock`, `columns`, `columnNames`, `totalName` and `side` unfrozen, though `GameClock`, `LineScore` and `Scorebug` already depend on them.
- **Per-sport optional extensions (`mlb?`, `nba?`).** That reintroduces sport branching in components, which ADR 0004 rules out.

## Review Trigger

- A third sport can't be expressed without a required member or sport checks in components.
- A phase 3 pack needs to change an existing member rather than add an optional one.
- The native renderer (phase 4) finds a member that assumes the DOM or React.

## Change Log

- **#54 (phase 3):** added optional `counts?(state): readonly CountItem[]` and the `CountItem` type (key, label, value, max, description). MLB returns balls, strikes and outs; NBA leaves it out. The fan pack's `CountIndicator` draws whatever it returns, so it holds no sport rules. Additive and optional: a minor change.
- **#55 (phase 3):** added optional `occupancy?(state): Occupancy`, with the `Occupancy` (description, points) and `OccupiedPoint` (landmark, label, occupied) types. Points name landmarks of the adapter's existing `surface`. MLB returns the three bases and its runners sentence; NBA leaves it out. The fan pack's `Diamond` draws it. Additive and optional: a minor change.
- **#109 (stadium view):** added optional `SurfaceGeometry.markings` and the `SurfaceMarking` type (points, closed, fill), the surface's line art in surface units. All six adapters supply it; the fan pack draws it in the stadium view (ADR 0014). Additive and optional: a minor change.
- **#109 (live spots):** added optional `spots?(state): SurfaceSpots`, with the `SurfaceSpots` (description, points) and `SurfaceSpot` (key, label, x, y, emphasis) types: where the live action is on the surface. Football returns the line of scrimmage, the line to gain and the ball; the fan pack's `LiveSurface` draws them. Additive and optional: a minor change.
- **#109 (runner side):** added optional `OccupiedPoint.side`, the team occupying a point. MLB gives each runner the batting team's side, so `LiveSurface` draws runners in that team's color. Additive and optional: a minor change.
- **Placeholder marks:** added optional `mark`, with the `SportMark` (name, glyph, palette) and `Glyph` (viewBox, paths) types: a placeholder icon for the sport, such as a ball, as plain SVG path data. All six adapters supply one; `palette` names the sports token group whose `mark` color it is drawn in. The themes `SportMark` component draws it. Additive and optional: a minor change.
