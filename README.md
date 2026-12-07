# Fieldhouse

A UI library for sports apps, built as a fork of Radix Themes. MLB and NBA first; web now, React Native next.

- Product and domain context: `docs/context.md`
- Founding decisions: `docs/adr/`
- Agent instructions: `AGENTS.md`

## Planned packages

| Package | Role |
| --- | --- |
| `@fieldhouse/tokens` | DTCG token source, OKLCH team theming; outputs CSS vars and an RN theme |
| `@fieldhouse/core` | Spoiler and freshness stores, component contracts, primitive logic |
| `@fieldhouse/sports` | Sport adapters (MLB, NBA) |
| `@fieldhouse/themes` | Web renderer, Radix Themes fork |
| `@fieldhouse/icons` | Sport, event and position glyphs |
| `@fieldhouse/league` | The fictional league: invented teams for fixtures and demos |
| `@fieldhouse/fan` | Fan + fantasy pack |

## Commands

```sh
pnpm install
pnpm build
pnpm test
```
