import type { Game, Play } from "@fieldhouse/core";
import {
  football,
  hockey,
  mlb,
  nba,
  type SportAdapter,
  soccer,
  tennis,
} from "@fieldhouse/sports";
import { describe, expect, it } from "vitest";
import {
  footballGames,
  footballPlays,
  hockeyGames,
  hockeyPlays,
  mlbGames,
  mlbPlays,
  nbaGames,
  nbaPlays,
  soccerGames,
  soccerPlays,
  tennisMatches,
  tennisPlays,
} from "../src/index.ts";

type Totals = { away: number; home: number };

/** Each side's total, as the sport's adapter reads the fixture state. */
function totals(adapter: SportAdapter<unknown>, game: Game<unknown>): Totals {
  const score = adapter.formatScore(game.state);
  return { away: score.away.total, home: score.home.total };
}

const sport = <S>(
  name: string,
  adapter: SportAdapter<S>,
  games: { live: Game<S>; final: Game<S> },
  plays: { live: readonly Play[]; final: readonly Play[] },
): [string, SportAdapter<unknown>, Game<unknown>, readonly Play[]][] => [
  [`${name} live`, adapter as SportAdapter<unknown>, games.live, plays.live],
  [`${name} final`, adapter as SportAdapter<unknown>, games.final, plays.final],
];

const cases = [
  ...sport("MLB", mlb, mlbGames, mlbPlays),
  ...sport("NBA", nba, nbaGames, nbaPlays),
  ...sport("Football", football, footballGames, footballPlays),
  ...sport("Soccer", soccer, soccerGames, soccerPlays),
  ...sport("Hockey", hockey, hockeyGames, hockeyPlays),
  ...sport("Tennis", tennis, tennisMatches, tennisPlays),
];

describe.each(cases)("%s plays", (_name, adapter, game, plays) => {
  it("have unique ids", () => {
    expect(new Set(plays.map((p) => p.id)).size).toBe(plays.length);
  });

  it("carry a score exactly when they score, and only the scoring side's goes up", () => {
    let last: Totals | null = null;
    for (const play of plays) {
      expect(play.score !== undefined).toBe(play.scoring);
      if (!play.score) continue;
      if (last) {
        const other = play.side === "home" ? "away" : "home";
        expect(play.score[other]).toBe(last[other]);
        if (play.side)
          expect(play.score[play.side]).toBeGreaterThan(last[play.side]);
      }
      last = play.score;
    }
  });

  it("end on the game's current score", () => {
    const scored = plays.filter((p) => p.score).at(-1)?.score;
    expect(scored).toEqual(totals(adapter, game));
  });

  it("mark at least one play important, for the live region", () => {
    expect(plays.some((p) => p.important)).toBe(true);
  });
});
