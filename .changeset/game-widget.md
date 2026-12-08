---
"@fieldhouse/fan": minor
---

Add `GameWidget` to the fan pack: a whole game at glance density (or another `density`). It shows the `Scorebug`, which gives state, period, score and the adapter's situation in text. A scheduled game adds its start as a `<time>`. A live game adds the bases and counts (`Diamond`, `CountIndicator`; drawn for the eye, since the scorebug says them) and the clock (`GameClockDisplay`). Whatever the adapter lacks renders nothing, so there is no sport branching. While the game is hidden, the score sits behind the scorebug's one reveal button and the bases and counts disappear; the clock stays. Stale data dims the picture and is labelled.
