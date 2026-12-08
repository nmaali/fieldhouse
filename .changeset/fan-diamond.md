---
"@fieldhouse/sports": minor
"@fieldhouse/fan": minor
---

Add `Diamond` to the fan pack: runners on base drawn on the adapter's surface geometry, filled when occupied and outlined when empty, with the adapter's sentence ("Runners on 1st and 3rd") for screen readers. With a `gameId` it dims and labels stale data and hides behind `SpoilerShield` while the game is hidden.

Sports adds the optional `occupancy?(state)` adapter member with the `Occupancy` and `OccupiedPoint` types (logged in ADR 0009). MLB returns the three bases; NBA leaves it out.
