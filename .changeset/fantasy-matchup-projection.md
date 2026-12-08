---
"@fieldhouse/core": minor
"@fieldhouse/league": minor
"@fieldhouse/fan": minor
---

Add fantasy points and projections.

- **Core types:** `LineupSlot` (a slot and the adapter positions it takes), `Lineup` (player ids by slot id) and `Projection` (projected points, the points so far, and the game they come from).
- **League fixtures:** `mlbFantasy` and `nbaFantasy`. Each has a slot setup, a head-to-head matchup of two invented fantasy teams drawn from the fixture games, and every starter's projection.
- **`ProjectionCell`:** a player's points next to their projection.
  - Points mark changes with `ValueChange`. They hide behind a reveal button while their game is hidden and say when they're stale.
  - The projection always shows.
- **`MatchupScore`:** a head-to-head matchup.
  - Shows each team's points and who leads by how much, in words. Points mark changes with `ValueChange`.
  - Projections always show.
  - The score depends on many games. One reveal button reveals them all, and the score says when any of them is stale.
- **`/logic`:** `lineupTotals`, `matchupLead`, `leadMargin` and `formatPoints`.
- **Refactor:** the multi-game spoiler and freshness handling that `Standings` used is now shared with `MatchupScore`. A matchup counts only the games that have produced points: a game not yet started has nothing to spoil and no data to go stale.
