import type { Game, Play } from "@fieldhouse/core";
import { describe, expect, it } from "vitest";
import { mlbGames, mlbPlays, nbaGames, nbaPlays } from "../src/index.ts";

type Totals = { away: number; home: number };

/** Each side's total from the fixture state, whichever sport. */
function totals(game: Game<unknown>): Totals {
  const state = game.state as {
    runs?: { away: number; home: number | null }[];
    points?: { away: number; home: number }[];
  };
  const parts = state.runs ?? state.points ?? [];
  return {
    away: parts.reduce((sum, p) => sum + p.away, 0),
    home: parts.reduce((sum, p) => sum + (p.home ?? 0), 0),
  };
}

const cases: [string, Game<unknown>, readonly Play[]][] = [
  ["MLB live", mlbGames.live, mlbPlays.live],
  ["MLB final", mlbGames.final, mlbPlays.final],
  ["NBA live", nbaGames.live, nbaPlays.live],
  ["NBA final", nbaGames.final, nbaPlays.final],
];

describe.each(cases)("%s plays", (_name, game, plays) => {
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
    expect(scored).toEqual(totals(game));
  });

  it("mark at least one play important, for the live region", () => {
    expect(plays.some((p) => p.important)).toBe(true);
  });
});
