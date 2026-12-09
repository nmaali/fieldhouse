# @fieldhouse/fan

## 0.1.1

### Patch Changes

- f268a22: `RosterBuilder` no longer repeats itself when a player is picked up from a slot named after their position: "Picked up Cass Reed, Catcher." instead of "Picked up Cass Reed, Catcher, from Catcher." From any other slot, the slot is still named.
- Updated dependencies [f268a22]
  - @fieldhouse/core@0.2.0
  - @fieldhouse/themes@0.2.0

## 0.1.0

### Minor Changes

- dd19f3b: Add `AtBat` to the fan pack: the batter against the pitcher, each on their team's side, and the current at-bat's pitches as a numbered list with each result in words. The batter and pitcher come from the adapter's existing "batter" and "pitcher" situation items, so the adapter is unchanged. It hides behind one reveal button while the game is hidden and labels stale data.
  
  Core gains the `PitchEvent` type (result, call, and optional type and speed). The league gains `mlbPitches`, pitch sequences for the live fixture games that add up to each game's count.
- bbabf61: Add `BonusIndicator` and `RunCallout` to the fan pack for NBA games. `BonusIndicator` shows "Bonus" on a team's side while the adapter reports that team in the bonus. `RunCallout` shows the current run ("FLG 12–0 run") on the running team's side, in its team theme. Both name the team for screen readers ("Harbor Gulls: 12–0 run"). They read the adapter's "bonus" and "run" situation items, so a sport without them renders nothing. They dim and label stale data, and render nothing for final games or while a game is hidden in spoiler mode: a reveal button appearing would itself give the bonus or run away. Both take the whole `game` and need a `SportsProvider`.
  
  Sports writes NBA runs with an en dash ("10–2", "10–2 run").
- 1a178ac: Add `BoxScore` to the fan pack: a game's `LineScore`, then each team's players in `StatTable`s built from the adapter's stat catalog.
  
  - **Tables:** there's one table per catalog group, holding the lines that have a stat in it and only the stats some line has. Groups that cover the same players share a table, so MLB gets batting and pitching tables per team and NBA gets one table per team.
  - **Rows:** each row names the player and their position.
  - **Freshness:** stale or reconnecting data is labelled in words.
  - **Spoilers:** a hidden game shows one `SpoilerShield` for the whole box score.
  
  Core adds the public `StatLine` (a player's stats for one game, by catalog key) and `BoxScoreLines` (each side's lines) types. The league adds `mlbBoxScores` and `nbaBoxScores` for the live and final fixture games. They add up to each game's line score and clock: runs, hits, walks, strikeouts and outs for MLB, and points, minutes and shooting for NBA.
- 3ac7689: Start the fan pack, `@fieldhouse/fan` (ADR 0006), with `CountIndicator`. It shows the adapter's counts (balls, strikes and outs in baseball) as a label, the number and filled marks, with the whole count in words for screen readers. With a `gameId` it dims and labels stale data and hides behind `SpoilerShield` while the game is hidden. Import its styles with `@fieldhouse/fan/styles.css`.
  
  Sports adds the optional `counts?(state)` adapter member and the `CountItem` type (logged in ADR 0009). MLB returns balls, strikes and outs; NBA leaves it out.
- 91d8343: Add `Diamond` to the fan pack: runners on base drawn on the adapter's surface geometry, filled when occupied and outlined when empty, with the adapter's sentence ("Runners on 1st and 3rd") for screen readers. With a `gameId` it dims and labels stale data and hides behind `SpoilerShield` while the game is hidden.
  
  Sports adds the optional `occupancy?(state)` adapter member with the `Occupancy` and `OccupiedPoint` types (logged in ADR 0009). MLB returns the three bases; NBA leaves it out.
