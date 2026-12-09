# @fieldhouse/league

An invented league for [Fieldhouse](https://github.com/nmaali/fieldhouse) demos and tests. It has 30 teams, with colors chosen to be hard to theme, plus their players, games, plays, box scores, standings, form and fantasy rosters, for baseball and basketball. It also has scheduled, live and final games for American football, soccer and hockey (`footballGames`, `soccerGames`, `hockeyGames`), and invented tennis players with matches (`tennisPlayers`, `tennisMatches`).

None of it is real: no real league, team or player names, colors or logos. Fieldhouse components never import this package. You pass its data in through the `@fieldhouse/core` types, the same way you'd pass your own.

## Install

```sh
pnpm add -D @fieldhouse/league
```

## Usage

```tsx
import { GameWidget } from "@fieldhouse/fan";
import { league, mlbGames } from "@fieldhouse/league";
import { mlb } from "@fieldhouse/sports";

league.length; // 30 teams
<GameWidget adapter={mlb} game={mlbGames.live} />;
```

## License

MIT. See [LICENSE](./LICENSE).
