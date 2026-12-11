# Diverged from upstream

`@fieldhouse/themes` is a vendored copy of Radix Themes (ADR 0001). This file records exactly where it differs from upstream, so upstream merges stay deliberate and small.

## Pinned upstream

- Repository: https://github.com/radix-ui/themes
- Tag: `3.3.0` (commit `7300f2a9be4309e04b2c1b4e43b5d7cf4a58eb43`)
- Copied from: `packages/radix-ui-themes/`, plus the repository's `LICENSE` (MIT, WorkOS), with a Fieldhouse copyright line added below WorkOS's.
- To see every change, clone upstream at the tag and compare:

  ```sh
  git clone --depth 1 --branch 3.3.0 https://github.com/radix-ui/themes.git /tmp/radix-themes
  diff -rq -x node_modules -x dist -x .turbo /tmp/radix-themes/packages/radix-ui-themes packages/themes
  ```

  Expect only the files below, plus build output (`*.css`, `tokens/` and `layout/` at the package root) if you have built.

## Changed upstream files

Build wiring, the team colors from issue #9, and the hooks that load Fieldhouse's own components (issue #24). Upstream's own style files and tokens are unchanged; Fieldhouse's added styles (below) load after them.

| File | Change | Why |
| --- | --- | --- |
| `package.json` | `name` is `@fieldhouse/themes`, `version` is `0.0.0` until its first release, plus a Fieldhouse `description` | It is our package now, published to npm under the `@fieldhouse` org. |
| `changelog.md` → `RADIX_CHANGELOG.md` | Radix's changelog is kept under a new name | Changesets writes our own `CHANGELOG.md`; on case-insensitive file systems (macOS) the two names collide. |
| `package.json` | `homepage`, `repository` and `bugs` point at `nmaali/fieldhouse` | Issues and source links for `@fieldhouse/themes` belong to this repo. Upstream's MIT notice stays in `LICENSE`. |
| `package.json` | Added a `typecheck` script (`tsc --noEmit`) | Lets the root `pnpm typecheck` cover the fork. Upstream's `lint` already runs the same check. |
| `README.md` | Replaced with Fieldhouse's: install, set up, what Fieldhouse adds, team colors, and credit to Radix Themes and WorkOS | It is the package's npm page now. It links to the Radix Themes docs for the upstream components. |
| `src/props/color.prop.ts` | Added `team`, `home` and `away` to `accentColors` | Team themes are Radix colors (ADR 0005). Radix drops color names it doesn't know, so `<Theme accentColor="team">` and `<Button color="home">` need them listed. Their palettes come from `@fieldhouse/tokens` (`toAccentCss`, `toMatchupCss`) at runtime, not from the fork's CSS. |
| `package.json` | Depends on `@fieldhouse/core` and `@fieldhouse/sports`; adds a `test` script (Vitest with jsdom), dev dependencies `jsdom`, `@testing-library/react`, `@testing-library/dom` and `@testing-library/user-event`, and `typecheck` also checks `test/` | Fieldhouse components bind the core stores, and need a DOM to test pointer and keyboard behavior. |
| `tsconfig.json` | Added `"include": ["src"]` | Keeps `test/` and `vitest.config.mts` out of the `tsc` build, so `dist/` keeps upstream's layout. |
| `src/index.ts` | Re-exports `./sports/index.js` | Ships the Fieldhouse components from the package root, next to Radix's. |
| `src/styles/index.css` | Imports `../sports/index.css` after the components | Puts Fieldhouse component styles in `styles.css`. |
| `src/helpers/get-matching-gray-color.ts` | `team`, `home` and `away` match the `slate` gray | Without a case, `grayColor="auto"` resolves to nothing under a team accent and gray tokens go missing. Slate is neutral enough for any team color. |

## Added files (not in upstream)

| File | Why |
| --- | --- |
| `DIVERGED.md` | This file. |
| `LICENSE` | Upstream's repository-root MIT license, so WorkOS's notice travels with the code. That notice is unchanged; a second copyright line covers Fieldhouse's changes and additions. |
| `.gitignore` | Ignores the build output. Upstream ignores the same paths in its repository-root `.gitignore`. |
| `src/sports/` | Fieldhouse components and their styles: `SportsProvider` with `useSpoiler`, `useFreshness`, `useSpoilerStore` and `useFreshnessStore`, `SpoilerShield` (issue #24), the `ValueChange` primitive (issue #17), `LiveRegion` with `useAnnounce` (issue #25), the only place the fork sets `aria-live`, `GameClock` (issue #26), `VirtualTable` (issue #18), `TeamCrest` (issue #27), `SportMark` with the `GlyphSvg` both draw marks with in `glyph-svg.tsx` (not exported), `LiveBadge` and `PeriodIndicator` (issue #28), `LineScore` (issue #30), `Scorebug` (issue #29), `MatchCard` (issue #31), `StatTable` (issue #32) and the `Ticker` primitive (issue #67), whose only styles are the row and clipping it needs to scroll, with the pieces the game components share in `game-parts.tsx` (not exported) and the reduced-motion hook `ValueChange` and `Ticker` share in `reduced-motion.ts` (not exported); `typography.css` turns on tabular figures for every number under `.radix-themes` at zero specificity (issue #14). Every new Fieldhouse web component and primitive goes here, never into `src/components/`. Classes use upstream's `rt-` prefix and `:where()` states so the fork's Stylelint rules apply unchanged. |
| `test/`, `vitest.config.mts` | Tests for `src/sports/`, run in jsdom with Testing Library, including the phase 2 gate check that no component contains sport rules (`sport-agnostic.test.tsx`). Upstream has no tests in this package. |
| `turbo.json` | Tells Turborepo to cache the CSS files and folders the build writes next to `package.json`, not only `dist/`. |

## Outside this folder

- `pnpm-workspace.yaml` pins the fork's dependencies (Radix, React, React types, ESLint and its plugins) to the versions in upstream's 3.3.0 lockfile. Newer resolutions break the build, for example `radix-ui` 1.8 changes types that upstream's code relies on. Revisit the pins whenever upstream is merged.
- `biome.json` excludes `packages/themes/`. The fork keeps upstream's own lint (ESLint, Stylelint and `tsc`) and formatting (Prettier style), so upstream diffs stay readable.

## Updating from upstream

1. Copy the new upstream tag's `packages/radix-ui-themes/` over this folder, keeping the files listed under "Added files".
2. Reapply each change in "Changed upstream files".
3. Update the pins in `pnpm-workspace.yaml` from the new upstream lockfile.
4. Update the tag and commit above, then run `pnpm build`, `pnpm lint`, `pnpm test` and `pnpm typecheck` from the root.
