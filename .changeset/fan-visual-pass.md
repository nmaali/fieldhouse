---
"@fieldhouse/fan": patch
---

Visual fixes from a pass over the fan pack:

- **`Standings`:** the stat columns line up from one group's table to the next. Each stat column now has a width that fits its longest value, so the team column takes the spare room in every group.
- **`PlayerCard`:** a team name that wraps no longer leaves a stray "·" at the end of the line above. Each dot now wraps with the part it introduces, and the dot at the start of a line is clipped.
- **`GameWidget`:** the widget is the one frame. The scorebug inside drops its own border and minimum width, so it no longer sticks out past the card's edge. While live data is stale or reconnecting, the widget's frame turns dashed, and the article carries `data-stale`. A sport with no bases or counts, such as basketball, now starts its clock row at the start, not alone at the end.
