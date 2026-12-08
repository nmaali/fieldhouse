---
"@fieldhouse/fan": minor
---

Add `FixtureList` to the fan pack: games grouped by day (a calendar date in the `timeZone` you pass, or the user's), each day under its own heading and section, each game as the `MatchCard` variant its status calls for: scheduled with its start time, live or final. Each game brings its own adapter through `fixture(adapter, game)`, which checks the pair's types, so one list mixes MLB and NBA games with no sport branching. Spoilers and freshness follow each game, as `MatchCard` does. Set `headingLevel` to fit the page's outline, and `playerName` to name players in live situations.
