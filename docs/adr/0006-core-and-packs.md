---
title: "0006: Core plus opt-in packs, in a fixed order"
---

## Status

Accepted

## Context

Fan apps, fantasy, analyst tools and betting share foundations but have very different needs and risk.

## Decision

The kit is a core plus opt-in packs, each its own package. Order: fan + fantasy first (first public release), then the React Native renderer, then analyst, then markets (betting). Broadcast graphics are out of scope. Packs may depend on the core; the core never depends on a pack.

## Rationale

Fan and fantasy use the most of the core and suit mobile. Markets carries the most risk and ships last. Broadcast rights are tightly licensed, leaving little room for a public kit.

## Consequences

- Package boundaries are enforced in tooling.
- The markets pack ships separately so fan apps never install it.

## Alternatives Considered

- One package — forces every app to install betting UI and analyst charts.

## Review Trigger

Strong demand for broadcast, or a pack needing to change core contracts.
