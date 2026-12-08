// Spike (#68): lineup rules as plain data and functions, no DOM, no React.
// Per #68's proposal: the adapter supplies positions, the app supplies the
// slot setup (fantasy leagues vary), and this logic decides eligibility.
import type { Player } from "@fieldhouse/core";

export interface LineupSlot {
  readonly id: string;
  /** Short label, e.g. "SS" or "UTIL". */
  readonly label: string;
  /** Full name for screen readers, e.g. "Shortstop". */
  readonly name: string;
  /** Position codes this slot takes; `"*"` takes any player. */
  readonly accepts: readonly string[];
  /** Players it holds. Starting slots hold 1. */
  readonly capacity: number;
}

/** Lineup as player ids by slot id, the shape ui-sdk's transfer keeps. */
export type Lineup = Record<string, string[]>;

export function eligible(player: Player, slot: LineupSlot): boolean {
  return slot.accepts.includes("*") || slot.accepts.includes(player.position);
}

/** Whether `slot` has room for `playerId` (it doesn't count against itself). */
export function hasRoom(
  lineup: Lineup,
  slot: LineupSlot,
  playerId: string,
): boolean {
  const others = (lineup[slot.id] ?? []).filter((id) => id !== playerId);
  return others.length < slot.capacity;
}

/** Every slot `player` could go in, ignoring room. */
export function slotsFor(
  player: Player,
  slots: readonly LineupSlot[],
): LineupSlot[] {
  return slots.filter((slot) => eligible(player, slot));
}

/** The list a player is in, if any. */
export function slotOf(lineup: Lineup, playerId: string): string | undefined {
  return Object.keys(lineup).find((id) => lineup[id]?.includes(playerId));
}

/**
 * Whether `playerId` can go into `slot`: eligible, and either there's room or
 * an occupant could swap back to where the player came from.
 */
export function canPlace(
  lineup: Lineup,
  slots: readonly LineupSlot[],
  players: ReadonlyMap<string, Player>,
  playerId: string,
  slot: LineupSlot,
): boolean {
  const player = players.get(playerId);
  if (!player || !eligible(player, slot)) return false;
  if (hasRoom(lineup, slot, playerId)) return true;
  const fromId = slotOf(lineup, playerId);
  const from = slots.find((s) => s.id === fromId);
  if (!from || from.id === slot.id) return false;
  return (lineup[slot.id] ?? []).some((id) => {
    const occupant = players.get(id);
    return occupant !== undefined && eligible(occupant, from);
  });
}

/**
 * After a drop overfills `to`, sends one occupant who fits `from` back there,
 * into the moved player's old place. Returns the lists unchanged otherwise.
 */
export function swapOverflow(
  lists: Lineup,
  slots: readonly LineupSlot[],
  players: ReadonlyMap<string, Player>,
  move: { key: string; from: string; to: string },
  before: Lineup,
): Lineup {
  const to = slots.find((s) => s.id === move.to);
  const from = slots.find((s) => s.id === move.from);
  const into = lists[move.to] ?? [];
  if (!to || !from || move.from === move.to || into.length <= to.capacity)
    return lists;
  const out = into.find((id) => {
    const occupant = players.get(id);
    return (
      id !== move.key && occupant !== undefined && eligible(occupant, from)
    );
  });
  if (out === undefined) return lists;
  const index = Math.max(0, (before[move.from] ?? []).indexOf(move.key));
  const back = [...(lists[move.from] ?? [])];
  back.splice(index, 0, out);
  return {
    ...lists,
    [move.to]: into.filter((id) => id !== out),
    [move.from]: back,
  };
}
