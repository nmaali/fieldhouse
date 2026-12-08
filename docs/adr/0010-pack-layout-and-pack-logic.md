---
title: "0010: Pack layout and where pack logic lives"
---

## Status

Proposed

## Context

Phase 3 (PRD #53) starts the first pack, `@fieldhouse/fan` (#54). ADR 0006 makes packs separate, opt-in packages that the core never depends on. ADR 0002 keeps platform-neutral logic out of the DOM so the phase 4 native renderer can reuse it. ADR 0004 keeps sport rules in adapters, not components.

The PRD asks the first slice to decide two things:

- How a pack lays out shared components next to sport-named ones (`Diamond`, `CountIndicator`, `BonusIndicator`), so the sport-rule check can tell them apart.
- Where the pack's platform-neutral logic lives: eligibility checks, standings math, form, run detection. Either `@fieldhouse/core`, or a no-DOM entry in the pack itself.

## Decision

**Layout.**

- Shared and fantasy components live directly in the pack's `src/`. They pass the full sport-rule check: no sport ids, no sport branching, no sport words.
- Sport-named components that need their sport's words live in `src/mlb/` or `src/nba/`. There they may use those words, but never sport ids or branching. They still read their data through the adapter or public core types.
- A sport-named component that can be written sport-neutrally lives flat in `src/`. `CountIndicator` is one: it draws `adapter.counts`, so it passes the full check.
- The check is `tools/sport-rules.ts`, shared by the themes fork and every pack.

**Pack logic.**

- Pack logic goes in a no-DOM entry inside the pack, e.g. `@fieldhouse/fan/logic`. It compiles under the core's rules (no DOM lib, no React) and is unit-tested without jsdom.
- It is created when the first slice needs it (#62 Standings), not before.
- `@fieldhouse/core` keeps only what every pack and renderer needs: stores, game and team types, announcements.

**Boundaries.**

- The pack depends on core, sports and themes.
- No core package may depend on or import a pack.
- The pack never imports `@fieldhouse/league`; apps and tests pass data in (ADR 0008).
- Biome's `noRestrictedImports` enforces these rules, and so does the pack's boundary test.

## Rationale

- Keeping pack logic in the pack means a fan-only rule (games back, form) never grows the core that every user installs. That would cut against ADR 0006.
- A no-DOM entry still gives the native renderer the logic without React (ADR 0002). The native fan pack can import the entry directly.
- Folders make the sport-named exception visible and mechanical. A reviewer can see which files may say "strike", and the check needs no per-file allowlist.

## Consequences

- Each pack ships two entries once it has logic: components and `/logic`. The build and the exports map grow by one entry.
- Logic that a second pack also needs (for example, standings math used by the analyst pack) must move to core, or be duplicated. That move is a minor core change, not a breaking one.
- Sport-named folders could become a place for sport rules to creep in. The id and branching checks still apply there.

## Alternatives Considered

- **All pack logic in `@fieldhouse/core`.** It is simple and already no-DOM. But it bloats the core with pack-only concepts and couples core releases to pack features.
- **A separate `@fieldhouse/fan-logic` package.** It gives a clean boundary, but adds one more package to version and publish for what is today a handful of functions.
- **One flat `src/` with a per-file allowlist for sport words.** It is easy to start, but an allowlist drifts and hides which files are sport-named.

## Review Trigger

- A second pack needs the same logic. Move the shared parts to core.
- The native renderer cannot consume the no-DOM entry as built.
- A sport-named folder needs sport branching. That means the adapter is missing a member (ADR 0009).
