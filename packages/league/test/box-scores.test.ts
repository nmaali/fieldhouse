import type { BoxScoreLines, Game, StatLine } from "@fieldhouse/core";
import { football, hockey, mlb, nba, soccer, tennis } from "@fieldhouse/sports";
import { describe, expect, it } from "vitest";
import {
  footballBoxScores,
  footballGames,
  footballPlayers,
  hockeyBoxScores,
  hockeyGames,
  hockeyPlayers,
  mlbBoxScores,
  mlbGames,
  mlbPlayers,
  nbaBoxScores,
  nbaGames,
  nbaPlayers,
  soccerBoxScores,
  soccerGames,
  soccerPlayers,
  tennisBoxScores,
  tennisMatches,
  tennisPlayerRecords,
} from "../src/index.ts";

const SIDES = ["away", "home"] as const;
const sum = (lines: readonly StatLine[], key: string) =>
  lines.reduce((total, line) => total + (line.stats[key] ?? 0), 0);
const other = (side: "away" | "home") => (side === "away" ? "home" : "away");

describe.each([
  ["MLB", mlb.statCatalog, mlbBoxScores, mlbGames, mlbPlayers],
  ["NBA", nba.statCatalog, nbaBoxScores, nbaGames, nbaPlayers],
  [
    "Football",
    football.statCatalog,
    footballBoxScores,
    footballGames,
    footballPlayers,
  ],
  ["Soccer", soccer.statCatalog, soccerBoxScores, soccerGames, soccerPlayers],
  ["Hockey", hockey.statCatalog, hockeyBoxScores, hockeyGames, hockeyPlayers],
  [
    "Tennis",
    tennis.statCatalog,
    tennisBoxScores,
    tennisMatches,
    tennisPlayerRecords,
  ],
] as const)("%s box scores", (_name, catalog, boxScores, games, players) => {
  const keys = new Set(catalog.map((stat) => stat.key));
  const cases = (["live", "final"] as const).flatMap((which) =>
    SIDES.map((side) => [which, side] as const),
  );

  it.each(cases)(
    "%s %s: every line is a player on that side's team, once, with catalog stats",
    (which, side) => {
      const game: Game<unknown> = games[which];
      const lines: BoxScoreLines = boxScores[which];
      const ids = lines[side].map((line) => line.playerId);
      expect(new Set(ids).size).toBe(ids.length);
      for (const line of lines[side]) {
        const player = players.find((p) => p.id === line.playerId);
        expect(player?.teamId, line.playerId).toBe(game[side].id);
        for (const key of Object.keys(line.stats)) expect(keys).toContain(key);
      }
    },
  );
});

describe("MLB box scores add up to the line score", () => {
  it.each(["live", "final"] as const)("%s", (which) => {
    const state = mlbGames[which].state;
    if (state === null) throw new Error("fixture has no state");
    for (const side of SIDES) {
      const lines = mlbBoxScores[which][side];
      const runs = state.runs.reduce((t, inning) => t + (inning[side] ?? 0), 0);
      expect(sum(lines, "batting.r"), `${side} runs`).toBe(runs);
      expect(sum(lines, "batting.h"), `${side} hits`).toBe(state.hits[side]);
      expect(sum(lines, "batting.rbi")).toBeLessThanOrEqual(runs);
      // The other side's pitchers faced these batters.
      const pitchers = mlbBoxScores[which][other(side)];
      expect(sum(pitchers, "pitching.h")).toBe(state.hits[side]);
      expect(sum(pitchers, "pitching.er")).toBeLessThanOrEqual(runs);
      expect(sum(pitchers, "pitching.bb")).toBe(sum(lines, "batting.bb"));
      expect(sum(pitchers, "pitching.so")).toBe(sum(lines, "batting.so"));
      // Outs recorded: 3 for every inning this side batted in full, plus the current one's.
      const innings = state.runs.filter(
        (inning) => inning[side] !== null,
      ).length;
      const inProgress =
        state.half === (side === "away" ? "top" : "bottom") && state.outs < 3;
      const outs =
        (inProgress ? innings - 1 : innings) * 3 +
        (inProgress ? state.outs : 0);
      expect(sum(pitchers, "pitching.ip"), `outs against ${side}`).toBe(outs);
      for (const line of lines) {
        const {
          "batting.h": h = 0,
          "batting.ab": ab = 0,
          "batting.hr": hr = 0,
        } = line.stats;
        expect(h).toBeLessThanOrEqual(ab);
        expect(hr).toBeLessThanOrEqual(h);
      }
    }
  });
});

describe("NBA box scores add up to the score and the clock", () => {
  it.each(["live", "final"] as const)("%s", (which) => {
    const state = nbaGames[which].state;
    if (state === null) throw new Error("fixture has no state");
    const score = nba.formatScore(state);
    // 12-minute quarters; minutes are rounded, so allow one per player.
    const played =
      (state.period - 1) * 12 + (12 * 60 - state.clock.seconds) / 60;
    for (const side of SIDES) {
      const lines = nbaBoxScores[which][side];
      expect(sum(lines, "box.pts"), `${side} points`).toBe(score[side].total);
      expect(Math.abs(sum(lines, "box.min") - played * 5)).toBeLessThan(
        lines.length,
      );
      for (const { stats } of lines) {
        const get = (key: string) => stats[key] ?? 0;
        expect(get("shooting.fgm")).toBeLessThanOrEqual(get("shooting.fga"));
        expect(get("shooting.3pm")).toBeLessThanOrEqual(get("shooting.3pa"));
        expect(get("shooting.3pm")).toBeLessThanOrEqual(get("shooting.fgm"));
        expect(get("shooting.3pa")).toBeLessThanOrEqual(get("shooting.fga"));
        expect(get("shooting.ftm")).toBeLessThanOrEqual(get("shooting.fta"));
        expect(get("box.pts")).toBe(
          2 * get("shooting.fgm") + get("shooting.3pm") + get("shooting.ftm"),
        );
      }
    }
  });
});
