# Agent Instructions

This repository uses TStack: a small harness for disciplined agentic software delivery.

## Navigation Protocol

1. Read this file first.
2. Read `docs/coding-standards.md` before changing code.
3. Read `docs/context.md` when the task touches product behavior, domain language, or business rules.
4. Read `docs/engineering/index.md` and load only the engineering rule files relevant to the task.
5. Check `docs/adr/` before changing architecture, boundaries, data ownership, or long-term constraints.

## This Project

Fieldhouse is a public sports UI library: a Radix Themes fork with sport adapters, live-data primitives and component packs, MLB and NBA first, web then React Native. Start with `docs/context.md` and the ADRs in `docs/adr/` (0001–0008 record the founding decisions).

## ui-sdk

The playground (`apps/playground`) uses ui-sdk. Before using ui-sdk, follow the `ui-sdk` skill if it's installed, and read `node_modules/@ui-sdk/react/docs/llms.txt`. To build a new component, also search `node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.

## Source of Truth

- GitHub Issues hold specs, tasks, and acceptance criteria.
- `docs/context.md` holds durable product and domain language.
- `docs/coding-standards.md` holds project-level implementation expectations.
- `docs/engineering/` holds reusable engineering doctrine.
- `docs/adr/` holds important architectural decisions and rationale.
- `.agents/skills/` holds reusable workflows that use the docs.

## Working Rules

- Understand the requested outcome before editing.
- Ask when intent, domain meaning, or risk is unclear.
- Keep changes small and focused.
- Do not mix unrelated refactoring into feature or bug-fix work.
- Do not add dependencies or major abstractions without asking.
- Prefer behavior verified through public interfaces.
- Validate before finishing, or explain why validation could not be run.
- Run the project’s configured validation commands directly unless the project documents a local wrapper.
- Report what changed, what was validated, and what risk remains.
