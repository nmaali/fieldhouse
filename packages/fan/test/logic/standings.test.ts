// @vitest-environment node
import type { StandingsRow } from "@fieldhouse/core";
import { describe, expect, it } from "vitest";
import {
  formatGamesBack,
  formatWinPercentage,
  groupStandings,
  rankStandings,
} from "../../src/logic/index.js";

const row = (
  teamId: string,
  wins: number,
  losses: number,
  extra: Partial<StandingsRow> = {},
): StandingsRow => ({ teamId, wins, losses, ...extra });

const summary = (rows: ReturnType<typeof rankStandings>) =>
  rows.map((s) => [s.row.teamId, s.rank, s.tied, s.gamesBack]);

describe("rankStandings by winning percentage", () => {
  it("ranks by winning percentage, with games back from the leader", () => {
    const ranked = rankStandings([
      row("c", 20, 22),
      row("a", 27, 15),
      row("b", 24, 18),
    ]);
    expect(summary(ranked)).toEqual([
      ["a", 1, false, 0],
      ["b", 2, false, 3],
      ["c", 3, false, 7],
    ]);
  });

  it("counts half games back when the games played differ", () => {
    const ranked = rankStandings([row("a", 30, 12), row("b", 28, 13)]);
    expect(ranked[1]?.gamesBack).toBe(1.5);
  });

  it("shares a rank between rows level on percentage, listing more wins first", () => {
    const ranked = rankStandings([
      row("lead", 30, 10),
      row("fewer", 12, 8),
      row("more", 24, 16),
      row("last", 10, 30),
    ]);
    expect(summary(ranked)).toEqual([
      ["lead", 1, false, 0],
      ["more", 2, true, 6],
      ["fewer", 2, true, 8],
      ["last", 4, false, 20],
    ]);
  });

  it("never puts a team with a better percentage behind the leader", () => {
    // More wins but a worse percentage: the leader is ranked on percentage.
    const ranked = rankStandings([row("busy", 40, 20), row("rested", 10, 2)]);
    expect(ranked.map((s) => s.row.teamId)).toEqual(["rested", "busy"]);
    expect(ranked.map((s) => s.gamesBack)).toEqual([0, 0]);
  });

  it("counts a tie as half a win", () => {
    const [standing] = rankStandings([row("a", 2, 1, { ties: 1 })]);
    expect(standing?.winPercentage).toBe(0.625);
    expect(standing?.played).toBe(4);
  });

  it("gives a team that hasn't played 0, not NaN", () => {
    const [standing] = rankStandings([row("new", 0, 0)]);
    expect(standing?.winPercentage).toBe(0);
    expect(standing?.points).toBeNull();
  });

  it("returns nothing for no rows", () => {
    expect(rankStandings([])).toEqual([]);
  });
});

describe("rankStandings by points", () => {
  const rule = { by: "points", points: { win: 3, tie: 1, loss: 0 } } as const;

  it("ranks by points from each result, and has no games back", () => {
    const ranked = rankStandings(
      [
        row("a", 5, 3, { ties: 2 }),
        row("b", 6, 4),
        row("c", 4, 1, { ties: 5 }),
      ],
      rule,
    );
    expect(ranked.map((s) => [s.row.teamId, s.points, s.rank, s.tied])).toEqual(
      [
        ["b", 18, 1, false],
        ["a", 17, 2, true],
        ["c", 17, 2, true],
      ],
    );
    expect(ranked.every((s) => s.gamesBack === null)).toBe(true);
  });

  it("gives overtime losses their own points, counted as games played", () => {
    const ranked = rankStandings(
      [row("a", 10, 6, { otLosses: 4 }), row("b", 11, 9)],
      { by: "points", points: { win: 2, tie: 0, loss: 0, otLoss: 1 } },
    );
    expect(ranked.map((s) => [s.row.teamId, s.points, s.played])).toEqual([
      ["a", 24, 20],
      ["b", 22, 20],
    ]);
  });

  it("scores overtime losses as losses when the rule gives them no points", () => {
    const [ranked] = rankStandings([row("a", 1, 0, { otLosses: 2 })], rule);
    expect(ranked?.points).toBe(3);
  });
});

describe("rankStandings with overtime losses by winning percentage", () => {
  it("counts them as losses for percentage and games back", () => {
    const ranked = rankStandings([
      row("a", 12, 6),
      row("b", 12, 4, { otLosses: 2 }),
    ]);
    expect(
      ranked.map((s) => [s.row.teamId, s.winPercentage, s.gamesBack]),
    ).toEqual([
      ["a", 12 / 18, 0],
      ["b", 12 / 18, 0],
    ]);
  });
});

describe("groupStandings", () => {
  it("ranks each group on its own, in the order groups first appear", () => {
    const groups = groupStandings([
      row("w1", 10, 5, { group: "West" }),
      row("e1", 12, 3, { group: "East" }),
      row("w2", 11, 4, { group: "West" }),
      row("e2", 3, 12, { group: "East" }),
    ]);
    expect(groups.map((g) => [g.group, summary([...g.standings])])).toEqual([
      [
        "West",
        [
          ["w2", 1, false, 0],
          ["w1", 2, false, 1],
        ],
      ],
      [
        "East",
        [
          ["e1", 1, false, 0],
          ["e2", 2, false, 9],
        ],
      ],
    ]);
  });

  it("keeps rows without a group together", () => {
    const groups = groupStandings([row("a", 1, 0), row("b", 0, 1)]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.group).toBeUndefined();
  });
});

describe("formatting", () => {
  it.each([
    [0.625, ".625"],
    [1, "1.000"],
    [0, ".000"],
    [2 / 3, ".667"],
  ])("writes %s as %s", (value, text) => {
    expect(formatWinPercentage(value)).toBe(text);
  });

  it.each([
    [0, "-"],
    [3, "3"],
    [4.5, "4.5"],
  ])("writes %s games back as %s", (value, text) => {
    expect(formatGamesBack(value)).toBe(text);
  });
});
