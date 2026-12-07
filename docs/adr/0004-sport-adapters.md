---
title: "0004: Components read sport logic from adapters"
---

## Status

Accepted

## Context

Periods, clocks, score formats, live situations, positions and field geometry differ by sport. Encoding these in components would fork every component per sport.

## Decision

Each sport ships a pure-TypeScript adapter in `@fieldhouse/sports` implementing `SportAdapter<State>`: `periods`, `clock` (nullable for clockless sports), `formatScore`, `formatPeriod`, `situation`, `positions`, `surface`, `statCatalog`. Components render from the adapter and contain no sport-specific rules.

## Rationale

Keeps components sport-agnostic, lets adapters run on server and native, and isolates the riskiest design (the interface) in one place.

## Consequences

- The interface is a deep module: small surface, rich behavior. See `docs/engineering/deep-modules.md` and `interface-design.md`.
- Adapters are tested directly through their public interface, with fixtures from the fictional league.

## Alternatives Considered

- Per-sport component sets — fast to start, unmaintainable across sports and platforms.

## Review Trigger

A new sport cannot be expressed without sport checks inside components.
