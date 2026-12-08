---
"@fieldhouse/themes": minor
---

Add the `Ticker` primitive: a scrolling row of games or headlines, in parts (`Ticker.Root`, `Viewport`, `List`, `Item`, `Pause`), each with `asChild`.

- **Pausing:** it pauses while the pointer is over the viewport, while focus is in it, and from `Ticker.Pause`, a toggle button with `aria-pressed`. Reduced motion turns the pause on; the user can turn it off.
- **Keyboard:** the list is one tab stop, with arrow keys, Home and End between items.
- **Looping:** while the list overflows, an inert, hidden copy follows it so the scroll loops without a gap.
- **State:** `data-state` is `playing`, `paused` or `idle`.
- **No `aria-live`:** the ticker is never announced.
- **Styles:** its only styles are the row and the clipping it needs to work.
