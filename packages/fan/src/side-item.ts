// Internal: one team's item from the adapter's situation, for components that
// show it on that team's side (BonusIndicator, RunCallout). Sport-neutral:
// the caller names the item's key.
import type { Freshness, Game, Team } from "@fieldhouse/core";
import type { Side, SituationItem, SportAdapter } from "@fieldhouse/sports";
import { useFreshness, useSpoiler } from "@fieldhouse/themes";
import { isStale } from "./game-frame.js";

export interface SideItem {
  readonly item: SituationItem;
  readonly side: Side;
  readonly team: Team;
  readonly freshness: Freshness;
  /** The item in words with the team named, e.g. "Harbor Gulls: 12–0 run". */
  readonly sentence: string;
}

/**
 * The game's situation item with this key that belongs to a team (and to
 * `side`, if given), or `null` when there is nothing to show: no such item,
 * no state yet, a final game (these items end with it), or a game hidden in
 * spoiler mode. Hidden games show nothing rather than a reveal button, since
 * whether a button appeared would itself give the item away.
 */
export function useSideItem<State>(
  adapter: SportAdapter<State>,
  game: Game<State>,
  key: string,
  side?: Side,
): SideItem | null {
  const freshness = useFreshness(game.id);
  const { hidden } = useSpoiler(game.id);
  if (hidden || game.status === "final" || game.state === null) return null;
  const item = adapter
    .situation(game.state)
    .find(
      (each) =>
        each.key === key &&
        each.side !== undefined &&
        (side === undefined || each.side === side),
    );
  if (item?.side === undefined) return null;
  const team = game[item.side];
  const sentence = `${team.city} ${team.name}: ${item.description}`;
  return {
    item,
    side: item.side,
    team,
    freshness,
    sentence: isStale(freshness) ? `${sentence} (stale)` : sentence,
  };
}
