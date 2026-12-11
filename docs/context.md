---
title: Project Context
---

## Purpose

Durable product and domain context for the sports UI kit. Read this before changing domain behavior, naming sports concepts, or making product assumptions.

The full planning spec lives at https://claude.ai/artifact/H46LxEktxwG9oyBY4rPCr5. This file holds the parts that should stay true across implementations.

> Name: **Fieldhouse**: the building where the equipment lives; teams come in and take the gear they need. npm scope `@fieldhouse`, an npm org we own.

## Product Summary

A public UI library for anyone building a sports app, built as a fork of **Radix Themes**. It ships sports-aware design tokens, live-data primitives and ready-made components, starting with **MLB and NBA**, then American football, soccer, hockey and tennis (ADR 0012). Web ships first; the token and logic layers are platform-neutral so a **React Native** renderer can follow.

## Domain Language

| Term | Meaning | Notes |
|---|---|---|
| Adapter | A per-sport, pure-TypeScript description of a game model: periods, clock, score format, situation, positions, surface, stat catalog. | Components never hard-code a sport; they read the adapter. ADR 0004. |
| Situation | The sport-specific live context beyond the score. | MLB: balls, strikes, outs, runners on base, batter vs pitcher. NBA: bonus, fouls, timeouts, possession, current run. Football: possession, down and distance, ball spot, red zone, timeouts. Soccer: added time, cards. Hockey: power play, strength, pulled goalie. Tennis: server, point calls, deuce, break point, tiebreak. |
| Period | The unit a game is divided into. | MLB: innings, each with a top and bottom half. NBA and football: quarters plus overtimes. Soccer: halves, extra time, penalties. Hockey: periods, overtime, shootout. Tennis: sets. |
| Surface | The playing-field geometry a component draws on, with its markings (line art). Drawn in the stadium view: from the stands beyond the bottom edge, raised (ADR 0014). | Diamond (MLB), court (NBA), gridiron (football), pitch (soccer), rink (hockey), tennis court. |
| Pack | An optional package of components for one audience. | Fan + fantasy, analyst, markets. Each installs separately. ADR 0006. |
| Core | Packages every app needs: tokens, core stores, sport adapters, base components. | Platform-neutral except the web renderer. |
| Renderer | The platform layer that draws components. | `@fieldhouse/themes` (web, Radix Themes fork) now; `@fieldhouse/native` later. |
| Component contract | A component's props as TypeScript types in the core, implemented by each renderer. | Keeps web and native APIs identical. |
| Team theme | A 12-step color ramp generated at runtime from a team's brand color(s). | OKLCH, contrast-clamped. ADR 0005. |
| Side | `home` or `away` scoping inside a matchup. In tennis, the two players or pairs. | `data-side`, `--home-*` / `--away-*` tokens; inside a side, Radix's `--accent-*` tokens follow that team. |
| Entrant | Whatever takes one side of a game: a team, an individual (singles tennis) or a pair (doubles). | A core `Team` with `kind`; an individual's or pair's players are its `members`. Only teams host, so other matchups read "vs". ADR 0013. |
| Neutral venue | A game where neither side is at home, such as a cup final. | `Game.neutral`; home and away then only order the scoreboard, and matchups read "vs". ADR 0013. |
| Clash | Home and away colors too close to tell apart, for typical vision or red-green color-vision deficiency. | Away then switches to its secondary color, then to a neutral. ADR 0005. |
| Spoiler mode | Whether outcome-bearing values are hidden. | `revealed`, `hidden`, `per-game`. A core concept, ADR 0007. |
| Freshness | The state of a live value. | `live`, `stale`, `reconnecting`, `final`, `suspended`. A core concept, ADR 0007. |
| Density | Layout scale for a context. | `glance`, `default`, `analyst`. |
| Markets | Betting and paid-contest UI. | Ships last; components only, operators own compliance. |
| Mark | A placeholder picture for a team or sport when the app has no logo: a generic mascot (animal or object) for a team, the sport's ball or racquet in its own color for a sport or league. | `Team.mark`, `SportAdapter.mark`. Never a real logo; an app's logo always wins. Players keep initials. |
| Fictional league | The kit's demo and fixture data: invented teams and players. | Lives in `@fieldhouse/league` (30 teams with deliberately hard colors). Never real league IP; a test rejects real pro nicknames. |

## Important Distinctions

- `Pack` vs `Core`: the core is installed by everyone; packs are opt-in and may never be depended on by the core.
- `Adapter` vs `Component`: adapters hold sport logic and have no React or DOM imports; components hold rendering and must not contain sport-specific rules.
- `stale` vs `suspended`: stale means data stopped arriving; suspended means a value is deliberately withheld (markets).
- `Radix Primitives` vs `Radix Themes`: Primitives are an upstream dependency and are never forked; Themes is the forked layer.

## Business Rules

- No real league, team or player names, logos, colors or images anywhere in the repo: code, tests, docs, stories, Figma. Use the fictional league.
- The kit bundles no data feeds, scrapers or real sample data. It is data-agnostic: apps bring their own licensed data and assets (ADR 0008).
- Components take team, player and game data through public core types; the fictional league is one value of those types and is swapped out by passing real data. Components never import the fictional league.
- Every outcome-bearing component respects spoiler mode, including announcements.
- All live score and state announcements go through `LiveRegion`; no component sets its own `aria-live`.
- Color is never the only cue for home vs away or for state.
- WCAG 2.2 AA is a release requirement for every component.
- Markets components never claim to be "compliant" or "regulation-ready"; legally required text is always an operator-supplied slot.
- Core, adapter and token code must run without a DOM so it works on React Native and servers.

## External Systems

| System | Role | Boundary Notes |
|---|---|---|
| Radix Themes | Forked base for the web renderer. | MIT; keep its license notice. Track diverged files to keep upstream merges small. |
| Radix Primitives (`@radix-ui/react-*`) | Accessibility and behavior for web components. | Upstream dependency, never forked. |
| d3 modules (`d3-scale`, `d3-shape`) | Math for charts and surfaces. | Proposed; platform-neutral. Not yet accepted. |
| Phosphor Icons | Source of the placeholder marks (sport icons and team mascots). | MIT; icons are copied into `@fieldhouse/sports` and `@fieldhouse/league` with the notice in their LICENSE, not installed as a dependency. |
| Sports data providers | Supply live data to apps built on the kit. | Outside the kit. Apps push data into core stores. |
| Figma | The design library: tokens as variables, components as variant sets. | Mirrors the code, which stays the source of truth. See `docs/figma-library.md`. |

## Decisions and References

- ADRs: `docs/adr/`
- Engineering rules: `docs/engineering/`
- Planning spec: https://claude.ai/artifact/H46LxEktxwG9oyBY4rPCr5

## Maintenance Rules

- Update this file when durable project language changes.
- Do not store temporary plans here; use GitHub Issues for specs and tasks.
- Do not duplicate coding doctrine here; use `docs/coding-standards.md` and `docs/engineering/`.
