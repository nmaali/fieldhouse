import { describe, expect, it } from "vitest";
import { type SoccerState, soccer } from "../src/index.ts";

/** 67 minutes in, home up 2–1, one away player sent off. */
function state(overrides: Partial<SoccerState> = {}): SoccerState {
  return {
    period: 2,
    clock: { seconds: 67 * 60 + 12, running: true },
    addedMinutes: null,
    goals: [
      { away: 1, home: 1 },
      { away: 0, home: 1 },
    ],
    yellowCards: { away: 2, home: 1 },
    redCards: { away: 1, home: 0 },
    penalties: null,
    ...overrides,
  };
}

const item = (s: SoccerState, key: string, side?: string) =>
  soccer
    .situation(s)
    .find(
      (each) => each.key === key && (side === undefined || each.side === side),
    );

describe("soccer periods and clock", () => {
  it("is two halves with extra time on a clock that counts up", () => {
    expect(soccer.id).toBe("soccer");
    expect(soccer.periods).toEqual({
      regulation: 2,
      name: { one: "half", other: "halves" },
      segments: [],
      extraName: "extra time",
    });
    expect(soccer.clock).toEqual({
      direction: "up",
      periodSeconds: 2700,
      extraPeriodSeconds: 900,
      shotClockSeconds: null,
    });
    expect(soccer.readClock(state())).toEqual({
      seconds: 4032,
      running: true,
      shotClock: null,
    });
    expect(soccer.period(state({ period: 3 })).extra).toBe(true);
  });

  it.each([
    [1, 600, "1H", "1st half"],
    [2, 4000, "2H", "2nd half"],
    [3, 5700, "ET1", "Extra time, 1st half"],
    [4, 6600, "ET2", "Extra time, 2nd half"],
  ])(
    "period %i reads %s / %s while playing",
    (period, seconds, short, long) => {
      const s = state({ period, clock: { seconds, running: true } });
      expect(soccer.formatPeriod(s, "short")).toBe(short);
      expect(soccer.formatPeriod(s, "long")).toBe(long);
    },
  );

  it("stays in the half through added time and reads breaks once stopped", () => {
    const added = state({
      period: 1,
      clock: { seconds: 2700 + 95, running: true },
      addedMinutes: 3,
    });
    expect(soccer.formatPeriod(added, "short")).toBe("1H");
    const stopped = (period: number, seconds: number) =>
      soccer.formatPeriod(
        state({ period, clock: { seconds, running: false } }),
        "long",
      );
    expect(stopped(1, 2700 + 180)).toBe("Halftime");
    expect(stopped(1, 1200)).toBe("1st half");
    expect(stopped(2, 5400)).toBe("End of the 2nd half");
    expect(stopped(3, 6300)).toBe("Extra time, halftime");
    expect(stopped(4, 7200)).toBe("End of extra time");
  });

  it("reads the penalty shootout", () => {
    const s = state({ period: 4, penalties: { away: 3, home: 4 } });
    expect(soccer.formatPeriod(s, "short")).toBe("PEN");
    expect(soccer.formatPeriod(s, "long")).toBe("Penalty shootout");
  });
});

describe("soccer formatScore", () => {
  it("totals goals by half", () => {
    const score = soccer.formatScore(state());
    expect(score.home).toEqual({ total: 2, byPeriod: [1, 1], extras: [] });
    expect(score.away.total).toBe(1);
    expect(score.columns).toEqual(["1H", "2H"]);
    expect(score.columnNames).toEqual(["1st half", "2nd half"]);
    expect([score.totalLabel, score.totalName]).toEqual(["G", "Goals"]);
  });

  it("shows shootout kicks in their own column, outside the goal total", () => {
    const goals = [1, 2, 3, 4].map(() => ({ away: 0, home: 0 }));
    const score = soccer.formatScore(
      state({ period: 4, goals, penalties: { away: 3, home: 4 } }),
    );
    expect(score.columns).toEqual(["1H", "2H", "ET1", "ET2", "PEN"]);
    expect(score.columnNames.at(-1)).toBe("Penalty shootout");
    expect(score.home.byPeriod.at(-1)).toBe(4);
    expect([score.home.total, score.away.total]).toEqual([0, 0]);
  });
});

describe("soccer situation", () => {
  it("lists each team's cards on its side, only when it has some", () => {
    expect(item(state(), "red-cards", "away")).toMatchObject({
      value: "1",
      description: "1 red card",
    });
    expect(item(state(), "red-cards", "home")).toBeUndefined();
    expect(item(state(), "yellow-cards", "away")?.description).toBe(
      "2 yellow cards",
    );
  });

  it("shows added time until the shootout", () => {
    expect(item(state({ addedMinutes: 4 }), "added-time")).toMatchObject({
      value: "+4",
      description: "4 minutes of added time",
    });
    expect(item(state(), "added-time")).toBeUndefined();
    expect(
      item(
        state({ addedMinutes: 4, penalties: { away: 0, home: 0 } }),
        "added-time",
      ),
    ).toBeUndefined();
  });
});
