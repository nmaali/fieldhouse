import { describe, expect, it } from "vitest";
import { type NbaState, nba } from "../src/index.ts";

/** A state mid-game; override what a test cares about. */
function state(overrides: Partial<NbaState> = {}): NbaState {
  return {
    period: 3,
    clock: { seconds: 332, running: true },
    shotClock: 14,
    possession: "home",
    points: [
      { away: 28, home: 24 },
      { away: 22, home: 30 },
      { away: 9, home: 11 },
    ],
    teamFouls: { away: 2, home: 5 },
    timeouts: { away: 4, home: 3 },
    bonus: { away: true, home: false },
    run: null,
    ...overrides,
  };
}

describe("nba periods and clock", () => {
  it("is 4 quarters with overtime", () => {
    expect(nba.id).toBe("nba");
    expect(nba.periods).toEqual({
      regulation: 4,
      name: { one: "quarter", other: "quarters" },
      segments: [],
      extraName: "overtime",
    });
  });

  it("counts down 12-minute quarters and 5-minute overtimes, with a 24-second shot clock", () => {
    expect(nba.clock).toEqual({
      direction: "down",
      periodSeconds: 720,
      extraPeriodSeconds: 300,
      shotClockSeconds: 24,
    });
  });

  it("reads the game clock and shot clock from state", () => {
    expect(nba.readClock(state())).toEqual({
      seconds: 332,
      running: true,
      shotClock: 14,
    });
    expect(nba.readClock(state({ shotClock: null })).shotClock).toBeNull();
  });

  it("reports the period, past regulation in overtime", () => {
    expect(nba.period(state())).toEqual({
      number: 3,
      segment: null,
      extra: false,
    });
    expect(nba.period(state({ period: 5 })).extra).toBe(true);
  });
});

describe("nba formatPeriod", () => {
  it.each([
    [1, "Q1", "1st quarter"],
    [2, "Q2", "2nd quarter"],
    [3, "Q3", "3rd quarter"],
    [4, "Q4", "4th quarter"],
    [5, "OT", "Overtime"],
    [6, "2OT", "2nd overtime"],
    [7, "3OT", "3rd overtime"],
  ])("period %i reads %s / %s while running", (period, short, long) => {
    const s = state({ period, clock: { seconds: 100, running: true } });
    expect(nba.formatPeriod(s, "short")).toBe(short);
    expect(nba.formatPeriod(s, "long")).toBe(long);
  });

  it.each([
    [1, "End Q1", "End of the 1st quarter"],
    [2, "Half", "Halftime"],
    [3, "End Q3", "End of the 3rd quarter"],
    [5, "End OT", "End of overtime"],
    [6, "End 2OT", "End of the 2nd overtime"],
  ])("period %i at 0:00 reads %s / %s", (period, short, long) => {
    const s = state({ period, clock: { seconds: 0, running: false } });
    expect(nba.formatPeriod(s, "short")).toBe(short);
    expect(nba.formatPeriod(s, "long")).toBe(long);
  });

  it("does not call a stopped clock with time left the end of a period", () => {
    const s = state({ period: 2, clock: { seconds: 45, running: false } });
    expect(nba.formatPeriod(s, "short")).toBe("Q2");
  });
});

describe("nba formatScore", () => {
  it("totals points and pads quarters not yet played", () => {
    const score = nba.formatScore(state());
    expect(score.totalLabel).toBe("T");
    expect(score.totalName).toBe("Points");
    expect(score.columnNames).toEqual([
      "1st quarter",
      "2nd quarter",
      "3rd quarter",
      "4th quarter",
    ]);
    expect(score.columns).toEqual(["1", "2", "3", "4"]);
    expect(score.away).toEqual({
      total: 59,
      byPeriod: [28, 22, 9, null],
      extras: [],
    });
    expect(score.home.total).toBe(65);
  });

  it("adds a column per overtime", () => {
    const points = [
      { away: 25, home: 25 },
      { away: 25, home: 25 },
      { away: 25, home: 25 },
      { away: 25, home: 25 },
      { away: 10, home: 10 },
      { away: 7, home: 12 },
    ];
    const score = nba.formatScore(state({ period: 6, points }));
    expect(score.columns).toEqual(["1", "2", "3", "4", "OT", "2OT"]);
    expect(score.columnNames.slice(4)).toEqual(["Overtime", "2nd overtime"]);
    expect(score.home.byPeriod).toHaveLength(6);
    expect(score.home.total).toBe(122);
    expect(score.away.total).toBe(117);
  });
});

describe("nba situation", () => {
  const byKey = (s: NbaState) =>
    nba.situation(s).map((item) => [item.key, item.side, item.value]);

  it("lists possession, bonus, fouls and timeouts per team", () => {
    expect(byKey(state())).toEqual([
      ["possession", "home", "Ball"],
      ["bonus", "away", "Bonus"],
      ["fouls", "away", "2"],
      ["fouls", "home", "5"],
      ["timeouts", "away", "4"],
      ["timeouts", "home", "3"],
    ]);
  });

  it("describes each item in full for screen readers", () => {
    const items = nba.situation(state());
    expect(items.map((i) => i.description)).toEqual([
      "Has possession",
      "In the bonus",
      "2 team fouls",
      "5 team fouls",
      "4 timeouts left",
      "3 timeouts left",
    ]);
    const one = nba.situation(
      state({
        teamFouls: { away: 1, home: 0 },
        timeouts: { away: 1, home: 0 },
      }),
    );
    expect(one.find((i) => i.key === "fouls")?.description).toBe("1 team foul");
    expect(one.find((i) => i.key === "timeouts")?.description).toBe(
      "1 timeout left",
    );
  });

  it("adds the current run and drops possession when nobody has the ball", () => {
    const items = nba.situation(
      state({
        possession: null,
        bonus: { away: false, home: false },
        run: { side: "away", for: 10, against: 2 },
      }),
    );
    expect(items[0]?.key).toBe("fouls");
    const run = items.find((i) => i.key === "run");
    expect(run).toMatchObject({
      side: "away",
      value: "10–2",
      description: "10–2 run",
    });
  });
});

describe("nba positions, surface and stats", () => {
  it("has the five positions plus guard and forward", () => {
    expect(nba.positions.map((p) => p.code)).toEqual([
      "PG",
      "SG",
      "SF",
      "PF",
      "C",
      "G",
      "F",
    ]);
  });

  it("is a 94 × 50 court with both baskets", () => {
    expect(nba.surface.kind).toBe("court");
    expect([nba.surface.width, nba.surface.height]).toEqual([94, 50]);
    expect(Object.keys(nba.surface.landmarks)).toEqual(
      expect.arrayContaining(["center", "basketLeft", "basketRight"]),
    );
  });

  it("formats shooting as percentages and counts turnovers and fouls as worse when higher", () => {
    const stat = (key: string) => nba.statCatalog.find((s) => s.key === key);
    expect(stat("box.pts")).toMatchObject({
      abbreviation: "PTS",
      format: "integer",
      higherIsBetter: true,
    });
    expect(stat("shooting.fg_pct")).toMatchObject({
      abbreviation: "FG%",
      format: "percent",
    });
    expect(stat("shooting.3p_pct")?.abbreviation).toBe("3P%");
    expect(stat("box.tov")?.higherIsBetter).toBe(false);
    expect(stat("box.pf")?.higherIsBetter).toBe(false);
  });
});
