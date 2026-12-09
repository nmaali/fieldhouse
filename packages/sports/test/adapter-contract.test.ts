import { describe, expect, it } from "vitest";
import {
  createTennis,
  football,
  hockey,
  mlb,
  nba,
  type SportAdapter,
  soccer,
  tennis,
} from "../src/index.ts";

// Invariants every adapter must hold, so components can rely on them
// without knowing the sport. Add each new adapter here.
const adapters: readonly SportAdapter<never>[] = [
  mlb as SportAdapter<never>,
  nba as SportAdapter<never>,
  football as SportAdapter<never>,
  soccer as SportAdapter<never>,
  hockey as SportAdapter<never>,
  tennis as SportAdapter<never>,
  createTennis({ bestOf: 5 }) as SportAdapter<never>,
];

describe.each(adapters.map((a) => [a.id, a] as const))(
  "%s adapter contract",
  (_id, adapter) => {
    it("has a lowercase id", () => {
      expect(adapter.id).toMatch(/^[a-z][a-z0-9-]*$/);
    });

    it("has at least one regulation period", () => {
      expect(adapter.periods.regulation).toBeGreaterThan(0);
    });

    it("has unique position codes", () => {
      const codes = adapter.positions.map((p) => p.code);
      expect(new Set(codes).size).toBe(codes.length);
    });

    it("has unique stat keys with a label and abbreviation", () => {
      const keys = adapter.statCatalog.map((s) => s.key);
      expect(new Set(keys).size).toBe(keys.length);
      for (const stat of adapter.statCatalog) {
        expect(stat.label.length).toBeGreaterThan(0);
        expect(stat.abbreviation.length).toBeGreaterThan(0);
      }
    });

    it("places surface landmarks inside the surface", () => {
      const { width, height, landmarks } = adapter.surface;
      for (const point of Object.values(landmarks)) {
        expect(point.x).toBeGreaterThanOrEqual(0);
        expect(point.x).toBeLessThanOrEqual(width);
        expect(point.y).toBeGreaterThanOrEqual(0);
        expect(point.y).toBeLessThanOrEqual(height);
      }
    });
  },
);
