---
title: Coding Standards
---

## Principle

Make small, intentional, validated changes that preserve project language, project conventions, and long-term maintainability.

## Default Workflow

1. Read `AGENTS.md`.
2. Read `docs/context.md` when the task touches product or domain behavior.
3. Load only the relevant engineering rules from `docs/engineering/index.md`.
4. Understand the requested outcome before editing.
5. Make the smallest focused change that solves the task.
6. Validate the change with relevant tests, checks, or a clear explanation of what could not be run.
7. Report what changed, how it was validated, and any remaining risk.

## Rules

- Follow the existing style, naming, structure, and patterns of the project unless the task asks to change them.
- Do not add dependencies, services, frameworks, or major abstractions without asking first.
- Keep feature work, bug fixes, refactoring, and formatting-only changes separate.
- Prefer public-interface behavior tests over implementation-detail tests.
- Add regression coverage for bugs when practical.
- Keep user-facing text, domain terms, and API names consistent with `docs/context.md`.
- Update ADRs when a decision changes architecture, boundaries, data ownership, or long-term constraints.
- Do not hide uncertainty. Ask when intent, domain meaning, or risk is unclear.
- Leave temporary debug code, commented-out experiments, and unused files out of the final change.

## Validation

Run from the repository root (pnpm + Turborepo):

```sh
pnpm build
pnpm lint
pnpm test
pnpm typecheck
```

Each runs through Turborepo across every package that defines the matching script:

- `build`: TypeScript (`tsc`) to each package's `dist/`.
- `test`: Vitest.
- `lint`: Biome (`biome check`: lint + format). Markdown is excluded. Fix formatting with `npx biome check --write .`.
- `typecheck`: `tsc --noEmit`.

Design tokens are authored in `packages/tokens/src/tokens.json` (DTCG). After editing it, run `pnpm --filter @fieldhouse/tokens generate` and commit the regenerated `tokens.css` and `src/generated/theme.ts`; a test fails if they drift. Generated CSS properties use the `--fh-` prefix so they never collide with Radix Themes' own variables.

Core packages (`tokens`, `core`, `sports`) compile with `lib: ["ES2022"]` and no ambient types, and Biome rejects `react-dom`, `react-native` and DOM globals there. `packages/tokens/test/boundaries.test.ts` proves both checks catch violations.

## Approved Dependencies

TypeScript, Vitest, Biome, Turborepo, `@types/node` (tests and tooling only), Vite + React (playground only), `culori` 4.x (tokens), `@changesets/cli` (releases, root only), the Radix Themes 3.3.0 source with its own build dependencies, `jsdom` with Testing Library (`@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event`) for DOM tests of web components (dev only), and `@ui-sdk/core` with `@ui-sdk/react`, pinned exactly, in pack web components and the playground only (ADR 0011). Ask before adding anything else.

## Releasing

Packages publish to npm under the `@fieldhouse` scope with [Changesets](https://github.com/changesets/changesets). All six `@fieldhouse/*` packages are public; the first release was 0.1.0. Releases are published by hand, not by CI.

1. A pull request that changes a published package adds a changeset: `pnpm changeset`, then commit the generated file in `.changeset/`.
2. CI (`.github/workflows/ci.yml`) runs build, lint, test and typecheck on every pull request and on `main`.
3. On `main`, the release workflow (`.github/workflows/release.yml`) opens or updates a "Version packages" pull request that bumps versions and writes changelogs. It never publishes.
4. CI doesn't run on that pull request by itself, because the release workflow opened it, and `main` requires CI to pass. To start CI, close and reopen the pull request, then merge it once the check passes.
5. Publish by hand from a machine logged in to npm as an owner of the `@fieldhouse` org: `git switch main && git pull`, then `pnpm release`, which builds, runs `pnpm check:pack`, and runs `changeset publish`. It publishes only versions that aren't on npm yet, in dependency order, rewriting `workspace:` versions, and asks for the 2FA code.
6. Push the release tags it creates: `git push origin --tags`.

A new package is released the same way: remove `"private": true` and add a changeset. Always publish through `pnpm release`, never `npm publish`, which would ship `workspace:*` versions that can't be installed.

## Project Rules

- Core packages (`tokens`, `core`, `sports`) must not import React DOM, the DOM, or React Native (ADR 0002).
- Components contain no sport-specific rules; read them from the adapter (ADR 0004).
- The core never imports from a pack (ADR 0006).
- Outcome-bearing components respect spoiler mode; live components respect freshness (ADR 0007).
- No real league, team or player IP in code, tests, stories or docs; use the fictional league (ADR 0008).
- Components meet WCAG 2.2 AA; live announcements go only through `LiveRegion`.
- Numbers render with tabular figures.

Run the project’s configured validation commands directly unless the project documents a local wrapper.

If validation cannot be run, explain why and state the manual checks performed.

## Dependency Policy

- Use existing project dependencies by default.
- Ask before adding a runtime dependency.
- Prefer standard library or small local code for simple needs.
- If a dependency is added, explain why it is worth the maintenance and supply-chain cost.
