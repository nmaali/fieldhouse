---
"@fieldhouse/themes": patch
---

`VirtualTable` makes the cells of its pinned first column `rowheader`s instead of `gridcell`s, so screen readers name the row (the player or team) with each of its cells. `StatTable`'s row header column gets this too, and its cell styles and focus ring now cover `[role='rowheader']`. Keyboard navigation, sorting, pinning and virtualization are unchanged. Styles that target `[role='gridcell']` to reach the first column should also match `[role='rowheader']`.
