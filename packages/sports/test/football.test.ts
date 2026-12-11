import { describe, expect, it } from "vitest";
import { type FootballState, football } from "../src/index.ts";

/** Home ball, 3rd and 7 at the away 35, 8:14 left in the 2nd. */
function state(overrides: Partial<FootballState> = {}): FootballState {
  return {
    period: 2,
    clock: { seconds: 494, running: true },
    playClock: 22,
    possession: "home",
    down: 3,
    distance: 7,
    ballOn: { side: "away", yardLine: 35 },
    points: [
      { away: 7, home: 3 },
      { away: 0, home: 7 },
    ],
    timeouts: { away: 3, home: 2 },
    ...overrides,
  };
}

const item = (s: FootballState, key: string) =>
  football.situation(s).find((each) => each.key === key);

describe("football periods and clock", () => {
  it("is 4 quarters with overtime", () => {
    expect(football.id).toBe("football");
    expect(football.periods).toEqual({
      regulation: 4,
      name: { one: "quarter", other: "quarters" },
      segments: [],
      extraName: "overtime",
    });
  });

  it("counts down 15-minute quarters and 10-minute overtimes, with a 40-second play clock", () => {
    expect(football.clock).toEqual({
      direction: "down",
      periodSeconds: 900,
      extraPeriodSeconds: 600,
      shotClockSeconds: 40,
    });
    expect(football.readClock(state())).toEqual({
      seconds: 494,
      running: true,
      shotClock: 22,
    });
  });

  it("reports the period, past regulation in overtime", () => {
    expect(football.period(state()).extra).toBe(false);
    expect(football.period(state({ period: 5 })).extra).toBe(true);
  });
});

describe("football formatPeriod", () => {
  it.each([
    [1, "Q1", "1st quarter"],
    [4, "Q4", "4th quarter"],
    [5, "OT", "Overtime"],
    [6, "2OT", "2nd overtime"],
  ])("period %i reads %s / %s", (period, short, long) => {
    const s = state({ period });
    expect(football.formatPeriod(s, "short")).toBe(short);
    expect(football.formatPeriod(s, "long")).toBe(long);
  });

  it("reads halftime and the end of a quarter when the clock runs out", () => {
    const over = { seconds: 0, running: false };
    expect(football.formatPeriod(state({ clock: over }), "long")).toBe(
      "Halftime",
    );
    expect(
      football.formatPeriod(state({ period: 3, clock: over }), "short"),
    ).toBe("End Q3");
    expect(
      football.formatPeriod(state({ period: 5, clock: over }), "long"),
    ).toBe("End of overtime");
  });
});

describe("football formatScore", () => {
  it("totals points by quarter, padding unplayed quarters", () => {
    const score = football.formatScore(state());
    expect(score.home).toEqual({
      total: 10,
      byPeriod: [3, 7, null, null],
      extras: [],
    });
    expect(score.away.total).toBe(7);
    expect(score.columns).toEqual(["1", "2", "3", "4"]);
    expect(score.columnNames[0]).toBe("1st quarter");
    expect([score.totalLabel, score.totalName]).toEqual(["T", "Points"]);
  });

  it("adds an overtime column", () => {
    const points = [1, 2, 3, 4, 5].map(() => ({ away: 3, home: 3 }));
    const score = football.formatScore(state({ period: 5, points }));
    expect(score.columns).toEqual(["1", "2", "3", "4", "OT"]);
    expect(score.columnNames[4]).toBe("Overtime");
  });
});

describe("football situation", () => {
  it("gives down and distance and the ball's spot to the team with the ball", () => {
    expect(item(state(), "possession")?.side).toBe("home");
    expect(item(state(), "down")).toMatchObject({
      value: "3rd & 7",
      description: "3rd and 7",
      side: "home",
    });
    expect(item(state(), "ball-on")).toMatchObject({
      value: "OPP 35",
      description: "At the opponent's 35-yard line",
    });
    expect(
      item(state({ ballOn: { side: "home", yardLine: 25 } }), "ball-on")?.value,
    ).toBe("OWN 25");
    expect(
      item(state({ ballOn: { side: "home", yardLine: 50 } }), "ball-on")?.value,
    ).toBe("50");
  });

  it("reads goal to go", () => {
    const s = state({ down: 1, distance: null });
    expect(item(s, "down")?.value).toBe("1st & Goal");
    expect(item(s, "down")?.description).toBe("1st and goal");
  });

  it("flags the red zone inside the opponent's 20 only", () => {
    const at = (side: "home" | "away", yardLine: number) =>
      item(state({ ballOn: { side, yardLine } }), "red-zone");
    expect(at("away", 20)?.side).toBe("home");
    expect(at("away", 21)).toBeUndefined();
    expect(at("home", 10)).toBeUndefined();
  });

  it("drops possession items on a dead ball but keeps timeouts", () => {
    const keys = football
      .situation(state({ possession: null, down: null, ballOn: null }))
      .map((each) => `${each.key}:${each.side}`);
    expect(keys).toEqual(["timeouts:away", "timeouts:home"]);
    expect(item(state(), "timeouts")?.description).toBe("3 timeouts left");
  });
});

describe("football spots (ADR 0014)", () => {
  // The away team's end zone is on the left (x 0–10), the home team's on
  // the right; each attacks the other's.
  it("marks the line of scrimmage, the line to gain and the ball", () => {
    // Home has it, 3rd & 7 at the away 35: home attacks left.
    const spots = football.spots?.(state({ down: 3, distance: 7 }));
    expect(spots?.description).toBe(
      "3rd and 7. At the opponent's 35-yard line",
    );
    expect(
      spots?.points.map(({ key, x, y, emphasis }) => [key, x, y, emphasis]),
    ).toEqual([
      ["scrimmage", 45, undefined, undefined],
      ["line-to-gain", 38, undefined, true],
      ["ball", 45, 80 / 3, undefined],
    ]);
  });

  it("puts the line to gain on the goal line when it is goal to go", () => {
    const spots = football.spots?.(
      state({
        possession: "away",
        down: 1,
        distance: null,
        ballOn: { side: "home", yardLine: 8 },
      }),
    );
    expect(spots?.points.find((p) => p.key === "line-to-gain")?.x).toBe(110);
    expect(spots?.points.find((p) => p.key === "scrimmage")?.x).toBe(102);
  });

  it("marks nothing on a dead ball", () => {
    const spots = football.spots?.(
      state({ possession: null, down: null, ballOn: null }),
    );
    expect(spots).toEqual({ description: "", points: [] });
  });
});
