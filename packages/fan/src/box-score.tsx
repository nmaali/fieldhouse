import {
  type BoxScoreLines,
  formatMatchup,
  type Game,
  type Player,
  type StatLine,
} from "@fieldhouse/core";
import type { Side, SportAdapter, StatDefinition } from "@fieldhouse/sports";
import {
  LineScore,
  StatTable,
  TeamCrest,
  type VirtualTableColumn,
  VisuallyHidden,
} from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { freshnessNote, GameFrame } from "./game-frame.js";
import { PlayerAvatar } from "./player-avatar.js";

export interface BoxScoreProps<State>
  extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  /** The game's sport adapter: the line score and the stat catalog. */
  adapter: SportAdapter<State>;
  /** The game; renders nothing until it has a state. Needs a `SportsProvider`. */
  game: Game<State>;
  /** Each side's stat lines, in display order. */
  lines: BoxScoreLines;
  /** The players, to name each line and show its position. */
  players: readonly Player[];
  /** Logo URLs the app supplies, per side; without one the crest shows the team code. */
  logos?: Partial<Record<Side, string>>;
  /** Row height in px for the stat tables. Defaults to 36. */
  rowHeight?: number;
}

const SIDES: readonly Side[] = ["away", "home"];

interface Table {
  /** The catalog groups the table covers, e.g. ["batting"]. */
  readonly groups: readonly string[];
  /** The catalog keys of its columns, in catalog order. */
  readonly stats: readonly string[];
  readonly lines: readonly StatLine[];
}

const has = (line: StatLine, key: string) => line.stats[key] !== undefined;

/**
 * One side's stat tables: a table per catalog group, holding the lines with
 * a stat in it and the stats some line has. Groups that cover exactly the
 * same lines share a table, so players listed twice (a box and a shooting
 * group, say) get one row, and different players (batters and pitchers)
 * get their own tables.
 */
function boxScoreTables(
  catalog: readonly StatDefinition[],
  lines: readonly StatLine[],
): Table[] {
  const tables: { groups: string[]; stats: string[]; lines: StatLine[] }[] = [];
  for (const group of new Set(catalog.map((stat) => stat.group))) {
    const stats = catalog
      .filter(
        (stat) =>
          stat.group === group && lines.some((line) => has(line, stat.key)),
      )
      .map((stat) => stat.key);
    if (stats.length === 0) continue;
    const rows = lines.filter((line) => stats.some((key) => has(line, key)));
    const same = tables.find(
      (table) =>
        table.lines.length === rows.length &&
        table.lines.every((line, i) => line === rows[i]),
    );
    if (same) {
      same.groups.push(group);
      same.stats.push(...stats);
    } else {
      tables.push({ groups: [group], stats, lines: rows });
    }
  }
  return tables;
}

/**
 * A game's box score: the `LineScore`, then each team's players in
 * `StatTable`s built from the adapter's stat catalog (a table per
 * catalog group; groups over the same players share one). A hidden game
 * shows one `SpoilerShield` for all of it, and stale or reconnecting data
 * is labelled in words. Needs a `SportsProvider`.
 */
export function BoxScore<State>({
  adapter,
  game,
  lines,
  players,
  logos,
  rowHeight = 36,
  className,
  ...props
}: BoxScoreProps<State>): ReactElement | null {
  if (game.state === null) return null;
  const matchup = formatMatchup(game);
  const byId = new Map(players.map((player) => [player.id, player]));
  const playerCell = (line: StatLine) => {
    const player = byId.get(line.playerId);
    return (
      <span className="fh-BoxScorePlayer">
        {player && <PlayerAvatar player={player} />}
        <span className="fh-BoxScorePlayerName">
          {player?.name ?? line.playerId}
        </span>
      </span>
    );
  };
  // Its own pinned column, so a long name never cuts it off.
  const positionColumn: VirtualTableColumn<StatLine> = {
    key: "position",
    label: "Position",
    header: (
      <>
        POS
        <VisuallyHidden>, Position</VisuallyHidden>
      </>
    ),
    width: 52,
    cell: (line) => (
      <span className="fh-BoxScorePosition">
        {byId.get(line.playerId)?.position ?? ""}
      </span>
    ),
  };

  return (
    <GameFrame
      gameId={game.id}
      spoilerLabel={matchup}
      shieldClassName="fh-BoxScoreShield"
      render={(freshness) => {
        const note = freshnessNote(freshness);
        return (
          <section
            aria-label={`Box score, ${matchup}`}
            {...props}
            data-freshness={freshness}
            className={["fh-BoxScore", className].filter(Boolean).join(" ")}
          >
            {note && <p className="fh-BoxScoreNote">{note}</p>}
            <LineScore adapter={adapter} game={game} />
            {SIDES.map((side) => {
              const team = `${game[side].city} ${game[side].name}`;
              const tables = boxScoreTables(adapter.statCatalog, lines[side]);
              return (
                <div key={side} data-side={side} className="fh-BoxScoreTeam">
                  <p className="fh-BoxScoreTeamName">
                    <TeamCrest
                      team={game[side]}
                      {...(logos?.[side] ? { logo: logos[side] } : {})}
                      size="1"
                      decorative
                    />
                    {team}
                  </p>
                  {tables.map((table) => (
                    <StatTable
                      key={table.groups.join(" ")}
                      adapter={adapter}
                      rows={table.lines}
                      rowKey={(line) => line.playerId}
                      pinnedColumns={[positionColumn]}
                      rowHeader={{ label: "Player", cell: playerCell }}
                      value={(line, key) => line.stats[key] ?? null}
                      stats={table.stats}
                      height={(table.lines.length + 1) * rowHeight}
                      rowHeight={rowHeight}
                      aria-label={
                        tables.length === 1
                          ? team
                          : `${team} ${table.groups.join(" and ")}`
                      }
                      className="fh-BoxScoreTable"
                    />
                  ))}
                </div>
              );
            })}
          </section>
        );
      }}
    />
  );
}
