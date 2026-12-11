import { describe, expect, it } from "vitest";
import { type MlbState, mlb } from "../src/index.ts";

/** A state mid-game; override what a test cares about. */
function state(overrides: Partial<MlbState> = {}): MlbState {
  return {
    inning: 3,
    half: "top",
    outs: 1,
    balls: 2,
    strikes: 1,
    runners: { first: false, second: false, third: false },
    batterId: null,
    pitcherId: null,
    runs: [
      { away: 0, home: 1 },
      { away: 2, home: 0 },
      { away: 0, home: null },
    ],
    hits: { away: 4, home: 3 },
    errors: { away: 0, home: 1 },
    ...overrides,
  };
}

describe("mlb periods", () => {
  it("is 9 innings split into top and bottom, with extra innings", () => {
    expect(mlb.id).toBe("mlb");
    expect(mlb.periods.regulation).toBe(9);
    expect(mlb.periods.segments).toEqual(["top", "bottom"]);
    expect(mlb.periods.name).toEqual({ one: "inning", other: "innings" });
    expect(mlb.periods.extraName).toBe("extra innings");
  });

  it("has no game clock", () => {
    expect(mlb.clock).toBeNull();
    expect(mlb.readClock(state())).toBeNull();
  });

  it("reports the current period and segment", () => {
    expect(mlb.period(state({ inning: 3, half: "bottom" }))).toEqual({
      number: 3,
      segment: "bottom",
      extra: false,
    });
    expect(mlb.period(state({ inning: 10 })).extra).toBe(true);
  });
});

describe("mlb formatPeriod", () => {
  it.each([
    [1, "top", 0, "Top 1", "Top of the 1st"],
    [2, "bottom", 2, "Bot 2", "Bottom of the 2nd"],
    [3, "top", 1, "Top 3", "Top of the 3rd"],
    [4, "bottom", 0, "Bot 4", "Bottom of the 4th"],
    [11, "top", 0, "Top 11", "Top of the 11th"],
    [12, "top", 0, "Top 12", "Top of the 12th"],
    [13, "top", 0, "Top 13", "Top of the 13th"],
    [21, "top", 0, "Top 21", "Top of the 21st"],
    [22, "top", 0, "Top 22", "Top of the 22nd"],
  ] as const)(
    "inning %i %s with %i outs reads %s / %s",
    (inning, half, outs, short, long) => {
      const s = state({ inning, half, outs });
      expect(mlb.formatPeriod(s, "short")).toBe(short);
      expect(mlb.formatPeriod(s, "long")).toBe(long);
    },
  );

  it("reads the middle and end of an inning once the third out is made", () => {
    expect(mlb.formatPeriod(state({ half: "top", outs: 3 }), "short")).toBe(
      "Mid 3",
    );
    expect(mlb.formatPeriod(state({ half: "top", outs: 3 }), "long")).toBe(
      "Middle of the 3rd",
    );
    expect(mlb.formatPeriod(state({ half: "bottom", outs: 3 }), "short")).toBe(
      "End 3",
    );
    expect(mlb.formatPeriod(state({ half: "bottom", outs: 3 }), "long")).toBe(
      "End of the 3rd",
    );
  });
});

