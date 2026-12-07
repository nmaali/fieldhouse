---
title: "0007: Spoiler mode and data freshness are core concepts"
---

## Status

Accepted

## Context

Outcome-bearing values (scores, results, standings, win probability) and live values appear across many components. Handling spoilers or staleness per component leads to leaks and inconsistent behavior.

## Decision

`@fieldhouse/core` provides two stores exposed through `SportsProvider`: SpoilerContext (`revealed`, `hidden`, `per-game`, with scoped tap-to-reveal) and LiveDataContext (freshness `live`, `stale`, `reconnecting`, `final`, `suspended`). Every outcome-bearing or live component reads them. Stores are plain TypeScript with thin React bindings. Spoiler preferences are serializable so servers can apply them, for example to notification text.

## Rationale

One source of truth prevents a third-party component from leaking a result, and the markets pack's suspended state reuses the same mechanism.

## Consequences

- `LiveRegion` respects spoiler mode and freshness.
- Third-party components opt in via hooks such as `useSpoiler(gameId)`.
- The kit never fetches data; apps push updates into the stores.

## Alternatives Considered

- Per-component props — easy to forget, impossible to enforce.

## Review Trigger

A real app needs spoiler or freshness behavior the stores cannot express.