- e355919: Add `FixtureList` to the fan pack: games grouped by day (a calendar date in the `timeZone` you pass, or the user's), each day under its own heading and section, each game as the `MatchCard` variant its status calls for: scheduled with its start time, live or final. Each game brings its own adapter through `fixture(adapter, game)`, which checks the pair's types, so one list mixes MLB and NBA games with no sport branching. Spoilers and freshness follow each game, as `MatchCard` does. Set `headingLevel` to fit the page's outline, and `playerName` to name players in live situations.
- 283844e: Add `FormGuide` to the fan pack: a team's recent results, oldest first, each as a W, L or D letter on the outcome tokens (text, never color alone), read in full ("Win, 5–3, Apr 1, vs Harbor Gulls"). Each result follows its own game's spoiler setting: a hidden result shows "?" as its own reveal button, while the others stay as they are.
  
  Core gains the `TeamResult` type (game, outcome, and optional opponent, venue, score and date). The league gains `mlbForm` and `nbaForm`, the last five results of every standings team, ending on its standings streak.
- 989b68f: Add `GameClockDisplay` to the fan pack: the phase 2 `GameClock` styled for a game screen. It shows the game clock in the clock face (`--fh-font-family-clock`) and, while it's on, the shot clock in an outlined box labelled "Shot", sized by the density tokens. While the game's data is stale or reconnecting the clock freezes, dims, and shows "Stale" or "Reconnecting" in words. It renders nothing for clockless sports, and it stays visible in spoiler mode, since a clock carries no score. Takes `GameClock.Root`'s props (`adapter`, `state`, `gameId`, `asOf`, `serverOffset`) and needs a `SportsProvider`.
- 4637217: Add `LiveShotChart` to the fan pack: each shot drawn by hand in SVG on the adapter's surface, a filled circle when made and a cross when missed, in its team's colors. Each team's makes and attempts are given in words, and a "Shot list" disclosure holds a table of every shot (time, team, player, shot, result, points) as the chart's text equivalent. It is sport-neutral: it draws whatever surface the adapter describes. It hides behind one reveal button while the game is hidden and labels stale data.
  
  Core gains the `Shot` type (shooter, team, position in surface units, made, and optional points, kind and time). The league gains `nbaShots`, sample shots for the NBA live and final fixture games.
- b11ef82: Add `PlayByPlay` to the fan pack: a game's plays in order, each with its time and team in the team's colors. Scoring plays say "Scoring play" and give the score after them. New plays marked important (a lead change, the final out) are announced through `LiveRegion`, and plays already there on first render are not; turn announcing off with `announce={false}` when another component announces the game. It hides behind one reveal button while the game is hidden, stays quiet while hidden or stale, and labels stale data.
  
  Core gains the `Play` type (text, optional time and side, a scoring flag, the score after, and an importance flag). The league gains `mlbPlays` and `nbaPlays` for the live and final fixture games, whose scores agree with each game's line score.
- 9a34b3e: Add `PlayerCard` to the fan pack: a photo slot the app fills (Fieldhouse bundles no photos; without one the card shows the player's initials, hidden from screen readers), the player's name as a heading that names the card, number, position named by the adapter, and team, and key stats labelled and written from the adapter's stat catalog. Stats from a game in progress take a `gameId`: they hide behind one reveal button while the game is hidden and are labelled when stale, while the rest of the card always shows.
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
- 930cedf: Add `GameWidget` to the fan pack: a whole game at glance density (or another `density`). It shows the `Scorebug`, which gives state, period, score and the adapter's situation in text. A scheduled game adds its start as a `<time>`. A live game adds the bases and counts (`Diamond`, `CountIndicator`; drawn for the eye, since the scorebug says them) and the clock (`GameClockDisplay`). Whatever the adapter lacks renders nothing, so there is no sport branching. While the game is hidden, the score sits behind the scorebug's one reveal button and the bases and counts disappear; the clock stays. Stale data dims the picture and is labelled.
- 195cf40: Add `PlayerListRow` for waiver and free-agent lists.
  
  - **`PlayerSummary`:** a player in one line: name, then position and team as codes, read in full ("Wren Halloway, Shortstop, Harbor Gulls"). Fits a list row or `StatTable`'s row header.
  - **`PlayerListRow`:** a list item with the summary, the player's `ProjectionCell` and an action slot the app fills (e.g. "Add"). Points follow the projection's game; the projection always shows.
  - **`projectionColumn()`:** a `StatTable` column of `ProjectionCell`s, sorted by projection.
  - **`StatTable`:** takes `leadingColumns`, the app's own columns between the row header and the stats, sortable like stats.
  - **League fixtures:** each fantasy fixture gains `freeAgents`, one unrostered player per fixture team with a projection.
- 646250a: Add `RosterBuilder` for fantasy lineups, and the lineup rules in `@fieldhouse/fan/logic`.
  
  - **`RosterBuilder`:** places players into the app's lineup slots. Each slot is a listbox with its own Tab stop. Space or Enter picks a player up, Left and Right carry them through the slots that take them, Up and Down move within a slot, Space or Enter drops, Escape cancels. A pointer can drag them too, and a letter jumps to the slot's next player with that initial. Every step is announced, including who a swap sends back ("Ty Oak placed in Catcher. Cass Reed goes to Bench.") and when no slot that way takes the player. The adapter names positions; the app supplies the slot setup, and Fieldhouse ships no default lineup.
  - **Lineup rules:** `eligible`, `slotOf`, `hasRoom`, `swapPartner`, `canPlace` and `settleMove`, with no DOM. A slot takes a player if it lists their position (`"*"` takes anyone) and has room, or someone there can swap back into the player's slot.
  - **Dependencies:** the pack now depends on `@ui-sdk/core` and `@ui-sdk/react`, pinned to `0.1.0-beta.24` (ADR 0011).

### Patch Changes

- 0e0b420: Visual fixes from a pass over the fan pack:
  
  - **`Standings`:** the stat columns line up from one group's table to the next. Each stat column now has a width that fits its longest value, so the team column takes the spare room in every group.
  - **`PlayerCard`:** a team name that wraps no longer leaves a stray "·" at the end of the line above. Each dot now wraps with the part it introduces, and the dot at the start of a line is clipped.
  - **`GameWidget`:** the widget is the one frame. The scorebug inside drops its own border and minimum width, so it no longer sticks out past the card's edge. While live data is stale or reconnecting, the widget's frame turns dashed, and the article carries `data-stale`. A sport with no bases or counts, such as basketball, now starts its clock row at the start, not alone at the end.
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
- Updated dependencies [ad0c301]
- Updated dependencies [679a8fa]
- Updated dependencies [093bcd7]
- Updated dependencies [6daad98]
- Updated dependencies [195cf40]
- Updated dependencies [711a55b]
- Updated dependencies [7ef7744]
- Updated dependencies [16df3f1]
- Updated dependencies [7e987b0]
- Updated dependencies [54284d5]
- Updated dependencies [57a9018]
- Updated dependencies [93e222d]
- Updated dependencies [195cf40]
- Updated dependencies [57c9284]
- Updated dependencies [6d42de2]
  - @fieldhouse/core@0.1.0
  - @fieldhouse/sports@0.1.0
  - @fieldhouse/themes@0.1.0
