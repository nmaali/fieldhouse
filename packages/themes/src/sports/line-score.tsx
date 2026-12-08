import * as React from "react";
import classNames from "classnames";

import type { Game } from "@fieldhouse/core";
import type { Side, SportAdapter } from "@fieldhouse/sports";

import { VisuallyHidden } from "../components/visually-hidden.js";
import { SpoilerShield } from "./spoiler-shield.js";

import type {
  ComponentPropsWithout,
  RemovedProps,
} from "../helpers/component-props.js";

interface LineScoreProps<State> extends ComponentPropsWithout<
  "div",
  RemovedProps | "children"
> {
  /** The game's sport adapter; it supplies the columns and extras. */
  adapter: SportAdapter<State>;
  /** The game; renders nothing until it has a state. */
  game: Game<State>;
}

/** A short visible heading with its full name for screen readers. */
function Heading({ short, name }: { short: string; name: string }) {
  return (
    <>
      <span aria-hidden="true">{short}</span>
      <VisuallyHidden>{name}</VisuallyHidden>
    </>
  );
}

const SIDES: readonly Side[] = ["away", "home"];

/**
 * Score by period, then the total and the sport's extras (R-H-E), as a
 * table with column and row headers. Columns come from the adapter, so
 * extra innings and overtime add their own. A hidden game shows
 * `SpoilerShield` in place of the table.
 */
function LineScoreImpl<State>(
  { adapter, game, className, ...props }: LineScoreProps<State>,
  forwardedRef: React.ForwardedRef<HTMLDivElement>,
) {
  if (game.state === null) return null;
  const score = adapter.formatScore(game.state);
  const matchup = `${game.away.city} ${game.away.name} at ${game.home.city} ${game.home.name}`;
  const extras = score.away.extras;

  return (
    <SpoilerShield
      {...props}
      ref={forwardedRef}
      gameId={game.id}
      label={matchup}
      className={classNames("rt-LineScore", className)}
    >
      <table className="rt-LineScoreTable">
        <caption>
          <VisuallyHidden>Line score, {matchup}</VisuallyHidden>
        </caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="rt-LineScoreCell rt-LineScoreColumnHeader"
            >
              <VisuallyHidden>Team</VisuallyHidden>
            </th>
            {score.columns.map((column, i) => (
              <th
                key={column}
                scope="col"
                className="rt-LineScoreCell rt-LineScoreColumnHeader"
              >
                <Heading short={column} name={score.columnNames[i] ?? column} />
              </th>
            ))}
            <th
              scope="col"
              className="rt-LineScoreCell rt-LineScoreColumnHeader rt-LineScoreTotal"
            >
              <Heading short={score.totalLabel} name={score.totalName} />
            </th>
            {extras.map((extra) => (
              <th
                key={extra.key}
                scope="col"
                className="rt-LineScoreCell rt-LineScoreColumnHeader"
              >
                <Heading short={extra.label} name={extra.name} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SIDES.map((side) => {
            const team = game[side];
            const line = score[side];
            return (
              <tr key={side} data-side={side}>
                <th scope="row" className="rt-LineScoreCell rt-LineScoreTeam">
                  <Heading
                    short={team.code}
                    name={`${team.city} ${team.name}`}
                  />
                </th>
                {line.byPeriod.map((value, i) => (
                  <td key={score.columns[i]} className="rt-LineScoreCell">
                    {value ?? ""}
                  </td>
                ))}
                <td className="rt-LineScoreCell rt-LineScoreTotal">
                  {line.total}
                </td>
                {line.extras.map((extra) => (
                  <td key={extra.key} className="rt-LineScoreCell">
                    {extra.value}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </SpoilerShield>
  );
}

const LineScore = React.forwardRef(LineScoreImpl) as <State>(
  props: LineScoreProps<State> & React.RefAttributes<HTMLDivElement>,
) => React.ReactElement | null;
(LineScore as { displayName?: string }).displayName = "LineScore";

export { LineScore };
export type { LineScoreProps };
