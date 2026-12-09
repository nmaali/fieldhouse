# @fieldhouse/themes

## 0.2.0

### Minor Changes

- f268a22: A dropped live feed is announced once.
  
  - **`@fieldhouse/themes`:** `SportsProvider` says "Live updates paused. Reconnecting." politely, once each time the freshness store's connection goes to `reconnecting`. Before, a screen reader user heard nothing when the feed dropped, because every live game goes quiet while reconnecting.
  - **`@fieldhouse/core`:** `FreshnessStore.connection()` reports the transport's state. `Announcer.announceStatus(text)` announces something about the feed rather than a game, politely and right away; no game's silence holds it back.

### Patch Changes

- Updated dependencies [f268a22]
  - @fieldhouse/core@0.2.0

## 0.1.0

### Minor Changes

- 2e76bd3: Add `GameClock`: `createGameClock` and `formatClock` in core (runs between readings on server time, holds during stoppages, freezes on demand), and a `GameClock` compound in the web renderer that reads the adapter's clock, freezes while data is stale or reconnecting, and renders nothing for clockless sports.
- 40d675d: Add `LineScore`: score by period, then the total and the sport's extras (R-H-E), as a table with column and row headers and tabular figures. Columns come from the adapter, so extra innings and overtime add their own; a hidden game shows `SpoilerShield` instead. `ScoreParts` gains `columnNames` and `totalName`, and `ScoreExtra` gains `name`: full names for screen readers ("1st inning", "Overtime", "Runs", "Hits").
- ad0c301: Add `LiveBadge` and `PeriodIndicator`. `LiveBadge` shows a game state as a text label and dot in its `--fh-sports-state-*` color; given a `gameId`, a live game also reads "Stale" or "Reconnecting". `PeriodIndicator` words the period through the sport adapter's `formatPeriod`, showing the short form and giving screen readers the long one, and sets `data-extra` and `data-segment`.
- 679a8fa: Add live announcements: `createAnnouncer` in core (throttled, merged per game, important events first, silent games dropped) and, in the web renderer, a `LiveRegion` that `SportsProvider` renders once, with `useAnnounce()` for components.
- 093bcd7: Add `MatchCard`: one game as a card in three variants from its status. `scheduled` (and postponed) shows teams and the start time in a `<time>`; `live` (and delayed, suspended) shows score, period and situation; `final` shows the final score, a final badge and the winner (bold, a marker and "Winner" for screen readers). Teams always show; scores, situation and the winner hide behind `SpoilerShield`. Stale live data is dimmed and labelled.
- 195cf40: Add `PlayerListRow` for waiver and free-agent lists.
  
  - **`PlayerSummary`:** a player in one line: name, then position and team as codes, read in full ("Wren Halloway, Shortstop, Harbor Gulls"). Fits a list row or `StatTable`'s row header.
  - **`PlayerListRow`:** a list item with the summary, the player's `ProjectionCell` and an action slot the app fills (e.g. "Add"). Points follow the projection's game; the projection always shows.
  - **`projectionColumn()`:** a `StatTable` column of `ProjectionCell`s, sorted by projection.
  - **`StatTable`:** takes `leadingColumns`, the app's own columns between the row header and the stats, sortable like stats.
  - **League fixtures:** each fantasy fixture gains `freeAgents`, one unrostered player per fixture team with a projection.
