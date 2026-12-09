# @fieldhouse/core

## 0.2.0

### Minor Changes

- f268a22: A dropped live feed is announced once.
  
  - **`@fieldhouse/themes`:** `SportsProvider` says "Live updates paused. Reconnecting." politely, once each time the freshness store's connection goes to `reconnecting`. Before, a screen reader user heard nothing when the feed dropped, because every live game goes quiet while reconnecting.
  - **`@fieldhouse/core`:** `FreshnessStore.connection()` reports the transport's state. `Announcer.announceStatus(text)` announces something about the feed rather than a game, politely and right away; no game's silence holds it back.

## 0.1.0

### Minor Changes

- dd19f3b: Add `AtBat` to the fan pack: the batter against the pitcher, each on their team's side, and the current at-bat's pitches as a numbered list with each result in words. The batter and pitcher come from the adapter's existing "batter" and "pitcher" situation items, so the adapter is unchanged. It hides behind one reveal button while the game is hidden and labels stale data.
  
  Core gains the `PitchEvent` type (result, call, and optional type and speed). The league gains `mlbPitches`, pitch sequences for the live fixture games that add up to each game's count.
- 1a178ac: Add `BoxScore` to the fan pack: a game's `LineScore`, then each team's players in `StatTable`s built from the adapter's stat catalog.
  
  - **Tables:** there's one table per catalog group, holding the lines that have a stat in it and only the stats some line has. Groups that cover the same players share a table, so MLB gets batting and pitching tables per team and NBA gets one table per team.
  - **Rows:** each row names the player and their position.
  - **Freshness:** stale or reconnecting data is labelled in words.
  - **Spoilers:** a hidden game shows one `SpoilerShield` for the whole box score.
  
  Core adds the public `StatLine` (a player's stats for one game, by catalog key) and `BoxScoreLines` (each side's lines) types. The league adds `mlbBoxScores` and `nbaBoxScores` for the live and final fixture games. They add up to each game's line score and clock: runs, hits, walks, strikeouts and outs for MLB, and points, minutes and shooting for NBA.
- 283844e: Add `FormGuide` to the fan pack: a team's recent results, oldest first, each as a W, L or D letter on the outcome tokens (text, never color alone), read in full ("Win, 5–3, Apr 1, vs Harbor Gulls"). Each result follows its own game's spoiler setting: a hidden result shows "?" as its own reveal button, while the others stay as they are.
  
  Core gains the `TeamResult` type (game, outcome, and optional opponent, venue, score and date). The league gains `mlbForm` and `nbaForm`, the last five results of every standings team, ending on its standings streak.
- 4637217: Add `LiveShotChart` to the fan pack: each shot drawn by hand in SVG on the adapter's surface, a filled circle when made and a cross when missed, in its team's colors. Each team's makes and attempts are given in words, and a "Shot list" disclosure holds a table of every shot (time, team, player, shot, result, points) as the chart's text equivalent. It is sport-neutral: it draws whatever surface the adapter describes. It hides behind one reveal button while the game is hidden and labels stale data.
  
  Core gains the `Shot` type (shooter, team, position in surface units, made, and optional points, kind and time). The league gains `nbaShots`, sample shots for the NBA live and final fixture games.
- b11ef82: Add `PlayByPlay` to the fan pack: a game's plays in order, each with its time and team in the team's colors. Scoring plays say "Scoring play" and give the score after them. New plays marked important (a lead change, the final out) are announced through `LiveRegion`, and plays already there on first render are not; turn announcing off with `announce={false}` when another component announces the game. It hides behind one reveal button while the game is hidden, stays quiet while hidden or stale, and labels stale data.
  
  Core gains the `Play` type (text, optional time and side, a scoring flag, the score after, and an importance flag). The league gains `mlbPlays` and `nbaPlays` for the live and final fixture games, whose scores agree with each game's line score.
