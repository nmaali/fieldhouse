# @fieldhouse/sports

## 0.1.0

### Minor Changes

- 3ac7689: Start the fan pack, `@fieldhouse/fan` (ADR 0006), with `CountIndicator`. It shows the adapter's counts (balls, strikes and outs in baseball) as a label, the number and filled marks, with the whole count in words for screen readers. With a `gameId` it dims and labels stale data and hides behind `SpoilerShield` while the game is hidden. Import its styles with `@fieldhouse/fan/styles.css`.
  
  Sports adds the optional `counts?(state)` adapter member and the `CountItem` type (logged in ADR 0009). MLB returns balls, strikes and outs; NBA leaves it out.
- 91d8343: Add `Diamond` to the fan pack: runners on base drawn on the adapter's surface geometry, filled when occupied and outlined when empty, with the adapter's sentence ("Runners on 1st and 3rd") for screen readers. With a `gameId` it dims and labels stale data and hides behind `SpoilerShield` while the game is hidden.
  
  Sports adds the optional `occupancy?(state)` adapter member with the `Occupancy` and `OccupiedPoint` types (logged in ADR 0009). MLB returns the three bases; NBA leaves it out.
- 40d675d: Add `LineScore`: score by period, then the total and the sport's extras (R-H-E), as a table with column and row headers and tabular figures. Columns come from the adapter, so extra innings and overtime add their own; a hidden game shows `SpoilerShield` instead. `ScoreParts` gains `columnNames` and `totalName`, and `ScoreExtra` gains `name`: full names for screen readers ("1st inning", "Overtime", "Runs", "Hits").
- 6daad98: Add the NBA adapter and NBA game fixtures. `SportAdapter` gains `readClock(state)`, `ScoreParts.columns` and an optional `SituationItem.side`.

### Patch Changes

- bbabf61: Add `BonusIndicator` and `RunCallout` to the fan pack for NBA games. `BonusIndicator` shows "Bonus" on a team's side while the adapter reports that team in the bonus. `RunCallout` shows the current run ("FLG 12–0 run") on the running team's side, in its team theme. Both name the team for screen readers ("Harbor Gulls: 12–0 run"). They read the adapter's "bonus" and "run" situation items, so a sport without them renders nothing. They dim and label stale data, and render nothing for final games or while a game is hidden in spoiler mode: a reveal button appearing would itself give the bonus or run away. Both take the whole `game` and need a `SportsProvider`.
  
  Sports writes NBA runs with an en dash ("10–2", "10–2 run").
- 7e987b0: Add `StatTable`: `VirtualTable` for box scores and leaderboards. It has a column per catalog stat, headed by its abbreviation (the full label follows for screen readers), written with `formatStat`, and sorted in its better direction first, with optional ranks and column picker. A box score hides behind `SpoilerShield` when given a `gameId`. Closes phase 2: `SportAdapter` is frozen by ADR 0009, and a type test pins its shape.
