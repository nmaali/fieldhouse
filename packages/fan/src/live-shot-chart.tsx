import {
  formatMatchup,
  type Game,
  type Player,
  type Shot,
} from "@fieldhouse/core";
import type { Side, SportAdapter } from "@fieldhouse/sports";
import { Table, VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { freshnessNote, GameFrame } from "./game-frame.js";
import { type SurfaceMarker, SurfaceView } from "./surface-view.js";

export interface LiveShotChartProps<State>
  extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  /** The game's sport adapter; shots are drawn on its `surface`. */
  adapter: SportAdapter<State>;
  /** The game; renders nothing until it has a state. Needs a `SportsProvider`. */
  game: Game<State>;
  /** The game's shots, in the order taken, in surface units. */
  shots: readonly Shot[];
  /** The players, to name each shooter. */
  players: readonly Player[];
}

const SIDES: readonly Side[] = ["away", "home"];
/**
 * A live shot chart: each shot drawn on the adapter's surface in the
 * stadium view (`SurfaceView`, ADR 0014), a filled
 * circle when made and a cross when missed, in its team's colors
 * (`data-side`, so each side takes the team theme). Each team's makes and
 * attempts are in words, and a shot list (a table) carries every shot for
 * screen readers and keyboard users. Hidden behind one `SpoilerShield` while
 * the game is hidden; stale or reconnecting data is labelled in words.
 */
export function LiveShotChart<State>({
  adapter,
  game,
  shots,
  players,
  className,
  ...props
}: LiveShotChartProps<State>): ReactElement | null {
  if (game.state === null) return null;
  const { surface } = adapter;
  const label = formatMatchup(game);
  const byId = new Map(players.map((player) => [player.id, player]));
  const sideOf = (shot: Shot): Side | undefined =>
    shot.teamId === game.home.id
      ? "home"
      : shot.teamId === game.away.id
        ? "away"
        : undefined;
  const teamName = (side: Side) => `${game[side].city} ${game[side].name}`;

  return (
    <GameFrame
      gameId={game.id}
      spoilerLabel={label}
      shieldClassName="fh-LiveShotChartShield"
      render={(freshness) => {
        const note = freshnessNote(freshness);
        return (
          <section
            aria-label={`Shot chart, ${label}`}
            {...props}
            data-freshness={freshness}
            className={["fh-LiveShotChart", className]
              .filter(Boolean)
              .join(" ")}
          >
            {note && <p className="fh-LiveShotChartNote">{note}</p>}
            <ul className="fh-LiveShotChartTotals">
              {SIDES.map((side) => {
                const taken = shots.filter((shot) => sideOf(shot) === side);
                const made = taken.filter((shot) => shot.made).length;
                return (
                  <li
                    key={side}
                    data-side={side}
                    className="fh-LiveShotChartTotal"
                  >
                    {`${teamName(side)}: ${made} of ${taken.length} made`}
                  </li>
                );
              })}
            </ul>
            <SurfaceView
              surface={surface}
              className="fh-LiveShotChartSvg"
              markers={shots.flatMap((shot): SurfaceMarker[] => {
                const side = sideOf(shot);
                return side
                  ? [
                      {
                        id: shot.id,
                        x: shot.x,
                        y: shot.y,
                        // Shape, not only color: a filled dot or a cross.
                        shape: shot.made ? "dot" : "cross",
                        filled: shot.made,
                        side,
                      },
                    ]
                  : [];
              })}
            />
            <p className="fh-LiveShotChartLegend" aria-hidden="true">
              <span className="fh-LiveShotChartKey" data-made="">
                Made
              </span>
              <span className="fh-LiveShotChartKey" data-missed="">
                Missed
              </span>
            </p>
            {shots.length === 0 ? (
              <p className="fh-LiveShotChartEmpty">No shots yet</p>
            ) : (
              <details className="fh-LiveShotChartList">
                <summary>Shot list</summary>
                <Table.Root size="1">
                  <caption className="fh-LiveShotChartCaption">
                    <VisuallyHidden>{`Shots, ${label}`}</VisuallyHidden>
                  </caption>
                  <Table.Header>
                    <Table.Row>
                      <Table.ColumnHeaderCell>Time</Table.ColumnHeaderCell>
                      <Table.ColumnHeaderCell>Team</Table.ColumnHeaderCell>
                      <Table.ColumnHeaderCell>Player</Table.ColumnHeaderCell>
                      <Table.ColumnHeaderCell>Shot</Table.ColumnHeaderCell>
                      <Table.ColumnHeaderCell>Result</Table.ColumnHeaderCell>
                      <Table.ColumnHeaderCell>Points</Table.ColumnHeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {shots.map((shot, i) => {
                      const side = sideOf(shot);
                      return (
                        <Table.Row
                          key={shot.id}
                          data-side={side}
                          data-made={shot.made ? "" : undefined}
                        >
                          <Table.RowHeaderCell>
                            {shot.time ?? `Shot ${i + 1}`}
                          </Table.RowHeaderCell>
                          <Table.Cell>
                            {side ? game[side].name : shot.teamId}
                          </Table.Cell>
                          <Table.Cell>
                            {byId.get(shot.playerId)?.name ?? shot.playerId}
                          </Table.Cell>
                          <Table.Cell>{shot.kind ?? ""}</Table.Cell>
                          <Table.Cell>
                            {shot.made ? "Made" : "Missed"}
                          </Table.Cell>
                          <Table.Cell>
                            {shot.made ? (shot.points ?? "") : 0}
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table.Body>
                </Table.Root>
              </details>
            )}
          </section>
        );
      }}
    />
  );
}
