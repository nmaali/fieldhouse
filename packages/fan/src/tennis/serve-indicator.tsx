import type { Game } from "@fieldhouse/core";
import type { Side, SportAdapter } from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { useSideItem } from "../side-item.js";

export interface ServeIndicatorProps<State>
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** The game's sport adapter; the server is its situation's "serve" item. */
  adapter: SportAdapter<State>;
  /**
   * The match: its state, its sides (named for screen readers), and its
   * freshness and spoiler settings. Needs a `SportsProvider`.
   */
  game: Game<State>;
  /** Show the mark only while this side serves. Place it in that side's row. */
  side: Side;
}

/**
 * The serve mark beside the side that is serving (`data-side`), with a
 * break-point flag when the other side is one point from breaking, and the
 * server named for screen readers. Where it sits, not its color, says who
 * serves. Renders nothing for the receiver, once the match is final, and
 * while the match is hidden in spoiler mode. Stale data is dimmed and
 * labelled.
 */
export function ServeIndicator<State>({
  adapter,
  game,
  side,
  className,
  ...props
}: ServeIndicatorProps<State>): ReactElement | null {
  const shown = useSideItem(adapter, game, "serve", side);
  const breakPoint = useSideItem(adapter, game, "break-point");
  if (shown === null) return null;
  const sentence =
    breakPoint === null
      ? shown.sentence
      : `${shown.sentence}, facing break point`;
  return (
    <span
      {...props}
      data-side={shown.side}
      data-freshness={shown.freshness}
      data-break-point={breakPoint === null ? undefined : ""}
      className={["fh-ServeIndicator", className].filter(Boolean).join(" ")}
    >
      <span aria-hidden="true" className="fh-ServeIndicatorMark" />
      {breakPoint && (
        <span aria-hidden="true" className="fh-ServeIndicatorBreak">
          {breakPoint.item.value}
        </span>
      )}
      <VisuallyHidden>{sentence}</VisuallyHidden>
    </span>
  );
}
