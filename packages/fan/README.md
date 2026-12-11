# @fieldhouse/fan

The fan and fantasy pack for [Fieldhouse](https://github.com/nmaali/fieldhouse): game, league and fantasy components for sports apps. Each component reads the sport from an adapter, so one component draws a baseball, basketball, football, soccer, hockey or tennis game. Each one also follows the app's spoiler and freshness settings.

## Install

```sh
pnpm add @fieldhouse/fan @fieldhouse/themes @fieldhouse/tokens @fieldhouse/sports @fieldhouse/core
```

Needs React 19.

## Set up

Load the styles once, with the themes styles before the pack's:

```ts
import "@fieldhouse/themes/styles.css";
import "@fieldhouse/tokens/tokens.css";
import "@fieldhouse/fan/styles.css";
```

Then wrap the app in `Theme` and `SportsProvider`. The provider holds the spoiler and freshness stores. Your own data feed updates them, since Fieldhouse never fetches anything.

```tsx
import type { Game } from "@fieldhouse/core";
import { GameWidget } from "@fieldhouse/fan";
import { type MlbState, mlb } from "@fieldhouse/sports";
import { SportsProvider, Theme } from "@fieldhouse/themes";

export function Sidebar({ game }: { game: Game<MlbState> }) {
  return (
    <Theme>
      <SportsProvider>
        <GameWidget adapter={mlb} game={game} />
      </SportsProvider>
    </Theme>
  );
}
```

## Components

| Component | What it shows |
| --- | --- |
| `GameWidget` | One whole game for a sidebar: the scorebug, then the start time or the live picture |
| `BoxScore` | Each team's player stat lines, from the adapter's stat catalog |
| `PlayByPlay` | The plays in order: each time and play on a neutral row, with the team, scoring and score in words for screen readers |
| `Standings` | A league table per division or conference, sortable from each header, with ties marked |
| `FormGuide` | A team's recent results |
| `FixtureList` | Games grouped by day |
| `PlayerCard` | A photo slot, number, position and key stats |
| `GameClockDisplay` | The game clock, and the shot clock where the sport has one |
| `CountIndicator` | The sport's counts, such as balls, strikes and outs |
| `LiveShotChart` | Shots on the adapter's playing surface, in the stadium view |
| `LiveSurface` | The live action on the adapter's surface, one moment at a time: the latest shot, the adapter's live spots (football's line of scrimmage and line to gain) and runners. It follows the feed |
| `SurfaceView` | The adapter's surface in the stadium view (ADR 0014), with any markers you place on it |
| `Diamond`, `AtBat` | Baseball: runners on base (a compact icon, or the whole field with `view="field"`); batter against pitcher, with the pitch sequence |
| `BonusIndicator`, `RunCallout` | Basketball: the bonus; the current scoring run |
| `DownAndDistance` | American football: down and distance for the team with the ball, and the red zone |
| `CardTally` | Soccer: a team's red and yellow cards |
| `PowerPlayIndicator` | Hockey: the power play, with the time left as of the latest update |
| `ServeIndicator` | Tennis: who is serving, and break point |
| `MatchupScore`, `ProjectionCell` | Fantasy: a head-to-head matchup; points against projection |
| `PlayerListRow`, `PlayerSummary`, `projectionColumn` | Fantasy: waiver and free-agent lists |
| `RosterBuilder` | Fantasy: placing players into lineup slots, by keyboard or pointer |

A component that shows an outcome hides it behind a reveal button while spoilers hide the game. That includes what it announces to screen readers. While a game's live data is stale or reconnecting, its components say so in text.

## Logic without React

`@fieldhouse/fan/logic` holds the pack's rules with no DOM and no React: standings ranking, fantasy totals and lineup rules. Use it on a server, in tests or from a native renderer.

```ts
import { canPlace, rankStandings } from "@fieldhouse/fan/logic";
```

## Data

Fieldhouse ships no data feeds and no real league data. Pass your own licensed data through the `@fieldhouse/core` types. For demos and tests, `@fieldhouse/league` has an invented league.

## Dependencies

`RosterBuilder`'s keyboard and drag behavior comes from `@ui-sdk/core` and `@ui-sdk/react`. Those are pinned to `0.1.0-beta.24` while ui-sdk is in beta ([ADR 0011](https://github.com/nmaali/fieldhouse/blob/main/docs/adr/0011-ui-sdk-web-behavior-layer.md)). You don't need ui-sdk's CSS.

## License

MIT. See [LICENSE](./LICENSE).
