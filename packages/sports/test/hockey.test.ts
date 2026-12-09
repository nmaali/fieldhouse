import { describe, expect, it } from "vitest";
import { type HockeyState, hockey } from "../src/index.ts";

/** Home up 2–1 in the 2nd, on a 5-on-4 power play. */
function state(overrides: Partial<HockeyState> = {}): HockeyState {
  return {
    period: 2,
    clock: { seconds: 731, running: true },
    goals: [
      { away: 1, home: 1 },
      { away: 0, home: 1 },
    ],
    shots: { away: 14, home: 19 },
    skaters: { away: 4, home: 5 },
    powerPlaySeconds: 84,
    emptyNet: { away: false, home: false },
    shootout: null,
    ...overrides,
  };
}

const item = (s: HockeyState, key: string) =>
  hockey.situation(s).find((each) => each.key === key);

describe("hockey periods and clock", () => {
  it("is 3 periods with overtime and no shot clock", () => {
    expect(hockey.id).toBe("hockey");
    expect(hockey.periods.regulation).toBe(3);
    expect(hockey.periods.name).toEqual({ one: "period", other: "periods" });
    expect(hockey.clock).toEqual({
      direction: "down",
      periodSeconds: 1200,
      extraPeriodSeconds: 300,
      shotClockSeconds: null,
    });
    expect(hockey.readClock(state())?.shotClock).toBeNull();
  });

  it.each([
    [1, "P1", "1st period"],
    [3, "P3", "3rd period"],
    [4, "OT", "Overtime"],
    [5, "2OT", "2nd overtime"],
  ])("period %i reads %s / %s", (period, short, long) => {
    expect(hockey.formatPeriod(state({ period }), "short")).toBe(short);
    expect(hockey.formatPeriod(state({ period }), "long")).toBe(long);
  });

  it("reads the end of a period and the shootout", () => {
    const over = { seconds: 0, running: false };
    expect(hockey.formatPeriod(state({ clock: over }), "short")).toBe("End P2");
    expect(hockey.formatPeriod(state({ clock: over }), "long")).toBe(
      "End of the 2nd period",
    );
    const shootout = { away: 1, home: 0, decided: false };
    expect(hockey.formatPeriod(state({ shootout }), "short")).toBe("SO");
  });
});

describe("hockey formatScore", () => {
  it("totals goals by period with shots on goal as an extra", () => {
    const score = hockey.formatScore(state());
    expect(score.home).toEqual({
      total: 2,
      byPeriod: [1, 1, null],
      extras: [
        { key: "shots", label: "SOG", name: "Shots on goal", value: 19 },
      ],
    });
    expect(score.columns).toEqual(["1", "2", "3"]);
    expect([score.totalLabel, score.totalName]).toEqual(["T", "Goals"]);
  });

  it("adds a shootout column and one goal for its winner once decided", () => {
    const goals = [1, 2, 3, 4].map(() => ({ away: 0, home: 0 }));
    const open = hockey.formatScore(
      state({
        period: 4,
        goals,
        shootout: { away: 2, home: 1, decided: false },
      }),
    );
    expect(open.columns).toEqual(["1", "2", "3", "OT", "SO"]);
    expect(open.columnNames.at(-1)).toBe("Shootout");
    expect(open.away.byPeriod.at(-1)).toBe(2);
    expect(open.away.total).toBe(0);
    const decided = hockey.formatScore(
      state({
        period: 4,
        goals,
        shootout: { away: 2, home: 1, decided: true },
      }),
    );
    expect([decided.away.total, decided.home.total]).toEqual([1, 0]);
  });
});

describe("hockey situation", () => {
  it("gives the power play to the side with more skaters", () => {
    expect(item(state(), "power-play")).toMatchObject({
      value: "PP 1:24",
      description: "On the power play, 5 on 4, 1:24 left",
      side: "home",
    });
    expect(item(state(), "strength")).toMatchObject({
      value: "4v5",
      description: "Away 4 skaters, home 5",
    });
  });

  it("shows no power play or strength at even strength", () => {
    const even = state({
      skaters: { away: 5, home: 5 },
      powerPlaySeconds: null,
    });
    expect(hockey.situation(even)).toEqual([]);
    expect(
      item(state({ skaters: { away: 4, home: 4 } }), "power-play"),
    ).toBeUndefined();
    expect(
      item(state({ skaters: { away: 3, home: 3 } }), "strength")?.value,
    ).toBe("3v3");
  });

  it("flags a pulled goalie", () => {
    const pulled = state({ emptyNet: { away: true, home: false } });
    expect(item(pulled, "empty-net")).toMatchObject({
      value: "EN",
      side: "away",
    });
  });
});
