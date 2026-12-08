---
"@fieldhouse/core": minor
"@fieldhouse/themes": minor
---

Add live announcements: `createAnnouncer` in core (throttled, merged per game, important events first, silent games dropped) and, in the web renderer, a `LiveRegion` that `SportsProvider` renders once, with `useAnnounce()` for components.
