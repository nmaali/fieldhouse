---
title: "0001: Fork Radix Themes, depend on Radix Primitives"
---

## Status

Accepted

## Context

The kit needs Radix-quality accessibility plus sports-specific tokens, styling and components. Radix has two layers: Primitives (behavior, focus, keyboard, ARIA) and Themes (tokens, styling, styled components).

## Decision

We will fork Radix Themes as the web renderer (`@fieldhouse/themes`) and keep `@radix-ui/react-*` Primitives as an ordinary upstream dependency. New headless primitives (LiveRegion, GameClock, ValueChange, Ticker, VirtualTable) follow Radix conventions: compound parts, `asChild`, state as `data-*` attributes, no styling.

## Rationale

Sports needs differ in tokens and styling, not in focus management or dialog behavior. Forking Primitives would mean owning fast-moving accessibility code with no benefit.

## Consequences

- We track which Themes files diverge so upstream merges stay small.
- The forked code keeps the Radix Themes MIT notice.
- The web renderer cannot run on React Native (see ADR 0002).

## Alternatives Considered

- Fork Primitives too — more maintenance, no sports-specific gain.
- Build on Radix Themes without forking — too little control over tokens and the type scale.

## Review Trigger

Radix Themes changes direction or stops being maintained, or upstream merges become a recurring cost.
