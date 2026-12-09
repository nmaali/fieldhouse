---
"@fieldhouse/core": minor
"@fieldhouse/themes": minor
---

A dropped live feed is announced once.

- **`@fieldhouse/themes`:** `SportsProvider` says "Live updates paused. Reconnecting." politely, once each time the freshness store's connection goes to `reconnecting`. Before, a screen reader user heard nothing when the feed dropped, because every live game goes quiet while reconnecting.
- **`@fieldhouse/core`:** `FreshnessStore.connection()` reports the transport's state. `Announcer.announceStatus(text)` announces something about the feed rather than a game, politely and right away; no game's silence holds it back.
