# @fieldhouse/core

The platform-neutral core of [Fieldhouse](https://github.com/nmaali/fieldhouse). It has no React and no DOM, so every renderer and pack builds on it. It holds:

- **Data types:** `Team`, `Player`, `Game`, `Play`, `StatLine`, `StandingsRow`, `Lineup` and the rest. Components take your data through these types.
- **The spoiler store:** whether a game's outcome is shown, with the modes `revealed`, `hidden` and `per-game`.
- **The freshness store:** whether a game's live data is `live`, `stale`, `reconnecting`, `final` or `suspended`.
- **Helpers:** an announcer for screen readers, a game clock, score-change tracking, and table sorting and ranking.

## Install

```sh
pnpm add @fieldhouse/core
```

## Usage

Fieldhouse never fetches anything. Your data feed updates the stores, and the components follow them:

```ts
import { createFreshnessStore, createSpoilerStore } from "@fieldhouse/core";

const spoilers = createSpoilerStore({ mode: "per-game", hiddenGames: ["g1"] });
const freshness = createFreshnessStore({ staleAfter: 30_000 });

// Each update from your feed marks the game's data fresh.
freshness.update("g1");
// The feed dropped: every live game says it's reconnecting.
freshness.setConnection("reconnecting");
// The game ended.
freshness.markFinal("g1");

spoilers.reveal("g1");
```

On the web, pass both stores to `SportsProvider` from `@fieldhouse/themes`.

## License

MIT. See [LICENSE](./LICENSE).
