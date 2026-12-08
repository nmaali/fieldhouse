# @fieldhouse/sports

Sport adapters for [Fieldhouse](https://github.com/nmaali/fieldhouse). An adapter is a pure-TypeScript description of a sport's game model: its periods, clock, score, live situation, positions, playing surface and stat catalog. Components never hard-code a sport. They read the adapter, so one component draws baseball or basketball.

It ships `mlb` and `nba`.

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
import { formatStat, mlb, nba } from "@fieldhouse/sports";

mlb.positions.find((p) => p.code === "SS")?.name; // "Shortstop"
nba.periods.name.other; // "quarters"
formatStat("average", 0.3125); // ".313"
```

For another sport, implement `SportAdapter<State>` with your own game state type. Components draw whatever the adapter describes. Where an adapter lacks something, such as a clock or counts, those components draw nothing.

## License

MIT. See [LICENSE](./LICENSE).
