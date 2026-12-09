import type { Game } from "@fieldhouse/core";
import type { Side, SportAdapter } from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { useSideItem } from "../side-item.js";

export interface DownAndDistanceProps<State>
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** The game's sport adapter; down and distance is its situation's "down" item. */
  adapter: SportAdapter<State>;
  /**
   * The game: its state, its teams (named for screen readers), and its
   * freshness and spoiler settings. Needs a `SportsProvider`.
   */
  game: Game<State>;
  /** Only show it while this team has the ball. Leave out to follow the ball. */
  side?: Side;
}

/**
 * Down and distance ("3rd & 7") on the side of the team with the ball
 * (`data-side`, so it takes the team theme), with a red-zone flag inside the
 * opponent's 20 and the team named for screen readers. Renders nothing
 * between plays that have no down, once the game is final, and while the
 * game is hidden in spoiler mode. Stale data is dimmed and labelled.
 */
export function DownAndDistance<State>({
  adapter,
  game,
  side,
  className,
  ...props
}: DownAndDistanceProps<State>): ReactElement | null {
  const shown = useSideItem(adapter, game, "down", side);
  const redZone = useSideItem(adapter, game, "red-zone", shown?.side);
  if (shown === null) return null;
  const sentence =
    redZone === null ? shown.sentence : `${shown.sentence}, in the red zone`;
  return (
    <span
      {...props}
      data-side={shown.side}
      data-freshness={shown.freshness}
      data-red-zone={redZone === null ? undefined : ""}
      className={["fh-DownAndDistance", className].filter(Boolean).join(" ")}
    >
      <span aria-hidden="true" className="fh-DownAndDistanceTeam">
        {shown.team.code}
      </span>
      <span aria-hidden="true" className="fh-DownAndDistanceText">
        {shown.item.value}
      </span>
      {redZone && (
        <span aria-hidden="true" className="fh-DownAndDistanceRedZone">
          {redZone.item.value}
        </span>
      )}
      <VisuallyHidden>{sentence}</VisuallyHidden>
    </span>
  );
}