describe("mlb formatScore", () => {
  it("totals runs and adds hits and errors as R-H-E extras", () => {
    const score = mlb.formatScore(state());
    expect(score.away.total).toBe(2);
    expect(score.home.total).toBe(1);
    expect(score.away.extras).toEqual([
      { key: "hits", label: "H", name: "Hits", value: 4 },
      { key: "errors", label: "E", name: "Errors", value: 0 },
    ]);
    expect(score.home.extras.map((e) => e.value)).toEqual([3, 1]);
    expect(score.totalLabel).toBe("R");
    expect(score.totalName).toBe("Runs");
    expect(score.away.extras.map((e) => e.name)).toEqual(["Hits", "Errors"]);
  });

  it("names every inning column for screen readers", () => {
    const runs = Array.from({ length: 10 }, () => ({ away: 0, home: 0 }));
    const names = mlb.formatScore(state({ inning: 10, runs })).columnNames;
    expect(names[0]).toBe("1st inning");
    expect(names.at(-1)).toBe("10th inning");
    expect(names).toHaveLength(10);
  });

  it("labels inning columns by number, extra innings included", () => {
    expect(mlb.formatScore(state()).columns).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
    ]);
    const runs = Array.from({ length: 10 }, () => ({ away: 0, home: 0 }));
    expect(mlb.formatScore(state({ inning: 10, runs })).columns.at(-1)).toBe(
      "10",
    );
  });

  it("always shows nine inning columns, leaving unplayed innings empty", () => {
    const score = mlb.formatScore(state());
    expect(score.away.byPeriod).toEqual([
      0,
      2,
      0,
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
    expect(score.home.byPeriod).toEqual([
      1,
      0,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it("adds a column for each extra inning", () => {
    const runs = Array.from({ length: 11 }, (_, i) => ({
      away: i === 10 ? 1 : 0,
      home: i === 10 ? null : 0,
    }));
    const score = mlb.formatScore(state({ inning: 11, runs }));
    expect(score.away.byPeriod).toHaveLength(11);
    expect(score.away.total).toBe(1);
    expect(score.home.byPeriod.at(10)).toBeNull();
  });
});

describe("mlb situation", () => {
  const byKey = (s: MlbState) =>
    Object.fromEntries(mlb.situation(s).map((item) => [item.key, item]));

  it("gives the count, outs and runners, short and spoken", () => {
    const items = byKey(state({ balls: 3, strikes: 2, outs: 2 }));
    expect(items.count).toMatchObject({
      label: "Count",
      value: "3-2",
      description: "3 balls, 2 strikes",
    });
    expect(items.outs).toMatchObject({
      label: "Outs",
      value: "2",
      description: "2 outs",
    });
    expect(items.runners).toMatchObject({
      value: "Bases empty",
      description: "Bases empty",
    });
  });

  it("uses singular words for one ball, strike or out", () => {
    const items = byKey(state({ balls: 1, strikes: 1, outs: 1 }));
    expect(items.count?.description).toBe("1 ball, 1 strike");
    expect(items.outs?.description).toBe("1 out");
  });

  it.each([
    [{ first: true, second: false, third: false }, "Runner on 1st"],
    [{ first: true, second: false, third: true }, "Runners on 1st and 3rd"],
    [{ first: true, second: true, third: false }, "Runners on 1st and 2nd"],
    [{ first: true, second: true, third: true }, "Bases loaded"],
  ])("describes runners %j as %s", (runners, text) => {
    expect(byKey(state({ runners })).runners?.description).toBe(text);
  });

  it("names the batter and pitcher by player id when known", () => {
    const items = byKey(state({ batterId: "p-12", pitcherId: "p-40" }));
    expect(items.batter).toMatchObject({ label: "At bat", playerId: "p-12" });
    expect(items.pitcher).toMatchObject({
      label: "Pitching",
      playerId: "p-40",
    });
    expect(byKey(state()).batter).toBeUndefined();
  });
});

describe("mlb positions and surface", () => {
  it("lists the nine fielding positions plus designated hitter", () => {
    expect(mlb.positions.map((p) => p.code)).toEqual([
      "P",
      "C",
      "1B",
      "2B",
      "3B",
      "SS",
      "LF",
      "CF",
      "RF",
      "DH",
    ]);
    expect(mlb.positions.find((p) => p.code === "SS")?.name).toBe("Shortstop");
  });

  it("draws on a diamond with home plate and the three bases", () => {
    expect(mlb.surface.kind).toBe("diamond");
    expect(Object.keys(mlb.surface.landmarks)).toEqual(
      expect.arrayContaining(["home", "first", "second", "third", "mound"]),
    );
    const { home, second } = mlb.surface.landmarks;
    expect(second?.y).toBeLessThan(home?.y ?? 0);
  });
});

describe("mlb stat catalog", () => {
  const stat = (key: string) => mlb.statCatalog.find((s) => s.key === key);

  it("covers batting and pitching", () => {
    expect(new Set(mlb.statCatalog.map((s) => s.group))).toEqual(
      new Set(["batting", "pitching"]),
    );
  });

  it.each([
    ["batting.avg", "AVG", "average", true],
    ["batting.hr", "HR", "integer", true],
    ["batting.so", "SO", "integer", false],
    ["pitching.era", "ERA", "decimal2", false],
    ["pitching.ip", "IP", "innings", true],
    ["pitching.so", "SO", "integer", true],
  ] as const)(
    "%s is %s, formatted as %s, higher is better: %s",
    (key, abbreviation, format, higher) => {
      expect(stat(key)).toMatchObject({
        abbreviation,
        format,
        higherIsBetter: higher,
      });
    },
  );
});

describe("mlb.counts", () => {
  it("gives balls, strikes and outs as marks out of 3, 2 and 2", () => {
    const counts = mlb.counts?.(state({ balls: 2, strikes: 1, outs: 1 }));
    expect(counts?.map((c) => [c.key, c.label, c.value, c.max])).toEqual([
      ["balls", "B", 2, 3],
      ["strikes", "S", 1, 2],
      ["outs", "O", 1, 2],
    ]);
    expect(counts?.map((c) => c.description)).toEqual([
      "2 balls",
      "1 strike",
      "1 out",
    ]);
  });

  it("lets outs exceed their marks between halves", () => {
    const outs = mlb.counts?.(state({ outs: 3 })).find((c) => c.key === "outs");
    expect(outs?.value).toBe(3);
    expect(outs?.description).toBe("3 outs");
  });
});

describe("mlb.occupancy", () => {
  it("marks each base occupied or empty, at the surface's landmarks", () => {
    const occupancy = mlb.occupancy?.(
      state({ runners: { first: true, second: false, third: true } }),
    );
    expect(occupancy?.description).toBe("Runners on 1st and 3rd");
    expect(
      occupancy?.points.map((p) => [p.landmark, p.label, p.occupied]),
    ).toEqual([
      ["first", "1st", true],
      ["second", "2nd", false],
      ["third", "3rd", true],
    ]);
    for (const point of occupancy?.points ?? []) {
      expect(mlb.surface.landmarks[point.landmark]).toBeDefined();
    }
  });

  it("gives each runner the batting team's side", () => {
    const runners = { first: true, second: false, third: false };
    const top = mlb.occupancy?.(state({ half: "top", runners }));
    const bottom = mlb.occupancy?.(state({ half: "bottom", runners }));
    expect(top?.points.map((p) => p.side)).toEqual([
      "away",
      undefined,
      undefined,
    ]);
    expect(bottom?.points.map((p) => p.side)).toEqual([
      "home",
      undefined,
      undefined,
    ]);
  });

  it("describes empty and loaded bases", () => {
    const empty = { first: false, second: false, third: false };
    const loaded = { first: true, second: true, third: true };
    expect(mlb.occupancy?.(state({ runners: empty })).description).toBe(
      "Bases empty",
    );
    expect(mlb.occupancy?.(state({ runners: loaded })).description).toBe(
      "Bases loaded",
    );
  });
});

describe("nba.counts", () => {
  it("is not defined: basketball has no counts", async () => {
    const { nba } = await import("../src/index.ts");
    expect(nba.counts).toBeUndefined();
    expect(nba.occupancy).toBeUndefined();
  });
});
