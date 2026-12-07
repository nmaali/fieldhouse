import { mlb } from "@fieldhouse/sports";
import { describe, expect, it } from "vitest";
import { league, mlbGames } from "../src/index.ts";

const games = Object.entries(mlbGames);

describe("MLB game fixtures", () => {
  it("cover scheduled, live, extra-innings and final games", () => {
    expect(Object.keys(mlbGames).sort()).toEqual([
      "extraInnings",
      "final",
      "live",
      "scheduled",
    ]);
    expect(mlbGames.scheduled.status).toBe("scheduled");
    expect(mlbGames.live.status).toBe("live");
    expect(mlbGames.extraInnings.status).toBe("live");
    expect(mlbGames.final.status).toBe("final");
  });

  it.each(games)(
    "%s is an MLB game between two different league teams",
    (_name, game) => {
      expect(game.sport).toBe(mlb.id);
      expect(league).toContain(game.home);
      expect(league).toContain(game.away);
      expect(game.home).not.toBe(game.away);
      expect(Number.isNaN(Date.parse(game.startsAt))).toBe(false);
    },
  );

  it("has no state before the first pitch", () => {
    expect(mlbGames.scheduled.state).toBeNull();
  });

  it.each(games.filter(([, g]) => g.state !== null))(
    "%s has one runs entry per inning played, and at least as many hits as runs",
    (_name, game) => {
      const state = game.state;
      if (state === null) throw new Error("unreachable");
      expect(state.runs).toHaveLength(state.inning);
      const score = mlb.formatScore(state);
      expect(state.hits.away).toBeGreaterThanOrEqual(score.away.total);
      expect(state.hits.home).toBeGreaterThanOrEqual(score.home.total);
    },
  );

  it("reads the live game mid-inning through the adapter", () => {
    const state = mlbGames.live.state;
    if (state === null) throw new Error("live game needs state");
    expect(mlb.period(state).extra).toBe(false);
    expect(mlb.formatPeriod(state, "long")).toMatch(
      /^(Top|Bottom) of the \d+(st|nd|rd|th)$/,
    );
    expect(mlb.situation(state).map((item) => item.key)).toEqual(
      expect.arrayContaining(["count", "outs", "runners"]),
    );
  });

  it("is past regulation in the extra-innings game", () => {
    const state = mlbGames.extraInnings.state;
    if (state === null) throw new Error("extra-innings game needs state");
    expect(mlb.period(state).extra).toBe(true);
    expect(mlb.formatScore(state).home.byPeriod.length).toBeGreaterThan(9);
  });

  it("ends the final game with a winner", () => {
    const state = mlbGames.final.state;
    if (state === null) throw new Error("final game needs state");
    const { home, away } = mlb.formatScore(state);
    expect(home.total).not.toBe(away.total);
  });
});
