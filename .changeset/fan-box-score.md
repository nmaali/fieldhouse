---
"@fieldhouse/core": minor
"@fieldhouse/fan": minor
"@fieldhouse/league": minor
---

Add `BoxScore` to the fan pack: a game's `LineScore`, then each team's players in `StatTable`s built from the adapter's stat catalog.

- **Tables:** there's one table per catalog group, holding the lines that have a stat in it and only the stats some line has. Groups that cover the same players share a table, so MLB gets batting and pitching tables per team and NBA gets one table per team.
- **Rows:** each row names the player and their position.
- **Freshness:** stale or reconnecting data is labelled in words.
- **Spoilers:** a hidden game shows one `SpoilerShield` for the whole box score.

Core adds the public `StatLine` (a player's stats for one game, by catalog key) and `BoxScoreLines` (each side's lines) types. The league adds `mlbBoxScores` and `nbaBoxScores` for the live and final fixture games. They add up to each game's line score and clock: runs, hits, walks, strikeouts and outs for MLB, and points, minutes and shooting for NBA.
