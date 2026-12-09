import type { Game } from "@fieldhouse/core";
import type { Side, SportAdapter } from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { useSideItem } from "../side-item.js";

export interface PowerPlayIndicatorProps<State>
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** The game's sport adapter; the power play is its situation's "power-play" item. */
  adapter: SportAdapter<State>;
  /**
   * The game: its state, its teams (named for screen readers), and its
   * freshness and spoiler settings. Needs a `SportsProvider`.
   */
  game: Game<State>;
  /** Only show this team's power play. Leave out to show whichever team has one. */
  side?: Side;
}

/**
 * "PP 1:24" on the side of the team on the power play (`data-side`, so it
 * takes the team theme), with the strength and the team named for screen
 * readers. The time is as of the latest update. Renders nothing at even
 * strength, once the game is final, and while the game is hidden in spoiler
 * mode. Stale data is dimmed and labelled.
 */
export function PowerPlayIndicator<State>({
  adapter,
  game,
  side,
  className,
  ...props
}: PowerPlayIndicatorProps<State>): ReactElement | null {
  const shown = useSideItem(adapter, game, "power-play", side);
  if (shown === null) return null;
  return (
    <span
      {...props}
      data-side={shown.side}
      data-freshness={shown.freshness}
      className={["fh-PowerPlayIndicator", className].filter(Boolean).join(" ")}
    >
      <span aria-hidden="true" className="fh-PowerPlayIndicatorText">
        {shown.item.value}
      </span>
      <VisuallyHidden>{shown.sentence}</VisuallyHidden>
    </span>
  );
}
