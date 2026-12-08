import type { StandingsRow, TeamResult } from "@fieldhouse/core";
import { describe, expect, it } from "vitest";
import { mlbForm, mlbStandings, nbaForm, nbaStandings } from "../src/index.ts";

const cases: [
  string,
  Readonly<Record<string, readonly TeamResult[]>>,
  readonly StandingsRow[],
][] = [
  ["MLB", mlbForm, mlbStandings],
  ["NBA", nbaForm, nbaStandings],
];

describe.each(cases)("%s form", (_name, form, standings) => {
  it("gives every standings team its last five results", () => {
    for (const row of standings) {
      expect(form[row.teamId]).toHaveLength(5);
    }
  });

  it("ends each team's results on its standings streak", () => {
    for (const row of standings) {
      const results = form[row.teamId] ?? [];
      const last = results.at(-1)?.outcome;
      let run = 0;
      for (const r of [...results].reverse()) {
        if (r.outcome !== last) break;
        run += 1;
      }
      const streak = `${last === "win" ? "W" : "L"}${run}`;
      // A streak longer than the five shown ends on all five.
      const [, letter, length] = /^([WL])(\d+)$/.exec(row.streak ?? "") ?? [];
      expect(streak[0]).toBe(letter);
      expect(run).toBe(Math.min(Number(length), results.length));
    }
  });

  it("has winners outscore losers, against teams in the same group, with unique game ids", () => {
    const ids = new Set<string>();
    for (const row of standings) {
      for (const r of form[row.teamId] ?? []) {
        ids.add(r.gameId);
        const score = r.score ?? { for: 0, against: 0 };
        if (r.outcome === "win")
          expect(score.for).toBeGreaterThan(score.against);
        else expect(score.for).toBeLessThan(score.against);
        const rival = standings.find((s) => s.teamId === r.opponentId);
        expect(rival?.group).toBe(row.group);
      }
    }
    expect(ids.size).toBe(standings.length * 5);
  });
});
