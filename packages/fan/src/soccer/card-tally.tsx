import type { Game } from "@fieldhouse/core";
import type { Side, SportAdapter } from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { isStale } from "../game-frame.js";
import { useSideItem } from "../side-item.js";

export interface CardTallyProps<State>
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /**
   * The game's sport adapter; the tally is its situation's "red-cards" and
   * "yellow-cards" items.
   */
  adapter: SportAdapter<State>;
  /**
   * The game: its state, its teams (named for screen readers), and its
   * freshness and spoiler settings. Needs a `SportsProvider`.
   */
  game: Game<State>;
  /** Whose cards to show. Place it in that team's part of the UI. */
  side: Side;
}

/**
 * A team's red and yellow cards as card shapes with counts, on its side
 * (`data-side`). The count and the card's name, not only its color, tell
 * them apart. Renders nothing for a team with no cards, once the game is
 * final, and while the game is hidden in spoiler mode. Stale data is
 * dimmed and labelled.
 */
export function CardTally<State>({
  adapter,
  game,
  side,
  className,
  ...props
}: CardTallyProps<State>): ReactElement | null {
  const red = useSideItem(adapter, game, "red-cards", side);
  const yellow = useSideItem(adapter, game, "yellow-cards", side);
  const first = red ?? yellow;
  if (first === null) return null;
  const parts = [red, yellow].flatMap((shown) =>
    shown === null ? [] : [shown.item.description],
  );
  const team = `${first.team.city} ${first.team.name}`;
  const sentence = `${team}: ${parts.join(", ")}`;
  return (
    <span
      {...props}
      data-side={side}
      data-freshness={first.freshness}
      className={["fh-CardTally", className].filter(Boolean).join(" ")}
    >
      {red && (
        <span aria-hidden="true" data-card="red" className="fh-CardTallyCard">
          {red.item.value}
        </span>
      )}
      {yellow && (
        <span
          aria-hidden="true"
          data-card="yellow"
          className="fh-CardTallyCard"
        >
          {yellow.item.value}
        </span>
      )}
      <VisuallyHidden>
        {isStale(first.freshness) ? `${sentence} (stale)` : sentence}
      </VisuallyHidden>
    </span>
  );
}
