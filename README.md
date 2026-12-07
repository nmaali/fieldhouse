# sports-kit (working name)

A UI library for sports apps, built as a fork of Radix Themes. MLB and NBA first; web now, React Native next.

- Product and domain context: `docs/context.md`
- Founding decisions: `docs/adr/`
- Agent instructions: `AGENTS.md`

## Planned packages

| Package | Role |
| --- | --- |
| `@kit/tokens` | DTCG token source, OKLCH team theming; outputs CSS vars and an RN theme |
| `@kit/core` | Spoiler and freshness stores, component contracts, primitive logic |
| `@kit/sports` | Sport adapters (MLB, NBA) |
| `@kit/themes` | Web renderer, Radix Themes fork |
| `@kit/icons` | Sport, event and position glyphs |
| `@kit/fan` | Fan + fantasy pack |

## Commands

```sh
pnpm install
pnpm build
pnpm test
```
