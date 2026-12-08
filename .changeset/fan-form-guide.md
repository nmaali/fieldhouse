---
"@fieldhouse/core": minor
"@fieldhouse/fan": minor
"@fieldhouse/league": minor
---

Add `FormGuide` to the fan pack: a team's recent results, oldest first, each as a W, L or D letter on the outcome tokens (text, never color alone), read in full ("Win, 5–3, Apr 1, vs Harbor Gulls"). Each result follows its own game's spoiler setting: a hidden result shows "?" as its own reveal button, while the others stay as they are.

Core gains the `TeamResult` type (game, outcome, and optional opponent, venue, score and date). The league gains `mlbForm` and `nbaForm`, the last five results of every standings team, ending on its standings streak.
