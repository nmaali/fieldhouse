// @vitest-environment node
import type { Projection } from "@fieldhouse/core";
import { describe, expect, it } from "vitest";
import {
  formatPoints,
  leadMargin,
  lineupTotals,
  matchupLead,
} from "../../src/logic/index.js";

const projections: Projection[] = [
  { playerId: "a", gameId: "g1", projected: 10.2, points: 4.1 },
  { playerId: "b", gameId: "g1", projected: 8.1, points: 9.25 },
  { playerId: "c", gameId: "g2", projected: 12 },
  { playerId: "bench", gameId: "g3", projected: 20, points: 30 },
];

describe("lineupTotals", () => {
  it("sums the starters' points and projections, with the games points come from once each", () => {
    const totals = lineupTotals({ C: ["a"], OF: ["b", "c"] }, projections);
    expect(totals).toEqual({
      points: 13.4,
      projected: 30.3,
      // c's game hasn't started: no points, so not one of the games.
      gameIds: ["g1"],
      started: true,
    });
  });

  it("is not started while no starter's game has started", () => {
    const totals = lineupTotals({ C: ["c"] }, projections);
    expect(totals.started).toBe(false);
    expect(totals.points).toBe(0);
    expect(totals.projected).toBe(12);
    expect(totals.gameIds).toEqual([]);
  });

  it("counts a starter without a projection as zero", () => {
    const totals = lineupTotals({ C: ["a", "nobody"] }, projections);
    expect(totals.points).toBe(4.1);
    expect(totals.gameIds).toEqual(["g1"]);
  });

  it("rounds sums to a tenth, without float noise", () => {
    const totals = lineupTotals({ X: ["x", "y"] }, [
      { playerId: "x", projected: 0.1, points: 0.1 },
      { playerId: "y", projected: 0.2, points: 0.2 },
    ]);
    expect(totals.points).toBe(0.3);
    expect(totals.projected).toBe(0.3);
    expect(totals.gameIds).toEqual([]);
  });
});

describe("formatPoints", () => {
  it("writes one decimal place", () => {
    expect(formatPoints(12)).toBe("12.0");
    expect(formatPoints(9.25)).toBe("9.3");
    expect(formatPoints(0)).toBe("0.0");
    // Rounds half up at a tenth, where toFixed alone would give "1.4".
    expect(formatPoints(1.45)).toBe("1.5");
  });
});

describe("matchupLead and leadMargin", () => {
  it("says which side leads, at a tenth", () => {
    expect(matchupLead(61.4, 55.2)).toBe("first");
    expect(matchupLead(55.2, 61.4)).toBe("second");
    expect(matchupLead(50.04, 50.01)).toBe("tied");
  });

  it("gives the margin as a positive tenth", () => {
    expect(leadMargin(61.4, 55.2)).toBe(6.2);
    expect(leadMargin(55.2, 61.4)).toBe(6.2);
    expect(leadMargin(50, 50)).toBe(0);
  });
});
