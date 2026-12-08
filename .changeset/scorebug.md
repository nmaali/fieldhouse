---
"@fieldhouse/core": minor
"@fieldhouse/themes": minor
---

Add `Scorebug`: game state and period, each team's score in its team theme (`data-side`, code and crest), and the adapter's situation, with per-team items in the team's row. Scores change through `ValueChange` and are announced via `LiveRegion`; a hidden game shows `SpoilerShield`; stale live data is dimmed (dashed frame, gray-11 scores) and labelled. Core gains `scoreAnnouncement`, which words score changes and marks lead changes, ties and the final as important.