- 711a55b: Add `Scorebug`: game state and period, each team's score in its team theme (`data-side`, code and crest), and the adapter's situation, with per-team items in the team's row. Scores change through `ValueChange` and are announced via `LiveRegion`; a hidden game shows `SpoilerShield`; stale live data is dimmed (dashed frame, gray-11 scores) and labelled. Core gains `scoreAnnouncement`, which words score changes and marks lead changes, ties and the final as important.
- 7ef7744: Add `SportsProvider` (with `useSpoiler`, `useFreshness`, `useSpoilerStore` and `useFreshnessStore`) and `SpoilerShield`, the default hidden treatment with tap-to-reveal for one game. `@fieldhouse/core` now resolves for `require` as well as `import`.
- 16df3f1: Add sports type tokens: score and clock font roles, a score size above Radix's scale and a score line height. Numbers under `.radix-themes` now use tabular figures by default.
- 7e987b0: Add `StatTable`: `VirtualTable` for box scores and leaderboards. It has a column per catalog stat, headed by its abbreviation (the full label follows for screen readers), written with `formatStat`, and sorted in its better direction first, with optional ranks and column picker. A box score hides behind `SpoilerShield` when given a `gameId`. Closes phase 2: `SportAdapter` is frozen by ADR 0009, and a type test pins its shape.
- 54284d5: Add `TeamCrest`: shows an app-supplied logo named by the team, or the team code on the team's theme color (`--accent-9` with `--accent-contrast`, 4.5:1 or more) when there is no logo or it fails to load. Takes the core `Team` type; `decorative` hides it when the team name is already shown.
- 57a9018: Add the `Ticker` primitive: a scrolling row of games or headlines, in parts (`Ticker.Root`, `Viewport`, `List`, `Item`, `Pause`), each with `asChild`.
  
  - **Pausing:** it pauses while the pointer is over the viewport, while focus is in it, and from `Ticker.Pause`, a toggle button with `aria-pressed`. Reduced motion turns the pause on; the user can turn it off.
  - **Keyboard:** the list is one tab stop, with arrow keys, Home and End between items.
  - **Looping:** while the list overflows, an inert, hidden copy follows it so the scroll loops without a gap.
  - **State:** `data-state` is `playing`, `paused` or `idle`.
  - **No `aria-live`:** the ticker is never announced.
  - **Styles:** its only styles are the row and the clipping it needs to work.
- 93e222d: Add `ValueChange`, a headless primitive that marks a value that just changed with `data-change="up" | "down" | "flat"`, and its core logic (`createChangeTracker`, `directionOf`). Core also exports `runtimeTimers`.
- 6d42de2: Add `VirtualTable` (Root, Grid, ColumnPicker): a headless WAI-ARIA data grid that mounts only visible rows, pins the header and first column, sorts with competition ranks, and hides columns. Its logic (`sortAndRank`, `visibleRange`, `moveFocus`) lives in core.

### Patch Changes

- 195cf40: `VirtualTable` stays one tab stop when its cells hold buttons, links or form fields, such as `SpoilerShield`'s reveal button or `projectionColumn()` while scores are hidden. Only the active cell's widget is tabbable, in place of the cell; the rest leave the tab order. Arrow keys, Home/End and Page Up/Down land on a cell's widget, and Enter or Space presses it. When a widget appears or goes away (a reveal), the tab stop follows without the grid rendering.
- 57c9284: `VirtualTable` makes the cells of its pinned first column `rowheader`s instead of `gridcell`s, so screen readers name the row (the player or team) with each of its cells. `StatTable`'s row header column gets this too, and its cell styles and focus ring now cover `[role='rowheader']`. Keyboard navigation, sorting, pinning and virtualization are unchanged. Styles that target `[role='gridcell']` to reach the first column should also match `[role='rowheader']`.
- Updated dependencies [dd19f3b]
- Updated dependencies [bbabf61]
- Updated dependencies [1a178ac]
- Updated dependencies [3ac7689]
- Updated dependencies [91d8343]
- Updated dependencies [283844e]
- Updated dependencies [4637217]
- Updated dependencies [b11ef82]
- Updated dependencies [8b94497]
- Updated dependencies [8bd2cb4]
- Updated dependencies [2e76bd3]
- Updated dependencies [40d675d]
- Updated dependencies [679a8fa]
- Updated dependencies [6daad98]
- Updated dependencies [711a55b]
- Updated dependencies [7ef7744]
- Updated dependencies [7e987b0]
- Updated dependencies [93e222d]
- Updated dependencies [6d42de2]
  - @fieldhouse/core@0.1.0
  - @fieldhouse/sports@0.1.0
