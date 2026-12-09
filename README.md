# Fieldhouse

A UI library for sports apps, built as a fork of Radix Themes. Baseball and basketball first, now with American football, soccer, hockey and tennis; web now, React Native next.

- Product and domain context: `docs/context.md`
- Founding decisions: `docs/adr/`
- Agent instructions: `AGENTS.md`

## Planned packages

| Package | Role |
| --- | --- |
| `@fieldhouse/tokens` | DTCG token source generating `tokens.css` (`--fh-*` vars) and a typed `theme` object; OKLCH team theming |
| `@fieldhouse/core` | Spoiler and freshness stores, component contracts, primitive logic |
| `@fieldhouse/sports` | Sport adapters (MLB, NBA, football, soccer, hockey, tennis) |
| `@fieldhouse/themes` | Web renderer: Radix Themes 3.3.0, vendored (see `packages/themes/DIVERGED.md`) |
| `@fieldhouse/icons` | Sport, event and position glyphs |
| `@fieldhouse/league` | The fictional league: invented teams for fixtures and demos |
| `@fieldhouse/fan` | Fan + fantasy pack |

## Commands

```sh
pnpm install
pnpm build
pnpm test
pnpm --filter @fieldhouse/playground dev   # fork components themed by league teams, plus a matchup demo
```
