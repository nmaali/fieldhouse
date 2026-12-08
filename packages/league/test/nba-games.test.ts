import { nba } from "@fieldhouse/sports";
import { describe, expect, it } from "vitest";
import { league, mlbGames, nbaGames } from "../src/index.ts";

const games = Object.entries(nbaGames);
const withState = games.flatMap(([name, game]) =>
  game.state === null ? [] : [[name, game.state] as const],
);

describe("NBA game fixtures", () => {
  it("cover scheduled, live, overtime and final games", () => {
    expect(Object.keys(nbaGames).sort()).toEqual([
      "final",
      "live",
      "overtime",
      "scheduled",
    ]);
    expect(nbaGames.scheduled.status).toBe("scheduled");
    expect(nbaGames.live.status).toBe("live");
    expect(nbaGames.overtime.status).toBe("live");
    expect(nbaGames.final.status).toBe("final");
  });

  it.each(games)(
    "%s is an NBA game between two different league teams",
    (_name, game) => {
      expect(game.sport).toBe(nba.id);
      expect(league).toContain(game.home);
      expect(league).toContain(game.away);
      expect(game.home).not.toBe(game.away);
      expect(Number.isNaN(Date.parse(game.startsAt))).toBe(false);
    },
  );

  it("uses different teams from the MLB fixtures, so demos don't repeat", () => {
    const mlbIds = new Set(
      Object.values(mlbGames).flatMap((g) => [g.home.id, g.away.id]),
    );
    for (const [, game] of games) {
      expect(mlbIds.has(game.home.id)).toBe(false);
      expect(mlbIds.has(game.away.id)).toBe(false);
    }
  });

  it("has no state before tip-off", () => {
    expect(nbaGames.scheduled.state).toBeNull();
  });

  it.each(withState)(
    "%s has one points entry per period and a clock within the period",
    (_name, state) => {
      expect(state.points).toHaveLength(state.period);
      const clock = nba.clock;
      if (clock === null) throw new Error("nba has a clock");
      const length =
        state.period > nba.periods.regulation
          ? clock.extraPeriodSeconds
          : clock.periodSeconds;
      expect(state.clock.seconds).toBeGreaterThanOrEqual(0);
      expect(state.clock.seconds).toBeLessThanOrEqual(length);
      if (state.shotClock !== null) {
        expect(state.shotClock).toBeLessThanOrEqual(
          clock.shotClockSeconds ?? 0,
        );
      }
    },
  );

  it("reads the live game mid-quarter through the adapter", () => {
    const state = nbaGames.live.state;
    if (state === null) throw new Error("live game needs state");
    expect(nba.formatPeriod(state, "short")).toBe("Q3");
    expect(nba.readClock(state)?.running).toBe(true);
    expect(nba.situation(state).map((item) => item.key)).toEqual(
      expect.arrayContaining([
        "possession",
        "bonus",
        "fouls",
        "timeouts",
        "run",
      ]),
    );
  });

  it("is in overtime after a tie in regulation", () => {
    const state = nbaGames.overtime.state;
    if (state === null) throw new Error("overtime game needs state");
    expect(nba.period(state).extra).toBe(true);
    const score = nba.formatScore(state);
    expect(score.columns.at(-1)).toBe("OT");
    const regulation = (side: "home" | "away") =>
      score[side].byPeriod
        .slice(0, 4)
        .reduce<number>((a, p) => a + (p ?? 0), 0);
    expect(regulation("home")).toBe(regulation("away"));
  });

  it("ends the final game with a winner", () => {
    const state = nbaGames.final.state;
    if (state === null) throw new Error("final game needs state");
    const { home, away } = nba.formatScore(state);
    expect(home.total).not.toBe(away.total);
  });
});
