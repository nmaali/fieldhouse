import type { Player, Projection, Team } from "@fieldhouse/core";
import type { SportAdapter } from "@fieldhouse/sports";
import { type VirtualTableColumn, VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from "react";
import { ProjectionCell } from "./projection-cell.js";

export interface PlayerSummaryProps<State>
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** The player's sport adapter, to name the position. */
  adapter: SportAdapter<State>;
  player: Player;
  /** The player's team, if the app has it. */
  team?: Team;
}

/**
 * A player in one line: name, then position and team as short codes, read
 * in full ("Wren Halloway, Shortstop, Harbor Gulls"). Fits a list row or
 * `StatTable`'s row header.
 */
export function PlayerSummary<State>({
  adapter,
  player,
  team,
  className,
  ...props
}: PlayerSummaryProps<State>): ReactElement {
  const position = adapter.positions.find((p) => p.code === player.position);
  return (
    <span
      {...props}
      className={["fh-PlayerSummary", className].filter(Boolean).join(" ")}
    >
      <span className="fh-PlayerSummaryName">{player.name}</span>
      <span className="fh-PlayerSummaryMeta">
        <VisuallyHidden>, </VisuallyHidden>
        <span aria-hidden="true">{player.position}</span>
        <VisuallyHidden>{position?.name ?? player.position}</VisuallyHidden>
        {team && (
          <>
            <VisuallyHidden>, </VisuallyHidden>
            <span aria-hidden="true">{team.code}</span>
            <VisuallyHidden>{`${team.city} ${team.name}`}</VisuallyHidden>
          </>
        )}
      </span>
    </span>
  );
}

export interface PlayerListRowProps<State>
  extends Omit<ComponentPropsWithoutRef<"li">, "children"> {
  adapter: SportAdapter<State>;
  player: Player;
  team?: Team;
  /** The player's projection, with points once their game starts. */
  projection?: Projection;
  /** The game's matchup, for the reveal button's name while it's hidden. */
  spoilerLabel?: string;
  /** The app's control for the player, e.g. an "Add" or "Claim" button. */
  action?: ReactNode;
}

/**
 * A waiver or free-agent row for a plain list (put it in a `ul` or `ol`):
 * the player's `PlayerSummary`, their `ProjectionCell`, and an action slot
 * the app fills. Points follow the projection's game: hidden while it's
 * hidden, labelled when stale; the projection always shows. For a sortable
 * table use `StatTable` with `PlayerSummary` in the row header and
 * `projectionColumn` as a leading column.
 */
export function PlayerListRow<State>({
  adapter,
  player,
  team,
  projection,
  spoilerLabel,
  action,
  className,
  ...props
}: PlayerListRowProps<State>): ReactElement {
  return (
    <li
      {...props}
      className={["fh-PlayerListRow", className].filter(Boolean).join(" ")}
    >
      <PlayerSummary
        adapter={adapter}
        player={player}
        {...(team ? { team } : {})}
      />
      {projection ? (
        <ProjectionCell
          projection={projection}
          {...(spoilerLabel === undefined ? {} : { spoilerLabel })}
        />
      ) : (
        <span className="fh-PlayerListRowNoProjection">
          <span aria-hidden="true">–</span>
          <VisuallyHidden>No projection</VisuallyHidden>
        </span>
      )}
      {action && <span className="fh-PlayerListRowAction">{action}</span>}
    </li>
  );
}

export interface ProjectionColumnOptions<Row> {
  /** A row's projection, if it has one. */
  projection: (row: Row) => Projection | undefined;
  /** A row's game matchup, for the reveal button's name while it's hidden. */
  spoilerLabel?: (row: Row) => string | undefined;
  /** Width in px. Defaults to 140. */
  width?: number;
}

/**
 * A `StatTable` leading column of `ProjectionCell`s, headed "Proj" (read
 * "Projection") and sorted by projection, highest first.
 */
export function projectionColumn<Row>({
  projection,
  spoilerLabel,
  width = 140,
}: ProjectionColumnOptions<Row>): VirtualTableColumn<Row> {
  return {
    key: "projection",
    label: "Projection",
    header: (
      <>
        Proj
        <VisuallyHidden>, Projection</VisuallyHidden>
      </>
    ),
    width,
    sortValue: (row) => projection(row)?.projected ?? null,
    defaultDirection: "descending",
    cell: (row) => {
      const p = projection(row);
      if (!p) {
        return (
          <>
            <span aria-hidden="true">–</span>
            <VisuallyHidden>No projection</VisuallyHidden>
          </>
        );
      }
      const label = spoilerLabel?.(row);
      return (
        <ProjectionCell
          projection={p}
          {...(label === undefined ? {} : { spoilerLabel: label })}
        />
      );
    },
  };
}
