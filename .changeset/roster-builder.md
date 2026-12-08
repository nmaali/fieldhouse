---
"@fieldhouse/fan": minor
---

Add `RosterBuilder` for fantasy lineups, and the lineup rules in `@fieldhouse/fan/logic`.

- **`RosterBuilder`:** places players into the app's lineup slots. Each slot is a listbox with its own Tab stop. Space or Enter picks a player up, Left and Right carry them through the slots that take them, Up and Down move within a slot, Space or Enter drops, Escape cancels. A pointer can drag them too, and a letter jumps to the slot's next player with that initial. Every step is announced, including who a swap sends back ("Ty Oak placed in Catcher. Cass Reed goes to Bench.") and when no slot that way takes the player. The adapter names positions; the app supplies the slot setup, and Fieldhouse ships no default lineup.
- **Lineup rules:** `eligible`, `slotOf`, `hasRoom`, `swapPartner`, `canPlace` and `settleMove`, with no DOM. A slot takes a player if it lists their position (`"*"` takes anyone) and has room, or someone there can swap back into the player's slot.
- **Dependencies:** the pack now depends on `@ui-sdk/core` and `@ui-sdk/react`, pinned to `0.1.0-beta.24` (ADR 0011).
