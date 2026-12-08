---
"@fieldhouse/sports": patch
"@fieldhouse/themes": minor
---

Add `StatTable`: `VirtualTable` for box scores and leaderboards. It has a column per catalog stat, headed by its abbreviation (the full label follows for screen readers), written with `formatStat`, and sorted in its better direction first, with optional ranks and column picker. A box score hides behind `SpoilerShield` when given a `gameId`. Closes phase 2: `SportAdapter` is frozen by ADR 0009, and a type test pins its shape.
