// Standings math (ADR 0010): ranking a league table, games back and points.
// No DOM and no React, so the native renderer can use it too.
import type { StandingsRow } from "@fieldhouse/core";

/**
 * How a table is ranked: by winning percentage (ties count as half a win),
 * with games back from the leader, or by points from each result.
 */
export type StandingsRule =
  | { readonly by: "win-percentage" }
  | {
      readonly by: "points";
      readonly points: {
        readonly win: number;
        readonly tie: number;
        readonly loss: number;
        /** Points for an overtime or shootout loss; defaults to `loss`. */
        readonly otLoss?: number;
      };
    };

/** One row's place in its group. */
export interface Standing {
  readonly row: StandingsRow;
  /** Competition rank within the group (1, 2, 2, 4). */
  readonly rank: number;
  /** Whether another row in the group shares this rank. */
  readonly tied: boolean;
  readonly played: number;
  /** Wins plus half the ties, over games played (overtime losses count as losses); 0 before any. */
  readonly winPercentage: number;
  /**
   * Games behind the group leader, by the win-percentage rule; 0 for the
   * leader and anyone level with it. `null` under the points rule.
   */
  readonly gamesBack: number | null;
  /** Points, by the points rule; `null` under the win-percentage rule. */
  readonly points: number | null;
}

/** One group's standings, in rank order. */
export interface StandingsGroup {
  /** The group's name, or undefined for rows with none. */
  readonly group: string | undefined;
  readonly standings: readonly Standing[];
}

export const WIN_PERCENTAGE: StandingsRule = { by: "win-percentage" };

const tiesOf = (row: StandingsRow) => row.ties ?? 0;
/** Every loss, overtime losses included. */
const allLossesOf = (row: StandingsRow) => row.losses + (row.otLosses ?? 0);
const playedOf = (row: StandingsRow) =>
  row.wins + allLossesOf(row) + tiesOf(row);

function winPercentage(row: StandingsRow): number {
  const played = playedOf(row);
  return played === 0 ? 0 : (row.wins + tiesOf(row) / 2) / played;
}

function pointsOf(row: StandingsRow, rule: StandingsRule): number | null {
  if (rule.by !== "points") return null;
  const { win, tie, loss, otLoss = loss } = rule.points;
  return (
    row.wins * win +
    tiesOf(row) * tie +
    row.losses * loss +
    (row.otLosses ?? 0) * otLoss
  );
}

/**
 * Ranks one group's rows. The rule's measure (winning percentage or
 * points) decides the rank, and rows level on it share one. Among rows
 * that share a rank, more wins lists first, then input order: a display
 * order, not a tiebreaker, since real tiebreakers are a league's own.
 */
export function rankStandings(
  rows: readonly StandingsRow[],
  rule: StandingsRule = WIN_PERCENTAGE,
): Standing[] {
  const measure = (row: StandingsRow) =>
    rule.by === "points" ? (pointsOf(row, rule) ?? 0) : winPercentage(row);
  const sorted = rows
    .map((row, index) => ({ row, index, m: measure(row) }))
    .sort((a, b) => b.m - a.m || b.row.wins - a.row.wins || a.index - b.index);
  const leader = sorted[0]?.row;
  const ranks: number[] = [];
  sorted.forEach((entry, i) => {
    const previous = sorted[i - 1];
    ranks.push(
      previous !== undefined && previous.m === entry.m
        ? (ranks[i - 1] ?? i + 1)
        : i + 1,
    );
  });
  return sorted.map(({ row }, i) => {
    const rank = ranks[i] ?? i + 1;
    const gamesBack =
      rule.by === "points" || leader === undefined
        ? null
        : Math.max(
            0,
            (leader.wins -
              row.wins +
              (allLossesOf(row) - allLossesOf(leader))) /
              2,
          );
    return {
      row,
      rank,
      tied: ranks.filter((r) => r === rank).length > 1,
      played: playedOf(row),
      winPercentage: winPercentage(row),
      gamesBack,
      points: pointsOf(row, rule),
    };
  });
}

/** Ranks each group on its own; groups keep the order they first appear in. */
export function groupStandings(
  rows: readonly StandingsRow[],
  rule: StandingsRule = WIN_PERCENTAGE,
): StandingsGroup[] {
  const groups = new Map<string | undefined, StandingsRow[]>();
  for (const row of rows) {
    const list = groups.get(row.group);
    if (list) list.push(row);
    else groups.set(row.group, [row]);
  }
  return [...groups].map(([group, list]) => ({
    group,
    standings: rankStandings(list, rule),
  }));
}

/** A winning percentage as tables show it: ".625", or "1.000". */
export function formatWinPercentage(value: number): string {
  const fixed = value.toFixed(3);
  return fixed.startsWith("0") ? fixed.slice(1) : fixed;
}

/** Games back as tables show it: "3", "4.5"; the leader's 0 is "-". */
export function formatGamesBack(value: number): string {
  return value === 0 ? "-" : String(value);
}
