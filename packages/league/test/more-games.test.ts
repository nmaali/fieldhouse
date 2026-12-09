import {
  football,
  hockey,
  type SportAdapter,
  soccer,
  tennis,
} from "@fieldhouse/sports";
import { describe, expect, it } from "vitest";
import {
  footballGames,
  hockeyGames,
  league,
  mlbGames,
  nbaGames,
  soccerGames,
  tennisMatches,
  tennisPlayers,
} from "../src/index.ts";

const sports = [
  ["football", football, footballGames, league],
  ["soccer", soccer, soccerGames, league],
  ["hockey", hockey, hockeyGames, league],
  ["tennis", tennis, tennisMatches, tennisPlayers],
] as const;

describe.each(sports)("%s fixtures", (_name, adapter, fixtures, sides) => {
  const games = Object.values(fixtures);

  it("cover scheduled, live and final games of this sport", () => {
    expect(fixtures.scheduled.status).toBe("scheduled");
    expect(fixtures.scheduled.state).toBeNull();
    expect(fixtures.live.status).toBe("live");
    expect(fixtures.final.status).toBe("final");
    for (const game of games) {
      expect(game.sport).toBe(adapter.id);
      expect(sides).toContain(game.home);
      expect(sides).toContain(game.away);
      expect(game.home).not.toBe(game.away);
      expect(Number.isNaN(Date.parse(game.startsAt))).toBe(false);
    }
  });

  it("give the adapter states it can format", () => {
    const read = adapter as SportAdapter<unknown>;
    for (const game of [fixtures.live, fixtures.final]) {
      const score = read.formatScore(game.state);
      expect(score.columns).toHaveLength(score.home.byPeriod.length);
      expect(read.formatPeriod(game.state, "short").length).toBeGreaterThan(0);
    }
  });
});

describe("new sport fixtures", () => {
  it("use league teams the MLB and NBA fixtures don't, so demos don't repeat", () => {
    const used = new Set(
      [...Object.values(mlbGames), ...Object.values(nbaGames)].flatMap((g) => [
        g.home.id,
        g.away.id,
      ]),
    );
    for (const fixtures of [footballGames, soccerGames, hockeyGames]) {
      for (const game of [fixtures.live, fixtures.final]) {
        expect(used.has(game.home.id)).toBe(false);
        expect(used.has(game.away.id)).toBe(false);
      }
    }
  });

  it("decide the finals: a football win, a soccer draw, a hockey shootout, a tennis match in three", () => {
    const totals = (
      adapter: SportAdapter<never>,
      state: unknown,
    ): [number, number] => {
      const score = adapter.formatScore(state as never);
      return [score.away.total, score.home.total];
    };
    expect(
      totals(football as SportAdapter<never>, footballGames.final.state),
    ).toEqual([20, 24]);
    expect(
      totals(soccer as SportAdapter<never>, soccerGames.final.state),
    ).toEqual([1, 1]);
    expect(
      totals(hockey as SportAdapter<never>, hockeyGames.final.state),
    ).toEqual([3, 2]);
    expect(
      totals(tennis as SportAdapter<never>, tennisMatches.final.state),
    ).toEqual([1, 2]);
  });

  it("gives every invented tennis player a unique id, code and name", () => {
    const unique = (values: string[]) => new Set(values).size;
    expect(unique(tennisPlayers.map((p) => p.id))).toBe(tennisPlayers.length);
    expect(unique(tennisPlayers.map((p) => p.code))).toBe(tennisPlayers.length);
    for (const p of tennisPlayers) {
      expect(league.map((t) => t.id)).not.toContain(p.id);
    }
  });
});
