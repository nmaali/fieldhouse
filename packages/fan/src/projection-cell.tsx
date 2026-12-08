import type { Projection } from "@fieldhouse/core";
import { ValueChange, VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { freshnessNote, GameFrame } from "./game-frame.js";
import { formatPoints } from "./logic/index.js";

export interface ProjectionCellProps
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** The player's projection and, once the game starts, points so far. */
  projection: Projection;
  /** The matchup, for the reveal button's name while the game is hidden. */
  spoilerLabel?: string;
}

/**
 * A player's fantasy points next to their projection ("12.4", "Proj 15.0"),
 * for a roster or free-agent table. Points mark changes with `ValueChange`;
 * with the projection's `gameId` they hide behind a reveal button while the
 * game is hidden and say when they are stale. The projection always shows.
 * Before the game starts there are no points, and the cell says so.
 * Needs a `SportsProvider` when the projection has a `gameId`.
 */
export function ProjectionCell({
  projection,
  spoilerLabel,
  className,
  ...props
}: ProjectionCellProps): ReactElement {
  const { points, projected, gameId } = projection;
  return (
    <span
      {...props}
      className={["fh-ProjectionCell", className].filter(Boolean).join(" ")}
    >
      {points === undefined ? (
        <span className="fh-ProjectionCellPoints" data-empty="">
          <span aria-hidden="true">–</span>
          <VisuallyHidden>No points yet</VisuallyHidden>
        </span>
      ) : (
        <GameFrame
          gameId={gameId}
          spoilerLabel={spoilerLabel}
          shieldClassName="fh-ProjectionCellShield"
          render={(freshness) => {
            const note = freshnessNote(freshness);
            return (
              <span
                className="fh-ProjectionCellPoints"
                data-freshness={freshness}
              >
                <ValueChange value={points} className="fh-ProjectionCellValue">
                  {formatPoints(points)}
                </ValueChange>
                <VisuallyHidden> points</VisuallyHidden>
                {note && (
                  <span className="fh-ProjectionCellNote">
                    <VisuallyHidden>, </VisuallyHidden>
                    {note}
                  </span>
                )}
              </span>
            );
          }}
        />
      )}
      <span className="fh-ProjectionCellProjected">
        <VisuallyHidden>, </VisuallyHidden>
        <span aria-hidden="true">Proj </span>
        <VisuallyHidden>projected </VisuallyHidden>
        {formatPoints(projected)}
      </span>
    </span>
  );
}
