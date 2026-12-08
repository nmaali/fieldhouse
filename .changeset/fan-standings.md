---
"@fieldhouse/core": minor
"@fieldhouse/fan": minor
"@fieldhouse/league": minor
---

Add `Standings` to the fan pack: a league table rendered as a real `<table>` per group (division or conference), with a caption, column headers and row headers. Every column sorts from its header button, with `aria-sort` saying which. Rows are ranked by winning percentage with games back (the default) or, with a `rule`, by points; rows level on the measure share a rank, shown as "T2" and read as "2, tied". Pass `liveGames` to follow those games' spoiler and freshness settings: it hides behind one reveal button while any is hidden, and labels stale data.

The pack gains its no-DOM logic entry, `@fieldhouse/fan/logic` (ADR 0010), with `rankStandings`, `groupStandings`, `formatWinPercentage` and `formatGamesBack`. It compiles without the DOM or React, and lint and a boundary test keep it that way.

Core gains the `StandingsRow` type (team, wins, losses, and optional ties, group and streak). The league gains `mlbStandings` and `nbaStandings`.
