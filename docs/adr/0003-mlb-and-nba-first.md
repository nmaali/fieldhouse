---
title: "0003: MLB and NBA are the first sports"
---

## Status

Accepted

## Context

The adapter interface must generalize across sports, and it is easiest to get wrong if designed against one sport.

## Decision

The first adapters are MLB and NBA. The adapter interface is not frozen until both run through it.

## Rationale

They are opposite game models: baseball is state-based with no game clock (innings, outs, base state); basketball is clock-driven (game clock, shot clock, fouls, bonus). An interface that fits both is likely to fit most sports.

## Consequences

- Every core component must render correctly with both adapters.
- A sport with no teams (e.g. tennis) is not yet covered; it is the recommended later stress test.

## Alternatives Considered

- NFL first — largest US market, but closer to NBA's model and a weaker test of the abstraction.
- Soccer first — global reach, but also clock-driven.

## Review Trigger

The third sport requires breaking changes to the adapter interface.
