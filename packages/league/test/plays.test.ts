import type { Game, Play, Player } from "@fieldhouse/core";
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
  footballPlayers,
  footballPlays,
  hockeyGames,
  hockeyPlayers,
  hockeyPlays,
  mlbGames,
  mlbPlayers,
  mlbPlays,
  nbaGames,
  nbaPlayers,
  nbaPlays,
  soccerGames,
  soccerPlayers,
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

describe("plays name their player", () => {
  const feeds: [string, Game, readonly Play[], readonly Player[]][] = [
    ["mlb", mlbGames.live, mlbPlays.live, mlbPlayers],
    ["nba", nbaGames.live, nbaPlays.live, nbaPlayers],
    ["football", footballGames.live, footballPlays.live, footballPlayers],
    ["soccer", soccerGames.live, soccerPlays.live, soccerPlayers],
    ["hockey", hockeyGames.live, hockeyPlays.live, hockeyPlayers],
  ];

  it.each(feeds)(
    "%s: each play that names a player carries the first one's id",
    (_, game, plays, players) => {
      const roster = players.filter(
        (p) => p.teamId === game.home.id || p.teamId === game.away.id,
      );
      const surname = (p: Player) => p.name.split(" ").slice(1).join(" ");
      let named = 0;
      for (const play of plays) {
        const first = roster
          .map((p) => ({ p, at: play.text.indexOf(surname(p)) }))
          .filter(({ at }) => at >= 0)
          .sort((a, b) => a.at - b.at)[0];
        expect(play.playerId).toBe(first?.p.id);
        if (first) named++;
      }
      expect(named).toBeGreaterThan(0);
    },
  );
});
