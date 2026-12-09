# @fieldhouse/sports

Sport adapters for [Fieldhouse](https://github.com/nmaali/fieldhouse). An adapter is a pure-TypeScript description of a sport's game model: its periods, clock, score, live situation, positions, playing surface and stat catalog. Components never hard-code a sport. They read the adapter, so one component draws baseball, basketball or any other sport.

It ships six adapters:

| Adapter | Sport | Periods | Clock |
| --- | --- | --- | --- |
| `mlb` | Baseball | 9 innings, top and bottom | None |
| `nba` | Basketball | 4 quarters, overtimes | Counts down, 24-second shot clock |
| `football` | American football | 4 quarters, overtimes | Counts down, 40-second play clock |
| `soccer` | Soccer | 2 halves, extra time, penalties | Counts up from kickoff |
| `hockey` | Ice hockey | 3 periods, overtimes, shootout | Counts down |
| `tennis` | Tennis, best of 3 (`createTennis({ bestOf: 5 })` for best of 5) | Sets | None |

Ids are plain sport names, never a league's name (ADR 0008). Tennis has players, not teams: pass each player or doubles pair as the game's `home` or `away` `Team`, with the given name as `city` and the family name as `name` (ADR 0012).

## Install

```sh
pnpm add @fieldhouse/sports
```

## Usage

Pass an adapter to a component, along with a game whose state fits it:

```tsx
import { GameWidget } from "@fieldhouse/fan";
import { mlb } from "@fieldhouse/sports";

<GameWidget adapter={mlb} game={game} />;
```

Or read it directly:

```ts
import { formatStat, mlb, nba, soccer } from "@fieldhouse/sports";

mlb.positions.find((p) => p.code === "SS")?.name; // "Shortstop"
nba.periods.name.other; // "quarters"
soccer.clock?.direction; // "up"
formatStat("average", 0.3125); // ".313"
```

For another sport, implement `SportAdapter<State>` with your own game state type. Components draw whatever the adapter describes. Where an adapter lacks something, such as a clock or counts, those components draw nothing.

## License

MIT. See [LICENSE](./LICENSE).
