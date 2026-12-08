---
title: "0011: ui-sdk as the web behavior layer for pack components"
---

## Status

Accepted (2026-12-07). The maintainer approved `@ui-sdk/core` and `@ui-sdk/react` as dependencies of `@fieldhouse/fan`.

## Context

Phase 3 (PRD #53) needs interaction behaviors Radix Themes doesn't have:

- moving players between lineup slots with the keyboard as well as by dragging (RosterBuilder, #68);
- a live feed that follows new plays and lets go when someone scrolls back (PlayByPlay, #61);
- multi-select and long lists for waivers (PlayerListRow, #70);
- pausing rotation and keyboard list navigation (Ticker, #67);
- keyboard exploration of a shot chart (LiveShotChart, #59).

Phase 2 already hand-built one: `VirtualTable` does its own virtualization (fixed 36px rows) and its own roving grid focus.

[ui-sdk](https://ui-sdk.dev) (`@ui-sdk/core` and `@ui-sdk/react`, Apache-2.0, Vercel Labs) is a library of unstyled, tested UI behaviors with the ARIA they need. Among them: `createTransfer`, `createReorder`, `createVirtualizer`, `createGridFocus`, `createStickToBottom`, `createSelection` and `spatialMove`. It also ships a testing kit (`@ui-sdk/core/testing`). The playground has used it since #74.

It is young: the first release was on 2026-11-12, and 21 betas followed in three weeks. `0.1.0-beta.24` (2026-12-03) is the latest. It has adapters for React, Vue, Svelte, Solid, Angular and web components, but not React Native.

We spiked RosterBuilder on it (#68) before deciding; the findings are below.

## Decision

**Where it's used**

- Pack web components may build behaviors Radix doesn't provide on `@ui-sdk/core`, rendered with `@ui-sdk/react`, starting with `@fieldhouse/fan`.
- The themes fork keeps Radix. Its existing popups and controls (Dialog, Popover, Select, Tooltip, Tabs) stay Radix, and pack components don't use ui-sdk popups. Radix renders popups in portals and ui-sdk in the browser's top layer, and mixing them on one page invites stacking and dismissal bugs.
- **Web only.** `@fieldhouse/core`, `sports`, `tokens` and `themes` never import `@ui-sdk/*`. Biome enforces it for core, sports and tokens, and `packages/fan/test/boundaries.test.ts` enforces it for all four, themes included. The native renderer (phase 4) builds its own behavior (ADR 0002).

**How it's used**

- Each component's ui-sdk primitive is internal to the pack. Public props and types are Fieldhouse's; no ui-sdk type appears in a public API, so a breaking upgrade or a replacement stays inside the pack.
- Rules stay out of the primitive. Eligibility, capacity and swaps are plain no-DOM functions (ADR 0010's pack logic entry) passed in as `accepts` and `resolve`.
- Versions are pinned exactly. An upgrade is its own PR that runs the gate and checks the playground.
- Styling is ours, on the `data-*` state attributes ui-sdk sets. Packages never import `@ui-sdk/core/web.css`.
- **Announcements.** ui-sdk speaks interaction feedback (picked up, moved, dropped) through its own assertive live region, and the sentences are always Fieldhouse's (`message`). Game events stay on `LiveRegion`/`useAnnounce`. ui-sdk offers no way to send its announcements through our queue.
- **Tests.** Primitives are tested with `@ui-sdk/core/testing` (`mount`, `keys`, `announced`, `checkPattern`) in jsdom, alongside Testing Library for the React components.

## Spike findings (#68, RosterBuilder)

The spike is in `apps/playground/src/spikes/` with tests in `apps/playground/test/roster-*.test.ts`. It's a nine-slot fantasy lineup (C, 1B, 2B, 3B, SS, OF ×3, UTIL, P ×2, bench ×5) built on `createTransfer` and `createRovingFocus`.

**Worked**

- **Keyboard.** Space picks a player up, arrows carry them, Space drops, Escape and Tab put them back. Left and Right skip slots that refuse the player. Focus follows the player into the new slot. Tested in jsdom and checked with real key presses in the browser.
- **Pointer.** A real drag moved a player into an open slot, and a drag onto a slot that refused left the player where they were.
- **Rules from the app.** `accepts` took eligibility and capacity from plain functions, as #68 proposes: the adapter supplies positions and the app supplies the slot setup.
- **Swap.** A small `resolve` hook on the primitive sends the displaced starter back to the bench, into the mover's old place. `accepts` allows a full slot only when that's possible. It took about 55 lines, all ours.
- **Extending behavior.** Roving focus's `move` hook kept Home and End inside the focused slot. Without it, End jumped to the last player on the board, and ui-sdk's `checkPattern` caught that.
- **Server rendering** works: the playground's tests render the whole page, spike included.
- **No runtime warnings** from ui-sdk's development checks.
- **Types** caught a missing role requirement as we wrote it.
- **Tests:** 11 tests, plus one expected failure that records a known gap. Mutation checks (rules ignored, swap ignored, swap to the wrong place, eligibility always true, Home/End rule removed) all fail the tests.

**Gaps (ours to build, or for #68 to decide)**

1. **Roles.** One Tab stop across all slots means the other slots' listboxes have no tab stop, and Space picks up rather than selects. That fails the APG listbox pattern by ui-sdk's own `checkPattern`, even though ui-sdk's transfer example uses this markup. #68 must choose: a Tab stop per slot (APG listbox, nine or more stops), or a different composite role for the board.
2. **Silent refusals.** When no slot takes the player, the arrow does nothing and nothing is announced. A refused drag is also silent. We need our own "no open slot for a pitcher" message.
3. **Default wording.** ui-sdk's default sentences say "position 2 of 4", which clashes with fielding positions. We replaced them; a drop's message can't say who was swapped out.
4. **Swap target.** In a slot with room for several players, the swap sends back the first occupant who fits, not one the user chose.
5. **Bundle.** Transfer, roving focus and the React adapter add about 70 KB minified, 22 KB gzipped (React external). Later components share most of it.
6. **`data-slot`.** ui-sdk puts `data-slot` on our parts, so an app that loads ui-sdk's optional `web.css` would restyle them.

## Rationale

- The hard part of these components is behavior: keyboard alternatives to dragging, focus that survives re-renders, and announcements. ui-sdk does that well, and the spike's gaps were all product decisions, not missing mechanics.
- Keeping primitives internal and rules outside them limits the cost of a young dependency. The worst case is reimplementing a behavior behind the same props.
- It leaves the fork alone (ADR 0001) and keeps platform-neutral logic platform-neutral (ADR 0002).

## Consequences

- **`@fieldhouse/fan` depends on `@ui-sdk/core` and `@ui-sdk/react`** (approved with this ADR). They're added when the first component uses them. Apps that install the pack get them too.
- **Still open:** whether the first public release (#73) ships with a beta dependency, or holds ui-sdk-based components back until ui-sdk is stable. Decide in #73.
- **Decided in #68 (2026-12-08):** RosterBuilder's role model (gap 1) is a listbox per slot, each with its own Tab stop. A message names who a swap sends back (gap 3), and Left or Right says when no slot that way takes the player (gap 2). The swap target stays the first player who fits (gap 4). The spike's code was removed with it; it's in the history at 9756add.
- **`VirtualTable`** could move to `createVirtualizer` and `createGridFocus`, but only in its own PR, if a pack needs variable row heights.
- **#71 (accessibility CI)** can use `checkPattern` now, without a new dependency. It complements axe; it doesn't replace it.
- **Two announcers** on a page. The rule above keeps their jobs apart, and the manual VoiceOver pass (#72) must check they don't talk over each other.

## Alternatives Considered

- **Hand-build each behavior.** Fine for one, as with `VirtualTable`, but phase 3 needs six or more, and keyboard drag-and-drop with announcements is easy to get subtly wrong.
- **Radix only.** Radix has no drag-and-drop, virtualizer, follow-to-end or spatial focus.
- **React Aria (Adobe).** It is mature, with drag-and-drop with keyboard support, virtualizer, grid and listbox. It's also React-DOM-only. Not evaluated in this spike; it is the main alternative if ui-sdk's churn becomes a problem.
- **dnd-kit for RosterBuilder alone.** It solves one component and leaves the others.

## Review Trigger

- ui-sdk ships a breaking change that costs more than a day in a month, or stops being maintained.
- ui-sdk reaches 1.0. Revisit pinning and the release question.
- A pack component needs a popup Radix can't provide.
- The VoiceOver pass (#72) finds the two announcers conflicting.
