---
"@fieldhouse/themes": minor
---

Add `LiveBadge` and `PeriodIndicator`. `LiveBadge` shows a game state as a text label and dot in its `--fh-sports-state-*` color; given a `gameId`, a live game also reads "Stale" or "Reconnecting". `PeriodIndicator` words the period through the sport adapter's `formatPeriod`, showing the short form and giving screen readers the long one, and sets `data-extra` and `data-segment`.
