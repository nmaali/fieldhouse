---
"@fieldhouse/sports": minor
"@fieldhouse/themes": minor
---

Add `LineScore`: score by period, then the total and the sport's extras (R-H-E), as a table with column and row headers and tabular figures. Columns come from the adapter, so extra innings and overtime add their own; a hidden game shows `SpoilerShield` instead. `ScoreParts` gains `columnNames` and `totalName`, and `ScoreExtra` gains `name`: full names for screen readers ("1st inning", "Overtime", "Runs", "Hits").
