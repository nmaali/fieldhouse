---
"@fieldhouse/core": minor
"@fieldhouse/league": minor
"@fieldhouse/sports": minor
"@fieldhouse/fan": minor
"@fieldhouse/tokens": minor
"@fieldhouse/themes": minor
---

Field and court illustrations in a stadium view (ADR 0014, #109). `@fieldhouse/sports` adds `projectSurface` and optional `SurfaceGeometry.markings`; all six adapters supply markings, and MLB's surface is now in feet with the outfield, so its landmark values changed. `@fieldhouse/fan` adds `SurfaceView`, draws `LiveShotChart` in the stadium view, adds `Diamond view="field"`, and adds `LiveSurface` (runners in the batting team's color through optional `OccupiedPoint.side`), which follows the live action one shot or play at a time. `SportAdapter` gains optional `spots?(state)`; football returns the line of scrimmage, the line to gain and the ball. `@fieldhouse/tokens` adds `--fh-sports-surface-line` and `--fh-sports-surface-area`, neutral, with lines at 3:1.

`PlayByPlay` now shows only each play's time and text, on neutral rows. The team, "Scoring play" and the score are still there for screen readers.

Player avatars: `@fieldhouse/core` adds optional `Player.photo` and `Play.playerId`. `PlayByPlay` takes an optional `players` list and shows the play's player avatar; `BoxScore` shows one beside each name, on one line. Without a photo the avatar is a placeholder with the player's initials. `@fieldhouse/league` fixture plays now carry `playerId`.

`Scorebug` gains `layout="split"`: the teams face each other across the period, with larger scores toward the middle and each crest at its outer edge. `stacked` stays the default. The reading order is unchanged.
