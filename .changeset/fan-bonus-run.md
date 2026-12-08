---
"@fieldhouse/fan": minor
"@fieldhouse/sports": patch
---

Add `BonusIndicator` and `RunCallout` to the fan pack for NBA games. `BonusIndicator` shows "Bonus" on a team's side while the adapter reports that team in the bonus. `RunCallout` shows the current run ("FLG 12–0 run") on the running team's side, in its team theme. Both name the team for screen readers ("Harbor Gulls: 12–0 run"). They read the adapter's "bonus" and "run" situation items, so a sport without them renders nothing. They dim and label stale data, and render nothing for final games or while a game is hidden in spoiler mode: a reveal button appearing would itself give the bonus or run away. Both take the whole `game` and need a `SportsProvider`.

Sports writes NBA runs with an en dash ("10–2", "10–2 run").
