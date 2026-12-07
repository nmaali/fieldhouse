---
title: "0001: Fork Radix Themes, depend on Radix Primitives"
---

## Status

Accepted

## Context

The kit needs Radix-quality accessibility plus sports-specific tokens, styling and components. Radix has two layers: Primitives (behavior, focus, keyboard, ARIA) and Themes (tokens, styling, styled components).

## Decision

We will fork Radix Themes as the web renderer (`@fieldhouse/themes`) and keep `@radix-ui/react-*` Primitives as an ordinary upstream dependency. The fork is vendored: Radix Themes source is copied into `packages/themes` at a pinned release tag (3.3.0 first), and `packages/themes/DIVERGED.md` records the tag and every file changed from upstream. Upstream releases come in as deliberate merges, never automatically. New headless primitives (LiveRegion, GameClock, ValueChange, Ticker, VirtualTable) follow Radix conventions: compound parts, `asChild`, state as `data-*` attributes, no styling.

## Rationale

Sports needs differ in tokens and styling, not in focus management or dialog behavior. Forking Primitives would mean owning fast-moving accessibility code with no benefit.

## Consequences

- `DIVERGED.md` lists every file changed from upstream, so upstream merges stay small. The full diff is one `diff -r` against the upstream tag away.
- The fork's dependencies are pinned to upstream's lockfile versions for that release; updating upstream means updating the pins.
- The fork keeps upstream's own lint and formatting rather than Biome, so diffs against upstream stay readable.
- The forked code keeps the Radix Themes MIT notice.
- The web renderer cannot run on React Native (see ADR 0002).

## Alternatives Considered

- Fork Primitives too — more maintenance, no sports-specific gain.
- Build on Radix Themes without forking — too little control over tokens and the type scale.
- Git subtree — keeps upstream history, but subtree merges are easy to get wrong and hide which files we changed.
- A separate fork repository — clean upstream tracking, but every change needs two repositories and a release in between, and the kit can't change tokens and components in one commit.

## Review Trigger

Radix Themes changes direction or stops being maintained, or upstream merges become a recurring cost.
