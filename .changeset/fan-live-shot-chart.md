---
"@fieldhouse/core": minor
"@fieldhouse/fan": minor
"@fieldhouse/league": minor
---

Add `LiveShotChart` to the fan pack: each shot drawn by hand in SVG on the adapter's surface, a filled circle when made and a cross when missed, in its team's colors. Each team's makes and attempts are given in words, and a "Shot list" disclosure holds a table of every shot (time, team, player, shot, result, points) as the chart's text equivalent. It is sport-neutral: it draws whatever surface the adapter describes. It hides behind one reveal button while the game is hidden and labels stale data.

Core gains the `Shot` type (shooter, team, position in surface units, made, and optional points, kind and time). The league gains `nbaShots`, sample shots for the NBA live and final fixture games.
