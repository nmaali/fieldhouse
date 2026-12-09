import { describe, expect, it } from "vitest";
import { createTennis, type TennisState, tennis } from "../src/index.ts";

/** Away won the 1st set 6–4; 3–2 in the 2nd, home serving at 30–40. */
function state(overrides: Partial<TennisState> = {}): TennisState {
  return {
    sets: [
      { away: 6, home: 4 },
      { away: 3, home: 2 },
    ],
    points: { away: 3, home: 2 },
    tiebreak: false,
    server: "home",
    ...overrides,
  };
}

const items = (s: TennisState) => tennis.situation(s);
const item = (s: TennisState, key: string, side?: string) =>
  items(s).find(
    (each) => each.key === key && (side === undefined || each.side === side),
  );

describe("tennis periods and clock", () => {
  it("plays sets with no clock and no extra periods", () => {
    expect(tennis.id).toBe("tennis");
    expect(tennis.periods.regulation).toBe(3);
    expect(tennis.periods.name).toEqual({ one: "set", other: "sets" });
    expect(createTennis({ bestOf: 5 }).periods.regulation).toBe(5);
    expect(tennis.clock).toBeNull();
    expect(tennis.readClock(state())).toBeNull();
    expect(tennis.period(state())).toEqual({
      number: 2,
      segment: null,
      extra: false,
    });
    expect(tennis.period(state({ sets: [] })).number).toBe(1);
  });

  it("names the set, a tiebreak, and a finished set", () => {
    expect(tennis.formatPeriod(state(), "short")).toBe("Set 2");
    expect(tennis.formatPeriod(state(), "long")).toBe("2nd set");
    const breaker = state({
      sets: [{ away: 6, home: 6 }],
      tiebreak: true,
    });
    expect(tennis.formatPeriod(breaker, "short")).toBe("Set 1 TB");
    expect(tennis.formatPeriod(breaker, "long")).toBe("1st set, tiebreak");
    const done = state({ sets: [{ away: 7, home: 6 }] });
    expect(tennis.formatPeriod(done, "long")).toBe("End of the 1st set");
  });
});

describe("tennis formatScore", () => {
  it("shows games per set and totals sets won", () => {
    const score = tennis.formatScore(state());
    expect(score.away).toEqual({
      total: 1,
      byPeriod: [6, 3, null],
      extras: [],
    });
    expect(score.home.total).toBe(0);
    expect(score.columns).toEqual(["1", "2", "3"]);
    expect(score.columnNames).toEqual(["1st set", "2nd set", "3rd set"]);
    expect([score.totalLabel, score.totalName]).toEqual(["S", "Sets"]);
  });

  it.each([
    [{ away: 6, home: 4 }, 1, 0],
    [{ away: 7, home: 5 }, 1, 0],
    [{ away: 6, home: 7 }, 0, 1],
    [{ away: 12, home: 10 }, 1, 0],
    [{ away: 6, home: 5 }, 0, 0],
    [{ away: 6, home: 6 }, 0, 0],
  ])("counts a set at %o as won %i–%i", (set, away, home) => {
    const score = tennis.formatScore(state({ sets: [set] }));
    expect([score.away.total, score.home.total]).toEqual([away, home]);
  });

  it("shows five columns for best of five", () => {
    expect(createTennis({ bestOf: 5 }).formatScore(state()).columns).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
    ]);
  });
});

describe("tennis situation", () => {
  it("puts the serve and each side's call in that side's row", () => {
    expect(item(state(), "serve")?.side).toBe("home");
    expect(item(state(), "points", "away")?.value).toBe("40");
    expect(item(state(), "points", "home")).toMatchObject({
      value: "30",
      description: "30 in this game",
    });
    expect(
      item(state({ points: { away: 0, home: 1 } }), "points", "away")
        ?.description,
    ).toBe("Love in this game");
  });

  it("reads deuce and advantage", () => {
    const deuce = state({ points: { away: 4, home: 4 } });
    expect(item(deuce, "points", "home")?.value).toBe("40");
    expect(item(deuce, "deuce")?.side).toBeUndefined();
    const ad = state({ points: { away: 4, home: 5 } });
    expect(item(ad, "points", "home")).toMatchObject({
      value: "AD",
      description: "Advantage",
    });
    expect(item(ad, "deuce")).toBeUndefined();
  });

  it("flags break point for the receiver only", () => {
    expect(item(state(), "break-point")).toMatchObject({
      value: "BP",
      side: "away",
    });
    expect(
      item(state({ points: { away: 4, home: 3 } }), "break-point")?.side,
    ).toBe("away");
    expect(
      item(state({ points: { away: 3, home: 3 } }), "break-point"),
    ).toBeUndefined();
    expect(
      item(state({ points: { away: 2, home: 3 } }), "break-point"),
    ).toBeUndefined();
  });

  it("counts tiebreak points as numbers, with no break point", () => {
    const breaker = state({
      sets: [{ away: 6, home: 6 }],
      points: { away: 5, home: 3 },
      tiebreak: true,
    });
    expect(item(breaker, "points", "away")).toMatchObject({
      value: "5",
      label: "Tiebreak points",
    });
    expect(item(breaker, "tiebreak")?.value).toBe("Tiebreak");
    expect(item(breaker, "break-point")).toBeUndefined();
  });
});
