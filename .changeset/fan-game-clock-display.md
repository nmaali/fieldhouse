---
"@fieldhouse/fan": minor
---

Add `GameClockDisplay` to the fan pack: the phase 2 `GameClock` styled for a game screen. It shows the game clock in the clock face (`--fh-font-family-clock`) and, while it's on, the shot clock in an outlined box labelled "Shot", sized by the density tokens. While the game's data is stale or reconnecting the clock freezes, dims, and shows "Stale" or "Reconnecting" in words. It renders nothing for clockless sports, and it stays visible in spoiler mode, since a clock carries no score. Takes `GameClock.Root`'s props (`adapter`, `state`, `gameId`, `asOf`, `serverOffset`) and needs a `SportsProvider`.
