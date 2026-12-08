---
"@fieldhouse/themes": patch
---

`VirtualTable` stays one tab stop when its cells hold buttons, links or form fields, such as `SpoilerShield`'s reveal button or `projectionColumn()` while scores are hidden. Only the active cell's widget is tabbable, in place of the cell; the rest leave the tab order. Arrow keys, Home/End and Page Up/Down land on a cell's widget, and Enter or Space presses it. When a widget appears or goes away (a reveal), the tab stop follows without the grid rendering.
