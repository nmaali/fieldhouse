import type { Game } from "@fieldhouse/core";
import type { Side, SportAdapter } from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { useSideItem } from "../side-item.js";

export interface RunCalloutProps<State>
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** The game's sport adapter; the run is its situation's "run" item. */
  adapter: SportAdapter<State>;
  /**
   * The game: its state, its teams (named for screen readers), and its
   * freshness and spoiler settings. Needs a `SportsProvider`.
   */
  game: Game<State>;
  /** Only show a run by this team. Leave out to show whichever team is on one. */
  side?: Side;
}

/**
 * The current scoring run ("FLG 12–0 run") on the running team's side
 * (`data-side`, so it takes the team theme), with the team named for screen
 * readers. Renders nothing without a run, once the game is final, and while
 * the game is hidden in spoiler mode. Stale data is dimmed and labelled.
 */
export function RunCallout<State>({
  adapter,
  game,
  side,
  className,
  ...props
}: RunCalloutProps<State>): ReactElement | null {
  const shown = useSideItem(adapter, game, "run", side);
  if (shown === null) return null;
  return (
    <span
      {...props}
      data-side={shown.side}
      data-freshness={shown.freshness}
      className={["fh-RunCallout", className].filter(Boolean).join(" ")}
    >
      <span aria-hidden="true" className="fh-RunCalloutTeam">
        {shown.team.code}
      </span>
      <span aria-hidden="true" className="fh-RunCalloutText">
        {shown.item.description}
      </span>
      <VisuallyHidden>{shown.sentence}</VisuallyHidden>
    </span>
  );
}
