import type { Game, Player, Shot } from "@fieldhouse/core";
import type { Side, SportAdapter } from "@fieldhouse/sports";
import { Table, VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { freshnessNote, GameFrame } from "./game-frame.js";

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
/** Mark size, as a share of the surface's shorter side. */
const MARK = 0.022;

/** A made shot: a filled circle. */
function Made({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <circle className="fh-LiveShotChartMark" data-made="" cx={x} cy={y} r={r} />
  );
}

/** A missed shot: a cross, so it differs from a make by shape, not only color. */
function Missed({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <path
      className="fh-LiveShotChartMark"
      data-missed=""
      d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x - r} ${y + r}L${x + r} ${y - r}`}
    />
  );
}

/**
 * A live shot chart: each shot drawn on the adapter's surface, a filled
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
  const label = `${game.away.city} ${game.away.name} at ${game.home.city} ${game.home.name}`;
  const byId = new Map(players.map((player) => [player.id, player]));
  const sideOf = (shot: Shot): Side | undefined =>
    shot.teamId === game.home.id
      ? "home"
      : shot.teamId === game.away.id
        ? "away"
        : undefined;
  const teamName = (side: Side) => `${game[side].city} ${game[side].name}`;
  const r = Math.min(surface.width, surface.height) * MARK;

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
            <svg
              viewBox={`0 0 ${surface.width} ${surface.height}`}
              className="fh-LiveShotChartSvg"
              data-surface={surface.kind}
              aria-hidden="true"
              focusable="false"
            >
              <rect
                className="fh-LiveShotChartSurface"
                width={surface.width}
                height={surface.height}
              />
              <line
                className="fh-LiveShotChartLine"
                x1={surface.width / 2}
                y1={0}
                x2={surface.width / 2}
                y2={surface.height}
              />
              {Object.entries(surface.landmarks).map(([name, at]) => (
                <circle
                  key={name}
                  className="fh-LiveShotChartLandmark"
                  data-landmark={name}
                  cx={at.x}
                  cy={at.y}
                  r={r * 0.6}
                />
              ))}
              {SIDES.map((side) => (
                <g key={side} data-side={side}>
                  {shots
                    .filter((shot) => sideOf(shot) === side)
                    .map((shot) =>
                      shot.made ? (
                        <Made key={shot.id} x={shot.x} y={shot.y} r={r} />
                      ) : (
                        <Missed key={shot.id} x={shot.x} y={shot.y} r={r} />
                      ),
                    )}
                </g>
              ))}
            </svg>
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
