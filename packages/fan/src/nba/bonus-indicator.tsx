import type { Game } from "@fieldhouse/core";
import type { Side, SportAdapter } from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { useSideItem } from "../side-item.js";

export interface BonusIndicatorProps<State>
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** The game's sport adapter; the bonus is its situation's "bonus" item. */
  adapter: SportAdapter<State>;
  /**
   * The game: its state, its teams (named for screen readers), and its
   * freshness and spoiler settings. Needs a `SportsProvider`.
   */
  game: Game<State>;
  /** Whose bonus to show. Place it in that team's part of the UI. */
  side: Side;
}

/**
 * "Bonus" on a team's side (`data-side`, so it takes the team theme) while
 * the adapter reports that team in the bonus, with the team named for screen
 * readers. Renders nothing otherwise, once the game is final, and while the
 * game is hidden in spoiler mode. Stale data is dimmed and labelled.
 */
export function BonusIndicator<State>({
  adapter,
  game,
  side,
  className,
  ...props
}: BonusIndicatorProps<State>): ReactElement | null {
  const shown = useSideItem(adapter, game, "bonus", side);
  if (shown === null) return null;
  return (
    <span
      {...props}
      data-side={shown.side}
      data-freshness={shown.freshness}
      className={["fh-BonusIndicator", className].filter(Boolean).join(" ")}
    >
      <span aria-hidden="true" className="fh-BonusIndicatorText">
        {shown.item.value}
      </span>
      <VisuallyHidden>{shown.sentence}</VisuallyHidden>
    </span>
  );
}
