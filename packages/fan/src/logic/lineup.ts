import type { Lineup, LineupSlot, Player } from "@fieldhouse/core";

/** A player's move from one slot to another, by id. */
export interface LineupMove {
  readonly playerId: string;
  readonly from: string;
  readonly to: string;
}

/** Whether `slot` takes `player`'s position: listed, or `"*"` for anyone. */
export function eligible(
  player: Pick<Player, "position">,
  slot: LineupSlot,
): boolean {
  return slot.accepts.includes("*") || slot.accepts.includes(player.position);
}

/** The id of the slot `playerId` is in, if any. */
export function slotOf(lineup: Lineup, playerId: string): string | undefined {
  return Object.keys(lineup).find((id) => lineup[id]?.includes(playerId));
}

/** Whether `slot` has room for `playerId`; a player never counts against their own slot. */
export function hasRoom(
  lineup: Lineup,
  slot: LineupSlot,
  playerId: string,
): boolean {
  const others = (lineup[slot.id] ?? []).filter((id) => id !== playerId);
  return others.length < slot.capacity;
}

/**
 * Who goes back if `playerId` moves into `to` while it's full: the first
 * player there who fits the slot `playerId` comes from. None when `to` has
 * room, when it's the player's own slot, or when nobody there fits.
 */
export function swapPartner(
  lineup: Lineup,
  slots: readonly LineupSlot[],
  players: ReadonlyMap<string, Player>,
  playerId: string,
  to: string,
): string | undefined {
  const target = slots.find((s) => s.id === to);
  const fromId = slotOf(lineup, playerId);
  const from = slots.find((s) => s.id === fromId);
  if (!target || !from || from.id === target.id) return undefined;
  if (hasRoom(lineup, target, playerId)) return undefined;
  return (lineup[target.id] ?? []).find((id) => {
    const occupant = players.get(id);
    return occupant !== undefined && eligible(occupant, from);
  });
}

/**
 * Whether `playerId` can go into `to`: the slot takes their position, and it
 * has room or someone there can swap back into the player's slot.
 */
export function canPlace(
  lineup: Lineup,
  slots: readonly LineupSlot[],
  players: ReadonlyMap<string, Player>,
  playerId: string,
  to: string,
): boolean {
  const player = players.get(playerId);
  const target = slots.find((s) => s.id === to);
  if (!player || !target || !eligible(player, target)) return false;
  return (
    hasRoom(lineup, target, playerId) ||
    swapPartner(lineup, slots, players, playerId, to) !== undefined
  );
}

/**
 * Settles a move that left `move.to` over capacity: its swap partner (as of
 * `before`) goes back to `move.from`, into the moved player's old place.
 * `after` is the lineup with the player already moved; one that fits, or
 * has no partner to send back, is returned as it is.
 */
export function settleMove(
  after: Lineup,
  before: Lineup,
  slots: readonly LineupSlot[],
  players: ReadonlyMap<string, Player>,
  move: LineupMove,
): Lineup {
  const target = slots.find((s) => s.id === move.to);
  const into = after[move.to] ?? [];
  if (!target || move.from === move.to || into.length <= target.capacity) {
    return after;
  }
  const partner = swapPartner(before, slots, players, move.playerId, move.to);
  if (partner === undefined) return after;
  const index = Math.max(0, (before[move.from] ?? []).indexOf(move.playerId));
  const back = [...(after[move.from] ?? [])];
  back.splice(index, 0, partner);
  return {
    ...after,
    [move.to]: into.filter((id) => id !== partner),
    [move.from]: back,
  };
}
