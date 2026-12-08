# @fieldhouse/themes

The web renderer for [Fieldhouse](https://github.com/nmaali/fieldhouse). It's a fork of [Radix Themes](https://www.radix-ui.com/themes) 3.3.0, with sports components and team colors added. The Radix Themes components work as they do upstream, so see the [Radix Themes docs](https://www.radix-ui.com/themes/docs) for those.

## Install

```sh
pnpm add @fieldhouse/themes @fieldhouse/tokens
```

## Set up

```tsx
import "@fieldhouse/themes/styles.css";
import "@fieldhouse/tokens/tokens.css";
import { SportsProvider, Theme } from "@fieldhouse/themes";
import type { ReactNode } from "react";

export function App({ children }: { children: ReactNode }) {
  return (
    <Theme>
      <SportsProvider>{children}</SportsProvider>
    </Theme>
  );
}
```

`SportsProvider` holds the spoiler and freshness stores, the way `Theme` holds theming. Pass your own stores from `@fieldhouse/core` to drive them from your data feed, or let the provider create them.

## What Fieldhouse adds

| Export | What it is |
| --- | --- |
| `SportsProvider`, `useSpoiler`, `useFreshness`, `useAnnounce` | The spoiler and freshness stores, and live announcements |
| `Scorebug`, `MatchCard`, `LineScore`, `Ticker` | Games at a glance |
| `LiveBadge`, `PeriodIndicator`, `GameClock`, `SituationList` | Game state, period, clock and the sport's live situation |
| `ValueChange`, `LiveRegion` | Score changes, shown and announced |
| `SpoilerShield` | Hides an outcome behind one reveal button |
| `StatTable`, `VirtualTable` | Sortable stat tables, including very long ones |
| `TeamCrest` | The team's logo, if the app supplies one; otherwise its code on its color |

Each component takes the sport as an adapter from `@fieldhouse/sports`. None has sport rules of its own.

## Team colors

The `team`, `home` and `away` accent colors take their palettes from `@fieldhouse/tokens`, which generates them at runtime from a team's brand colors:

```tsx
import { Theme } from "@fieldhouse/themes";
import { createTeamTheme, toAccentCss } from "@fieldhouse/tokens";
import type { ReactNode } from "react";

const css = toAccentCss("team", createTeamTheme("#1f6f8b"));

export function TeamPage({ children }: { children: ReactNode }) {
  return (
    <>
      <style>{css}</style>
      <Theme accentColor="team">{children}</Theme>
    </>
  );
}
```

## Differences from Radix Themes

[`DIVERGED.md`](https://github.com/nmaali/fieldhouse/blob/main/packages/themes/DIVERGED.md) lists every file that differs from upstream, and why.

## License

MIT. Radix Themes is Copyright (c) 2023 WorkOS. Fieldhouse's changes and additions are Copyright (c) 2026 Fieldhouse contributors. See [LICENSE](./LICENSE).
