import { describe, expect, it } from "vitest";
import {
  football,
  hockey,
  mlb,
  nba,
  type SportAdapter,
  soccer,
  tennis,
} from "../src/index.ts";

const drawn: [string, SportAdapter<never>][] = [
  ["mlb", mlb as SportAdapter<never>],
  ["nba", nba as SportAdapter<never>],
  ["football", football as SportAdapter<never>],
  ["soccer", soccer as SportAdapter<never>],
  ["hockey", hockey as SportAdapter<never>],
  ["tennis", tennis as SportAdapter<never>],
];

describe("surface markings (ADR 0014)", () => {
  it.each(drawn)("%s draws its surface, inside its bounds", (_, adapter) => {
    const { markings, width, height } = adapter.surface;
    expect(markings?.length).toBeGreaterThan(0);
    for (const mark of markings ?? []) {
      expect(mark.points.length).toBeGreaterThan(1);
      for (const { x, y } of mark.points) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(width);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(height);
      }
    }
  });

  it.each(drawn)("%s starts with its playing area", (_, adapter) => {
    expect(adapter.surface.markings?.[0]?.fill).toBe("field");
  });

  it("puts home plate nearest the viewer and the outfield far away", () => {
    const { home, second, centerField } = mlb.surface.landmarks;
    expect(home?.y).toBeGreaterThan(second?.y ?? Infinity);
    expect(centerField?.y).toBeLessThan(second?.y ?? -Infinity);
  });

  it.each([nba, football, soccer, hockey, tennis] as SportAdapter<never>[])(
    "lays a court or field's long side along x, toward the viewer",
    (adapter) => {
      expect(adapter.surface.width).toBeGreaterThan(adapter.surface.height);
    },
  );
});
