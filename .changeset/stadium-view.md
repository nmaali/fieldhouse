---
"@fieldhouse/sports": minor
"@fieldhouse/fan": minor
"@fieldhouse/tokens": minor
---

Field and court illustrations in a stadium view (ADR 0014, #109). `@fieldhouse/sports` adds `projectSurface` and optional `SurfaceGeometry.markings`; MLB, NBA, football and soccer supply markings, and MLB's surface is now in feet with the outfield, so its landmark values changed. `@fieldhouse/fan` adds `SurfaceView`, draws `LiveShotChart` in the stadium view, and adds `Diamond view="field"`. `@fieldhouse/tokens` adds `--fh-sports-surface-line` and `--fh-sports-surface-area`, neutral, with lines at 3:1.
