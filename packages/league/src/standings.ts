import type { StandingsRow } from "@fieldhouse/core";

// Invented standings for the fictional league (ADR 0008), two groups per
// sport, including the fixture games' teams. Each sport is a closed league,
// so its wins and losses add up to the same total; each has a tie in rank.

/** Team code, wins, losses, streak. */
type Row = readonly [
  code: string,
  wins: number,
  losses: number,
  streak: string,
];

const rows = (group: string, list: readonly Row[]): StandingsRow[] =>
  list.map(([code, wins, losses, streak]) => ({
    teamId: code.toLowerCase(),
    wins,
    losses,
    group,
    streak,
  }));

/**
 * MLB-style standings, 40 games in. Fixtures and demos only; apps pass
 * their own rows (ADR 0008).
 */
export const mlbStandings: readonly StandingsRow[] = [
  ...rows("East", [
    ["GHS", 25, 15, "W2"],
    ["RWF", 24, 16, "L1"],
    ["SHC", 22, 18, "W1"],
    ["DSN", 22, 18, "L3"],
    ["IRF", 15, 25, "L2"],
  ]),
  ...rows("West", [
    ["MJC", 26, 14, "W4"],
    ["SFM", 21, 19, "W1"],
    ["SMH", 19, 21, "L1"],
    ["FLG", 14, 26, "L5"],
    ["CBP", 12, 28, "W1"],
  ]),
];

/**
 * NBA-style standings, 20 games in. Fixtures and demos only; apps pass
 * their own rows (ADR 0008).
 */
export const nbaStandings: readonly StandingsRow[] = [
  ...rows("North", [
    ["FLG", 14, 6, "W3"],
    ["CBP", 13, 7, "L1"],
    ["EMS", 11, 9, "W2"],
    ["DFN", 9, 11, "L2"],
    ["MGB", 9, 11, "W1"],
  ]),
  ...rows("South", [
    ["LFL", 15, 5, "W6"],
    ["IRF", 10, 10, "L1"],
    ["SMH", 8, 12, "W1"],
    ["SFM", 7, 13, "L4"],
    ["MJC", 4, 16, "L3"],
  ]),
];
