---
"@fieldhouse/sports": minor
"@fieldhouse/fan": minor
---

Start the fan pack, `@fieldhouse/fan` (ADR 0006), with `CountIndicator`. It shows the adapter's counts (balls, strikes and outs in baseball) as a label, the number and filled marks, with the whole count in words for screen readers. With a `gameId` it dims and labels stale data and hides behind `SpoilerShield` while the game is hidden. Import its styles with `@fieldhouse/fan/styles.css`.

Sports adds the optional `counts?(state)` adapter member and the `CountItem` type (logged in ADR 0009). MLB returns balls, strikes and outs; NBA leaves it out.
