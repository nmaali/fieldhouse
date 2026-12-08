---
"@fieldhouse/core": minor
"@fieldhouse/fan": minor
"@fieldhouse/league": minor
---

Add `AtBat` to the fan pack: the batter against the pitcher, each on their team's side, and the current at-bat's pitches as a numbered list with each result in words. The batter and pitcher come from the adapter's existing "batter" and "pitcher" situation items, so the adapter is unchanged. It hides behind one reveal button while the game is hidden and labels stale data.

Core gains the `PitchEvent` type (result, call, and optional type and speed). The league gains `mlbPitches`, pitch sequences for the live fixture games that add up to each game's count.
