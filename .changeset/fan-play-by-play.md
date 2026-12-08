---
"@fieldhouse/core": minor
"@fieldhouse/fan": minor
"@fieldhouse/league": minor
---

Add `PlayByPlay` to the fan pack: a game's plays in order, each with its time and team in the team's colors. Scoring plays say "Scoring play" and give the score after them. New plays marked important (a lead change, the final out) are announced through `LiveRegion`, and plays already there on first render are not; turn announcing off with `announce={false}` when another component announces the game. It hides behind one reveal button while the game is hidden, stays quiet while hidden or stale, and labels stale data.

Core gains the `Play` type (text, optional time and side, a scoring flag, the score after, and an importance flag). The league gains `mlbPlays` and `nbaPlays` for the live and final fixture games, whose scores agree with each game's line score.
