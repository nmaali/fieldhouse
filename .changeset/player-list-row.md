---
"@fieldhouse/themes": minor
"@fieldhouse/league": minor
"@fieldhouse/fan": minor
---

Add `PlayerListRow` for waiver and free-agent lists.

- **`PlayerSummary`:** a player in one line: name, then position and team as codes, read in full ("Wren Halloway, Shortstop, Harbor Gulls"). Fits a list row or `StatTable`'s row header.
- **`PlayerListRow`:** a list item with the summary, the player's `ProjectionCell` and an action slot the app fills (e.g. "Add"). Points follow the projection's game; the projection always shows.
- **`projectionColumn()`:** a `StatTable` column of `ProjectionCell`s, sorted by projection.
- **`StatTable`:** takes `leadingColumns`, the app's own columns between the row header and the stats, sortable like stats.
- **League fixtures:** each fantasy fixture gains `freeAgents`, one unrostered player per fixture team with a projection.
