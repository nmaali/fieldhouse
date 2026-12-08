---
"@fieldhouse/core": minor
"@fieldhouse/themes": minor
---

Add `GameClock`: `createGameClock` and `formatClock` in core (runs between readings on server time, holds during stoppages, freezes on demand), and a `GameClock` compound in the web renderer that reads the adapter's clock, freezes while data is stale or reconnecting, and renders nothing for clockless sports.
