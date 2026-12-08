import type { StandingsRow } from "@fieldhouse/core";
import { describe, expect, it } from "vitest";
import {
  league,
  mlbGames,
  mlbStandings,
  nbaGames,
  nbaStandings,
} from "../src/index.ts";

const cases: [string, readonly StandingsRow[], readonly string[]][] = [
  [
    "MLB",
    mlbStandings,
    [mlbGames.live, mlbGames.final].flatMap((g) => [g.home.id, g.away.id]),
  ],
  [
    "NBA",
    nbaStandings,
    [nbaGames.live, nbaGames.final].flatMap((g) => [g.home.id, g.away.id]),
  ],
];

describe.each(cases)("%s standings", (_name, rows, fixtureTeams) => {
  it("are league teams, each listed once, in a group", () => {
    const ids = rows.map((r) => r.teamId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const row of rows) {
      expect(league.some((t) => t.id === row.teamId)).toBe(true);
      expect(row.group).toBeTruthy();
    }
  });

  it("include the live and final fixture games' teams", () => {
    for (const id of fixtureTeams) {
      expect(rows.map((r) => r.teamId)).toContain(id);
    }
  });

  it("add up: a closed league's wins equal its losses", () => {
    const sum = (key: "wins" | "losses") =>
      rows.reduce((total, r) => total + r[key], 0);
    expect(sum("wins")).toBe(sum("losses"));
  });

  it("have every team on the same number of games", () => {
    expect(new Set(rows.map((r) => r.wins + r.losses)).size).toBe(1);
  });

  it("have two teams level in a group, to show a shared rank", () => {
    const records = rows.map((r) => `${r.group} ${r.wins}-${r.losses}`);
    expect(new Set(records).size).toBeLessThan(records.length);
  });
});