- 8b94497: Add `Standings` to the fan pack: a league table rendered as a real `<table>` per group (division or conference), with a caption, column headers and row headers. Every column sorts from its header button, with `aria-sort` saying which. Rows are ranked by winning percentage with games back (the default) or, with a `rule`, by points; rows level on the measure share a rank, shown as "T2" and read as "2, tied". Pass `liveGames` to follow those games' spoiler and freshness settings: it hides behind one reveal button while any is hidden, and labels stale data.
  
  The pack gains its no-DOM logic entry, `@fieldhouse/fan/logic` (ADR 0010), with `rankStandings`, `groupStandings`, `formatWinPercentage` and `formatGamesBack`. It compiles without the DOM or React, and lint and a boundary test keep it that way.
  
  Core gains the `StandingsRow` type (team, wins, losses, and optional ties, group and streak). The league gains `mlbStandings` and `nbaStandings`.
- 8bd2cb4: Add fantasy points and projections.
  
  - **Core types:** `LineupSlot` (a slot and the adapter positions it takes), `Lineup` (player ids by slot id) and `Projection` (projected points, the points so far, and the game they come from).
  - **League fixtures:** `mlbFantasy` and `nbaFantasy`. Each has a slot setup, a head-to-head matchup of two invented fantasy teams drawn from the fixture games, and every starter's projection.
  - **`ProjectionCell`:** a player's points next to their projection.
    - Points mark changes with `ValueChange`. They hide behind a reveal button while their game is hidden and say when they're stale.
    - The projection always shows.
  - **`MatchupScore`:** a head-to-head matchup.
    - Shows each team's points and who leads by how much, in words. Points mark changes with `ValueChange`.
    - Projections always show.
    - The score depends on many games. One reveal button reveals them all, and the score says when any of them is stale.
  - **`/logic`:** `lineupTotals`, `matchupLead`, `leadMargin` and `formatPoints`.
  - **Refactor:** the multi-game spoiler and freshness handling that `Standings` used is now shared with `MatchupScore`. A matchup counts only the games that have produced points: a game not yet started has nothing to spoil and no data to go stale.
- 2e76bd3: Add `GameClock`: `createGameClock` and `formatClock` in core (runs between readings on server time, holds during stoppages, freezes on demand), and a `GameClock` compound in the web renderer that reads the adapter's clock, freezes while data is stale or reconnecting, and renders nothing for clockless sports.
- 679a8fa: Add live announcements: `createAnnouncer` in core (throttled, merged per game, important events first, silent games dropped) and, in the web renderer, a `LiveRegion` that `SportsProvider` renders once, with `useAnnounce()` for components.
- 711a55b: Add `Scorebug`: game state and period, each team's score in its team theme (`data-side`, code and crest), and the adapter's situation, with per-team items in the team's row. Scores change through `ValueChange` and are announced via `LiveRegion`; a hidden game shows `SpoilerShield`; stale live data is dimmed (dashed frame, gray-11 scores) and labelled. Core gains `scoreAnnouncement`, which words score changes and marks lead changes, ties and the final as important.
- 93e222d: Add `ValueChange`, a headless primitive that marks a value that just changed with `data-change="up" | "down" | "flat"`, and its core logic (`createChangeTracker`, `directionOf`). Core also exports `runtimeTimers`.
- 6d42de2: Add `VirtualTable` (Root, Grid, ColumnPicker): a headless WAI-ARIA data grid that mounts only visible rows, pins the header and first column, sorts with competition ranks, and hides columns. Its logic (`sortAndRank`, `visibleRange`, `moveFocus`) lives in core.

### Patch Changes

- 7ef7744: Add `SportsProvider` (with `useSpoiler`, `useFreshness`, `useSpoilerStore` and `useFreshnessStore`) and `SpoilerShield`, the default hidden treatment with tap-to-reveal for one game. `@fieldhouse/core` now resolves for `require` as well as `import`.
