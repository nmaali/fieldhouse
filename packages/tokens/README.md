# @fieldhouse/tokens

Design tokens for [Fieldhouse](https://github.com/nmaali/fieldhouse), plus runtime team colors. It has:

- **`tokens.css`:** the `--fh-*` custom properties, covering game states and outcomes (live, final, delayed and so on), densities (`glance`, `default`, `analyst`), sports type, spacing and motion.
- **`theme`:** the same tokens as a typed object.
- **Team colors:** 12-step OKLCH color ramps generated from a team's brand colors, with contrast held for text, in light and dark.

## Install

```sh
pnpm add @fieldhouse/tokens
```

## Usage

Load the tokens once:

```ts
import "@fieldhouse/tokens/tokens.css";
```

Turn a team's colors into the `team` accent for `<Theme accentColor="team">` from `@fieldhouse/themes`:

```ts
import { createTeamTheme, toAccentCss } from "@fieldhouse/tokens";

const css = toAccentCss("team", createTeamTheme({ primary: "#1f6f8b", secondary: "#f2c14e" }));
```

For a game, `createMatchup` makes the `home` and `away` colors. If the two teams' colors clash, the away team switches to its secondary color, then to a neutral one:

```ts
import { createMatchup, createTeamTheme, toMatchupCss } from "@fieldhouse/tokens";

const matchup = createMatchup(createTeamTheme("#1f6f8b"), createTeamTheme("#2e7d32"));
const css = toMatchupCss(matchup);
matchup.awayColor; // "primary", "secondary" or "neutral"
```

Set a density with `data-density="glance"`, `"default"` or `"analyst"` on any element.

## License

MIT. See [LICENSE](./LICENSE).
