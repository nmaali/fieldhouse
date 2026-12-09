---
"@fieldhouse/core": minor
"@fieldhouse/themes": patch
"@fieldhouse/fan": minor
"@fieldhouse/league": minor
---

Cover the new sports across the fan pack (ADR 0013). `@fieldhouse/core` adds optional `Team.kind` and `Team.members` for players and pairs, `Game.neutral`, `StandingsRow.otLosses`, `goalsFor` and `goalsAgainst`, `TeamResult.extra`, and `formatMatchup`, `hasHost` and `entrantName`, so matchups read "vs" for players and neutral venues. `@fieldhouse/themes` and `@fieldhouse/fan` name matchups with `formatMatchup`. `@fieldhouse/fan`'s points rule takes an `otLoss` value, `Standings` shows OTL, GF, GA and GD columns when rows have them, `FormGuide` marks losses past regulation "OTL", and `PlayerCard` leaves out an empty position and a player's own side. `@fieldhouse/league` adds rosters, box scores, plays, standings, form and fantasy fixtures for football, soccer and hockey, shots for soccer and hockey, and players, match stats, plays and form for tennis.
