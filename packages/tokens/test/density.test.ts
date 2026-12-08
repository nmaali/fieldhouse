import { describe, expect, it } from "vitest";
import { DENSITIES, theme } from "../src/index.ts";

const px = (density: (typeof DENSITIES)[number], key: string) =>
  (theme.density[density] as Record<string, number>)[key] ?? Number.NaN;

describe("density tokens", () => {
  it("has glance, default and analyst with the same tokens", () => {
    expect(DENSITIES).toEqual(["glance", "default", "analyst"]);
    const keys = Object.keys(theme.density.default).sort();
    expect(keys.length).toBeGreaterThan(0);
    for (const density of DENSITIES) {
      expect(Object.keys(theme.density[density]).sort()).toEqual(keys);
    }
  });

  it.each([
    "row-height",
    "cell-padding-x",
    "cell-padding-y",
    "gap",
    "font-size",
  ])("%s shrinks from glance to default to analyst", (key) => {
    expect(px("glance", key)).toBeGreaterThan(px("default", key));
    expect(px("default", key)).toBeGreaterThan(px("analyst", key));
  });

  it("keeps rows at least 24px tall, the WCAG 2.2 target size, even in analyst", () => {
    expect(px("analyst", "row-height")).toBeGreaterThanOrEqual(24);
  });

  it("keeps glance rows at a 44px touch target and text at least 12px", () => {
    expect(px("glance", "row-height")).toBeGreaterThanOrEqual(44);
    expect(px("analyst", "font-size")).toBeGreaterThanOrEqual(12);
  });
});
