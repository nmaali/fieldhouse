---
title: "0002: Platform-neutral core for a later React Native renderer"
---

## Status

Accepted

## Context

Web ships first, but React Native support is wanted soon. Radix Themes and Primitives are DOM and CSS libraries and do not run on React Native.

## Decision

Tokens, sport adapters, core stores and primitive logic are plain TypeScript with no React DOM, DOM or React Native imports. Tokens are authored once in DTCG JSON and generate CSS custom properties (web) and a typed theme object (native). Component props are defined once as TypeScript contracts in the core; each renderer implements them. A native renderer (`@fieldhouse/native`) is hand-built on those contracts.

## Rationale

Only the renderer is written twice. Designing the split now is cheap; retrofitting it later is expensive.

## Consequences

- Core packages must pass a "no DOM" lint/test check.
- React bindings for core stores are thin and live with each renderer.
- Some web conveniences (CSS-only state) must also be expressible as props/data for native.

## Alternatives Considered

- Tamagui or another cross-platform layer — would replace Radix Themes on web, undoing ADR 0001.
- react-native-web — brings native code to web, the wrong direction for a web-first Radix kit.

## Review Trigger

A cross-platform layer emerges that can host Radix-quality web accessibility, or native parity proves too costly.
